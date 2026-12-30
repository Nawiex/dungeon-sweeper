import type {
  AbilityId,
  CampfireSupplyId,
  CampfireSupplyOption,
  Coord,
  ExpeditionLength,
  FloorMechanicsState,
  GameEvent,
  GameState,
  GameStatus,
  HeroFacing,
  HeroState,
  JobId,
  LevelUpChoice,
  MultiTileBossState,
  RoomRect,
  RunLogEntry,
  RunStats,
  Tile,
} from './types';

export interface TileDeltaEntry {
  /** Column index (`col`). */
  x: number;
  /** Row index (`row`). */
  y: number;
  /** Anti-MapHack sanitized tile state at `(x, y)`. */
  tile: Tile;
}

export interface GameStateMetaDelta {
  status?: GameStatus;
  turn?: number;
  playerCount?: number;
  expeditionLength?: ExpeditionLength;
  infiniteMode?: boolean;
  exitCoord?: Coord;
  floorMechanics?: FloorMechanicsState;
  multiTileBosses?: MultiTileBossState[];
  rooms?: RoomRect[];
  runStats?: RunStats;
  lastFloorClearXp?: number;
  lastFloorClearGold?: number;
  lastProcessedMoveSeq?: number;
  events: GameEvent[];
}

export interface GameStateDelta {
  /** Monotonic per-room state version (detects dropped/out-of-order packets). */
  version: number;
  /** Floor number this delta belongs to (safety guard against cross-floor mismatches). */
  floor: number;
  /** When true, carries a per-player rejected-move ack/position correction without incrementing room version. */
  isCorrection?: boolean;
  /** Strictly only tiles whose sanitized representation changed in this action. */
  tilesDelta: TileDeltaEntry[];
  /** Strictly only players whose HeroState changed in this action. */
  playersDelta: HeroState[];
  /** Optional list of player IDs removed from the party (disconnect timeout / leave). */
  removedPlayerIds?: string[];
  /** Strictly only newly appended log entries from this action. */
  logsDelta: RunLogEntry[];
  /** Global metadata fields that changed + action events for FX/toasts. */
  metaDelta: GameStateMetaDelta;
}

export interface RunTelemetryPayload {
  appVersion: string;
  mode: 'SP' | 'MP';
  expedition_length: ExpeditionLength;
  player_count: number;
  classes: JobId[];
  players: Array<{ nick: string; job: JobId }>;
  floor_reached: number;
  level_reached: number;
  outcome: 'VICTORY' | 'DEFEAT' | 'ABANDONED';
  death_cause: string | null;
  duration_sec: number;
  device: 'mobile' | 'desktop' | 'server';
}

export const MAX_ROOM_PLAYERS = 4;
export const MAX_ROOMS = 50;
export const ROOM_CODE_LENGTH = 5;
export const MAX_NAME_LENGTH = 20;
export const SOCKET_MAX_EVENTS_PER_SEC = 20;
export const GAME_SYNC_COOLDOWN_MS = 2000;
export const EMPTY_ROOM_TTL_MS = 45_000;
export const PLAYER_RECONNECT_TIMEOUT_MS = 60_000;

export type RoomStatus = 'LOBBY' | 'STARTING_ITEMS' | 'IN_GAME';

export interface LobbyPlayer {
  sessionId: string;
  name: string;
  job: JobId;
  ready: boolean;
  isHost: boolean;
  connected: boolean;
  /** Timestamp (ms) when the player disconnected during an active session, or null if connected. */
  disconnectedAt: number | null;
  /** Timestamp (ms) when the 60s reconnect grace period expires and the player is expelled. */
  reconnectExpiresAt: number | null;
  startingSupplyChoices: CampfireSupplyOption[];
  selectedStartingSupplyId: CampfireSupplyId | null;
}

export interface RoomState {
  id: string;
  name: string;
  hostSessionId: string;
  status: RoomStatus;
  /** Hito 7A: Private rooms are hidden from public listings and joined via 5-char room code. */
  isPrivate: boolean;
  /** Selected expedition duration (`SHORT` = 5, `MEDIUM` = 10, `LONG` = 15 floors). */
  expeditionLength: ExpeditionLength;
  maxPlayers: number;
  players: LobbyPlayer[];
  createdAt: number;
}

export interface RoomSummary {
  id: string;
  name: string;
  hostName: string;
  playerCount: number;
  connectedCount: number;
  maxPlayers: number;
  status: RoomStatus;
  expeditionLength: ExpeditionLength;
  /** True when the requesting player already holds a seat in this room and can reconnect. */
  canReconnect: boolean;
  /** If canReconnect is true and player is disconnected in-game, deadline timestamp (ms). */
  reconnectExpiresAt: number | null;
}

export type AckResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export interface ClientToServerEvents {
  'rooms:list': (
    payload: { sessionId: string },
    ack: (res: AckResult<RoomSummary[]>) => void,
  ) => void;
  'room:create': (
    payload: { sessionId: string; playerName: string; roomName?: string; isPrivate?: boolean },
    ack: (res: AckResult<RoomState>) => void,
  ) => void;
  'room:join': (
    payload: { roomId: string; sessionId: string; playerName: string },
    ack: (res: AckResult<RoomState>) => void,
  ) => void;
  'session:reconnect': (
    payload: { sessionId: string; roomId?: string },
    ack: (res: AckResult<RoomState | null>) => void,
  ) => void;
  'room:set_job': (
    payload: { roomId: string; sessionId: string; job: JobId },
    ack: (res: AckResult<RoomState>) => void,
  ) => void;
  'room:set_ready': (
    payload: { roomId: string; sessionId: string; ready: boolean },
    ack: (res: AckResult<RoomState>) => void,
  ) => void;
  'room:set_expedition_length': (
    payload: { roomId: string; sessionId: string; expeditionLength: ExpeditionLength },
    ack: (res: AckResult<RoomState>) => void,
  ) => void;
  'room:start': (
    payload: { roomId: string; sessionId: string },
    ack: (res: AckResult<RoomState>) => void,
  ) => void;
  'room:select_starting_supply': (
    payload: { roomId: string; sessionId: string; supplyId: CampfireSupplyId },
    ack: (res: AckResult<RoomState>) => void,
  ) => void;
  'room:leave': (
    payload: { roomId: string; sessionId: string },
    ack: (res: AckResult<void>) => void,
  ) => void;
  'room:close': (
    payload: { roomId: string; sessionId: string },
    ack: (res: AckResult<void>) => void,
  ) => void;

  // Hito 8D: Lightweight client->server latency probe (every 3s)
  'client:ping': (payload: { sentAt: number }) => void;

  // Authoritative Real-Time Multiplayer Game Events
  'game:move': (payload: {
    roomId: string;
    sessionId: string;
    dRow: number;
    dCol: number;
    /** Hito 8D: Incremental client move sequence for lag-free reconciliation. */
    moveSeq?: number;
  }) => void;
  'game:turn': (payload: {
    roomId: string;
    sessionId: string;
    facing: HeroFacing;
  }) => void;
  'game:disarm': (payload: {
    roomId: string;
    sessionId: string;
    target: Coord;
  }) => void;
  'game:rune_seal': (payload: {
    roomId: string;
    sessionId: string;
    target: Coord;
  }) => void;
  'game:ability': (payload: {
    roomId: string;
    sessionId: string;
    abilityId: AbilityId;
    target?: Coord;
    targetHeroId?: string;
  }) => void;
  'game:use_item': (payload: {
    roomId: string;
    sessionId: string;
    slotIndex: number;
    targetHeroId?: string;
    targetCoord?: Coord;
    statChoice?: LevelUpChoice;
  }) => void;
  'game:drop_item': (payload: {
    roomId: string;
    sessionId: string;
    slotIndex: number;
  }) => void;
  'game:level_up': (payload: {
    roomId: string;
    sessionId: string;
    choice: LevelUpChoice;
  }) => void;
  'game:campfire_pick': (payload: {
    roomId: string;
    sessionId: string;
    supplyId: CampfireSupplyId;
  }) => void;
  /** Hito 10A: Between-floor Merchant Shop actions. */
  'game:shop_buy': (payload: {
    roomId: string;
    sessionId: string;
    offerId: string;
  }) => void;
  'game:shop_sell': (payload: {
    roomId: string;
    sessionId: string;
    slotIndex: number;
  }) => void;
  'game:shop_ready': (payload: {
    roomId: string;
    sessionId: string;
  }) => void;
  /** Hito 8F: Confirms entering the EXIT portal after standing on it (anti-accident). */
  'game:confirm_exit': (payload: {
    roomId: string;
    sessionId: string;
  }) => void;
  /** Hito 9A: Confirms drinking from an active Magic Well the player is standing on. */
  'game:drink_magic_well': (payload: {
    roomId: string;
    sessionId: string;
    coord: Coord;
  }) => void;
  /** Host transitions a victorious expedition into Endless Mode (`infiniteMode = true`). */
  'game:continue_endless': (payload: {
    roomId: string;
    sessionId: string;
  }) => void;
  /** Delta Sync MP: Requests a full sanitized `game:state` snapshot when client detects a version gap. */
  'game:request_sync': (payload: { roomId: string; sessionId: string }) => void;
  'game:return_to_lobby': (
    payload: { roomId: string; sessionId: string },
    ack?: (res: AckResult<RoomState>) => void,
  ) => void;
}

export interface ServerToClientEvents {
  'rooms:updated': (rooms: RoomSummary[]) => void;
  'room:state': (room: RoomState) => void;
  'room:closed': (payload: { roomId: string; reason: string }) => void;
  /** Full authoritative sanitized snapshot (match start, join/reconnect, floor change, wipe, resync). */
  'game:state': (state: GameState) => void;
  /** Lightweight incremental delta emitted during in-floor gameplay. */
  state_delta: (delta: GameStateDelta) => void;
  'server:pong': (payload: { sentAt: number; serverTime: number }) => void;
}
