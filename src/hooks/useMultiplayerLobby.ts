import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { applyStateDelta } from '../engine';
import type {
  AbilityId,
  CampfireSupplyId,
  Coord,
  ExpeditionLength,
  GameState,
  HeroFacing,
  JobId,
  LevelUpChoice,
} from '../engine';
import { useI18n } from '../i18n/I18nProvider';
import type { GameStateDelta, LobbyPlayer, RoomState, RoomSummary } from '../net/protocol';
import { GAME_SYNC_COOLDOWN_MS } from '../net/protocol';
import {
  connectGameSocket,
  getGameSocket,
  getMultiplayerServerUrl,
  getOrCreatePlayerSessionId,
  getStoredActiveRoomId,
  getTabActiveRoomId,
  setStoredActiveRoomId,
  setStoredMpPlayerName,
  setTabActiveRoomId,
} from '../net/socketClient';
import { getOrInitHeroName, saveHeroName } from '../utils/playerNameStorage';
import { reconcileGameStateSharing } from '../utils/gridStructuralSharing';

export type MultiplayerView =
  | 'closed'
  | 'menu'
  | 'create'
  | 'join'
  | 'lobby'
  | 'starting_items'
  | 'in_game';

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

export interface MultiplayerNotice {
  tone: 'info' | 'warning' | 'danger' | 'success';
  text: string;
}

export interface UseMultiplayerLobbyResult {
  view: MultiplayerView;
  connectionStatus: ConnectionStatus;
  /** Hito 8D: Smoothed (EMA) round-trip latency in milliseconds, or null when disconnected/unmeasured. */
  pingMs: number | null;
  serverUrl: string;
  sessionId: string;
  playerName: string;
  rooms: RoomSummary[];
  /** Hito 6.1: Active room where this player holds a reconnectable seat (if any). */
  reconnectableRoom: RoomSummary | null;
  currentRoom: RoomState | null;
  gameState: GameState | null;
  localPlayer: LobbyPlayer | null;
  isHost: boolean;
  canStartMatch: boolean;
  notice: MultiplayerNotice | null;
  isBusy: boolean;
  setPlayerName: (name: string) => void;
  clearNotice: () => void;
  openMultiplayerMenu: () => void;
  closeMultiplayer: () => void;
  openCreateScreen: () => void;
  openJoinScreen: () => void;
  refreshRooms: () => void;
  createRoom: (playerName: string, roomName?: string, isPrivate?: boolean) => void;
  joinRoom: (roomId: string, playerName: string) => void;
  setJob: (job: JobId) => void;
  setExpeditionLength: (length: ExpeditionLength) => void;
  toggleReady: () => void;
  startMatch: () => void;
  selectStartingSupply: (supplyId: CampfireSupplyId) => void;
  sendMove: (dRow: number, dCol: number, moveSeq?: number) => void;
  sendTurn: (facing: HeroFacing) => void;
  sendDisarm: (target: Coord) => void;
  sendRuneSeal: (target: Coord) => void;
  sendAbility: (abilityId: AbilityId, target?: Coord, targetHeroId?: string) => void;
  sendUseItem: (
    slotIndex: number,
    targetHeroId?: string,
    targetCoord?: Coord,
    statChoice?: LevelUpChoice,
  ) => void;
  sendDropItem: (slotIndex: number) => void;
  sendLevelUp: (choice: LevelUpChoice) => void;
  sendCampfirePick: (supplyId: CampfireSupplyId) => void;
  sendShopBuy: (offerId: string) => void;
  sendShopSell: (slotIndex: number) => void;
  sendShopReady: () => void;
  sendConfirmExit: () => void;
  sendDrinkMagicWell: (coord: Coord) => void;
  sendContinueEndless: () => void;
  returnToLobby: () => void;
  /** Hito 6.1: Reconnect directly to a known room ID from Main Menu or Join screen. */
  reconnectToRoom: (roomId: string) => void;
  /** Hito 6.1: Immediately leave an active Multiplayer match, clear localStorage, and return to Main Menu. */
  abandonMatch: () => void;
  leaveRoom: () => void;
  closeRoom: () => void;
}

export function useMultiplayerLobby(enabled: boolean): UseMultiplayerLobbyResult {
  const { t } = useI18n();
  const tRef = useRef(t);
  tRef.current = t;

  const sessionId = useMemo(() => getOrCreatePlayerSessionId(), []);
  const serverUrl = useMemo(() => getMultiplayerServerUrl(), []);

  const [view, setView] = useState<MultiplayerView>(() =>
    getTabActiveRoomId() ? 'menu' : 'closed',
  );
  const multiplayerEnabled = enabled && view !== 'closed';
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('disconnected');
  const [pingMs, setPingMs] = useState<number | null>(null);
  const emaPingRef = useRef<number | null>(null);
  const [playerName, setPlayerNameState] = useState<string>(() => getOrInitHeroName());
  const [rooms, setRooms] = useState<RoomSummary[]>([]);
  const [currentRoom, setCurrentRoom] = useState<RoomState | null>(null);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [notice, setNotice] = useState<MultiplayerNotice | null>(null);
  const [isBusy, setIsBusy] = useState<boolean>(false);

  const viewRef = useRef<MultiplayerView>(view);
  viewRef.current = view;
  const currentRoomRef = useRef<RoomState | null>(currentRoom);
  currentRoomRef.current = currentRoom;
  const localVersionRef = useRef<number>(0);
  const lastSyncReqAtRef = useRef<number>(Number.NEGATIVE_INFINITY);

  const setPlayerName = useCallback((nextName: string) => {
    setPlayerNameState(nextName);
    saveHeroName(nextName);
    setStoredMpPlayerName(nextName);
  }, []);

  const clearNotice = useCallback(() => setNotice(null), []);

  const syncRoomToView = useCallback((room: RoomState) => {
    setCurrentRoom(room);
    setStoredActiveRoomId(room.id);
    if (room.status === 'IN_GAME') {
      setView('in_game');
    } else if (room.status === 'STARTING_ITEMS') {
      localVersionRef.current = 0;
      setGameState(null);
      setView('starting_items');
    } else {
      localVersionRef.current = 0;
      setGameState(null);
      setView('lobby');
    }
  }, []);

  const requestRoomsList = useCallback(() => {
    const socket = getGameSocket();
    if (!socket.connected) return;
    socket.emit('rooms:list', { sessionId }, (res) => {
      if (res.ok) {
        setRooms(res.data);
      }
    });
  }, [sessionId]);

  // Only maintain a Socket.io connection while this tab is in the Multiplayer flow.
  useEffect(() => {
    if (!multiplayerEnabled) {
      setConnectionStatus('disconnected');
      emaPingRef.current = null;
      setPingMs(null);
      return undefined;
    }

    const socket = getGameSocket();

    const onConnect = () => {
      setConnectionStatus('connected');
      requestRoomsList();

      const storedRoomId = getTabActiveRoomId();
      if (storedRoomId) {
        socket.emit('session:reconnect', { sessionId, roomId: storedRoomId }, (res) => {
          if (res.ok && res.data) {
            syncRoomToView(res.data);
            setNotice({
              tone: 'success',
              text: tRef.current.mp.noticeReconnected(res.data.name),
            });
          } else {
            setStoredActiveRoomId(null);
            if (
              viewRef.current === 'lobby' ||
              viewRef.current === 'starting_items' ||
              viewRef.current === 'in_game'
            ) {
              setCurrentRoom(null);
              setGameState(null);
              setView('join');
              setNotice({
                tone: 'warning',
                text: tRef.current.mp.noticeRoomExpired,
              });
            }
          }
        });
      }
    };

    const onDisconnect = () => {
      setConnectionStatus('disconnected');
      emaPingRef.current = null;
      setPingMs(null);
    };

    const onConnectError = () => {
      setConnectionStatus('error');
      emaPingRef.current = null;
      setPingMs(null);
    };

    // Hito 8D: EMA-smoothed RTT latency measurement (alpha=0.35 over last ~3-4 samples)
    const onServerPong = ({ sentAt }: { sentAt: number; serverTime: number }) => {
      const rtt = Math.max(1, Math.min(9999, performance.now() - sentAt));
      const prev = emaPingRef.current;
      const next = prev === null ? rtt : prev * 0.65 + rtt * 0.35;
      emaPingRef.current = next;
      setPingMs(Math.round(next));
    };

    const onRoomsUpdated = (updated: RoomSummary[]) => {
      setRooms(updated);
    };

    const onRoomState = (room: RoomState) => {
      syncRoomToView(room);
    };

    const onGameState = (nextGame: GameState) => {
      localVersionRef.current = nextGame.stateVersion ?? 0;
      setGameState((prev) => (prev ? reconcileGameStateSharing(prev, nextGame) : nextGame));
      setView('in_game');
    };

    const requestFullSync = () => {
      const now = performance.now();
      if (now - lastSyncReqAtRef.current < GAME_SYNC_COOLDOWN_MS) return;
      const roomId = currentRoomRef.current?.id;
      if (!roomId || !socket.connected) return;
      lastSyncReqAtRef.current = now;
      socket.emit('game:request_sync', { roomId, sessionId });
    };

    const onStateDelta = (delta: GameStateDelta) => {
      setGameState((prev) => {
        if (!prev || delta.floor !== prev.floor) {
          requestFullSync();
          return prev;
        }

        if (delta.isCorrection) {
          if (delta.version === localVersionRef.current) {
            return applyStateDelta(prev, delta, sessionId);
          }
          if (delta.version > localVersionRef.current) {
            requestFullSync();
          }
          return prev;
        }

        // Ignore duplicate/stale deltas cleanly without disturbing current state
        if (delta.version <= localVersionRef.current) {
          return prev;
        }

        // Gap detected -> automatically request full `game:state` snapshot to resync!
        if (delta.version !== localVersionRef.current + 1) {
          requestFullSync();
          return prev;
        }

        localVersionRef.current = delta.version;
        return applyStateDelta(prev, delta, sessionId);
      });
    };

    const onRoomClosed = ({ reason }: { roomId: string; reason: string }) => {
      localVersionRef.current = 0;
      setStoredActiveRoomId(null);
      setCurrentRoom(null);
      setGameState(null);
      setView('join');
      setNotice({ tone: 'danger', text: reason || tRef.current.mp.noticeHostClosed });
      requestRoomsList();
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onConnectError);
    socket.on('rooms:updated', onRoomsUpdated);
    socket.on('room:state', onRoomState);
    socket.on('game:state', onGameState);
    socket.on('state_delta', onStateDelta);
    socket.on('room:closed', onRoomClosed);
    socket.on('server:pong', onServerPong);

    setConnectionStatus('connecting');
    connectGameSocket();

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', onConnectError);
      socket.off('rooms:updated', onRoomsUpdated);
      socket.off('room:state', onRoomState);
      socket.off('game:state', onGameState);
      socket.off('state_delta', onStateDelta);
      socket.off('room:closed', onRoomClosed);
      socket.off('server:pong', onServerPong);
      socket.disconnect();
    };
  }, [multiplayerEnabled, requestRoomsList, sessionId, syncRoomToView]);

  // Hito 8D: Send lightweight `client:ping` every 3 seconds while connected in Multiplayer
  useEffect(() => {
    if (connectionStatus !== 'connected' || view === 'closed') return undefined;
    const socket = getGameSocket();

    const sendPing = () => {
      if (socket.connected) {
        socket.emit('client:ping', { sentAt: performance.now() });
      }
    };

    sendPing();
    const intervalId = window.setInterval(sendPing, 3000);
    return () => window.clearInterval(intervalId);
  }, [connectionStatus, view]);

  const ensureSocket = useCallback(() => {
    const socket = connectGameSocket();
    if (!socket.connected) {
      setConnectionStatus('connecting');
    }
    return socket;
  }, []);

  const openMultiplayerMenu = useCallback(() => {
    setNotice(null);
    setView('menu');
  }, []);

  const closeMultiplayer = useCallback(() => {
    setNotice(null);
    setTabActiveRoomId(null);
    setView('closed');
  }, []);

  const openCreateScreen = useCallback(() => {
    setNotice(null);
    ensureSocket();
    setView('create');
  }, [ensureSocket]);

  const openJoinScreen = useCallback(() => {
    setNotice(null);
    ensureSocket();
    setView('join');
  }, [ensureSocket]);

  const refreshRooms = useCallback(() => {
    ensureSocket();
    requestRoomsList();
  }, [ensureSocket, requestRoomsList]);

  const createRoom = useCallback(
    (nameInput: string, roomName?: string, isPrivate = false) => {
      const cleanName = saveHeroName(nameInput) || getOrInitHeroName();
      setPlayerName(cleanName);
      const socket = ensureSocket();
      if (!socket.connected) {
        setNotice({
          tone: 'danger',
          text: tRef.current.mp.noticeConnError,
        });
        return;
      }

      setIsBusy(true);
      setNotice(null);
      socket.emit(
        'room:create',
        {
          sessionId,
          playerName: cleanName,
          roomName: roomName?.trim() || undefined,
          isPrivate,
        },
        (res) => {
          setIsBusy(false);
          if (!res.ok) {
            setNotice({ tone: 'danger', text: res.error });
            return;
          }
          syncRoomToView(res.data);
        },
      );
    },
    [ensureSocket, sessionId, setPlayerName, syncRoomToView],
  );

  const joinRoom = useCallback(
    (roomId: string, nameInput: string) => {
      const cleanName = saveHeroName(nameInput) || getOrInitHeroName();
      setPlayerName(cleanName);
      const socket = ensureSocket();
      if (!socket.connected) {
        setNotice({
          tone: 'danger',
          text: tRef.current.mp.noticeOffline,
        });
        return;
      }

      setIsBusy(true);
      setNotice(null);
      socket.emit('room:join', { roomId, sessionId, playerName: cleanName }, (res) => {
        setIsBusy(false);
        if (!res.ok) {
          setNotice({ tone: 'danger', text: res.error });
          requestRoomsList();
          return;
        }
        syncRoomToView(res.data);
      });
    },
    [ensureSocket, requestRoomsList, sessionId, setPlayerName, syncRoomToView],
  );

  const setJob = useCallback(
    (job: JobId) => {
      if (!currentRoom) return;
      const socket = getGameSocket();
      socket.emit('room:set_job', { roomId: currentRoom.id, sessionId, job }, (res) => {
        if (!res.ok) {
          setNotice({ tone: 'warning', text: res.error });
        }
      });
    },
    [currentRoom, sessionId],
  );

  const setExpeditionLength = useCallback(
    (expeditionLength: ExpeditionLength) => {
      if (!currentRoom) return;
      const socket = getGameSocket();
      socket.emit(
        'room:set_expedition_length',
        { roomId: currentRoom.id, sessionId, expeditionLength },
        (res) => {
          if (!res.ok) {
            setNotice({ tone: 'warning', text: res.error });
          }
        },
      );
    },
    [currentRoom, sessionId],
  );

  const localPlayer = useMemo(
    () => currentRoom?.players.find((p) => p.sessionId === sessionId) ?? null,
    [currentRoom, sessionId],
  );

  const toggleReady = useCallback(() => {
    if (!currentRoom || !localPlayer) return;
    const socket = getGameSocket();
    socket.emit(
      'room:set_ready',
      { roomId: currentRoom.id, sessionId, ready: !localPlayer.ready },
      (res) => {
        if (!res.ok) {
          setNotice({ tone: 'warning', text: res.error });
        }
      },
    );
  }, [currentRoom, localPlayer, sessionId]);

  const startMatch = useCallback(() => {
    if (!currentRoom) return;
    const socket = getGameSocket();
    setIsBusy(true);
    socket.emit('room:start', { roomId: currentRoom.id, sessionId }, (res) => {
      setIsBusy(false);
      if (!res.ok) {
        setNotice({ tone: 'warning', text: res.error });
        return;
      }
      setNotice(null);
      syncRoomToView(res.data);
    });
  }, [currentRoom, sessionId, syncRoomToView]);

  const selectStartingSupply = useCallback(
    (supplyId: CampfireSupplyId) => {
      if (!currentRoom) return;
      const socket = getGameSocket();
      socket.emit(
        'room:select_starting_supply',
        { roomId: currentRoom.id, sessionId, supplyId },
        (res) => {
          if (!res.ok) {
            setNotice({ tone: 'warning', text: res.error });
          }
        },
      );
    },
    [currentRoom, sessionId],
  );

  const sendMove = useCallback(
    (dRow: number, dCol: number, moveSeq?: number) => {
      if (!currentRoom) return;
      getGameSocket().emit('game:move', {
        roomId: currentRoom.id,
        sessionId,
        dRow,
        dCol,
        ...(moveSeq !== undefined ? { moveSeq } : {}),
      });
    },
    [currentRoom, sessionId],
  );

  const sendTurn = useCallback(
    (facing: HeroFacing) => {
      if (!currentRoom) return;
      getGameSocket().emit('game:turn', { roomId: currentRoom.id, sessionId, facing });
    },
    [currentRoom, sessionId],
  );

  const sendDisarm = useCallback(
    (target: Coord) => {
      if (!currentRoom) return;
      getGameSocket().emit('game:disarm', { roomId: currentRoom.id, sessionId, target });
    },
    [currentRoom, sessionId],
  );

  const sendRuneSeal = useCallback(
    (target: Coord) => {
      if (!currentRoom) return;
      getGameSocket().emit('game:rune_seal', { roomId: currentRoom.id, sessionId, target });
    },
    [currentRoom, sessionId],
  );

  const sendAbility = useCallback(
    (abilityId: AbilityId, target?: Coord, targetHeroId?: string) => {
      if (!currentRoom) return;
      getGameSocket().emit('game:ability', {
        roomId: currentRoom.id,
        sessionId,
        abilityId,
        target,
        targetHeroId,
      });
    },
    [currentRoom, sessionId],
  );

  const sendUseItem = useCallback(
    (
      slotIndex: number,
      targetHeroId?: string,
      targetCoord?: Coord,
      statChoice?: LevelUpChoice,
    ) => {
      if (!currentRoom) return;
      getGameSocket().emit('game:use_item', {
        roomId: currentRoom.id,
        sessionId,
        slotIndex,
        targetHeroId,
        targetCoord,
        statChoice,
      });
    },
    [currentRoom, sessionId],
  );

  const sendDropItem = useCallback(
    (slotIndex: number) => {
      if (!currentRoom) return;
      getGameSocket().emit('game:drop_item', {
        roomId: currentRoom.id,
        sessionId,
        slotIndex,
      });
    },
    [currentRoom, sessionId],
  );

  const sendLevelUp = useCallback(
    (choice: LevelUpChoice) => {
      if (!currentRoom) return;
      getGameSocket().emit('game:level_up', { roomId: currentRoom.id, sessionId, choice });
    },
    [currentRoom, sessionId],
  );

  const sendCampfirePick = useCallback(
    (supplyId: CampfireSupplyId) => {
      if (!currentRoom) return;
      getGameSocket().emit('game:campfire_pick', {
        roomId: currentRoom.id,
        sessionId,
        supplyId,
      });
    },
    [currentRoom, sessionId],
  );

  const sendShopBuy = useCallback(
    (offerId: string) => {
      if (!currentRoom) return;
      getGameSocket().emit('game:shop_buy', {
        roomId: currentRoom.id,
        sessionId,
        offerId,
      });
    },
    [currentRoom, sessionId],
  );

  const sendShopSell = useCallback(
    (slotIndex: number) => {
      if (!currentRoom) return;
      getGameSocket().emit('game:shop_sell', {
        roomId: currentRoom.id,
        sessionId,
        slotIndex,
      });
    },
    [currentRoom, sessionId],
  );

  const sendShopReady = useCallback(() => {
    if (!currentRoom) return;
    getGameSocket().emit('game:shop_ready', {
      roomId: currentRoom.id,
      sessionId,
    });
  }, [currentRoom, sessionId]);

  const sendConfirmExit = useCallback(() => {
    if (!currentRoom) return;
    getGameSocket().emit('game:confirm_exit', {
      roomId: currentRoom.id,
      sessionId,
    });
  }, [currentRoom, sessionId]);

  const sendDrinkMagicWell = useCallback(
    (coord: Coord) => {
      if (!currentRoom) return;
      getGameSocket().emit('game:drink_magic_well', {
        roomId: currentRoom.id,
        sessionId,
        coord,
      });
    },
    [currentRoom, sessionId],
  );

  const sendContinueEndless = useCallback(() => {
    if (!currentRoom) return;
    getGameSocket().emit('game:continue_endless', {
      roomId: currentRoom.id,
      sessionId,
    });
  }, [currentRoom, sessionId]);

  const returnToLobby = useCallback(() => {
    if (!currentRoom) return;
    getGameSocket().emit('game:return_to_lobby', { roomId: currentRoom.id, sessionId });
  }, [currentRoom, sessionId]);

  const reconnectToRoom = useCallback(
    (roomId: string) => {
      setTabActiveRoomId(roomId);
      setNotice(null);
      setView('menu');
    },
    [],
  );

  const abandonMatch = useCallback(() => {
    const roomId = currentRoom?.id ?? getStoredActiveRoomId();
    localVersionRef.current = 0;
    setStoredActiveRoomId(null);
    setCurrentRoom(null);
    setGameState(null);
    setNotice(null);
    setView('closed');
    if (roomId) {
      const socket = getGameSocket();
      socket.emit('room:leave', { roomId, sessionId }, () => {
        requestRoomsList();
      });
    }
  }, [currentRoom, requestRoomsList, sessionId]);

  const leaveRoom = useCallback(() => {
    if (!currentRoom) {
      setView('join');
      return;
    }
    const socket = getGameSocket();
    const roomId = currentRoom.id;
    localVersionRef.current = 0;
    setStoredActiveRoomId(null);
    setCurrentRoom(null);
    setGameState(null);
    setNotice(null);
    setView('join');
    socket.emit('room:leave', { roomId, sessionId }, () => {
      requestRoomsList();
    });
  }, [currentRoom, requestRoomsList, sessionId]);

  const closeRoom = useCallback(() => {
    if (!currentRoom) {
      setView('menu');
      return;
    }
    const socket = getGameSocket();
    const roomId = currentRoom.id;
    localVersionRef.current = 0;
    setStoredActiveRoomId(null);
    setCurrentRoom(null);
    setGameState(null);
    setNotice({ tone: 'info', text: tRef.current.mp.noticeYouClosed });
    setView('menu');
    socket.emit('room:close', { roomId, sessionId }, () => {
      requestRoomsList();
    });
  }, [currentRoom, requestRoomsList, sessionId]);

  const isHost = Boolean(currentRoom && currentRoom.hostSessionId === sessionId);

  const canStartMatch = useMemo(() => {
    if (!currentRoom || !isHost || currentRoom.status !== 'LOBBY') return false;
    const connected = currentRoom.players.filter((p) => p.connected);
    return connected.length > 0 && connected.every((p) => p.ready);
  }, [currentRoom, isHost]);

  const reconnectableRoom = useMemo(
    () => rooms.find((r) => r.canReconnect) ?? null,
    [rooms],
  );

  return {
    view,
    connectionStatus,
    pingMs,
    serverUrl,
    sessionId,
    playerName,
    rooms,
    reconnectableRoom,
    currentRoom,
    gameState,
    localPlayer,
    isHost,
    canStartMatch,
    notice,
    isBusy,
    setPlayerName,
    clearNotice,
    openMultiplayerMenu,
    closeMultiplayer,
    openCreateScreen,
    openJoinScreen,
    refreshRooms,
    createRoom,
    joinRoom,
    setJob,
    setExpeditionLength,
    toggleReady,
    startMatch,
    selectStartingSupply,
    sendMove,
    sendTurn,
    sendDisarm,
    sendRuneSeal,
    sendAbility,
    sendUseItem,
    sendDropItem,
    sendLevelUp,
    sendCampfirePick,
    sendShopBuy,
    sendShopSell,
    sendShopReady,
    sendConfirmExit,
    sendDrinkMagicWell,
    sendContinueEndless,
    returnToLobby,
    reconnectToRoom,
    abandonMatch,
    leaveRoom,
    closeRoom,
  };
}
