import { io } from 'socket.io-client';
import type { Socket } from 'socket.io-client';
import type { ClientToServerEvents, ServerToClientEvents } from './protocol';

export type TypedGameSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

const SESSION_ID_KEY = 'dungeon_sweeper_player_session_id';
const PLAYER_NAME_KEY = 'dungeon_sweeper_mp_player_name';
const ACTIVE_ROOM_KEY = 'dungeon_sweeper_mp_active_room_id';
const TAB_ACTIVE_ROOM_KEY = 'dungeon_sweeper_mp_tab_active_room_id';

/**
 * Resolves the multiplayer server URL:
 * - Production/Cloud (Hito 7): `VITE_SERVER_URL`
 * - LAN default (Hito 6A): `http://${window.location.hostname}:3001`
 */
export function isRemoteServerConfigured(): boolean {
  const configured = import.meta.env.VITE_SERVER_URL;
  return typeof configured === 'string' && configured.trim().length > 0;
}

export function getMultiplayerServerUrl(): string {
  const configured = import.meta.env.VITE_SERVER_URL;
  if (typeof configured === 'string' && configured.trim().length > 0) {
    return configured.trim();
  }
  if (typeof window !== 'undefined' && window.location?.hostname) {
    return `http://${window.location.hostname}:3001`;
  }
  return 'http://localhost:3001';
}

function generateSessionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `sess_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export function getOrCreatePlayerSessionId(): string {
  if (typeof window === 'undefined') return 'ssr_session';
  try {
    const existing = window.localStorage.getItem(SESSION_ID_KEY);
    if (existing && existing.trim().length > 0) return existing;
    const created = generateSessionId();
    window.localStorage.setItem(SESSION_ID_KEY, created);
    return created;
  } catch {
    return generateSessionId();
  }
}

export function getStoredMpPlayerName(): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(PLAYER_NAME_KEY) ?? '';
  } catch {
    return '';
  }
}

export function setStoredMpPlayerName(name: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PLAYER_NAME_KEY, name.trim().slice(0, 20));
  } catch {
    // Ignore storage errors
  }
}

export function getStoredActiveRoomId(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const val = window.localStorage.getItem(ACTIVE_ROOM_KEY);
    return val && val.trim().length > 0 ? val : null;
  } catch {
    return null;
  }
}

export function getTabActiveRoomId(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const val = window.sessionStorage.getItem(TAB_ACTIVE_ROOM_KEY);
    return val && val.trim().length > 0 ? val : null;
  } catch {
    return null;
  }
}

export function setTabActiveRoomId(roomId: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (roomId) {
      window.sessionStorage.setItem(TAB_ACTIVE_ROOM_KEY, roomId);
    } else {
      window.sessionStorage.removeItem(TAB_ACTIVE_ROOM_KEY);
    }
  } catch {
    // Session storage is optional; Multiplayer remains available without auto-reconnect.
  }
}

export function setStoredActiveRoomId(roomId: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (roomId) {
      window.localStorage.setItem(ACTIVE_ROOM_KEY, roomId);
    } else {
      window.localStorage.removeItem(ACTIVE_ROOM_KEY);
    }
  } catch {
    // Ignore storage errors
  }
  setTabActiveRoomId(roomId);
}

let socketInstance: TypedGameSocket | null = null;

export function getGameSocket(): TypedGameSocket {
  if (!socketInstance) {
    const url = getMultiplayerServerUrl();
    const sessionId = getOrCreatePlayerSessionId();
    socketInstance = io(url, {
      autoConnect: false,
      transports: ['websocket', 'polling'],
      upgrade: true,
      rememberUpgrade: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 800,
      reconnectionDelayMax: 4000,
      auth: { sessionId },
    });
  }
  return socketInstance;
}

export function connectGameSocket(): TypedGameSocket {
  const socket = getGameSocket();
  if (!socket.connected) {
    socket.connect();
  }
  return socket;
}
