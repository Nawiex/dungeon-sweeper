import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  MONSTER_CATALOG,
  createCoopFloor,
  createMonsterInstance,
} from '../src/engine/index';
import {
  EMPTY_ROOM_TTL_MS,
  PLAYER_RECONNECT_TIMEOUT_MS,
  ROOM_CODE_LENGTH,
} from '../src/net/protocol';
import { RoomManager } from './roomManager';
import {
  SocketRateLimiter,
  parseCorsOrigin,
  sanitizeDisplayText,
  sanitizeStateForPlayer,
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

    // 3. Security helpers: sanitizeDisplayText, parseCorsOrigin, SocketRateLimiter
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
});
