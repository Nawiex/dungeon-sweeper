import {
  DEFAULT_EXPEDITION_LENGTH,
  INITIAL_PLAYER_STATS,
  coopActivateAbility,
  coopBuyShopOffer,
  coopCastRuneSeal,
  coopChooseCampfireSupply,
  coopChooseLevelUp,
  coopConfirmExitPortal,
  coopContinueEndlessMode,
  coopDisableDevice,
  coopDrinkMagicWell,
  coopDropInventorySlot,
  coopFinishShop,
  coopMovePlayer,
  coopRemovePlayer,
  coopSellInventoryItem,
  coopTurnPlayer,
  coopUseInventorySlot,
  createCoopFloor,
  createSeededRNG,
  projectGameStateForPlayer,
  rollStartingSupplyChoices,
} from '../src/engine/index';
import type {
  AbilityId,
  CampfireSupplyId,
  Coord,
  ExpeditionLength,
  GameState,
  HeroFacing,
  JobId,
  LevelUpChoice,
  Tile,
} from '../src/engine/types';
import {
  EMPTY_ROOM_TTL_MS,
  MAX_NAME_LENGTH,
  MAX_ROOMS,
  MAX_ROOM_PLAYERS,
  PLAYER_RECONNECT_TIMEOUT_MS,
  ROOM_CODE_LENGTH,
} from '../src/engine/netProtocol';
import type {
  AckResult,
  GameStateDelta,
  LobbyPlayer,
  RunTelemetryPayload,
  RoomState,
  RoomSummary,
} from '../src/engine/netProtocol';
import {
  computeGameStateDelta,
  sanitizeDisplayText,
  sanitizeGridForClient,
  sanitizeHeroForClient,
  sanitizeRoomCode,
  sanitizeStateForPlayer,
} from './security';
import { SERVER_APP_VERSION } from './version';

export type RoomBroadcastPlan =
  | { kind: 'none' }
  | { kind: 'snapshot'; version: number }
  | { kind: 'delta'; delta: GameStateDelta };

interface InternalPlayer extends LobbyPlayer {
  socketId: string | null;
  reconnectTimer: ReturnType<typeof setTimeout> | null;
  /** Hito 8D: Last `moveSeq` processed by the server for this player in the current run. */
  lastProcessedMoveSeq: number;
}

interface InternalRoom {
  id: string;
  name: string;
  hostSessionId: string;
  status: RoomState['status'];
  isPrivate: boolean;
  expeditionLength: ExpeditionLength;
  maxPlayers: number;
  players: InternalPlayer[];
  gameState: GameState | null;
  /** Monotonic state version for ordered Delta Updates (resets to 0 in Lobby, 1 on match start). */
  stateVersion: number;
  /** Cached Anti-MapHack sanitized grid for the current floor so deltas sanitize ONLY modified tiles. */
  lastSanitizedGrid: Tile[][] | null;
  /** Pending broadcast plan computed from the latest state transition. */
  pendingBroadcast: RoomBroadcastPlan;
  runStartedAt: number | null;
  runReported: boolean;
  runPlayers: Array<{ name: string; job: JobId }>;
  createdAt: number;
  cleanupTimer: ReturnType<typeof setTimeout> | null;
}

export interface RoomManagerHooks {
  onRunFinished?: (payload: RunTelemetryPayload) => void;
  onRoomExpired?: (roomId: string) => void;
  onPlayerTimedOut?: (payload: {
    roomId: string;
    sessionId: string;
    playerName: string;
    roomDeleted: boolean;
    room: RoomState | null;
  }) => void;
}

const VALID_JOBS: ReadonlySet<JobId> = new Set(['WARRIOR', 'ROGUE', 'MAGE', 'CLERIC']);
const VALID_EXPEDITION_LENGTHS: ReadonlySet<ExpeditionLength> = new Set([
  'SHORT',
  'MEDIUM',
  'LONG',
]);

function generateRoomId(existing: ReadonlyMap<string, InternalRoom>): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 40; attempt += 1) {
    let code = '';
    for (let i = 0; i < ROOM_CODE_LENGTH; i += 1) {
      code += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
    if (!existing.has(code)) return code;
  }
  return `R${Date.now().toString(36).slice(-(ROOM_CODE_LENGTH - 1)).toUpperCase()}`;
}

function toPublicRoom(room: InternalRoom): RoomState {
  return {
    id: room.id,
    name: room.name,
    hostSessionId: room.hostSessionId,
    status: room.status,
    isPrivate: room.isPrivate,
    expeditionLength: room.expeditionLength,
    maxPlayers: room.maxPlayers,
    createdAt: room.createdAt,
    players: room.players.map((p) => ({
      sessionId: p.sessionId,
      name: p.name,
      job: p.job,
      ready: p.ready,
      isHost: p.isHost,
      connected: p.connected,
      disconnectedAt: p.disconnectedAt,
      reconnectExpiresAt: p.reconnectExpiresAt,
      startingSupplyChoices: p.startingSupplyChoices,
      selectedStartingSupplyId: p.selectedStartingSupplyId,
    })),
  };
}

/**
 * Pure in-memory LAN Room Manager (1–4 players per room) with:
 * - Persistent `playerSessionId` seat retention & automatic reconnection (including Host)
 * - Immediate deletion when Host closes room or last player voluntarily leaves
 * - 45-second grace TTL (`EMPTY_ROOM_TTL_MS = 45000`) when active connections drop to 0
 */
export class RoomManager {
  private rooms = new Map<string, InternalRoom>();
  private socketToSeat = new Map<string, { roomId: string; sessionId: string }>();
  private emptyRoomTtlMs: number;
  private playerReconnectTimeoutMs: number;
  private maxRooms: number;
  private hooks: RoomManagerHooks;

  constructor(options?: {
    emptyRoomTtlMs?: number;
    playerReconnectTimeoutMs?: number;
    maxRooms?: number;
    hooks?: RoomManagerHooks;
  }) {
    this.emptyRoomTtlMs = options?.emptyRoomTtlMs ?? EMPTY_ROOM_TTL_MS;
    this.playerReconnectTimeoutMs =
      options?.playerReconnectTimeoutMs ?? PLAYER_RECONNECT_TIMEOUT_MS;
    this.maxRooms = options?.maxRooms ?? MAX_ROOMS;
    this.hooks = options?.hooks ?? {};
  }

  private clearPlayerReconnectTimer(player: InternalPlayer): void {
    if (player.reconnectTimer) {
      clearTimeout(player.reconnectTimer);
      player.reconnectTimer = null;
    }
    player.disconnectedAt = null;
    player.reconnectExpiresAt = null;
  }

  private clearCleanupTimer(room: InternalRoom): void {
    if (room.cleanupTimer) {
      clearTimeout(room.cleanupTimer);
      room.cleanupTimer = null;
    }
  }

  private scheduleCleanupIfEmpty(room: InternalRoom): void {
    const activeCount = room.players.filter((p) => p.connected).length;
    if (activeCount > 0) {
      this.clearCleanupTimer(room);
      return;
    }
    if (room.cleanupTimer) return;

    const ttlMs =
      room.status === 'IN_GAME'
        ? Math.max(this.emptyRoomTtlMs, this.playerReconnectTimeoutMs)
        : this.emptyRoomTtlMs;

    room.cleanupTimer = setTimeout(() => {
      const latest = this.rooms.get(room.id);
      if (!latest) return;
      const stillActive = latest.players.filter((p) => p.connected).length;
      if (stillActive === 0) {
        this.destroyRoomInternal(room.id);
        this.hooks.onRoomExpired?.(room.id);
      }
    }, ttlMs);
  }

  private reportRun(
    room: InternalRoom,
    requestedOutcome: RunTelemetryPayload['outcome'],
  ): void {
    if (room.runStartedAt === null || room.runReported) return;
    room.runReported = true;

    const gameState = room.gameState;
    const outcome =
      gameState?.status === 'expedition_victory'
        ? 'VICTORY'
        : gameState?.status === 'lost' && requestedOutcome !== 'ABANDONED'
          ? 'DEFEAT'
          : requestedOutcome;
    const players = room.runPlayers;

    this.hooks.onRunFinished?.({
      appVersion: SERVER_APP_VERSION,
      mode: 'MP',
      expedition_length: room.expeditionLength,
      player_count: Math.max(1, Math.min(MAX_ROOM_PLAYERS, players.length)),
      classes: players.map((player) => player.job),
      players: players.map((player) => ({ nick: player.name, job: player.job })),
      floor_reached: gameState?.floor ?? 1,
      level_reached: gameState
        ? Math.max(1, ...gameState.party.map((hero) => hero.level))
        : 1,
      outcome,
      death_cause: outcome === 'DEFEAT' ? gameState?.runStats.deathCause ?? null : null,
      duration_sec: Math.max(0, Math.floor((Date.now() - room.runStartedAt) / 1000)),
      device: 'server',
    });
  }

  private destroyRoomInternal(roomId: string): void {
    const room = this.rooms.get(roomId);
    if (!room) return;
    this.reportRun(room, 'ABANDONED');
    this.clearCleanupTimer(room);
    for (const p of room.players) {
      this.clearPlayerReconnectTimer(p);
      if (p.socketId) {
        this.socketToSeat.delete(p.socketId);
      }
    }
    this.rooms.delete(roomId);
  }

  /**
   * Commits a `gameState` transition on a room, advancing `stateVersion` and computing
   * either a lightweight `state_delta` (in-floor action) or a full `snapshot` plan
   * (match start, floor change, party wipe post-mortem).
   */
  private commitGameStateTransition(
    room: InternalRoom,
    nextState: GameState,
    lossOutcome: 'DEFEAT' | 'ABANDONED' = 'DEFEAT',
  ): void {
    const prevState = room.gameState;
    room.stateVersion += 1;

    const delta = prevState
      ? computeGameStateDelta(prevState, nextState, room.lastSanitizedGrid, room.stateVersion)
      : null;

    room.gameState = nextState;

    if (delta !== null) {
      room.pendingBroadcast = { kind: 'delta', delta };
    } else {
      room.lastSanitizedGrid =
        nextState.status === 'lost' ? null : sanitizeGridForClient(nextState.grid);
      room.pendingBroadcast = { kind: 'snapshot', version: room.stateVersion };
    }

    if (nextState.status === 'expedition_victory') {
      this.reportRun(room, 'VICTORY');
    } else if (nextState.status === 'lost') {
      this.reportRun(room, lossOutcome);
    }
  }

  private maybeLaunchStartingItemsFloor(room: InternalRoom): void {
    if (room.status !== 'STARTING_ITEMS') return;
    const connected = room.players.filter((p) => p.connected);
    const allPicked =
      connected.length > 0 && connected.every((p) => p.selectedStartingSupplyId !== null);
    if (!allPicked) return;

    const initialState = createCoopFloor(
      1,
      room.players.map((p) => ({
        id: p.sessionId,
        name: p.name,
        job: p.job,
        startingSupplyId: p.selectedStartingSupplyId,
      })),
      undefined,
      undefined,
      undefined,
      room.expeditionLength,
      false,
    );
    room.gameState = null;
    room.lastSanitizedGrid = null;
    room.stateVersion = 0;
    this.commitGameStateTransition(room, initialState);
    room.status = 'IN_GAME';
  }

  private removePlayerFromRoomInternal(
    room: InternalRoom,
    sessionId: string,
    reason: 'timeout' | 'left',
  ): { roomDeleted: boolean; room: RoomState | null; playerName: string } {
    const idx = room.players.findIndex((p) => p.sessionId === sessionId);
    if (idx === -1) {
      return { roomDeleted: false, room: toPublicRoom(room), playerName: '' };
    }

    const [removed] = room.players.splice(idx, 1);
    this.clearPlayerReconnectTimer(removed);
    if (removed.socketId) {
      this.socketToSeat.delete(removed.socketId);
    }

    // If 0 registered players remain, delete room immediately
    if (room.players.length === 0) {
      this.destroyRoomInternal(room.id);
      return { roomDeleted: true, room: null, playerName: removed.name };
    }

    // Transfer Host automatically to next connected player (or first remaining)
    if (room.hostSessionId === sessionId) {
      const nextHost = room.players.find((p) => p.connected) ?? room.players[0];
      room.hostSessionId = nextHost.sessionId;
      for (const p of room.players) {
        p.isHost = p.sessionId === nextHost.sessionId;
      }
    }

    // Remove player from active cooperative GameState (frees tile/ghost, re-evaluates EXIT/Campfire/Wipe)
    if (room.gameState) {
      this.commitGameStateTransition(
        room,
        coopRemovePlayer(room.gameState, sessionId, reason),
        'ABANDONED',
      );
    }

    // On timeout, if 0 connected/active players remain, delete room from memory immediately
    if (reason === 'timeout' && room.players.every((p) => !p.connected)) {
      this.destroyRoomInternal(room.id);
      return { roomDeleted: true, room: null, playerName: removed.name };
    }

    // If room was waiting in STARTING_ITEMS and remaining connected players already picked, start now
    this.maybeLaunchStartingItemsFloor(room);

    this.scheduleCleanupIfEmpty(room);
    return { roomDeleted: false, room: toPublicRoom(room), playerName: removed.name };
  }

  private detachSessionFromOtherRooms(sessionId: string, keepRoomId?: string): string[] {
    const affectedRoomIds: string[] = [];
    for (const room of [...this.rooms.values()]) {
      if (room.id === keepRoomId) continue;
      const idx = room.players.findIndex((p) => p.sessionId === sessionId);
      if (idx === -1) continue;

      const [removed] = room.players.splice(idx, 1);
      this.clearPlayerReconnectTimer(removed);
      if (removed.socketId) {
        this.socketToSeat.delete(removed.socketId);
      }
      if (room.gameState) {
        this.commitGameStateTransition(
          room,
          coopRemovePlayer(room.gameState, sessionId, 'left'),
          'ABANDONED',
        );
      }

      if (room.players.length === 0) {
        this.destroyRoomInternal(room.id);
      } else {
        if (room.hostSessionId === sessionId) {
          room.hostSessionId = room.players[0].sessionId;
          room.players[0].isHost = true;
        }
        this.scheduleCleanupIfEmpty(room);
        affectedRoomIds.push(room.id);
      }
    }
    return affectedRoomIds;
  }

  public getRoomCount(): number {
    return this.rooms.size;
  }

  public getRoom(roomId: string): RoomState | null {
    const room = this.rooms.get(roomId);
    return room ? toPublicRoom(room) : null;
  }

  public listRooms(requesterSessionId?: string): RoomSummary[] {
    const summaries: RoomSummary[] = [];
    for (const room of this.rooms.values()) {
      const matchingSeat = requesterSessionId
        ? room.players.find((p) => p.sessionId === requesterSessionId)
        : undefined;
      const canReconnect = Boolean(matchingSeat);

      // Hito 7A: Private rooms are hidden from public listing (except for existing seat holders who can reconnect)
      if (room.isPrivate && !canReconnect) {
        continue;
      }

      const host = room.players.find((p) => p.isHost) ?? room.players[0];
      summaries.push({
        id: room.id,
        name: room.name,
        hostName: host?.name ?? 'Host',
        playerCount: room.players.length,
        connectedCount: room.players.filter((p) => p.connected).length,
        maxPlayers: room.maxPlayers,
        status: room.status,
        expeditionLength: room.expeditionLength,
        canReconnect,
        reconnectExpiresAt: matchingSeat?.reconnectExpiresAt ?? null,
      });
    }
    return summaries.sort((a, b) => b.connectedCount - a.connectedCount || a.name.localeCompare(b.name));
  }

  public createRoom(
    sessionId: string,
    socketId: string,
    rawPlayerName: string,
    rawRoomName?: string,
    isPrivate = false,
  ): AckResult<{ room: RoomState; affectedRooms: string[] }> {
    if (!sessionId.trim()) {
      return { ok: false, error: 'Sesión de jugador inválida.' };
    }

    const affectedRooms = this.detachSessionFromOtherRooms(sessionId);

    if (this.rooms.size >= this.maxRooms) {
      return {
        ok: false,
        error: `El servidor alcanzó el límite máximo de salas activas (${this.maxRooms}).`,
      };
    }

    const playerName = sanitizeDisplayText(
      rawPlayerName,
      INITIAL_PLAYER_STATS.defaultName,
      MAX_NAME_LENGTH,
    );
    const roomName = sanitizeDisplayText(
      rawRoomName,
      `Sala de ${playerName}`,
      MAX_NAME_LENGTH,
    );

    const id = generateRoomId(this.rooms);
    const hostPlayer: InternalPlayer = {
      sessionId,
      socketId,
      name: playerName,
      job: INITIAL_PLAYER_STATS.defaultJob,
      ready: false,
      isHost: true,
      connected: true,
      disconnectedAt: null,
      reconnectExpiresAt: null,
      reconnectTimer: null,
      lastProcessedMoveSeq: 0,
      startingSupplyChoices: [],
      selectedStartingSupplyId: null,
    };

    const room: InternalRoom = {
      id,
      name: roomName,
      hostSessionId: sessionId,
      status: 'LOBBY',
      isPrivate: Boolean(isPrivate),
      expeditionLength: DEFAULT_EXPEDITION_LENGTH,
      maxPlayers: MAX_ROOM_PLAYERS,
      players: [hostPlayer],
      gameState: null,
      stateVersion: 0,
      lastSanitizedGrid: null,
      pendingBroadcast: { kind: 'none' },
      runStartedAt: null,
      runReported: false,
      runPlayers: [],
      createdAt: Date.now(),
      cleanupTimer: null,
    };

    this.rooms.set(id, room);
    this.socketToSeat.set(socketId, { roomId: id, sessionId });

    return {
      ok: true,
      data: { room: toPublicRoom(room), affectedRooms },
    };
  }

  public joinRoom(
    rawRoomId: string,
    sessionId: string,
    socketId: string,
    rawPlayerName: string,
  ): AckResult<{ room: RoomState; reconnected: boolean; affectedRooms: string[] }> {
    const roomId = sanitizeRoomCode(rawRoomId);
    const room = this.rooms.get(roomId);
    if (!room) {
      return { ok: false, error: 'Código inválido o la sala ya no existe.' };
    }

    const existing = room.players.find((p) => p.sessionId === sessionId);
    if (existing) {
      if (existing.socketId && existing.socketId !== socketId) {
        this.socketToSeat.delete(existing.socketId);
      }
      existing.socketId = socketId;
      existing.connected = true;
      this.clearPlayerReconnectTimer(existing);
      if (rawPlayerName.trim().length > 0 && room.status === 'LOBBY') {
        existing.name = sanitizeDisplayText(rawPlayerName, existing.name, MAX_NAME_LENGTH);
      }
      this.clearCleanupTimer(room);
      this.socketToSeat.set(socketId, { roomId: room.id, sessionId });
      return {
        ok: true,
        data: { room: toPublicRoom(room), reconnected: true, affectedRooms: [] },
      };
    }

    if (room.status !== 'LOBBY') {
      return {
        ok: false,
        error: 'Esta partida ya comenzó. Solo pueden reconectarse los jugadores registrados.',
      };
    }

    if (room.players.length >= room.maxPlayers) {
      return { ok: false, error: `La sala está llena (${room.maxPlayers}/${room.maxPlayers}).` };
    }

    const affectedRooms = this.detachSessionFromOtherRooms(sessionId, room.id);
    const playerName = sanitizeDisplayText(
      rawPlayerName,
      INITIAL_PLAYER_STATS.defaultName,
      MAX_NAME_LENGTH,
    );

    const newPlayer: InternalPlayer = {
      sessionId,
      socketId,
      name: playerName,
      job: INITIAL_PLAYER_STATS.defaultJob,
      ready: false,
      isHost: false,
      connected: true,
      disconnectedAt: null,
      reconnectExpiresAt: null,
      reconnectTimer: null,
      lastProcessedMoveSeq: 0,
      startingSupplyChoices: [],
      selectedStartingSupplyId: null,
    };

    room.players.push(newPlayer);
    this.clearCleanupTimer(room);
    this.socketToSeat.set(socketId, { roomId: room.id, sessionId });

    return {
      ok: true,
      data: { room: toPublicRoom(room), reconnected: false, affectedRooms },
    };
  }

  public reconnectSession(
    sessionId: string,
    socketId: string,
    preferredRoomId?: string,
  ): { room: RoomState | null } {
    let targetRoom: InternalRoom | undefined;
    if (preferredRoomId) {
      const candidate = this.rooms.get(preferredRoomId);
      if (candidate?.players.some((p) => p.sessionId === sessionId)) {
        targetRoom = candidate;
      }
    }
    if (!targetRoom) {
      for (const room of this.rooms.values()) {
        if (room.players.some((p) => p.sessionId === sessionId)) {
          targetRoom = room;
          break;
        }
      }
    }
    if (!targetRoom) {
      return { room: null };
    }

    const player = targetRoom.players.find((p) => p.sessionId === sessionId)!;
    if (player.socketId && player.socketId !== socketId) {
      this.socketToSeat.delete(player.socketId);
    }
    player.socketId = socketId;
    player.connected = true;
    this.clearPlayerReconnectTimer(player);
    this.clearCleanupTimer(targetRoom);
    this.socketToSeat.set(socketId, { roomId: targetRoom.id, sessionId });

    return { room: toPublicRoom(targetRoom) };
  }

  public setPlayerJob(roomId: string, sessionId: string, job: JobId): AckResult<RoomState> {
    if (!VALID_JOBS.has(job)) {
      return { ok: false, error: 'Clase no válida.' };
    }
    const room = this.rooms.get(roomId);
    if (!room) return { ok: false, error: 'Sala no encontrada.' };
    if (room.status !== 'LOBBY') {
      return { ok: false, error: 'No puedes cambiar de clase una vez iniciada la partida.' };
    }
    const player = room.players.find((p) => p.sessionId === sessionId);
    if (!player) return { ok: false, error: 'No perteneces a esta sala.' };

    player.job = job;
    return { ok: true, data: toPublicRoom(room) };
  }

  public setPlayerReady(roomId: string, sessionId: string, ready: boolean): AckResult<RoomState> {
    const room = this.rooms.get(roomId);
    if (!room) return { ok: false, error: 'Sala no encontrada.' };
    if (room.status !== 'LOBBY') {
      return { ok: false, error: 'La sala ya no está en Lobby.' };
    }
    const player = room.players.find((p) => p.sessionId === sessionId);
    if (!player) return { ok: false, error: 'No perteneces a esta sala.' };

    player.ready = ready;
    return { ok: true, data: toPublicRoom(room) };
  }

  public setExpeditionLength(
    roomId: string,
    requesterSessionId: string,
    expeditionLength: ExpeditionLength,
  ): AckResult<RoomState> {
    if (!VALID_EXPEDITION_LENGTHS.has(expeditionLength)) {
      return { ok: false, error: 'Duración de expedición inválida.' };
    }
    const room = this.rooms.get(roomId);
    if (!room) return { ok: false, error: 'Sala no encontrada.' };
    if (room.hostSessionId !== requesterSessionId) {
      return { ok: false, error: 'Solo el Host puede cambiar la duración de la expedición.' };
    }
    if (room.status !== 'LOBBY') {
      return { ok: false, error: 'No puedes cambiar la duración una vez iniciada la partida.' };
    }
    room.expeditionLength = expeditionLength;
    return { ok: true, data: toPublicRoom(room) };
  }

  public startMatch(roomId: string, requesterSessionId: string): AckResult<RoomState> {
    const room = this.rooms.get(roomId);
    if (!room) return { ok: false, error: 'Sala no encontrada.' };
    if (room.hostSessionId !== requesterSessionId) {
      return { ok: false, error: 'Solo el Host puede iniciar la partida.' };
    }
    if (room.status !== 'LOBBY') {
      return { ok: false, error: 'La partida ya ha iniciado.' };
    }

    const connectedPlayers = room.players.filter((p) => p.connected);
    if (connectedPlayers.length === 0) {
      return { ok: false, error: 'No hay jugadores conectados en la sala.' };
    }

    const allConnectedReady = connectedPlayers.every((p) => p.ready);
    if (!allConnectedReady) {
      return {
        ok: false,
        error: 'Todos los jugadores conectados deben marcar Ready antes de iniciar.',
      };
    }

    room.status = 'STARTING_ITEMS';
    room.runStartedAt = Date.now();
    room.runReported = false;
    room.runPlayers = room.players.map(({ name, job }) => ({ name, job }));
    const baseSeed = Date.now() ^ (room.id.charCodeAt(0) * 7919);

    room.players.forEach((player, idx) => {
      const rng = createSeededRNG(baseSeed + idx * 104729);
      player.startingSupplyChoices = rollStartingSupplyChoices(rng);
      player.selectedStartingSupplyId = null;
      player.lastProcessedMoveSeq = 0;
    });

    return { ok: true, data: toPublicRoom(room) };
  }

  public selectStartingSupply(
    roomId: string,
    sessionId: string,
    supplyId: CampfireSupplyId,
  ): AckResult<RoomState> {
    const room = this.rooms.get(roomId);
    if (!room) return { ok: false, error: 'Sala no encontrada.' };
    if (room.status !== 'STARTING_ITEMS') {
      return { ok: false, error: 'La sala no está en selección de ítem inicial.' };
    }
    if (supplyId === 'heal_2_hp') {
      return { ok: false, error: 'Opción no permitida al inicio de la expedición.' };
    }
    const player = room.players.find((p) => p.sessionId === sessionId);
    if (!player) return { ok: false, error: 'No perteneces a esta sala.' };
    if (!player.startingSupplyChoices.some((c) => c.id === supplyId)) {
      return { ok: false, error: 'Ese suministro no está entre tus 3 opciones.' };
    }

    player.selectedStartingSupplyId = supplyId;
    this.maybeLaunchStartingItemsFloor(room);

    return { ok: true, data: toPublicRoom(room) };
  }

  public getRoomSockets(roomId: string): Array<{ socketId: string; sessionId: string }> {
    const room = this.rooms.get(roomId);
    if (!room) return [];
    return room.players
      .filter((p) => p.socketId !== null)
      .map((p) => ({ socketId: p.socketId as string, sessionId: p.sessionId }));
  }

  public getProjectedGameState(roomId: string, sessionId: string): GameState | null {
    const room = this.rooms.get(roomId);
    if (!room || !room.gameState) return null;
    return projectGameStateForPlayer(room.gameState, sessionId);
  }

  /**
   * Hito 7A Anti-MapHack + Hito 8D MoveSeq + Delta Sync:
   * Returns the projected & sanitized full GameState snapshot safe to transmit over Socket.io,
   * stamped with this player's `lastProcessedMoveSeq` and the room's `stateVersion`.
   */
  public getSanitizedGameState(roomId: string, sessionId: string): GameState | null {
    const room = this.rooms.get(roomId);
    if (!room || !room.gameState) return null;
    if (room.gameState.status !== 'lost' && !room.lastSanitizedGrid) {
      room.lastSanitizedGrid = sanitizeGridForClient(room.gameState.grid);
    }
    const sanitized = sanitizeStateForPlayer(
      room.gameState,
      sessionId,
      room.gameState.status === 'lost' ? null : room.lastSanitizedGrid,
    );
    const seat = room.players.find((p) => p.sessionId === sessionId);
    return {
      ...sanitized,
      lastProcessedMoveSeq: seat?.lastProcessedMoveSeq ?? 0,
      stateVersion: room.stateVersion,
    };
  }

  /**
   * Returns and clears the latest broadcast plan (`snapshot` vs `delta`) produced by a state mutation.
   */
  public consumeRoomBroadcast(roomId: string): RoomBroadcastPlan {
    const room = this.rooms.get(roomId);
    if (!room) return { kind: 'none' };
    const plan = room.pendingBroadcast;
    room.pendingBroadcast = { kind: 'none' };
    return plan;
  }

  /**
   * Returns a per-player copy of a `GameStateDelta` stamped with that player's `lastProcessedMoveSeq`.
   */
  public stampDeltaForPlayer(
    roomId: string,
    sessionId: string,
    delta: GameStateDelta,
  ): GameStateDelta {
    const room = this.rooms.get(roomId);
    const seat = room?.players.find((p) => p.sessionId === sessionId);
    return {
      ...delta,
      metaDelta: {
        ...delta.metaDelta,
        lastProcessedMoveSeq: seat?.lastProcessedMoveSeq ?? 0,
      },
    };
  }

  /**
   * Builds a lightweight per-player correction `state_delta` when a predicted move was rejected
   * by the server (e.g., tile collision with another player) without sending a full board snapshot.
   */
  public getMoveCorrectionDelta(roomId: string, sessionId: string): GameStateDelta | null {
    const room = this.rooms.get(roomId);
    if (!room || !room.gameState) return null;
    const seat = room.players.find((p) => p.sessionId === sessionId);
    const hero = room.gameState.party.find((m) => m.id === sessionId);
    if (!seat || !hero) return null;
    return {
      version: room.stateVersion,
      floor: room.gameState.floor,
      isCorrection: true,
      tilesDelta: [],
      playersDelta: [sanitizeHeroForClient(hero)],
      logsDelta: [],
      metaDelta: {
        events: [],
        lastProcessedMoveSeq: seat.lastProcessedMoveSeq,
      },
    };
  }

  public getRoomStateVersion(roomId: string): number {
    return this.rooms.get(roomId)?.stateVersion ?? 0;
  }

  public getGridDimensions(roomId: string): { rows: number; cols: number } | null {
    const room = this.rooms.get(roomId);
    if (!room || !room.gameState) return null;
    return {
      rows: room.gameState.grid.length,
      cols: room.gameState.grid[0]?.length ?? 0,
    };
  }

  private mutateGame(
    roomId: string,
    sessionId: string,
    fn: (state: GameState, room: InternalRoom) => GameState,
  ): boolean {
    const room = this.rooms.get(roomId);
    if (!room || !room.gameState || room.status !== 'IN_GAME') return false;
    if (!room.players.some((p) => p.sessionId === sessionId)) return false;

    const next = fn(room.gameState, room);
    if (next === room.gameState) return false;
    this.commitGameStateTransition(room, next);
    return true;
  }

  /**
   * Hito 8D: Processes an authoritative move and records `moveSeq` even when rejected
   * (e.g., tile collision with another player) so the client can reconcile in 1 RTT without rubber-banding.
   */
  public gameMoveWithSeq(
    roomId: string,
    sessionId: string,
    dRow: number,
    dCol: number,
    moveSeq?: number,
  ): { changed: boolean; ackRejected: boolean } {
    const room = this.rooms.get(roomId);
    if (!room || !room.gameState || room.status !== 'IN_GAME') {
      return { changed: false, ackRejected: false };
    }
    const seat = room.players.find((p) => p.sessionId === sessionId);
    if (!seat) return { changed: false, ackRejected: false };

    let seqUpdated = false;
    if (
      typeof moveSeq === 'number' &&
      Number.isSafeInteger(moveSeq) &&
      moveSeq > seat.lastProcessedMoveSeq
    ) {
      seat.lastProcessedMoveSeq = moveSeq;
      seqUpdated = true;
    }

    const next = coopMovePlayer(room.gameState, sessionId, dRow, dCol);
    if (next === room.gameState) {
      return { changed: false, ackRejected: seqUpdated };
    }

    this.commitGameStateTransition(room, next);
    return { changed: true, ackRejected: false };
  }

  public gameMove(
    roomId: string,
    sessionId: string,
    dRow: number,
    dCol: number,
    moveSeq?: number,
  ): boolean {
    return this.gameMoveWithSeq(roomId, sessionId, dRow, dCol, moveSeq).changed;
  }

  public gameTurn(roomId: string, sessionId: string, facing: HeroFacing): boolean {
    return this.mutateGame(roomId, sessionId, (state) =>
      coopTurnPlayer(state, sessionId, facing),
    );
  }

  public gameDisarm(roomId: string, sessionId: string, target: Coord): boolean {
    return this.mutateGame(roomId, sessionId, (state) =>
      coopDisableDevice(state, sessionId, target),
    );
  }

  public gameRuneSeal(roomId: string, sessionId: string, target: Coord): boolean {
    return this.mutateGame(roomId, sessionId, (state) =>
      coopCastRuneSeal(state, sessionId, target),
    );
  }

  public gameAbility(
    roomId: string,
    sessionId: string,
    abilityId: AbilityId,
    target?: Coord,
    targetHeroId?: string,
  ): boolean {
    return this.mutateGame(roomId, sessionId, (state) =>
      coopActivateAbility(state, sessionId, abilityId, target, targetHeroId),
    );
  }

  public gameUseItem(
    roomId: string,
    sessionId: string,
    slotIndex: number,
    targetHeroId?: string,
    targetCoord?: Coord,
    statChoice?: LevelUpChoice,
  ): boolean {
    return this.mutateGame(roomId, sessionId, (state) =>
      coopUseInventorySlot(state, sessionId, slotIndex, targetHeroId, targetCoord, statChoice),
    );
  }

  public gameShopBuy(roomId: string, sessionId: string, offerId: string): boolean {
    return this.mutateGame(roomId, sessionId, (state) =>
      coopBuyShopOffer(state, sessionId, offerId),
    );
  }

  public gameShopSell(roomId: string, sessionId: string, slotIndex: number): boolean {
    return this.mutateGame(roomId, sessionId, (state) =>
      coopSellInventoryItem(state, sessionId, slotIndex),
    );
  }

  public gameShopReady(roomId: string, sessionId: string): boolean {
    return this.mutateGame(roomId, sessionId, (state, room) => {
      const connectedIds = room.players
        .filter((p) => p.connected)
        .map((p) => p.sessionId);
      return coopFinishShop(state, sessionId, connectedIds);
    });
  }

  public gameDropItem(roomId: string, sessionId: string, slotIndex: number): boolean {
    return this.mutateGame(roomId, sessionId, (state) =>
      coopDropInventorySlot(state, sessionId, slotIndex),
    );
  }

  public gameLevelUp(roomId: string, sessionId: string, choice: LevelUpChoice): boolean {
    return this.mutateGame(roomId, sessionId, (state) =>
      coopChooseLevelUp(state, sessionId, choice),
    );
  }

  public gameConfirmExit(roomId: string, sessionId: string): boolean {
    return this.mutateGame(roomId, sessionId, (state) =>
      coopConfirmExitPortal(state, sessionId),
    );
  }

  public gameDrinkMagicWell(roomId: string, sessionId: string, coord: Coord): boolean {
    return this.mutateGame(roomId, sessionId, (state) =>
      coopDrinkMagicWell(state, sessionId, coord),
    );
  }

  public gameContinueEndless(roomId: string, requesterSessionId: string): boolean {
    const room = this.rooms.get(roomId);
    if (!room || !room.gameState || room.status !== 'IN_GAME') return false;
    if (room.hostSessionId !== requesterSessionId) return false;
    if (room.gameState.status !== 'expedition_victory') return false;
    const next = coopContinueEndlessMode(room.gameState);
    if (next === room.gameState) return false;
    this.commitGameStateTransition(room, next);
    return true;
  }

  public gameCampfirePick(
    roomId: string,
    sessionId: string,
    supplyId: CampfireSupplyId,
  ): boolean {
    return this.mutateGame(roomId, sessionId, (state, room) => {
      const connectedIds = room.players
        .filter((p) => p.connected)
        .map((p) => p.sessionId);
      return coopChooseCampfireSupply(state, sessionId, supplyId, connectedIds);
    });
  }

  /**
   * Host resets a finished or active match back to LOBBY so the team can start a fresh run.
   */
  public returnToLobby(roomId: string, requesterSessionId: string): AckResult<RoomState> {
    const room = this.rooms.get(roomId);
    if (!room) return { ok: false, error: 'Sala no encontrada.' };
    if (room.hostSessionId !== requesterSessionId) {
      return { ok: false, error: 'Solo el Host puede reiniciar la sala al Lobby.' };
    }
    this.reportRun(room, 'ABANDONED');
    room.status = 'LOBBY';
    room.gameState = null;
    room.stateVersion = 0;
    room.lastSanitizedGrid = null;
    room.pendingBroadcast = { kind: 'none' };
    for (const p of room.players) {
      this.clearPlayerReconnectTimer(p);
      p.ready = false;
      p.lastProcessedMoveSeq = 0;
      p.startingSupplyChoices = [];
      p.selectedStartingSupplyId = null;
    }
    return { ok: true, data: toPublicRoom(room) };
  }

  /**
   * Host closes room: removes it immediately from memory and returns non-host socket IDs
   * so the transport layer notifies them with "El host cerró la sala".
   */
  public closeRoom(
    roomId: string,
    requesterSessionId: string,
  ): AckResult<{ kickedSocketIds: string[] }> {
    const room = this.rooms.get(roomId);
    if (!room) return { ok: false, error: 'La sala ya no existe.' };
    if (room.hostSessionId !== requesterSessionId) {
      return { ok: false, error: 'Solo el Host puede cerrar la sala.' };
    }

    const kickedSocketIds = room.players
      .filter((p) => p.sessionId !== requesterSessionId && p.socketId !== null)
      .map((p) => p.socketId as string);

    this.destroyRoomInternal(roomId);
    return { ok: true, data: { kickedSocketIds } };
  }

  /**
   * Voluntary leave ("Abandonar Partida" / "Salir del Lobby"): removes the player immediately,
   * cleans them from active GameState (re-evaluating EXIT/Campfire/Wipe), transfers Host if needed,
   * and deletes the room immediately if 0 players remain.
   */
  public leaveRoom(
    roomId: string,
    sessionId: string,
  ): AckResult<{ roomDeleted: boolean; room: RoomState | null }> {
    const room = this.rooms.get(roomId);
    if (!room) {
      return { ok: true, data: { roomDeleted: true, room: null } };
    }
    const result = this.removePlayerFromRoomInternal(room, sessionId, 'left');
    return {
      ok: true,
      data: { roomDeleted: result.roomDeleted, room: result.room },
    };
  }

  /**
   * Transient disconnect (refresh / tab close / Wi-Fi drop):
   * - Keeps the player's seat and Host status while disconnected
   * - During active sessions (`IN_GAME` / `STARTING_ITEMS`), starts a 60s grace countdown
   *   (`PLAYER_RECONNECT_TIMEOUT_MS = 60000`) after which the player is permanently removed
   *   and EXIT / Campfire / Party Wipe conditions are re-evaluated.
   */
  public handleDisconnect(socketId: string): { roomId: string; room: RoomState } | null {
    const seat = this.socketToSeat.get(socketId);
    if (!seat) return null;
    this.socketToSeat.delete(socketId);

    const room = this.rooms.get(seat.roomId);
    if (!room) return null;

    const player = room.players.find((p) => p.sessionId === seat.sessionId);
    if (!player) return null;

    if (player.socketId === socketId) {
      player.socketId = null;
      player.connected = false;
      const now = Date.now();
      player.disconnectedAt = now;

      if (room.status === 'IN_GAME' || room.status === 'STARTING_ITEMS') {
        this.clearPlayerReconnectTimer(player);
        player.disconnectedAt = now;
        player.reconnectExpiresAt = now + this.playerReconnectTimeoutMs;

        const targetRoomId = room.id;
        const targetSessionId = player.sessionId;
        player.reconnectTimer = setTimeout(() => {
          const latestRoom = this.rooms.get(targetRoomId);
          if (!latestRoom) return;
          const latestPlayer = latestRoom.players.find(
            (p) => p.sessionId === targetSessionId,
          );
          if (!latestPlayer || latestPlayer.connected) return;

          const expelled = this.removePlayerFromRoomInternal(
            latestRoom,
            targetSessionId,
            'timeout',
          );
          this.hooks.onPlayerTimedOut?.({
            roomId: targetRoomId,
            sessionId: targetSessionId,
            playerName: expelled.playerName,
            roomDeleted: expelled.roomDeleted,
            room: expelled.room,
          });
        }, this.playerReconnectTimeoutMs);
      }
    }

    this.scheduleCleanupIfEmpty(room);
    return { roomId: room.id, room: toPublicRoom(room) };
  }

  public disposeAll(): void {
    for (const room of this.rooms.values()) {
      this.clearCleanupTimer(room);
      for (const p of room.players) {
        this.clearPlayerReconnectTimer(p);
      }
    }
    this.rooms.clear();
    this.socketToSeat.clear();
  }
}
