import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  MAX_CLIENT_LOG_ENTRIES,
  MONSTER_CATALOG,
  applyStateDelta,
  coopActivateAbility,
  coopBuyShopOffer,
  coopMovePlayer,
  coopSellInventoryItem,
  createCoopFloor,
  createMonsterInstance,
} from '../src/engine/index';
import type { Tile } from '../src/engine/index';
import {
  EMPTY_ROOM_TTL_MS,
  PLAYER_RECONNECT_TIMEOUT_MS,
  ROOM_CODE_LENGTH,
} from '../src/net/protocol';
import { RoomManager } from './roomManager';
import {
  SocketCooldownLimiter,
  SocketRateLimiter,
  computeGameStateDelta,
  parseCorsOrigin,
  sanitizeDisplayText,
  sanitizeGridForClient,
  sanitizeStateForPlayer,
  sanitizeTileForClient,
} from './security';

describe('RoomManager — Hito 6A (LAN Rooms, Lobby, Reconnection & Memory Cleanup)', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('supports 1–4 players, job/ready sync, host start only when all connected are Ready, and STARTING_ITEMS without heal', () => {
    const manager = new RoomManager();
    const created = manager.createRoom('host-sess', 'sock-1', 'Arion', 'Caverna LAN');
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const roomId = created.data.room.id;
    expect(created.data.room.maxPlayers).toBe(4);
    expect(created.data.room.players[0].isHost).toBe(true);

    // Join 3 more players (total 4)
    expect(manager.joinRoom(roomId, 'p2', 'sock-2', 'Lyra').ok).toBe(true);
    expect(manager.joinRoom(roomId, 'p3', 'sock-3', 'Kael').ok).toBe(true);
    expect(manager.joinRoom(roomId, 'p4', 'sock-4', 'Nyx').ok).toBe(true);

    // 5th player rejected (4/4 cap)
    const fifth = manager.joinRoom(roomId, 'p5', 'sock-5', 'Extra');
    expect(fifth.ok).toBe(false);

    // Change jobs & verify start is blocked until ALL connected players are Ready
    expect(manager.setPlayerJob(roomId, 'p2', 'MAGE').ok).toBe(true);
    expect(manager.setPlayerReady(roomId, 'host-sess', true).ok).toBe(true);
    expect(manager.startMatch(roomId, 'host-sess').ok).toBe(false);

    // Non-host cannot start
    expect(manager.setPlayerReady(roomId, 'p2', true).ok).toBe(true);
    expect(manager.setPlayerReady(roomId, 'p3', true).ok).toBe(true);
    expect(manager.setPlayerReady(roomId, 'p4', true).ok).toBe(true);
    expect(manager.startMatch(roomId, 'p2').ok).toBe(false);

    // Host starts once all are Ready -> status transitions to STARTING_ITEMS with 3 non-heal supplies each
    const started = manager.startMatch(roomId, 'host-sess');
    expect(started.ok).toBe(true);
    if (!started.ok) return;
    expect(started.data.status).toBe('STARTING_ITEMS');

    for (const p of started.data.players) {
      expect(p.startingSupplyChoices.length).toBe(3);
      expect(p.startingSupplyChoices.some((c) => c.id === 'heal_2_hp')).toBe(false);
    }

    // Player selects one of their 3 starting supplies
    const firstChoice = started.data.players[0].startingSupplyChoices[0].id;
    const picked = manager.selectStartingSupply(roomId, 'host-sess', firstChoice);
    expect(picked.ok).toBe(true);
    if (picked.ok) {
      expect(picked.data.players[0].selectedStartingSupplyId).toBe(firstChoice);
    }

    manager.disposeAll();
  });

  it('reports an abandoned multiplayer run once when the host returns to the lobby and closes the room', () => {
    const onRunFinished = vi.fn();
    const manager = new RoomManager({ hooks: { onRunFinished } });
    const created = manager.createRoom('telemetry-host', 'telemetry-socket', 'Arion', 'Telemetry');
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const roomId = created.data.room.id;
    expect(manager.setPlayerReady(roomId, 'telemetry-host', true).ok).toBe(true);
    const started = manager.startMatch(roomId, 'telemetry-host');
    expect(started.ok).toBe(true);
    if (!started.ok) return;

    const supplyId = started.data.players[0].startingSupplyChoices[0].id;
    expect(manager.selectStartingSupply(roomId, 'telemetry-host', supplyId).ok).toBe(true);
    expect(manager.returnToLobby(roomId, 'telemetry-host').ok).toBe(true);
    expect(manager.closeRoom(roomId, 'telemetry-host').ok).toBe(true);

    expect(onRunFinished).toHaveBeenCalledTimes(1);
    expect(onRunFinished).toHaveBeenCalledWith(
      expect.objectContaining({
        appVersion: '0.14.16',
        mode: 'MP',
        expedition_length: 'MEDIUM',
        player_count: 1,
        classes: ['WARRIOR'],
        players: [{ nick: 'Arion', job: 'WARRIOR' }],
        floor_reached: 1,
        level_reached: 1,
        outcome: 'ABANDONED',
        death_cause: null,
        device: 'server',
      }),
    );
    manager.disposeAll();
  });

  it('retains Host & player seats on refresh/disconnect, reconnects by sessionId, and cleans up empty rooms after 45s TTL', () => {
    vi.useFakeTimers();
    const expiredIds: string[] = [];
    const manager = new RoomManager({
      emptyRoomTtlMs: EMPTY_ROOM_TTL_MS,
      hooks: { onRoomExpired: (id) => expiredIds.push(id) },
    });

    const created = manager.createRoom('host-1', 'sock-h1', 'HostHero', 'Sala Reconexión');
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const roomId = created.data.room.id;

    expect(manager.joinRoom(roomId, 'guest-1', 'sock-g1', 'GuestHero').ok).toBe(true);
    expect(manager.setPlayerJob(roomId, 'host-1', 'CLERIC').ok).toBe(true);

    // Host refreshes (transient disconnect): Host seat & job preserved
    const afterHostDc = manager.handleDisconnect('sock-h1');
    expect(afterHostDc?.room.players[0].connected).toBe(false);
    expect(afterHostDc?.room.players[0].isHost).toBe(true);
    expect(afterHostDc?.room.players[0].job).toBe('CLERIC');

    // Guest also disconnects -> 0 active connections -> 45s grace TTL starts
    manager.handleDisconnect('sock-g1');
    expect(manager.getRoomCount()).toBe(1);

    // After 20s, Host reconnects -> TTL cancelled & room stays alive!
    vi.advanceTimersByTime(20_000);
    const reconn = manager.reconnectSession('host-1', 'sock-h2', roomId);
    expect(reconn.room).not.toBeNull();
    expect(reconn.room?.players[0].connected).toBe(true);
    expect(reconn.room?.players[0].isHost).toBe(true);

    vi.advanceTimersByTime(30_000);
    expect(manager.getRoomCount()).toBe(1);
    expect(expiredIds).toEqual([]);

    // Now Host disconnects again with 0 active connections -> expires after 45s exact!
    manager.handleDisconnect('sock-h2');
    vi.advanceTimersByTime(EMPTY_ROOM_TTL_MS + 10);
    expect(manager.getRoomCount()).toBe(0);
    expect(expiredIds).toEqual([roomId]);

    manager.disposeAll();
  });

  it('destroys room immediately when Host closes it (returning kicked sockets) or when last player leaves voluntarily', () => {
    const manager = new RoomManager();
    const c1 = manager.createRoom('h1', 'sh1', 'Host1');
    if (!c1.ok) return;
    const r1 = c1.data.room.id;
    manager.joinRoom(r1, 'g1', 'sg1', 'Guest1');
    manager.joinRoom(r1, 'g2', 'sg2', 'Guest2');

    // Host closes room -> immediate memory deletion + kicked non-host socket IDs
    const closed = manager.closeRoom(r1, 'h1');
    expect(closed.ok).toBe(true);
    if (closed.ok) {
      expect(closed.data.kickedSocketIds).toEqual(['sg1', 'sg2']);
    }
    expect(manager.getRoomCount()).toBe(0);

    // Voluntary leave by sole player deletes room immediately (no 45s wait)
    const c2 = manager.createRoom('solo', 'ssolo', 'Solo');
    if (!c2.ok) return;
    const r2 = c2.data.room.id;
    const left = manager.leaveRoom(r2, 'solo');
    expect(left.ok).toBe(true);
    if (left.ok) {
      expect(left.data.roomDeleted).toBe(true);
    }
    expect(manager.getRoomCount()).toBe(0);
  });

  it('Hito 6B: launches IN_GAME coop floor after all STARTING_ITEMS picks, runs authoritative actions, and restores full projected GameState on F5 reconnect', () => {
    const manager = new RoomManager();
    const created = manager.createRoom('host-a', 'sock-ha', 'Arion', 'Coop Run');
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const roomId = created.data.room.id;

    expect(manager.joinRoom(roomId, 'guest-b', 'sock-gb', 'Lyra').ok).toBe(true);
    expect(manager.setPlayerJob(roomId, 'guest-b', 'CLERIC').ok).toBe(true);
    expect(manager.setPlayerReady(roomId, 'host-a', true).ok).toBe(true);
    expect(manager.setPlayerReady(roomId, 'guest-b', true).ok).toBe(true);

    const started = manager.startMatch(roomId, 'host-a');
    expect(started.ok).toBe(true);
    if (!started.ok) return;
    expect(started.data.status).toBe('STARTING_ITEMS');

    // First player picks starting supply -> still STARTING_ITEMS
    const p1Supply = started.data.players[0].startingSupplyChoices[0].id;
    const p2Supply = started.data.players[1].startingSupplyChoices[0].id;
    const afterP1 = manager.selectStartingSupply(roomId, 'host-a', p1Supply);
    expect(afterP1.ok).toBe(true);
    if (afterP1.ok) {
      expect(afterP1.data.status).toBe('STARTING_ITEMS');
    }

    // Second player picks -> transitions automatically to IN_GAME with projected states!
    const afterP2 = manager.selectStartingSupply(roomId, 'guest-b', p2Supply);
    expect(afterP2.ok).toBe(true);
    if (afterP2.ok) {
      expect(afterP2.data.status).toBe('IN_GAME');
    }

    const hostState = manager.getProjectedGameState(roomId, 'host-a');
    const guestState = manager.getProjectedGameState(roomId, 'guest-b');
    expect(hostState).not.toBeNull();
    expect(guestState).not.toBeNull();
    expect(hostState?.hero.id).toBe('host-a');
    expect(guestState?.hero.id).toBe('guest-b');
    expect(hostState?.party.length).toBe(2);

    // Authoritative turn action updates server state
    expect(manager.gameTurn(roomId, 'guest-b', 'LEFT')).toBe(true);

    // Simulate F5 refresh by guest mid-match!
    manager.handleDisconnect('sock-gb');
    const reconn = manager.reconnectSession('guest-b', 'sock-gb-2', roomId);
    expect(reconn.room?.status).toBe('IN_GAME');
    const restoredGuestState = manager.getProjectedGameState(roomId, 'guest-b');
    expect(restoredGuestState?.hero.id).toBe('guest-b');
    expect(restoredGuestState?.hero.facing).toBe('LEFT');
    expect(restoredGuestState?.party.length).toBe(2);

    manager.disposeAll();
  });

  it('Hito 6.1: 60s player disconnect grace countdown, reconnect before 60s, expulsion + Host transfer at 60s, and immediate voluntary abandon', () => {
    vi.useFakeTimers();
    const timedOutEvents: string[] = [];
    const manager = new RoomManager({
      playerReconnectTimeoutMs: PLAYER_RECONNECT_TIMEOUT_MS,
      hooks: {
        onPlayerTimedOut: ({ sessionId }) => timedOutEvents.push(sessionId),
      },
    });

    const created = manager.createRoom('host-1', 'sh1', 'Arion', 'Sala 6.1');
    if (!created.ok) return;
    const roomId = created.data.room.id;

    manager.joinRoom(roomId, 'guest-2', 'sg2', 'Lyra');
    manager.setPlayerReady(roomId, 'host-1', true);
    manager.setPlayerReady(roomId, 'guest-2', true);
    const started = manager.startMatch(roomId, 'host-1');
    if (!started.ok) return;

    manager.selectStartingSupply(roomId, 'host-1', started.data.players[0].startingSupplyChoices[0].id);
    manager.selectStartingSupply(roomId, 'guest-2', started.data.players[1].startingSupplyChoices[0].id);

    // 1. Guest disconnects -> 60s countdown starts, room visible as canReconnect in listRooms
    const dcGuest = manager.handleDisconnect('sg2');
    expect(dcGuest?.room.players[1].connected).toBe(false);
    expect(dcGuest?.room.players[1].reconnectExpiresAt).not.toBeNull();

    const guestRoomList = manager.listRooms('guest-2');
    expect(guestRoomList[0].canReconnect).toBe(true);
    expect(guestRoomList[0].reconnectExpiresAt).not.toBeNull();

    // Reconnect before 60s (at 30s) -> timer cancelled & seat restored!
    vi.advanceTimersByTime(30_000);
    const reconn = manager.joinRoom(roomId, 'guest-2', 'sg2-re', 'Lyra');
    expect(reconn.ok).toBe(true);
    if (reconn.ok) {
      expect(reconn.data.room.players[1].connected).toBe(true);
      expect(reconn.data.room.players[1].reconnectExpiresAt).toBeNull();
    }
    vi.advanceTimersByTime(40_000);
    expect(timedOutEvents).toEqual([]);

    // 2. Host disconnects and does NOT return within 60s -> expelled + Host transferred to guest-2!
    manager.handleDisconnect('sh1');
    vi.advanceTimersByTime(PLAYER_RECONNECT_TIMEOUT_MS + 10);
    expect(timedOutEvents).toEqual(['host-1']);

    const roomAfterTimeout = manager.getRoom(roomId);
    expect(roomAfterTimeout?.players.length).toBe(1);
    expect(roomAfterTimeout?.hostSessionId).toBe('guest-2');
    expect(roomAfterTimeout?.players[0].isHost).toBe(true);
    const stateAfterTimeout = manager.getProjectedGameState(roomId, 'guest-2');
    expect(stateAfterTimeout?.party.length).toBe(1);

    // 3. Voluntary abandon ("Abandonar Partida") by last player deletes room immediately
    const left = manager.leaveRoom(roomId, 'guest-2');
    expect(left.ok).toBe(true);
    if (left.ok) {
      expect(left.data.roomDeleted).toBe(true);
    }
    expect(manager.getRoomCount()).toBe(0);

    manager.disposeAll();
  });

  it('Hito 7A: Anti-MapHack sanitization hides secret tiles & shadow monster stats while preserving Perception, Radar & Runa de Exploración', () => {
    const coop = createCoopFloor(
      2,
      [
        { id: 'p1', name: 'Arion', job: 'ROGUE' },
        { id: 'p2', name: 'Lyra', job: 'MAGE' },
      ],
      7071,
    );

    const p1Pos = coop.party[0].position;
    // Place 4 controlled test tiles around the board:
    // (a) unrevealed hidden TRAP
    const hiddenTrap = coop.grid
      .flat()
      .find(
        (t) =>
          t.visibility === 'hidden' &&
          t.category === 'DANGER' &&
          t.dangerSubtype === 'TRAP',
      );
    // (b) radar-scanned hidden TRAP (via Runa / Radar Scroll)
    const scannedTrapCoord = { row: p1Pos.row, col: p1Pos.col + 1 };
    const scannedTile = coop.grid[scannedTrapCoord.row][scannedTrapCoord.col];
    scannedTile.category = 'DANGER';
    scannedTile.dangerSubtype = 'TRAP';
    scannedTile.visibility = 'hidden';
    scannedTile.radarScanned = true;
    scannedTile.sealed = true;

    // (c) revealed Shadow Monster (must NOT leak real power/stealth/traits!)
    const shadowCoord = { row: p1Pos.row + 1, col: p1Pos.col };
    const brutalMonster = MONSTER_CATALOG.find((m) => m.power >= 4)!;
    const shadowTile = coop.grid[shadowCoord.row][shadowCoord.col];
    shadowTile.category = 'DANGER';
    shadowTile.dangerSubtype = 'MONSTER';
    shadowTile.visibility = 'revealed';
    shadowTile.monster = {
      ...createMonsterInstance(brutalMonster, ['BRUTAL']),
      revealLevel: 'shadow',
    };

    // (d) fully revealed monster (must keep real power/name/traits)
    const fullCoord = { row: p1Pos.row - 1, col: p1Pos.col };
    const fullTile = coop.grid[fullCoord.row][fullCoord.col];
    fullTile.category = 'DANGER';
    fullTile.dangerSubtype = 'MONSTER';
    fullTile.visibility = 'revealed';
    fullTile.monster = {
      ...createMonsterInstance(brutalMonster, ['BRUTAL']),
      revealLevel: 'full',
    };

    const sanitized = sanitizeStateForPlayer(coop, 'p1');

    // 1. Unrevealed hidden EXIT coordinate is hidden as (-1, -1)
    expect(sanitized.exitCoord).toEqual({ row: -1, col: -1 });

    // 2. Unrevealed hidden TRAP is completely stripped to EMPTY with zero signals
    if (hiddenTrap) {
      const sHiddenTrap = sanitized.grid[hiddenTrap.row][hiddenTrap.col];
      expect(sHiddenTrap.category).toBe('EMPTY');
      expect(sHiddenTrap.dangerSubtype).toBeUndefined();
      expect(sHiddenTrap.monster).toBeUndefined();
      expect(sHiddenTrap.powerup).toBeUndefined();
      expect(sHiddenTrap.signals.total).toBe(0);
    }

    // 3. Runa / Radar scanned hidden TRAP preserves TRAP badge & sealed state
    const sScanned = sanitized.grid[scannedTrapCoord.row][scannedTrapCoord.col];
    expect(sScanned.visibility).toBe('hidden');
    expect(sScanned.radarScanned).toBe(true);
    expect(sScanned.sealed).toBe(true);
    expect(sScanned.category).toBe('DANGER');
    expect(sScanned.dangerSubtype).toBe('TRAP');

    // 4. Shadow Monster keeps revealLevel:'shadow' without leaking power/stealth/abilities
    const sShadow = sanitized.grid[shadowCoord.row][shadowCoord.col];
    expect(sShadow.visibility).toBe('revealed');
    expect(sShadow.monster?.revealLevel).toBe('shadow');
    expect(sShadow.monster?.power).toBe(0);
    expect(sShadow.monster?.stealth).toBe(0);
    expect(sShadow.monster?.abilities).toEqual([]);

    // 5. Fully detected monster keeps full real stats & abilities
    const sFull = sanitized.grid[fullCoord.row][fullCoord.col];
    expect(sFull.monster?.revealLevel).toBe('full');
    expect(sFull.monster?.power).toBe(brutalMonster.power);
    expect(sFull.monster?.name).toBe(brutalMonster.name);
    expect(sFull.monster?.abilities.length).toBeGreaterThan(0);
  });

  it('Hito 7A: Private 5-char rooms, HTML/length sanitization, MAX_ROOMS cap, CORS parser & per-socket rate limiter', () => {
    const manager = new RoomManager({ maxRooms: 2 });

    // 1. Private room with dirty HTML name -> sanitized to <=20 chars, 5-char code, hidden from public list
    const priv = manager.createRoom(
      'host-p',
      'sp1',
      '<b>Arion</b>\u0007SuperLongHeroName',
      '<script>x</script>Cueva Secreta 1234567890',
      true,
    );
    expect(priv.ok).toBe(true);
    if (!priv.ok) return;
    const privRoom = priv.data.room;
    expect(privRoom.isPrivate).toBe(true);
    expect(privRoom.id.length).toBe(ROOM_CODE_LENGTH);
    expect(privRoom.players[0].name).not.toContain('<');
    expect(privRoom.players[0].name.length).toBeLessThanOrEqual(20);
    expect(privRoom.name).not.toContain('<');
    expect(privRoom.name.length).toBeLessThanOrEqual(20);

    // Hidden from public room listing for strangers
    expect(manager.listRooms('stranger-sess').some((r) => r.id === privRoom.id)).toBe(false);
    // Visible to seat holder for reconnect
    expect(manager.listRooms('host-p').some((r) => r.id === privRoom.id)).toBe(true);

    // Friend joins private room using lowercase 5-char code!
    const joined = manager.joinRoom(privRoom.id.toLowerCase(), 'friend-1', 'sf1', 'Lyra');
    expect(joined.ok).toBe(true);
    if (joined.ok) {
      expect(joined.data.room.players.length).toBe(2);
    }

    // 2. MAX_ROOMS cap enforced cleanly (maxRooms: 2)
    expect(manager.createRoom('h2', 's2', 'PublicHost', 'Publica', false).ok).toBe(true);
    const overCap = manager.createRoom('h3', 's3', 'Overflow', 'Extra', false);
    expect(overCap.ok).toBe(false);

    // 3. Security helpers: sanitizers, CORS parsing, and per-socket rate limits
    expect(sanitizeDisplayText('<i>Hola</i>\nMundo', 'Fallback', 20)).toBe('HolaMundo');
    expect(parseCorsOrigin('*')).toBe('*');
    expect(parseCorsOrigin('https://app.vercel.app, https://preview.vercel.app/')).toEqual([
      'https://app.vercel.app',
      'https://preview.vercel.app',
    ]);

    const limiter = new SocketRateLimiter(20, 1000);
    for (let i = 0; i < 20; i += 1) {
      expect(limiter.allow('sock-x', 1000 + i)).toBe(true);
    }
    expect(limiter.allow('sock-x', 1500)).toBe(false);
    expect(limiter.allow('sock-x', 2050)).toBe(true);

    const syncLimiter = new SocketCooldownLimiter(2000);
    expect(syncLimiter.allow('sock-sync', 1000)).toBe(true);
    expect(syncLimiter.allow('sock-sync', 2999)).toBe(false);
    expect(syncLimiter.allow('sock-sync', 3000)).toBe(true);
    expect(syncLimiter.allow('other-sock', 1000)).toBe(true);
    syncLimiter.remove('sock-sync');
    expect(syncLimiter.allow('sock-sync', 3001)).toBe(true);

    manager.disposeAll();
  });

  it('Hito 8D: tracks per-player moveSeq and acknowledges rejected collision moves in 1 RTT via lastProcessedMoveSeq', () => {
    const manager = new RoomManager();
    const created = manager.createRoom('host-seq', 's1', 'Arion', 'Sala Ping');
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const roomId = created.data.room.id;

    expect(manager.joinRoom(roomId, 'ally-seq', 's2', 'Lyra').ok).toBe(true);
    expect(manager.setPlayerReady(roomId, 'host-seq', true).ok).toBe(true);
    expect(manager.setPlayerReady(roomId, 'ally-seq', true).ok).toBe(true);

    const started = manager.startMatch(roomId, 'host-seq');
    expect(started.ok).toBe(true);
    if (!started.ok) return;

    const p1Choice = started.data.players.find((p) => p.sessionId === 'host-seq')!.startingSupplyChoices[0].id;
    const p2Choice = started.data.players.find((p) => p.sessionId === 'ally-seq')!.startingSupplyChoices[0].id;
    expect(manager.selectStartingSupply(roomId, 'host-seq', p1Choice).ok).toBe(true);
    expect(manager.selectStartingSupply(roomId, 'ally-seq', p2Choice).ok).toBe(true);

    const initialHostState = manager.getSanitizedGameState(roomId, 'host-seq');
    const initialAllyState = manager.getSanitizedGameState(roomId, 'ally-seq');
    expect(initialHostState?.lastProcessedMoveSeq).toBe(0);
    expect(initialAllyState?.lastProcessedMoveSeq).toBe(0);

    // Try walking host directly into ally's occupied tile (or out of bounds) with moveSeq=1
    const hostPos = initialHostState!.hero.position;
    const allyPos = initialAllyState!.hero.position;
    const dRowToAlly = allyPos.row - hostPos.row;
    const dColToAlly = allyPos.col - hostPos.col;
    const isOrthogonallyAdjacent = Math.abs(dRowToAlly) + Math.abs(dColToAlly) === 1;

    if (isOrthogonallyAdjacent) {
      // Direct collision with ally -> rejected by server, yet ackRejected=true and lastProcessedMoveSeq advances to 1!
      const collisionRes = manager.gameMoveWithSeq(roomId, 'host-seq', dRowToAlly, dColToAlly, 1);
      expect(collisionRes.changed).toBe(false);
      expect(collisionRes.ackRejected).toBe(true);
    } else {
      // Otherwise test an invalid/blocked step or valid step
      const res = manager.gameMoveWithSeq(roomId, 'host-seq', 0, 1, 1);
      expect(res.changed || res.ackRejected).toBe(true);
    }

    const afterHostState = manager.getSanitizedGameState(roomId, 'host-seq');
    const afterAllyState = manager.getSanitizedGameState(roomId, 'ally-seq');
    expect(afterHostState?.lastProcessedMoveSeq).toBe(1);
    // Ally's sequence counter remains completely independent (still 0)
    expect(afterAllyState?.lastProcessedMoveSeq).toBe(0);

    manager.disposeAll();
  });

  it('Hito 9A/9A.1 Anti-MapHack: sanitizes unrevealed Magic Wells, Altars, Hidden Portal, closed Complete Secret Rooms & preserves Shadow Guardian blue aura without leaking stats', () => {
    const rawState = createCoopFloor(
      4,
      [
        { id: 'p1', name: 'Arion', job: 'WARRIOR' },
        { id: 'p2', name: 'Lyra', job: 'MAGE' },
      ],
      9501,
      undefined,
      {
        modifiers: {
          magicWell: true,
          portalSeals: 2,
          guardianSeal: true,
          hiddenPortal: true,
          secretSwitch: true,
          secretRoomType: 'chained',
        },
      },
    );

    // Reveal the hidden EXIT tile artificially to confirm even a revealed hidden EXIT is masked as EMPTY!
    rawState.grid[rawState.exitCoord.row][rawState.exitCoord.col].visibility = 'revealed';

    // Put a Zone-0 Seal Guardian in Shadow state to verify blue aura is visible while true stats stay stripped!
    const guardianTile = rawState.grid
      .flat()
      .find((t) => t.category === 'DANGER' && t.monster?.isGuardian);
    if (guardianTile && guardianTile.monster) {
      guardianTile.visibility = 'revealed';
      guardianTile.monster.revealLevel = 'shadow';
    }

    const sanitized = sanitizeStateForPlayer(rawState, 'p1');
    expect(sanitized.exitCoord).toEqual({ row: -1, col: -1 });
    expect(sanitized.grid[rawState.exitCoord.row][rawState.exitCoord.col].category).toBe('EMPTY');

    if (guardianTile) {
      const sanGuardian = sanitized.grid[guardianTile.row][guardianTile.col].monster;
      expect(sanGuardian?.revealLevel).toBe('shadow');
      expect(sanGuardian?.isGuardian).toBe(true);
      expect(sanGuardian?.power).toBe(0); // Real power stripped!
      expect(sanGuardian?.abilities).toEqual([]); // Real traits stripped!
    }

    // No VOID tile may leak `secretAnnex` metadata over WebSocket
    for (const row of sanitized.grid) {
      for (const tile of row) {
        expect(tile.secretAnnex).toBeUndefined();
        if (tile.visibility === 'hidden' && tile.category !== 'VOID') {
          expect(tile.magicWell).toBeUndefined();
          expect(tile.specialFeature).toBeUndefined();
          expect(tile.portalHidden).toBeUndefined();
        }
      }
    }
  });

  it('Delta Updates + Structural Sharing: movement sends tiny state_delta (0 tilesDelta), preserves exact grid/row/tile/ally references, enforces Anti-MapHack in tilesDelta, and caps client logs at 150', () => {
    const manager = new RoomManager();
    const created = manager.createRoom('p1', 's1', 'Arion', 'Sala Delta');
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const roomId = created.data.room.id;

    manager.joinRoom(roomId, 'p2', 's2', 'Lyra');
    manager.joinRoom(roomId, 'p3', 's3', 'Kael');
    manager.joinRoom(roomId, 'p4', 's4', 'Nyx');
    manager.setPlayerReady(roomId, 'p1', true);
    manager.setPlayerReady(roomId, 'p2', true);
    manager.setPlayerReady(roomId, 'p3', true);
    manager.setPlayerReady(roomId, 'p4', true);

    const started = manager.startMatch(roomId, 'p1');
    expect(started.ok).toBe(true);
    if (!started.ok) return;

    for (const p of started.data.players) {
      expect(manager.selectStartingSupply(roomId, p.sessionId, p.startingSupplyChoices[0].id).ok).toBe(true);
    }

    // 1. Match start produces a FULL snapshot plan (version = 1)
    const launchPlan = manager.consumeRoomBroadcast(roomId);
    expect(launchPlan.kind).toBe('snapshot');

    let clientP1 = manager.getSanitizedGameState(roomId, 'p1')!;
    let clientP2 = manager.getSanitizedGameState(roomId, 'p2')!;
    expect(clientP1.stateVersion).toBe(1);
    const fullSnapshotBytes = Buffer.byteLength(JSON.stringify(clientP1), 'utf8');

    // 2. Find an adjacent already-revealed empty unoccupied tile next to p1 for a pure walk step
    const p1Pos = clientP1.hero.position;
    const dirs: Array<[number, number]> = [
      [0, 1],
      [0, -1],
      [1, 0],
      [-1, 0],
    ];
    let walkDir: [number, number] | null = null;
    for (const [dr, dc] of dirs) {
      const nr = p1Pos.row + dr;
      const nc = p1Pos.col + dc;
      const t = clientP1.grid[nr]?.[nc];
      const occupied = clientP1.party.some(
        (m) => !m.isGhost && m.position.row === nr && m.position.col === nc,
      );
      if (t && t.visibility === 'revealed' && t.category === 'EMPTY' && !occupied) {
        walkDir = [dr, dc];
        break;
      }
    }

    // Perform either a revealed-floor walk or a turn action to verify 0-tile delta & structural sharing
    if (walkDir) {
      const mv = manager.gameMoveWithSeq(roomId, 'p1', walkDir[0], walkDir[1], 1);
      expect(mv.changed).toBe(true);
    } else {
      expect(manager.gameTurn(roomId, 'p1', 'LEFT')).toBe(true);
    }

    const stepPlan = manager.consumeRoomBroadcast(roomId);
    expect(stepPlan.kind).toBe('delta');
    if (stepPlan.kind !== 'delta') return;

    const p1Delta = manager.stampDeltaForPlayer(roomId, 'p1', stepPlan.delta);
    const p2Delta = manager.stampDeltaForPlayer(roomId, 'p2', stepPlan.delta);
    const deltaBytes = Buffer.byteLength(JSON.stringify(p1Delta), 'utf8');

    expect(p1Delta.version).toBe(2);
    expect(p1Delta.playersDelta.length).toBe(1);
    expect(p1Delta.playersDelta[0].id).toBe('p1');
    // Delta must be dramatically smaller than full snapshot (>15x reduction!)
    expect(deltaBytes).toBeLessThan(fullSnapshotBytes / 15);

    // 3. Apply delta on both clients and verify EXACT Structural Sharing references!
    const prevGridP1 = clientP1.grid;
    const prevAlly2Ref = clientP1.party.find((m) => m.id === 'p2');
    const prevAlly3Ref = clientP1.party.find((m) => m.id === 'p3');
    const prevLogsP1 = clientP1.logs;

    clientP1 = applyStateDelta(clientP1, p1Delta, 'p1');
    clientP2 = applyStateDelta(clientP2, p2Delta, 'p2');

    if (p1Delta.tilesDelta.length === 0) {
      // Exact same grid reference -> 0 React.memo tile re-renders!
      expect(clientP1.grid).toBe(prevGridP1);
    }
    // Untouched teammates keep exact same HeroState object references!
    expect(clientP1.party.find((m) => m.id === 'p2')).toBe(prevAlly2Ref);
    expect(clientP1.party.find((m) => m.id === 'p3')).toBe(prevAlly3Ref);
    if (p1Delta.logsDelta.length === 0) {
      expect(clientP1.logs).toBe(prevLogsP1);
    }
    expect(clientP1.stateVersion).toBe(2);
    expect(clientP2.party.find((m) => m.id === 'p1')?.position).toEqual(clientP1.hero.position);

    // 4. Test partial tile delta (e.g. Runa de Exploración / single-tile change) preserves EVERY untouched row & tile reference AND sanitizes Anti-MapHack!
    const rawFloor = createCoopFloor(
      4,
      [
        { id: 'p1', name: 'Arion', job: 'MAGE' },
        { id: 'p2', name: 'Lyra', job: 'CLERIC' },
      ],
      9921,
      undefined,
      {
        modifiers: {
          magicWell: true,
          secretSwitch: true,
          portalSeals: 1,
        },
      },
    );
    const sanGridCache = sanitizeGridForClient(rawFloor.grid);
    const clientBase = sanitizeStateForPlayer(rawFloor, 'p1', sanGridCache.map((r) => r.slice()));

    // Mutate ONE hidden tile to radar-scanned TRAP and ONE tile to Shadow Monster (raw has real stats!)
    const nextRaw = {
      ...rawFloor,
      turn: rawFloor.turn + 1,
      grid: rawFloor.grid.map((row) => row.map((t) => ({ ...t, signals: { ...t.signals } }))),
    };
    const hiddenCell = nextRaw.grid
      .flat()
      .find((t) => t.visibility === 'hidden' && t.category === 'DANGER' && t.dangerSubtype === 'TRAP');
    expect(hiddenCell).toBeDefined();
    if (hiddenCell) {
      hiddenCell.radarScanned = true;
      hiddenCell.sealed = true;
    }

    const brutalDef = MONSTER_CATALOG.find((m) => m.power >= 5)!;
    const targetRow = Math.min(nextRaw.grid.length - 1, rawFloor.party[0].position.row + 1);
    const targetCol = rawFloor.party[0].position.col;
    const shadowCell = nextRaw.grid[targetRow][targetCol];
    shadowCell.category = 'DANGER';
    shadowCell.dangerSubtype = 'MONSTER';
    shadowCell.visibility = 'revealed';
    shadowCell.monster = {
      ...createMonsterInstance(brutalDef, ['BRUTAL', 'BLINDING']),
      revealLevel: 'shadow',
    };

    const partialDelta = computeGameStateDelta(rawFloor, nextRaw, sanGridCache, 2);
    expect(partialDelta).not.toBeNull();
    expect(partialDelta!.tilesDelta.length).toBeGreaterThanOrEqual(1);
    expect(partialDelta!.tilesDelta.length).toBeLessThanOrEqual(2);

    // Anti-MapHack check on tilesDelta: Shadow Monster MUST have power=0, abilities=[]!
    const shadowDeltaEntry = partialDelta!.tilesDelta.find(
      (e) => e.y === targetRow && e.x === targetCol,
    );
    expect(shadowDeltaEntry).toBeDefined();
    expect(shadowDeltaEntry!.tile.monster?.revealLevel).toBe('shadow');
    expect(shadowDeltaEntry!.tile.monster?.power).toBe(0);
    expect(shadowDeltaEntry!.tile.monster?.abilities).toEqual([]);

    // Structural Sharing check on applyStateDelta: ONLY touched row(s) cloned, all other rows & tiles strictly `===`!
    const mergedClient = applyStateDelta(clientBase, partialDelta!, 'p1');
    const touchedRows = new Set(partialDelta!.tilesDelta.map((e) => e.y));
    const touchedKeys = new Set(partialDelta!.tilesDelta.map((e) => `${e.y}-${e.x}`));

    expect(mergedClient.grid).not.toBe(clientBase.grid);
    for (let r = 0; r < mergedClient.grid.length; r += 1) {
      if (!touchedRows.has(r)) {
        expect(mergedClient.grid[r]).toBe(clientBase.grid[r]);
      } else {
        expect(mergedClient.grid[r]).not.toBe(clientBase.grid[r]);
        for (let c = 0; c < mergedClient.grid[r].length; c += 1) {
          if (!touchedKeys.has(`${r}-${c}`)) {
            expect(mergedClient.grid[r][c]).toBe(clientBase.grid[r][c]);
          }
        }
      }
    }

    // 5. Log cap check: appending 200 entries caps client logs cleanly at MAX_CLIENT_LOG_ENTRIES (150)
    const manyLogs = Array.from({ length: 200 }, (_, i) => ({
      id: 1000 + i,
      floor: 4,
      turn: i,
      step: i,
      category: 'loot' as const,
      message: `Entry ${i}`,
    }));
    const withManyLogs = applyStateDelta(
      mergedClient,
      {
        version: 3,
        floor: 4,
        tilesDelta: [],
        playersDelta: [],
        logsDelta: manyLogs,
        metaDelta: { events: [] },
      },
      'p1',
    );
    expect(withManyLogs.logs.length).toBe(MAX_CLIENT_LOG_ENTRIES);
    expect(withManyLogs.logs[withManyLogs.logs.length - 1].id).toBe(1199);

    // 6. Floor change returns `null` from computeGameStateDelta (forces full `game:state` snapshot)
    const nextFloorState = { ...nextRaw, floor: nextRaw.floor + 1 };
    expect(computeGameStateDelta(nextRaw, nextFloorState, sanGridCache, 3)).toBeNull();

    // 7. Party wipe (`playing -> lost`) returns `null` (forces full post-mortem snapshot)
    const lostState = { ...nextRaw, status: 'lost' as const };
    expect(computeGameStateDelta(nextRaw, lostState, sanGridCache, 3)).toBeNull();

    manager.disposeAll();
  });

  it('Hito 9B: Host-only expeditionLength sync in Lobby + Anti-MapHack & state_delta for Milestone Bosses and Ritual Altars', () => {
    const manager = new RoomManager();
    const created = manager.createRoom('host-1', 'sock-h', 'HostHero', 'Boss Squad');
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const roomId = created.data.room.id;
    expect(created.data.room.expeditionLength).toBe('MEDIUM');

    const joined = manager.joinRoom(roomId, 'guest-1', 'sock-g', 'GuestHero');
    expect(joined.ok).toBe(true);

    // Guest CANNOT change expeditionLength
    const guestAttempt = manager.setExpeditionLength(roomId, 'guest-1', 'LONG');
    expect(guestAttempt.ok).toBe(false);

    // Host CAN change expeditionLength to SHORT -> reflected in RoomState & RoomSummary
    const hostChange = manager.setExpeditionLength(roomId, 'host-1', 'SHORT');
    expect(hostChange.ok).toBe(true);
    if (hostChange.ok) {
      expect(hostChange.data.expeditionLength).toBe('SHORT');
    }
    const summary = manager.listRooms('guest-1').find((r) => r.id === roomId);
    expect(summary?.expeditionLength).toBe('SHORT');

    // Start match -> GameState inherits expeditionLength = 'SHORT'
    manager.setPlayerReady(roomId, 'host-1', true);
    manager.setPlayerReady(roomId, 'guest-1', true);
    const started = manager.startMatch(roomId, 'host-1');
    expect(started.ok).toBe(true);
    if (started.ok) {
      const hChoice = started.data.players[0].startingSupplyChoices[0].id;
      const gChoice = started.data.players[1].startingSupplyChoices[0].id;
      manager.selectStartingSupply(roomId, 'host-1', hChoice);
      manager.selectStartingSupply(roomId, 'guest-1', gChoice);
    }
    const initialSnap = manager.getSanitizedGameState(roomId, 'host-1');
    expect(initialSnap?.expeditionLength).toBe('SHORT');
    expect(initialSnap?.infiniteMode).toBe(false);

    // Anti-MapHack & state_delta verification on a Boss Floor (Floor 5):
    // Shadow Boss MUST hide true power/stealth/bossAltarPowerBonus; destroying a Ritual Altar MUST emit a delta updating the Boss!
    const rawBossFloor = createCoopFloor(
      5,
      [
        { id: 'p1', name: 'Hero', job: 'WARRIOR' },
        { id: 'p2', name: 'Ally', job: 'MAGE' },
      ],
      7755,
      undefined,
      undefined,
      'SHORT',
      false,
    );
    const bossObj = rawBossFloor.multiTileBosses!.find((b) => b.kind === 'BOSS')!;
    const bossTile = rawBossFloor.grid[bossObj.flanks[0].row][bossObj.flanks[0].col];
    const altarTile = rawBossFloor.grid
      .flat()
      .find((t) => t.category === 'SPECIAL' && t.specialFeature?.kind === 'ritual_altar')!;

    // Place boss silhouette revealed with Shadow flank and verify sanitizer strips stats while keeping multi-tile metadata
    bossObj.silhouetteRevealed = true;
    bossTile.visibility = 'revealed';
    bossTile.monster!.revealLevel = 'shadow';
    const sanShadow = sanitizeStateForPlayer(rawBossFloor, 'p1');
    const sanShadowBoss = sanShadow.grid[bossTile.row][bossTile.col].monster!;
    expect(sanShadowBoss.revealLevel).toBe('shadow');
    expect(sanShadowBoss.isBoss).toBe(true);
    expect(sanShadowBoss.isMultiTilePart).toBe(true);
    expect(sanShadowBoss.power).toBe(0);
    expect(sanShadowBoss.bossAltarPowerBonus).toBeUndefined();

    // Unrevealed Ritual Altar MUST remain stripped as plain hidden EMPTY tile
    altarTile.visibility = 'hidden';
    const sanHiddenAltar = sanShadow.grid[altarTile.row][altarTile.col];
    expect(sanHiddenAltar.category).toBe('EMPTY');
    expect(sanHiddenAltar.specialFeature).toBeUndefined();

    // Now reveal Boss flank fully and step onto Ritual Altar -> computeGameStateDelta MUST include altar, weakened flank AND updated multiTileBosses core!
    bossTile.monster!.revealLevel = 'full';
    const flankPowerBefore = bossTile.monster!.power;
    const sanGridCache = sanitizeGridForClient(rawBossFloor.grid);
    const clientBase = sanitizeStateForPlayer(rawBossFloor, 'p1', sanGridCache.map((r) => r.slice()));
    const adjCol = altarTile.col > 0 && rawBossFloor.grid[altarTile.row][altarTile.col - 1].category !== 'VOID'
      ? altarTile.col - 1
      : altarTile.col + 1;
    const positioned = {
      ...rawBossFloor,
      party: rawBossFloor.party.map((h) => ({ ...h, position: { row: altarTile.row, col: adjCol } })),
    };
    const afterAltar = coopMovePlayer(positioned, 'p1', 0, altarTile.col - adjCol);
    const delta = computeGameStateDelta(positioned, afterAltar, sanGridCache, 2);
    expect(delta).not.toBeNull();
    expect(delta!.metaDelta.floorMechanics?.ritualAltarsRemaining).toBe(1);

    const bossDelta = delta!.tilesDelta.find((e) => e.y === bossTile.row && e.x === bossTile.col);
    expect(bossDelta).toBeDefined();
    expect(bossDelta!.tile.monster?.power).toBe(flankPowerBefore - 3);

    const merged = applyStateDelta(clientBase, delta!, 'p1');
    expect(merged.grid[bossTile.row][bossTile.col].monster?.power).toBe(flankPowerBefore - 3);
    expect(merged.floorMechanics.ritualAltarsRemaining).toBe(1);

    // Antimagic Shield propagates party shield=1 + ability_used event cleanly via state_delta
    const twoPlayerFloor = createCoopFloor(
      3,
      [
        { id: 'm1', name: 'Mage', job: 'MAGE' },
        { id: 'w1', name: 'Warrior', job: 'WARRIOR' },
      ],
      7766,
    );
    const boosted = {
      ...twoPlayerFloor,
      party: twoPlayerFloor.party.map((h) =>
        h.id === 'm1' ? { ...h, level: 7, mana: 4, maxMana: 4, shield: 0 } : { ...h, shield: 0 },
      ),
    };
    const cache2 = sanitizeGridForClient(boosted.grid);
    const client2 = sanitizeStateForPlayer(boosted, 'w1', cache2.map((r) => r.slice()));
    const afterAntimagic = coopActivateAbility(boosted, 'm1', 'mage_antimagic_shield');
    const shieldDelta = computeGameStateDelta(boosted, afterAntimagic, cache2, 2);
    expect(shieldDelta).not.toBeNull();
    expect(shieldDelta!.playersDelta.length).toBe(2);
    expect(
      shieldDelta!.metaDelta.events.some(
        (e) => e.type === 'ability_used' && e.abilityId === 'mage_antimagic_shield',
      ),
    ).toBe(true);
    const syncedClient2 = applyStateDelta(client2, shieldDelta!, 'w1');
    expect(syncedClient2.hero.shield).toBe(1);
    expect(syncedClient2.party.every((h) => h.shield === 1)).toBe(true);

    const cloakFloor = createCoopFloor(
      4,
      [
        { id: 'r1', name: 'Rogue', job: 'ROGUE' },
        { id: 'p2', name: 'Ally', job: 'WARRIOR' },
      ],
      7767,
    );
    const cloakReady = {
      ...cloakFloor,
      party: cloakFloor.party.map((h) =>
        h.id === 'r1' ? { ...h, level: 7, mana: 4, maxMana: 4 } : h,
      ),
    };
    const cloakCache = sanitizeGridForClient(cloakReady.grid);
    const cloakClient = sanitizeStateForPlayer(
      cloakReady,
      'p2',
      cloakCache.map((r) => r.slice()),
    );
    const cloaked = coopActivateAbility(cloakReady, 'r1', 'rogue_shadow_cloak');
    const cloakDelta = computeGameStateDelta(cloakReady, cloaked, cloakCache, 3);
    expect(cloakDelta?.playersDelta).toContainEqual(
      expect.objectContaining({
        id: 'r1',
        shadowCloakActive: true,
        shadowCloakCharges: 4,
      }),
    );
    const syncedCloakClient = applyStateDelta(cloakClient, cloakDelta!, 'p2');
    expect(syncedCloakClient.party.find((h) => h.id === 'r1')).toMatchObject({
      shadowCloakActive: true,
      shadowCloakCharges: 4,
    });

    manager.disposeAll();
  });

  it('Hito 10A: syncs gold, Runic Equipment tiers, and Shop buy/sell via state_delta', () => {
    const floor = createCoopFloor(
      2,
      [
        { id: 'p1', name: 'Hero', job: 'WARRIOR' },
        { id: 'p2', name: 'Ally', job: 'MAGE' },
      ],
      10200,
    );
    const shopReady = {
      ...floor,
      status: 'floor_cleared' as const,
      party: floor.party.map((h) =>
        h.id === 'p1'
          ? {
              ...h,
              gold: 10,
              inventory: ['power_elixir' as const],
              shopInventory: [
                {
                  offerId: 'mp-o1',
                  kind: 'consumable' as const,
                  itemId: 'runic_sword' as const,
                  price: 20,
                  sold: false,
                },
              ],
            }
          : h,
      ),
    };
    const cache = sanitizeGridForClient(shopReady.grid);
    const client = sanitizeStateForPlayer(
      shopReady,
      'p1',
      cache.map((r) => r.slice()),
    );
    expect(client.hero.gold).toBe(10);

    // Sell power_elixir (price 48 -> +24 gold -> 34 gold), then buy runic_sword (-20 gold -> 14 gold)
    const afterSell = coopSellInventoryItem(shopReady, 'p1', 0);
    const sellDelta = computeGameStateDelta(shopReady, afterSell, cache, 2);
    const clientAfterSell = applyStateDelta(client, sellDelta!, 'p1');
    expect(clientAfterSell.hero.gold).toBe(34);
    expect(clientAfterSell.hero.inventory).toHaveLength(0);

    const afterBuy = coopBuyShopOffer(afterSell, 'p1', 'mp-o1');
    const buyDelta = computeGameStateDelta(afterSell, afterBuy, cache, 3);
    const clientAfterBuy = applyStateDelta(clientAfterSell, buyDelta!, 'p1');
    expect(clientAfterBuy.hero.gold).toBe(14);
    expect(clientAfterBuy.hero.inventory).toContain('runic_sword');
    expect(clientAfterBuy.shopOffers[0].sold).toBe(true);
  });

  it('Hito 10B: strips roomId on hidden tiles, hides unopened SECRET rooms, and propagates room-aura POWER drop via state_delta', () => {
    const raw = createCoopFloor(
      4,
      [
        { id: 'p1', name: 'Mage', job: 'MAGE' },
        { id: 'p2', name: 'Ally', job: 'WARRIOR' },
      ],
      10900,
      undefined,
      { modifiers: { secretSwitch: true, secretRoomType: 'full' } },
    );

    const san = sanitizeStateForPlayer(raw, 'p1');
    // Hidden non-VOID tiles must never leak roomId
    for (const row of san.grid) {
      for (const tile of row) {
        if (tile.visibility === 'hidden') {
          expect(tile.roomId).toBeUndefined();
        }
      }
    }
    // Any unopened SECRET room must be excluded from sanitized rooms array
    const unopenedSecretIds = new Set(
      raw.rooms
        .filter((r) => {
          if (r.role !== 'SECRET') return false;
          for (let rr = r.row; rr < r.row + r.height; rr += 1) {
            for (let cc = r.col; cc < r.col + r.width; cc += 1) {
              if (raw.grid[rr][cc].category !== 'VOID') return false;
            }
          }
          return true;
        })
        .map((r) => r.roomId),
    );
    for (const r of san.rooms) {
      expect(unopenedSecretIds.has(r.roomId)).toBe(false);
    }

    // Verify state_delta propagates live COMMANDER aura drop to sibling monster tile
    // Clear any pre-existing monsters in the test room so only our COMMANDER + ally exist there
    const room = raw.rooms.find((r) => r.role !== 'SECRET' && r.role !== 'START')!;
    for (let rr = room.row; rr < room.row + room.height; rr += 1) {
      for (let cc = room.col; cc < room.col + room.width; cc += 1) {
        const existing = raw.grid[rr][cc];
        if (existing.monster) {
          raw.grid[rr][cc] = {
            ...existing,
            category: 'EMPTY',
            dangerSubtype: undefined,
            monster: undefined,
          };
        }
      }
    }
    const aPos = { row: room.row, col: room.col };
    const bPos = { row: room.row, col: room.col + 1 };
    const p1Pos = { row: room.row + 1, col: room.col };
    const cmdInst = {
      definitionId: 'runic_skeleton',
      name: 'Esqueleto Rúnico',
      tier: 2 as const,
      power: 3,
      basePower: 3,
      stealth: 1,
      baseStealth: 1,
      permanentWeakening: 0,
      affixPowerBonus: 0,
      commanderPowerBonus: 0,
      avatarPowerBonus: 0,
      ambusherStealthBonus: 0,
      damage: 1,
      xpReward: 6,
      visualId: 'skeleton' as const,
      idleAnimation: 'beast' as const,
      animationType: 'breathe' as const,
      abilities: ['COMMANDER' as const],
      revealLevel: 'full' as const,
      defeated: false,
    };
    const allyInst = {
      ...cmdInst,
      definitionId: 'slime_indigo',
      name: 'Slime Índigo',
      tier: 1 as const,
      power: 2,
      basePower: 1,
      commanderPowerBonus: 1,
      visualId: 'slime' as const,
      abilities: [],
    };
    raw.grid[aPos.row][aPos.col] = {
      ...raw.grid[aPos.row][aPos.col],
      category: 'DANGER',
      dangerSubtype: 'MONSTER',
      roomId: room.roomId,
      visibility: 'revealed',
      monster: cmdInst,
    };
    raw.grid[bPos.row][bPos.col] = {
      ...raw.grid[bPos.row][bPos.col],
      category: 'DANGER',
      dangerSubtype: 'MONSTER',
      roomId: room.roomId,
      visibility: 'revealed',
      monster: allyInst,
    };
    raw.party = raw.party.map((h) =>
      h.id === 'p1'
        ? { ...h, position: p1Pos, level: 5, mana: 5, maxMana: 5, power: 10 }
        : h,
    );

    const cache = sanitizeGridForClient(raw.grid);
    const client = sanitizeStateForPlayer(
      raw,
      'p1',
      cache.map((r) => r.slice()),
    );
    expect(client.grid[bPos.row][bPos.col].monster!.power).toBe(2);

    const afterDispel = coopActivateAbility(raw, 'p1', 'mage_dispel', aPos);
    const delta = computeGameStateDelta(raw, afterDispel, cache, 2);
    expect(delta).not.toBeNull();
    const clientAfter = applyStateDelta(client, delta!, 'p1');
    expect(clientAfter.grid[aPos.row][aPos.col].monster!.abilities).toEqual([]);
    expect(clientAfter.grid[bPos.row][bPos.col].monster!.power).toBe(1);
    expect(clientAfter.grid[bPos.row][bPos.col].monster!.commanderPowerBonus).toBe(0);
  });

  it('Hito 10C: Anti-MapHack strips hidden Lava, mirrorSource, iceDurability, and state_delta syncs biome_altar metaDelta.rooms & brokenIce', () => {
    const raw = createCoopFloor(
      8,
      [
        { id: 'p1', name: 'Hero', job: 'MAGE' },
        { id: 'p2', name: 'Ally', job: 'WARRIOR' },
      ],
      11800,
      undefined,
      { biomeId: 'FROZEN_PEAK', biomeTier: 4 },
    );

    const room = raw.rooms.find((r) => r.role !== 'START' && r.role !== 'SECRET')!;
    const lavaCoord = { row: room.row, col: room.col };
    const mirrorCoord = { row: room.row, col: room.col + 1 };
    const altarCoord = { row: room.row + 1, col: room.col };
    const iceCoord = { row: room.row + 1, col: room.col + 1 };
    const nextCoord = { row: room.row + 1, col: room.col + 2 };

    raw.grid[lavaCoord.row][lavaCoord.col] = {
      ...raw.grid[lavaCoord.row][lavaCoord.col],
      category: 'DANGER',
      dangerSubtype: 'LAVA',
      lavaStealth: 2,
      visibility: 'hidden',
      radarScanned: false,
    };
    raw.grid[mirrorCoord.row][mirrorCoord.col] = {
      ...raw.grid[mirrorCoord.row][mirrorCoord.col],
      category: 'EMPTY',
      visibility: 'hidden',
      isMirrorTile: true,
      mirrorSource: { row: room.row, col: room.col },
    };
    raw.grid[altarCoord.row][altarCoord.col] = {
      ...raw.grid[altarCoord.row][altarCoord.col],
      category: 'SPECIAL',
      visibility: 'revealed',
      specialFeature: {
        kind: 'biome_altar',
        name: 'Cristal Espejo',
        targetRoomId: room.roomId,
        effect: 'CRYSTAL_MIRROR',
        activated: false,
      },
    };
    raw.grid[iceCoord.row][iceCoord.col] = {
      ...raw.grid[iceCoord.row][iceCoord.col],
      category: 'EMPTY',
      visibility: 'revealed',
      iceDurability: 1,
      brokenIce: false,
    };
    raw.grid[nextCoord.row][nextCoord.col] = {
      ...raw.grid[nextCoord.row][nextCoord.col],
      category: 'EMPTY',
      visibility: 'revealed',
    };
    raw.rooms = raw.rooms.map((r) =>
      r.roomId === room.roomId
        ? { ...r, effectActive: true, biomeEffects: ['CRYSTAL_MIRROR'], biomeEffect: 'CRYSTAL_MIRROR' }
        : r,
    );
    raw.party = raw.party.map((h) =>
      h.id === 'p1' ? { ...h, position: iceCoord } : h,
    );

    const cache = sanitizeGridForClient(raw.grid);
    const client = sanitizeStateForPlayer(
      raw,
      'p1',
      cache.map((r) => r.slice()),
    );

    // Hidden lava & hidden mirrorSource stripped completely
    expect(client.grid[lavaCoord.row][lavaCoord.col].dangerSubtype).toBeUndefined();
    expect(client.grid[lavaCoord.row][lavaCoord.col].lavaStealth).toBeUndefined();
    expect(client.grid[mirrorCoord.row][mirrorCoord.col].isMirrorTile).toBeUndefined();
    expect(client.grid[mirrorCoord.row][mirrorCoord.col].mirrorSource).toBeUndefined();

    // Stepping off fragile ice (1->0) onto biome_altar syncs BOTH brokenIce via tilesDelta AND effectActive=false via metaDelta.rooms!
    const afterStep = coopMovePlayer(raw, 'p1', 0, -1); // (iceCoord) -> (altarCoord)
    const delta = computeGameStateDelta(raw, afterStep, cache, 2);
    expect(delta).not.toBeNull();
    expect(delta!.metaDelta.rooms).toBeDefined();
    const clientAfter = applyStateDelta(client, delta!, 'p1');
    expect(clientAfter.grid[iceCoord.row][iceCoord.col].brokenIce).toBe(true);
    expect(clientAfter.rooms.find((r) => r.roomId === room.roomId)?.effectActive).toBe(false);
  });

  it('Hito 11B: Anti-MapHack & state_delta sync for unrevealed multi-tile bosses, shadow flanks, and Boss Phase 2 transition', () => {
    let raw = createCoopFloor(
      5,
      [
        { id: 'p1', name: 'Hero', job: 'WARRIOR' },
        { id: 'p2', name: 'Ally', job: 'MAGE' },
      ],
      55199,
      undefined,
      { biomeId: 'VOLCANIC_ABYSS', biomeTier: 4, bossOverride: 'red_dragon' },
      'SHORT',
    );
    const dragon = raw.multiTileBosses!.find((b) => b.kind === 'BOSS')!;
    expect(dragon.silhouetteRevealed).toBe(false);

    // 1. Undiscovered boss MUST be completely omitted from client snapshot (Anti-MapHack!)
    const preClient = sanitizeStateForPlayer(raw, 'p1');
    expect(preClient.multiTileBosses).toEqual([]);

    // 2. Reveal silhouette + 3 limbs defeated, 1 limb left revealed; core stays hidden/shadow until Phase 2!
    dragon.silhouetteRevealed = true;
    const arena = raw.rooms.find((r) => r.roomId === dragon.roomId)!;
    for (let r = arena.row; r < arena.row + arena.height; r += 1) {
      for (let c = arena.col; c < arena.col + arena.width; c += 1) {
        raw.grid[r][c].visibility = 'revealed';
      }
    }
    dragon.flanks.forEach((f, idx) => {
      const ft = raw.grid[f.row][f.col];
      if (!ft.monster) return;
      ft.monster.revealLevel = 'full';
      ft.monster.defeated = idx > 0;
    });
    const lastFlank = dragon.flanks[0];
    const adjCol = lastFlank.col > 0 && !raw.grid[lastFlank.row][lastFlank.col - 1].multiTileRef ? lastFlank.col - 1 : lastFlank.col + 1;
    raw = {
      ...raw,
      floorMechanics: { ...raw.floorMechanics, ritualAltarsRemaining: 0 },
      party: raw.party.map((h) => ({ ...h, power: 25, position: { row: lastFlank.row, col: adjCol } })),
    };

    const cache = sanitizeGridForClient(raw.grid);
    const clientBase = sanitizeStateForPlayer(raw, 'p1', cache.map((r) => r.slice()));
    expect(clientBase.multiTileBosses?.length).toBe(1);
    expect(clientBase.multiTileBosses![0].coreMonster.power).toBe(0); // stripped in Phase 1!

    // 3. Defeat 4th limb -> triggers Phase 2 & syncs via state_delta (re-fogged tiles sanitized!)
    const afterP2 = coopMovePlayer(raw, 'p1', 0, lastFlank.col - adjCol);
    const delta = computeGameStateDelta(raw, afterP2, cache, 2);
    expect(delta).not.toBeNull();
    expect(delta!.metaDelta.multiTileBosses).toBeDefined();
    expect(delta!.metaDelta.multiTileBosses![0].phase).toBe(2);
    expect(delta!.metaDelta.multiTileBosses![0].coreMonster.power).toBeGreaterThan(0);

    const merged = applyStateDelta(clientBase, delta!, 'p1');
    expect(merged.multiTileBosses![0].phase).toBe(2);
    expect(merged.multiTileBosses![0].coreMonster.abilities).toContain('TRAPMASTER');
    // Hidden regenerated Arena hazards MUST be stripped in merged client tiles!
    const hiddenArenaHazards = merged.grid
      .flat()
      .filter((t) => t.roomId === arena.roomId && t.visibility === 'hidden' && t.dangerSubtype !== undefined);
    expect(hiddenArenaHazards.length).toBe(0);
  });

  it('v0.14.3: sanitizeTileForClient strips mirrorDir/isMirrorTile/mirrorSource on hidden tiles and exposes only mirrorDir on revealed tiles', () => {
    const hiddenMirror: Tile = {
      id: '3-3',
      row: 3,
      col: 3,
      category: 'EMPTY',
      visibility: 'hidden',
      isMirrorTile: true,
      mirrorDir: 'E',
      mirrorSource: { row: 3, col: 4 },
      sealed: false,
      disarmed: false,
      destroyed: false,
      collected: false,
      radarScanned: false,
      runeVariant: 0,
      crackVariant: 0,
      signals: { danger: 2, exit: 0, powerup: 0, total: 2, color: 'red' },
    };
    const sanitizedHidden = sanitizeTileForClient(hiddenMirror);
    expect(sanitizedHidden.isMirrorTile).toBeUndefined();
    expect(sanitizedHidden.mirrorDir).toBeUndefined();
    expect(sanitizedHidden.mirrorSource).toBeUndefined();
    expect(sanitizedHidden.signals.total).toBe(0);

    const revealedMirror: Tile = { ...hiddenMirror, visibility: 'revealed' };
    const sanitizedRevealed = sanitizeTileForClient(revealedMirror);
    expect(sanitizedRevealed.isMirrorTile).toBe(true);
    expect(sanitizedRevealed.mirrorDir).toBe('E');
    expect(sanitizedRevealed.mirrorSource).toBeUndefined();
    expect(sanitizedRevealed.signals.total).toBe(2);
  });
});
