import type {
  AbilityId,
  CampfireSupplyId,
  CampfireSupplyOption,
  Coord,
  GameState,
  HeroFacing,
  JobId,
  LevelUpChoice,
} from './types';

export const MAX_ROOM_PLAYERS = 4;
export const MAX_ROOMS = 50;
export const ROOM_CODE_LENGTH = 5;
export const MAX_NAME_LENGTH = 20;
export const SOCKET_MAX_EVENTS_PER_SEC = 20;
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
  'game:return_to_lobby': (
    payload: { roomId: string; sessionId: string },
    ack?: (res: AckResult<RoomState>) => void,
  ) => void;
}

export interface ServerToClientEvents {
  'rooms:updated': (rooms: RoomSummary[]) => void;
  'room:state': (room: RoomState) => void;
  'room:closed': (payload: { roomId: string; reason: string }) => void;
  'game:state': (state: GameState) => void;
  'server:pong': (payload: { sentAt: number; serverTime: number }) => void;
}
