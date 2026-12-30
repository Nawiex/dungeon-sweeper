import http from 'node:http';
import os from 'node:os';
import { Server } from 'socket.io';
import type { ClientToServerEvents, ServerToClientEvents } from '../src/engine/netProtocol';
import {
  EMPTY_ROOM_TTL_MS,
  GAME_SYNC_COOLDOWN_MS,
  MAX_ROOMS,
  PLAYER_RECONNECT_TIMEOUT_MS,
  SOCKET_MAX_EVENTS_PER_SEC,
} from '../src/engine/netProtocol';
import { RoomManager } from './roomManager';
import { sendRunTelemetry } from './runTelemetry';
import { SERVER_APP_VERSION } from './version';
import {
  SocketCooldownLimiter,
  SocketRateLimiter,
  isValidAbilityId,
  isValidCoordPayload,
  isValidExpeditionLength,
  isValidFacing,
  isValidJobId,
  isValidLevelUpChoice,
  isValidMoveDelta,
  isValidSlotIndex,
  isValidSupplyId,
  parseCorsOrigin,
  sanitizeRoomCode,
  sanitizeSessionId,
} from './security';

const SERVER_PORT = Number(process.env.PORT ?? process.env.SERVER_PORT ?? 3001);
const SERVER_HOST = '0.0.0.0';
const CORS_ORIGIN = parseCorsOrigin(process.env.CORS_ORIGIN);
const NODE_ENV = process.env.NODE_ENV ?? 'development';

function getLanIpv4Addresses(): string[] {
  const nets = os.networkInterfaces();
  const addresses: string[] = [];
  for (const ifaceList of Object.values(nets)) {
    if (!ifaceList) continue;
    for (const iface of ifaceList) {
      if (iface.family === 'IPv4' && !iface.internal) {
        addresses.push(iface.address);
      }
    }
  }
  return addresses;
}

const httpServer = http.createServer((req, res) => {
  const allowOriginHeader =
    typeof CORS_ORIGIN === 'string' ? CORS_ORIGIN : CORS_ORIGIN[0] ?? '*';

  if (req.url === '/health') {
    res.writeHead(200, {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': allowOriginHeader,
      'Cache-Control': 'no-store',
    });
    res.end(
      JSON.stringify({
        status: 'ok',
        version: SERVER_APP_VERSION,
        rooms: roomManager.getRoomCount(),
      }),
    );
    return;
  }

  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Dungeon Sweeper Authoritative Server (Hito 7A)');
});

const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer, {
  maxHttpBufferSize: 1e5,
  perMessageDeflate: { threshold: 1024 },
  httpCompression: false,
  cors: {
    origin: CORS_ORIGIN,
    methods: ['GET', 'POST'],
  },
});

// Track each socket's sessionId so broadcast room lists accurately set `canReconnect` per client
const socketSessions = new Map<string, string>();
const rateLimiter = new SocketRateLimiter(SOCKET_MAX_EVENTS_PER_SEC, 1000);
const gameSyncLimiter = new SocketCooldownLimiter(GAME_SYNC_COOLDOWN_MS);

const broadcastRoomListToAll = () => {
  for (const [socketId, socket] of io.sockets.sockets) {
    const sid = socketSessions.get(socketId);
    socket.emit('rooms:updated', roomManager.listRooms(sid));
  }
};

/**
 * Broadcasts a FULL Anti-MapHack sanitized GameState snapshot to every player in the room.
 * Used ONLY when indispensable: match launch, floor change, post-mortem wipe, or explicit resync.
 */
const broadcastFullSnapshotToRoom = (roomId: string) => {
  roomManager.consumeRoomBroadcast(roomId);
  for (const { socketId, sessionId } of roomManager.getRoomSockets(roomId)) {
    const targetSocket = io.sockets.sockets.get(socketId);
    if (!targetSocket) continue;
    const sanitized = roomManager.getSanitizedGameState(roomId, sessionId);
    if (sanitized) {
      targetSocket.emit('game:state', sanitized);
    }
  }
};

/**
 * Dual-Protocol Broadcaster (Delta Updates + Full Snapshot Fallback):
 * - Emits lightweight `state_delta` for all ordinary in-floor actions.
 * - Automatically falls back to full `game:state` snapshot when the floor changes or party wipes.
 */
const broadcastGameStateToRoom = (roomId: string) => {
  const plan = roomManager.consumeRoomBroadcast(roomId);
  if (plan.kind === 'none') return;

  if (plan.kind === 'snapshot') {
    for (const { socketId, sessionId } of roomManager.getRoomSockets(roomId)) {
      const targetSocket = io.sockets.sockets.get(socketId);
      if (!targetSocket) continue;
      const sanitized = roomManager.getSanitizedGameState(roomId, sessionId);
      if (sanitized) {
        targetSocket.emit('game:state', sanitized);
      }
    }
    return;
  }

  for (const { socketId, sessionId } of roomManager.getRoomSockets(roomId)) {
    const targetSocket = io.sockets.sockets.get(socketId);
    if (!targetSocket) continue;
    const stamped = roomManager.stampDeltaForPlayer(roomId, sessionId, plan.delta);
    targetSocket.emit('state_delta', stamped);
  }
};

const roomManager = new RoomManager({
  emptyRoomTtlMs: EMPTY_ROOM_TTL_MS,
  playerReconnectTimeoutMs: PLAYER_RECONNECT_TIMEOUT_MS,
  maxRooms: MAX_ROOMS,
  hooks: {
    onRunFinished: sendRunTelemetry,
    onRoomExpired: (roomId) => {
      console.log(`[SERVER] Sala ${roomId} expiró sin conexiones activas y fue eliminada de memoria.`);
      broadcastRoomListToAll();
    },
    onPlayerTimedOut: ({ roomId, playerName, roomDeleted, room }) => {
      console.log(
        `[SERVER] ${playerName} no se reconectó en ${PLAYER_RECONNECT_TIMEOUT_MS / 1000}s y fue expulsado de la sala ${roomId}.`,
      );
      if (!roomDeleted && room) {
        io.to(roomId).emit('room:state', room);
        if (room.status === 'IN_GAME') {
          broadcastGameStateToRoom(roomId);
        }
      }
      broadcastRoomListToAll();
    },
  },
});

io.on('connection', (socket) => {
  const authSessionId = sanitizeSessionId(socket.handshake.auth?.sessionId);
  if (authSessionId) {
    socketSessions.set(socket.id, authSessionId);
  }

  const checkRateLimit = <T>(ack?: (res: { ok: false; error: string } | { ok: true; data: T }) => void): boolean => {
    if (rateLimiter.allow(socket.id)) return true;
    ack?.({ ok: false, error: 'Demasiadas solicitudes. Intenta de nuevo en un momento.' });
    return false;
  };

  // Hito 8D: Lightweight RTT ping/pong probe (responds immediately, excluded from gameplay rate limit)
  socket.on('client:ping', (payload) => {
    const sentAt =
      typeof payload?.sentAt === 'number' && Number.isFinite(payload.sentAt)
        ? payload.sentAt
        : Date.now();
    socket.emit('server:pong', { sentAt, serverTime: Date.now() });
  });

  socket.on('rooms:list', (payload, ack) => {
    if (!checkRateLimit(ack)) return;
    const sessionId = sanitizeSessionId(payload?.sessionId);
    if (sessionId) socketSessions.set(socket.id, sessionId);
    ack?.({ ok: true, data: roomManager.listRooms(sessionId || undefined) });
  });

  socket.on('room:create', (payload, ack) => {
    if (!checkRateLimit(ack)) return;
    const sessionId = sanitizeSessionId(payload?.sessionId);
    if (!sessionId) {
      ack?.({ ok: false, error: 'Sesión de jugador inválida.' });
      return;
    }
    socketSessions.set(socket.id, sessionId);
    const result = roomManager.createRoom(
      sessionId,
      socket.id,
      typeof payload?.playerName === 'string' ? payload.playerName : '',
      typeof payload?.roomName === 'string' ? payload.roomName : undefined,
      Boolean(payload?.isPrivate),
    );
    if (!result.ok) {
      ack?.(result);
      return;
    }

    const { room, affectedRooms } = result.data;
    void socket.join(room.id);
    for (const oldId of affectedRooms) {
      void socket.leave(oldId);
      const updatedOld = roomManager.getRoom(oldId);
      if (updatedOld) io.to(oldId).emit('room:state', updatedOld);
    }

    io.to(room.id).emit('room:state', room);
    broadcastRoomListToAll();
    ack?.({ ok: true, data: room });
  });

  socket.on('room:join', (payload, ack) => {
    if (!checkRateLimit(ack)) return;
    const sessionId = sanitizeSessionId(payload?.sessionId);
    const roomId = sanitizeRoomCode(payload?.roomId);
    if (!sessionId || !roomId) {
      ack?.({ ok: false, error: 'Código de sala o sesión inválida.' });
      return;
    }
    socketSessions.set(socket.id, sessionId);
    const result = roomManager.joinRoom(
      roomId,
      sessionId,
      socket.id,
      typeof payload?.playerName === 'string' ? payload.playerName : '',
    );
    if (!result.ok) {
      ack?.(result);
      return;
    }

    const { room, affectedRooms } = result.data;
    void socket.join(room.id);
    for (const oldId of affectedRooms) {
      void socket.leave(oldId);
      const updatedOld = roomManager.getRoom(oldId);
      if (updatedOld) io.to(oldId).emit('room:state', updatedOld);
    }

    io.to(room.id).emit('room:state', room);
    if (room.status === 'IN_GAME') {
      const sanitized = roomManager.getSanitizedGameState(room.id, sessionId);
      if (sanitized) socket.emit('game:state', sanitized);
    }
    broadcastRoomListToAll();
    ack?.({ ok: true, data: room });
  });

  socket.on('session:reconnect', (payload, ack) => {
    if (!checkRateLimit(ack)) return;
    const sessionId = sanitizeSessionId(payload?.sessionId);
    const preferredRoomId = sanitizeRoomCode(payload?.roomId);
    if (!sessionId) {
      ack?.({ ok: true, data: null });
      return;
    }
    socketSessions.set(socket.id, sessionId);
    const { room } = roomManager.reconnectSession(
      sessionId,
      socket.id,
      preferredRoomId || undefined,
    );
    if (room) {
      void socket.join(room.id);
      io.to(room.id).emit('room:state', room);
      if (room.status === 'IN_GAME') {
        const sanitized = roomManager.getSanitizedGameState(room.id, sessionId);
        if (sanitized) socket.emit('game:state', sanitized);
      }
      broadcastRoomListToAll();
    }
    ack?.({ ok: true, data: room });
  });

  socket.on('room:set_job', (payload, ack) => {
    if (!checkRateLimit(ack)) return;
    const roomId = sanitizeRoomCode(payload?.roomId);
    const sessionId = sanitizeSessionId(payload?.sessionId);
    if (!roomId || !sessionId || !isValidJobId(payload?.job)) {
      ack?.({ ok: false, error: 'Datos de clase inválidos.' });
      return;
    }
    const result = roomManager.setPlayerJob(roomId, sessionId, payload.job);
    if (!result.ok) {
      ack?.(result);
      return;
    }
    io.to(roomId).emit('room:state', result.data);
    ack?.(result);
  });

  socket.on('room:set_ready', (payload, ack) => {
    if (!checkRateLimit(ack)) return;
    const roomId = sanitizeRoomCode(payload?.roomId);
    const sessionId = sanitizeSessionId(payload?.sessionId);
    if (!roomId || !sessionId || typeof payload?.ready !== 'boolean') {
      ack?.({ ok: false, error: 'Estado Ready inválido.' });
      return;
    }
    const result = roomManager.setPlayerReady(roomId, sessionId, payload.ready);
    if (!result.ok) {
      ack?.(result);
      return;
    }
    io.to(roomId).emit('room:state', result.data);
    ack?.(result);
  });

  socket.on('room:set_expedition_length', (payload, ack) => {
    if (!checkRateLimit(ack)) return;
    const roomId = sanitizeRoomCode(payload?.roomId);
    const sessionId = sanitizeSessionId(payload?.sessionId);
    if (!roomId || !sessionId || !isValidExpeditionLength(payload?.expeditionLength)) {
      ack?.({ ok: false, error: 'Duración de expedición inválida.' });
      return;
    }
    const result = roomManager.setExpeditionLength(roomId, sessionId, payload.expeditionLength);
    if (!result.ok) {
      ack?.(result);
      return;
    }
    io.to(roomId).emit('room:state', result.data);
    broadcastRoomListToAll();
    ack?.(result);
  });

  socket.on('room:start', (payload, ack) => {
    if (!checkRateLimit(ack)) return;
    const roomId = sanitizeRoomCode(payload?.roomId);
    const sessionId = sanitizeSessionId(payload?.sessionId);
    if (!roomId || !sessionId) {
      ack?.({ ok: false, error: 'Datos de inicio inválidos.' });
      return;
    }
    const result = roomManager.startMatch(roomId, sessionId);
    if (!result.ok) {
      ack?.(result);
      return;
    }
    io.to(roomId).emit('room:state', result.data);
    broadcastRoomListToAll();
    ack?.(result);
  });

  socket.on('room:select_starting_supply', (payload, ack) => {
    if (!checkRateLimit(ack)) return;
    const roomId = sanitizeRoomCode(payload?.roomId);
    const sessionId = sanitizeSessionId(payload?.sessionId);
    if (!roomId || !sessionId || !isValidSupplyId(payload?.supplyId)) {
      ack?.({ ok: false, error: 'Suministro inicial inválido.' });
      return;
    }
    const result = roomManager.selectStartingSupply(roomId, sessionId, payload.supplyId);
    if (!result.ok) {
      ack?.(result);
      return;
    }
    io.to(roomId).emit('room:state', result.data);
    if (result.data.status === 'IN_GAME') {
      broadcastFullSnapshotToRoom(roomId);
      broadcastRoomListToAll();
    }
    ack?.(result);
  });

  // Delta Sync MP: Client explicitly requests a full snapshot when it detects a missed delta version
  socket.on('game:request_sync', (payload) => {
    if (!checkRateLimit()) return;
    const roomId = sanitizeRoomCode(payload?.roomId);
    const sessionId = sanitizeSessionId(payload?.sessionId);
    if (!roomId || !sessionId) return;
    if (!gameSyncLimiter.allow(socket.id)) return;
    const sanitized = roomManager.getSanitizedGameState(roomId, sessionId);
    if (sanitized) {
      socket.emit('game:state', sanitized);
    }
  });

  // Authoritative Real-Time Multiplayer Gameplay Events (validated & rate-limited)
  socket.on('game:move', (payload) => {
    if (!checkRateLimit()) return;
    const roomId = sanitizeRoomCode(payload?.roomId);
    const sessionId = sanitizeSessionId(payload?.sessionId);
    if (!roomId || !sessionId || !isValidMoveDelta(payload?.dRow, payload?.dCol)) return;
    const moveSeq =
      typeof payload?.moveSeq === 'number' &&
      Number.isSafeInteger(payload.moveSeq) &&
      payload.moveSeq >= 0
        ? payload.moveSeq
        : undefined;
    const res = roomManager.gameMoveWithSeq(roomId, sessionId, payload.dRow, payload.dCol, moveSeq);
    if (res.changed) {
      broadcastGameStateToRoom(roomId);
    } else if (res.ackRejected) {
      // Send tiny per-player correction delta with updated `lastProcessedMoveSeq` so rollback resolves in 1 RTT
      const correction = roomManager.getMoveCorrectionDelta(roomId, sessionId);
      if (correction) {
        socket.emit('state_delta', correction);
      }
    }
  });

  socket.on('game:turn', (payload) => {
    if (!checkRateLimit()) return;
    const roomId = sanitizeRoomCode(payload?.roomId);
    const sessionId = sanitizeSessionId(payload?.sessionId);
    if (!roomId || !sessionId || !isValidFacing(payload?.facing)) return;
    if (roomManager.gameTurn(roomId, sessionId, payload.facing)) {
      broadcastGameStateToRoom(roomId);
    }
  });

  socket.on('game:disarm', (payload) => {
    if (!checkRateLimit()) return;
    const roomId = sanitizeRoomCode(payload?.roomId);
    const sessionId = sanitizeSessionId(payload?.sessionId);
    const dims = roomId ? roomManager.getGridDimensions(roomId) : null;
    if (!roomId || !sessionId || !dims || !isValidCoordPayload(payload?.target, dims.rows, dims.cols)) {
      return;
    }
    if (roomManager.gameDisarm(roomId, sessionId, payload.target)) {
      broadcastGameStateToRoom(roomId);
    }
  });

  socket.on('game:rune_seal', (payload) => {
    if (!checkRateLimit()) return;
    const roomId = sanitizeRoomCode(payload?.roomId);
    const sessionId = sanitizeSessionId(payload?.sessionId);
    const dims = roomId ? roomManager.getGridDimensions(roomId) : null;
    if (!roomId || !sessionId || !dims || !isValidCoordPayload(payload?.target, dims.rows, dims.cols)) {
      return;
    }
    if (roomManager.gameRuneSeal(roomId, sessionId, payload.target)) {
      broadcastGameStateToRoom(roomId);
    }
  });

  socket.on('game:ability', (payload) => {
    if (!checkRateLimit()) return;
    const roomId = sanitizeRoomCode(payload?.roomId);
    const sessionId = sanitizeSessionId(payload?.sessionId);
    if (!roomId || !sessionId || !isValidAbilityId(payload?.abilityId)) return;

    const dims = roomManager.getGridDimensions(roomId);
    if (
      payload?.target !== undefined &&
      (!dims || !isValidCoordPayload(payload.target, dims.rows, dims.cols))
    ) {
      return;
    }
    const targetHeroId =
      payload?.targetHeroId !== undefined ? sanitizeSessionId(payload.targetHeroId) : undefined;

    if (
      roomManager.gameAbility(roomId, sessionId, payload.abilityId, payload.target, targetHeroId)
    ) {
      broadcastGameStateToRoom(roomId);
    }
  });

  socket.on('game:use_item', (payload) => {
    if (!checkRateLimit()) return;
    const roomId = sanitizeRoomCode(payload?.roomId);
    const sessionId = sanitizeSessionId(payload?.sessionId);
    if (!roomId || !sessionId || !isValidSlotIndex(payload?.slotIndex)) return;
    const dims = roomManager.getGridDimensions(roomId);
    if (
      payload?.targetCoord !== undefined &&
      (!dims || !isValidCoordPayload(payload.targetCoord, dims.rows, dims.cols))
    ) {
      return;
    }
    const targetHeroId =
      payload?.targetHeroId !== undefined ? sanitizeSessionId(payload.targetHeroId) : undefined;
    const statChoice =
      payload?.statChoice !== undefined && isValidLevelUpChoice(payload.statChoice)
        ? payload.statChoice
        : undefined;
    if (
      roomManager.gameUseItem(
        roomId,
        sessionId,
        payload.slotIndex,
        targetHeroId,
        payload?.targetCoord,
        statChoice,
      )
    ) {
      broadcastGameStateToRoom(roomId);
    }
  });

  socket.on('game:drop_item', (payload) => {
    if (!checkRateLimit()) return;
    const roomId = sanitizeRoomCode(payload?.roomId);
    const sessionId = sanitizeSessionId(payload?.sessionId);
    if (!roomId || !sessionId || !isValidSlotIndex(payload?.slotIndex)) return;
    if (roomManager.gameDropItem(roomId, sessionId, payload.slotIndex)) {
      broadcastGameStateToRoom(roomId);
    }
  });

  socket.on('game:level_up', (payload) => {
    if (!checkRateLimit()) return;
    const roomId = sanitizeRoomCode(payload?.roomId);
    const sessionId = sanitizeSessionId(payload?.sessionId);
    if (!roomId || !sessionId || !isValidLevelUpChoice(payload?.choice)) return;
    if (roomManager.gameLevelUp(roomId, sessionId, payload.choice)) {
      broadcastGameStateToRoom(roomId);
    }
  });

  socket.on('game:campfire_pick', (payload) => {
    if (!checkRateLimit()) return;
    const roomId = sanitizeRoomCode(payload?.roomId);
    const sessionId = sanitizeSessionId(payload?.sessionId);
    if (!roomId || !sessionId || !isValidSupplyId(payload?.supplyId)) return;
    if (roomManager.gameCampfirePick(roomId, sessionId, payload.supplyId)) {
      broadcastGameStateToRoom(roomId);
    }
  });

  socket.on('game:shop_buy', (payload) => {
    if (!checkRateLimit()) return;
    const roomId = sanitizeRoomCode(payload?.roomId);
    const sessionId = sanitizeSessionId(payload?.sessionId);
    const offerId =
      typeof payload?.offerId === 'string' ? payload.offerId.trim().slice(0, 80) : '';
    if (!roomId || !sessionId || !offerId) return;
    if (roomManager.gameShopBuy(roomId, sessionId, offerId)) {
      broadcastGameStateToRoom(roomId);
    }
  });

  socket.on('game:shop_sell', (payload) => {
    if (!checkRateLimit()) return;
    const roomId = sanitizeRoomCode(payload?.roomId);
    const sessionId = sanitizeSessionId(payload?.sessionId);
    if (!roomId || !sessionId || !isValidSlotIndex(payload?.slotIndex)) return;
    if (roomManager.gameShopSell(roomId, sessionId, payload.slotIndex)) {
      broadcastGameStateToRoom(roomId);
    }
  });

  socket.on('game:shop_ready', (payload) => {
    if (!checkRateLimit()) return;
    const roomId = sanitizeRoomCode(payload?.roomId);
    const sessionId = sanitizeSessionId(payload?.sessionId);
    if (!roomId || !sessionId) return;
    if (roomManager.gameShopReady(roomId, sessionId)) {
      broadcastGameStateToRoom(roomId);
    }
  });

  socket.on('game:confirm_exit', (payload) => {
    if (!checkRateLimit()) return;
    const roomId = sanitizeRoomCode(payload?.roomId);
    const sessionId = sanitizeSessionId(payload?.sessionId);
    if (!roomId || !sessionId) return;
    if (roomManager.gameConfirmExit(roomId, sessionId)) {
      broadcastGameStateToRoom(roomId);
    }
  });

  socket.on('game:drink_magic_well', (payload) => {
    if (!checkRateLimit()) return;
    const roomId = sanitizeRoomCode(payload?.roomId);
    const sessionId = sanitizeSessionId(payload?.sessionId);
    if (!roomId || !sessionId) return;
    const dims = roomManager.getGridDimensions(roomId);
    if (!dims || !isValidCoordPayload(payload?.coord, dims.rows, dims.cols)) return;
    if (roomManager.gameDrinkMagicWell(roomId, sessionId, payload.coord)) {
      broadcastGameStateToRoom(roomId);
    }
  });

  socket.on('game:continue_endless', (payload) => {
    if (!checkRateLimit()) return;
    const roomId = sanitizeRoomCode(payload?.roomId);
    const sessionId = sanitizeSessionId(payload?.sessionId);
    if (!roomId || !sessionId) return;
    if (roomManager.gameContinueEndless(roomId, sessionId)) {
      broadcastGameStateToRoom(roomId);
    }
  });

  socket.on('game:return_to_lobby', (payload, ack) => {
    if (!checkRateLimit(ack)) return;
    const roomId = sanitizeRoomCode(payload?.roomId);
    const sessionId = sanitizeSessionId(payload?.sessionId);
    if (!roomId || !sessionId) {
      ack?.({ ok: false, error: 'Datos inválidos.' });
      return;
    }
    const result = roomManager.returnToLobby(roomId, sessionId);
    if (!result.ok) {
      ack?.(result);
      return;
    }
    io.to(roomId).emit('room:state', result.data);
    broadcastRoomListToAll();
    ack?.(result);
  });

  socket.on('room:leave', (payload, ack) => {
    if (!checkRateLimit(ack)) return;
    const roomId = sanitizeRoomCode(payload?.roomId);
    const sessionId = sanitizeSessionId(payload?.sessionId);
    if (!roomId || !sessionId) {
      ack?.({ ok: true, data: undefined });
      return;
    }
    const result = roomManager.leaveRoom(roomId, sessionId);
    void socket.leave(roomId);
    if (result.ok && result.data.room) {
      io.to(roomId).emit('room:state', result.data.room);
      if (result.data.room.status === 'IN_GAME') {
        broadcastGameStateToRoom(roomId);
      }
    }
    broadcastRoomListToAll();
    ack?.({ ok: true, data: undefined });
  });

  socket.on('room:close', (payload, ack) => {
    if (!checkRateLimit(ack)) return;
    const roomId = sanitizeRoomCode(payload?.roomId);
    const sessionId = sanitizeSessionId(payload?.sessionId);
    if (!roomId || !sessionId) {
      ack?.({ ok: false, error: 'Datos inválidos.' });
      return;
    }
    const result = roomManager.closeRoom(roomId, sessionId);
    if (!result.ok) {
      ack?.(result);
      return;
    }
    const { kickedSocketIds } = result.data;
    void socket.leave(roomId);
    for (const kickedId of kickedSocketIds) {
      const target = io.sockets.sockets.get(kickedId);
      if (target) {
        void target.leave(roomId);
        target.emit('room:closed', {
          roomId,
          reason: 'El host cerró la sala',
        });
      }
    }
    broadcastRoomListToAll();
    ack?.({ ok: true, data: undefined });
  });

  socket.on('disconnect', () => {
    socketSessions.delete(socket.id);
    rateLimiter.remove(socket.id);
    gameSyncLimiter.remove(socket.id);
    const updated = roomManager.handleDisconnect(socket.id);
    if (updated) {
      io.to(updated.roomId).emit('room:state', updated.room);
      broadcastRoomListToAll();
    }
  });
});

httpServer.listen(SERVER_PORT, SERVER_HOST, () => {
  const lanIps = getLanIpv4Addresses();
  console.log(`\n🏰 Dungeon Sweeper Server (Hito 7A · ${NODE_ENV}) escuchando:`);
  console.log(`   • Local:   http://localhost:${SERVER_PORT}`);
  for (const ip of lanIps) {
    console.log(`   • LAN:     http://${ip}:${SERVER_PORT}`);
  }
  console.log(`   • CORS:    ${Array.isArray(CORS_ORIGIN) ? CORS_ORIGIN.join(', ') : CORS_ORIGIN}`);
  console.log(
    `   • Límites: MAX_ROOMS=${MAX_ROOMS} · RateLimit=${SOCKET_MAX_EVENTS_PER_SEC}/s · TTL=${EMPTY_ROOM_TTL_MS / 1000}s · Reconnect=${PLAYER_RECONNECT_TIMEOUT_MS / 1000}s\n`,
  );
});
