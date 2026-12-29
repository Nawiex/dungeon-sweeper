import {
  BOSS_BALANCE,
  COMBAT_BALANCE,
  DUNGEON_BALANCE,
  ITEM_LOOT_WEIGHTS,
  MULTIPLAYER_SCALING,
} from '../config/balance';
import {
  MONSTERS_BY_TIER,
  MONSTER_CATALOG,
  createBossInstance,
  createMonsterInstance,
  getBossArchetypeForFloor,
  rollProceduralMonsterTraits,
} from '../data/monsters';
import { coordKey, getNeighbors, isTileLivingMonster } from '../grid';
import type { SeededRNG } from '../rng';
import type {
  Coord,
  FloorMechanicsState,
  MonsterTier,
  PowerupPayload,
  ResolvedDungeonConfig,
  RoomRect,
  Tile,
  TrapVariant,
} from '../types';
import {
  createSealGuardianInstance,
  resolveFloorModifiers,
  rollMagicWellHeal,
  rollPermanentStatScroll,
  validateFloorSolvability,
} from './floorMechanicsSystem';
import { computeRadarSignals } from './radarSystem';

const RUNE_VARIANT_COUNT = 8;
const CRACK_VARIANT_COUNT = 6;

export interface GeneratedDungeon {
  grid: Tile[][];
  rooms: RoomRect[];
  startCoord: Coord;
  /** Safe adjacent/nearby spawn coordinates inside the starting room for 1–4 players. */
  startSpawns: Coord[];
  exitCoord: Coord;
  floorMechanics: FloorMechanicsState;
}

function roomsOverlapWithPadding(a: RoomRect, b: RoomRect, pad: number): boolean {
  return !(
    a.col + a.width + pad <= b.col ||
    b.col + b.width + pad <= a.col ||
    a.row + a.height + pad <= b.row ||
    b.row + b.height + pad <= a.row
  );
}

function manhattanDistance(a: Coord, b: Coord): number {
  return Math.abs(a.row - b.row) + Math.abs(a.col - b.col);
}

function carveCell(grid: Tile[][], row: number, col: number): void {
  const size = grid.length;
  if (row < 0 || row >= size || col < 0 || col >= size) return;
  if (grid[row][col].category === 'VOID') {
    grid[row][col].category = 'EMPTY';
  }
}

function carveCorridor(
  grid: Tile[][],
  from: Coord,
  to: Coord,
  width: 1 | 2,
  horizontalFirst: boolean,
): void {
  const carveStamp = (r: number, c: number) => {
    carveCell(grid, r, c);
    if (width === 2) {
      carveCell(grid, r, c + 1);
      carveCell(grid, r + 1, c);
    }
  };

  let r = from.row;
  let c = from.col;
  carveStamp(r, c);

  if (horizontalFirst) {
    while (c !== to.col) {
      c += c < to.col ? 1 : -1;
      carveStamp(r, c);
    }
    while (r !== to.row) {
      r += r < to.row ? 1 : -1;
      carveStamp(r, c);
    }
  } else {
    while (r !== to.row) {
      r += r < to.row ? 1 : -1;
      carveStamp(r, c);
    }
    while (c !== to.col) {
      c += c < to.col ? 1 : -1;
      carveStamp(r, c);
    }
  }
}

export function isCoordInsideAnyRoom(coord: Coord, rooms: readonly RoomRect[]): boolean {
  return rooms.some(
    (room) =>
      coord.row >= room.row &&
      coord.row < room.row + room.height &&
      coord.col >= room.col &&
      coord.col < room.col + room.width,
  );
}

/**
 * Returns true if `coord` is a narrow 1-tile-wide corridor chokepoint
 * (either bounded by VOID on left+right or up+down).
 */
export function isNarrowCorridorTile(
  grid: readonly (readonly Tile[])[],
  coord: Coord,
): boolean {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;

  const isVoidOrOut = (r: number, c: number) =>
    r < 0 || r >= rows || c < 0 || c >= cols || grid[r][c].category === 'VOID';

  const horizontalPinch =
    isVoidOrOut(coord.row, coord.col - 1) && isVoidOrOut(coord.row, coord.col + 1);
  const verticalPinch =
    isVoidOrOut(coord.row - 1, coord.col) && isVoidOrOut(coord.row + 1, coord.col);

  return horizontalPinch || verticalPinch;
}

/**
 * Returns the highest monster tier configured for `floor`.
 */
export function getTopTierForFloor(floor: number): MonsterTier {
  const weights = DUNGEON_BALANCE.getMonsterTierWeights(floor);
  return Math.max(...weights.map((entry) => entry.tier)) as MonsterTier;
}

/**
 * Returns the lowest monster tier configured for `floor`.
 */
function getLowestTierForFloor(floor: number): MonsterTier {
  const weights = DUNGEON_BALANCE.getMonsterTierWeights(floor);
  return Math.min(...weights.map((entry) => entry.tier)) as MonsterTier;
}

/**
 * Returns true if `monster` qualifies as a top-tier threat for `floor`
 * (on Floor 1, where only Tier 1 exists, any monster with power > 1 counts as top-tier).
 */
export function isTopTierMonsterForFloor(
  monster: { tier: MonsterTier; power: number },
  floor: number,
): boolean {
  const weights = DUNGEON_BALANCE.getMonsterTierWeights(floor);
  if (weights.length <= 1) {
    return monster.power > 1;
  }
  const topTier = getTopTierForFloor(floor);
  return monster.tier >= topTier;
}

/**
 * Iterative Tarjan DFS computing all articulation points (cut vertices) on the
 * 4-connected graph of non-VOID walkable tiles. Removing an articulation point
 * disconnects at least two walkable regions of the dungeon.
 */
export function computeArticulationPointKeys(
  grid: readonly (readonly Tile[])[],
): Set<string> {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const disc = new Map<string, number>();
  const low = new Map<string, number>();
  const parent = new Map<string, string | null>();
  const childCount = new Map<string, number>();
  const articulationPoints = new Set<string>();
  let time = 0;

  const getWalkableNeighbors = (coord: Coord): Coord[] =>
    getNeighbors(coord, rows, cols, 'orthogonal').filter(
      (n) => grid[n.row][n.col].category !== 'VOID',
    );

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (grid[r][c].category === 'VOID') continue;
      const start: Coord = { row: r, col: c };
      const startKey = coordKey(start);
      if (disc.has(startKey)) continue;

      disc.set(startKey, time);
      low.set(startKey, time);
      time += 1;
      parent.set(startKey, null);
      childCount.set(startKey, 0);

      const stack: Array<{ coord: Coord; key: string; neighbors: Coord[]; idx: number }> = [
        { coord: start, key: startKey, neighbors: getWalkableNeighbors(start), idx: 0 },
      ];

      while (stack.length > 0) {
        const frame = stack[stack.length - 1];
        if (frame.idx < frame.neighbors.length) {
          const next = frame.neighbors[frame.idx];
          frame.idx += 1;
          const nextKey = coordKey(next);

          if (!disc.has(nextKey)) {
            parent.set(nextKey, frame.key);
            childCount.set(frame.key, (childCount.get(frame.key) ?? 0) + 1);
            disc.set(nextKey, time);
            low.set(nextKey, time);
            time += 1;
            stack.push({
              coord: next,
              key: nextKey,
              neighbors: getWalkableNeighbors(next),
              idx: 0,
            });
          } else if (nextKey !== parent.get(frame.key)) {
            low.set(frame.key, Math.min(low.get(frame.key)!, disc.get(nextKey)!));
          }
        } else {
          stack.pop();
          const pKey = parent.get(frame.key);
          if (pKey !== null && pKey !== undefined) {
            low.set(pKey, Math.min(low.get(pKey)!, low.get(frame.key)!));
            if (parent.get(pKey) !== null && low.get(frame.key)! >= disc.get(pKey)!) {
              articulationPoints.add(pKey);
            }
          } else if ((childCount.get(frame.key) ?? 0) > 1) {
            articulationPoints.add(frame.key);
          }
        }
      }
    }
  }

  return articulationPoints;
}

function isOpenRoomBypassTile(
  grid: readonly (readonly Tile[])[],
  coord: Coord,
  rooms: readonly RoomRect[],
  articulationKeys: ReadonlySet<string>,
): boolean {
  return (
    isCoordInsideAnyRoom(coord, rooms) &&
    !isNarrowCorridorTile(grid, coord) &&
    !articulationKeys.has(coordKey(coord))
  );
}

function pickWeightedTier(floor: number, rng: SeededRNG, maxTier?: MonsterTier): MonsterTier {
  const weights = DUNGEON_BALANCE.getMonsterTierWeights(floor);
  const filtered = maxTier !== undefined ? weights.filter((w) => w.tier <= maxTier) : weights;
  const active = filtered.length > 0 ? filtered : weights;
  const totalWeight = active.reduce((acc, entry) => acc + entry.weight, 0);
  let roll = rng.next() * totalWeight;
  for (const entry of active) {
    roll -= entry.weight;
    if (roll <= 0) return entry.tier;
  }
  return active[0].tier;
}

function rollTrapVariant(floor: number, rng: SeededRNG): TrapVariant {
  if (floor < COMBAT_BALANCE.specialTrapMinFloor) return 'NORMAL';
  if (rng.next() >= COMBAT_BALANCE.specialTrapChance(floor)) return 'NORMAL';

  const weights = COMBAT_BALANCE.specialTrapVariantWeights;
  const totalWeight = weights.reduce((acc, w) => acc + w.weight, 0);
  let roll = rng.next() * totalWeight;
  for (const entry of weights) {
    roll -= entry.weight;
    if (roll <= 0) return entry.variant;
  }
  return weights[0].variant;
}

function rollWeightedLootEntry(
  rng: SeededRNG,
  floor: number,
  excludeMagicPouch: boolean,
  filterKind?: 'passive' | 'consumable',
) {
  const pool = ITEM_LOOT_WEIGHTS.filter((entry) => {
    if (entry.minFloor !== undefined && floor < entry.minFloor) return false;
    if (excludeMagicPouch && entry.kind === 'passive' && entry.id === 'magic_pouch') return false;
    if (filterKind && entry.kind !== filterKind) return false;
    return true;
  });
  const activePool = pool.length > 0 ? pool : ITEM_LOOT_WEIGHTS.filter((e) => !e.minFloor);
  const totalWeight = activePool.reduce((acc, e) => acc + e.weight, 0);
  let roll = rng.next() * totalWeight;
  for (const entry of activePool) {
    roll -= entry.weight;
    if (roll <= 0) return entry;
  }
  return activePool[0];
}

function rollPowerupPayload(
  rng: SeededRNG,
  floor: number,
  excludeMagicPouch: boolean,
  filterKind?: 'passive' | 'consumable',
): PowerupPayload {
  const chosen = rollWeightedLootEntry(rng, floor, excludeMagicPouch, filterKind);
  if (chosen.kind === 'lockpicks') {
    const span = DUNGEON_BALANCE.lockpickBundleMax - DUNGEON_BALANCE.lockpickBundleMin + 1;
    const amount = DUNGEON_BALANCE.lockpickBundleMin + rng.nextInt(span);
    return { kind: 'lockpicks', amount };
  }
  if (chosen.kind === 'passive') {
    return { kind: 'passive', itemId: chosen.id as 'arcane_shield' | 'magic_pouch' };
  }
  return {
    kind: 'consumable',
    itemId: chosen.id as Exclude<PowerupPayload & { kind: 'consumable' }, never>['itemId'],
  };
}

/**
 * Runs orthogonal BFS from `origin` over non-VOID tiles, returning shortest step distance per tile.
 */
export function computeBfsDistances(grid: Tile[][], origin: Coord): Map<string, number> {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const distances = new Map<string, number>();

  if (grid[origin.row]?.[origin.col]?.category === 'VOID') {
    return distances;
  }

  const queue: Coord[] = [origin];
  distances.set(coordKey(origin), 0);

  while (queue.length > 0) {
    const current = queue.shift()!;
    const dist = distances.get(coordKey(current))!;

    for (const neighbor of getNeighbors(current, rows, cols, 'orthogonal')) {
      if (grid[neighbor.row][neighbor.col].category === 'VOID') continue;
      const key = coordKey(neighbor);
      if (!distances.has(key)) {
        distances.set(key, dist + 1);
        queue.push(neighbor);
      }
    }
  }

  return distances;
}

/**
 * Validates via BFS whether at least one critical path from `start` to `exit`
 * exists without encountering any living monster stronger than `maxAllowedPower`.
 */
export function hasSafeCriticalPath(
  grid: readonly (readonly Tile[])[],
  start: Coord,
  exit: Coord,
  maxAllowedPower: number,
): boolean {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const queue: Coord[] = [start];
  const visited = new Set<string>([coordKey(start)]);

  while (queue.length > 0) {
    const current = queue.shift()!;
    if (current.row === exit.row && current.col === exit.col) {
      return true;
    }

    for (const neighbor of getNeighbors(current, rows, cols, 'orthogonal')) {
      const tile = grid[neighbor.row][neighbor.col];
      if (tile.category === 'VOID') continue;
      if (isTileLivingMonster(tile) && tile.monster && tile.monster.power > maxAllowedPower) {
        continue;
      }
      const key = coordKey(neighbor);
      if (!visited.has(key)) {
        visited.add(key);
        queue.push(neighbor);
      }
    }
  }

  return false;
}

function findShortestWalkablePath(
  grid: readonly (readonly Tile[])[],
  start: Coord,
  exit: Coord,
  avoidBoss = false,
): Coord[] {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const queue: Coord[] = [start];
  const parent = new Map<string, Coord | null>([[coordKey(start), null]]);

  while (queue.length > 0) {
    const current = queue.shift()!;
    if (current.row === exit.row && current.col === exit.col) break;

    for (const neighbor of getNeighbors(current, rows, cols, 'orthogonal')) {
      const tile = grid[neighbor.row][neighbor.col];
      if (tile.category === 'VOID') continue;
      if (avoidBoss && isTileLivingMonster(tile) && tile.monster?.isBoss) continue;
      const key = coordKey(neighbor);
      if (!parent.has(key)) {
        parent.set(key, current);
        queue.push(neighbor);
      }
    }
  }

  const path: Coord[] = [];
  let cursor: Coord | null | undefined = exit;
  while (cursor) {
    path.push(cursor);
    cursor = parent.get(coordKey(cursor));
  }
  return path.reverse();
}

/**
 * Generates an organic rooms-and-corridors dungeon surrounded by VOID abyss.
 * Anti-softlock guarantees:
 * 1. Spanning tree + extra loop corridors for flanking/alternative routes.
 * 2. Monsters with `power > 1` are strictly forbidden inside narrow 1-tile corridors (rooms only).
 * 3. BFS critical-path validation ensures EXIT is always reachable without impossible monsters.
 */
export function generateOrganicDungeon(
  config: ResolvedDungeonConfig,
  rng: SeededRNG,
): GeneratedDungeon {
  const size = config.gridSize;

  // 1. Initialize matrix with VOID
  const grid: Tile[][] = [];
  for (let row = 0; row < size; row += 1) {
    const rowTiles: Tile[] = [];
    for (let col = 0; col < size; col += 1) {
      rowTiles.push({
        id: coordKey({ row, col }),
        row,
        col,
        category: 'VOID',
        visibility: 'hidden',
        sealed: false,
        disarmed: false,
        destroyed: false,
        collected: false,
        radarScanned: false,
        runeVariant: rng.nextInt(RUNE_VARIANT_COUNT),
        crackVariant: rng.nextInt(CRACK_VARIANT_COUNT),
        signals: { danger: 0, exit: 0, powerup: 0, total: 0, color: 'none' },
      });
    }
    grid.push(rowTiles);
  }

  // 2. Place varied rooms separated by padding for corridors (scaled horizontally for 1–4P)
  const roomCap =
    config.playerCount > 1 ? MULTIPLAYER_SCALING.maxCoopRooms : DUNGEON_BALANCE.maxRooms;
  const targetRooms = Math.max(DUNGEON_BALANCE.minRooms, Math.min(roomCap, config.roomCount));
  const rooms: RoomRect[] = [];
  const margin = 1;

  for (const pad of [2, 1] as const) {
    const attempts = pad === 2 ? 260 : 140;
    for (let attempt = 0; attempt < attempts && rooms.length < targetRooms; attempt += 1) {
      const width = 3 + rng.nextInt(3);
      const height = 3 + rng.nextInt(3);
      const maxRow = size - height - margin;
      const maxCol = size - width - margin;
      if (maxRow < margin || maxCol < margin) break;

      const row = margin + rng.nextInt(maxRow - margin + 1);
      const col = margin + rng.nextInt(maxCol - margin + 1);

      const candidate: RoomRect = {
        id: rooms.length,
        row,
        col,
        height,
        width,
        center: {
          row: row + Math.floor(height / 2),
          col: col + Math.floor(width / 2),
        },
      };

      if (!rooms.some((existing) => roomsOverlapWithPadding(existing, candidate, pad))) {
        rooms.push(candidate);
      }
    }
  }

  if (rooms.length < 3) {
    const anchors = [
      { r: 1, c: 1, h: 4, w: 4 },
      { r: 1, c: size - 5, h: 4, w: 4 },
      { r: size - 5, c: size - 5, h: 4, w: 4 },
      { r: size - 5, c: 1, h: 3, w: 4 },
    ];
    for (const anchor of anchors) {
      if (rooms.length >= 3) break;
      const candidate: RoomRect = {
        id: rooms.length,
        row: anchor.r,
        col: anchor.c,
        height: anchor.h,
        width: anchor.w,
        center: {
          row: anchor.r + Math.floor(anchor.h / 2),
          col: anchor.c + Math.floor(anchor.w / 2),
        },
      };
      if (!rooms.some((r) => roomsOverlapWithPadding(r, candidate, 1))) {
        rooms.push(candidate);
      }
    }
  }

  for (const room of rooms) {
    for (let r = room.row; r < room.row + room.height; r += 1) {
      for (let c = room.col; c < room.col + room.width; c += 1) {
        carveCell(grid, r, c);
      }
    }
  }

  // 3. Connect rooms via Minimum Spanning Tree + extra loop corridors (non-linear dungeon)
  const connected = new Set<number>([0]);
  const edges: Array<[number, number]> = [];
  const edgeKeys = new Set<string>();

  const registerEdge = (a: number, b: number) => {
    const key = a < b ? `${a}-${b}` : `${b}-${a}`;
    if (!edgeKeys.has(key)) {
      edgeKeys.add(key);
      edges.push([a, b]);
      return true;
    }
    return false;
  };

  while (connected.size < rooms.length) {
    let bestFrom = -1;
    let bestTo = -1;
    let bestDist = Infinity;

    for (const fromIdx of connected) {
      for (let toIdx = 0; toIdx < rooms.length; toIdx += 1) {
        if (connected.has(toIdx)) continue;
        const d = manhattanDistance(rooms[fromIdx].center, rooms[toIdx].center);
        if (d < bestDist) {
          bestDist = d;
          bestFrom = fromIdx;
          bestTo = toIdx;
        }
      }
    }

    if (bestFrom === -1 || bestTo === -1) break;
    connected.add(bestTo);
    registerEdge(bestFrom, bestTo);
  }

  // Add extra loop corridors between closest unconnected room pairs so players can flank hazards
  const candidateLoops: Array<{ a: number; b: number; dist: number }> = [];
  for (let a = 0; a < rooms.length; a += 1) {
    for (let b = a + 1; b < rooms.length; b += 1) {
      const key = `${a}-${b}`;
      if (!edgeKeys.has(key)) {
        candidateLoops.push({
          a,
          b,
          dist: manhattanDistance(rooms[a].center, rooms[b].center),
        });
      }
    }
  }
  candidateLoops.sort((x, y) => x.dist - y.dist);

  const loopTarget =
    DUNGEON_BALANCE.extraLoopCorridors +
    (MULTIPLAYER_SCALING.extraLoopCorridorsBonus[config.playerCount] ?? 0);
  let loopsAdded = 0;
  for (const loop of candidateLoops) {
    if (loopsAdded >= loopTarget) break;
    if (registerEdge(loop.a, loop.b)) {
      loopsAdded += 1;
    }
  }

  for (let i = 0; i < edges.length; i += 1) {
    const [fromIdx, toIdx] = edges[i];
    const corridorWidth: 1 | 2 = rng.next() < 0.55 ? 1 : 2;
    // Vary bend direction on extra loop edges so they create distinct alternative routes
    const horizontalFirst = i % 2 === 0 ? rng.next() < 0.5 : rng.next() >= 0.5;
    carveCorridor(
      grid,
      rooms[fromIdx].center,
      rooms[toIdx].center,
      corridorWidth,
      horizontalFirst,
    );
  }

  // 4. Start in Room 0 center & place EXIT in the farthest room via BFS
  const startCoord: Coord = { ...rooms[0].center };
  const distances = computeBfsDistances(grid, startCoord);

  let farthestRoom = rooms[rooms.length - 1];
  let bestRoomDist = -1;
  for (let i = 1; i < rooms.length; i += 1) {
    const dist = distances.get(coordKey(rooms[i].center)) ?? -1;
    if (dist > bestRoomDist) {
      bestRoomDist = dist;
      farthestRoom = rooms[i];
    }
  }

  let exitCoord: Coord = { ...farthestRoom.center };
  let bestExitDist = distances.get(coordKey(exitCoord)) ?? -1;
  for (let r = farthestRoom.row; r < farthestRoom.row + farthestRoom.height; r += 1) {
    for (let c = farthestRoom.col; c < farthestRoom.col + farthestRoom.width; c += 1) {
      const d = distances.get(coordKey({ row: r, col: c })) ?? -1;
      if (d > bestExitDist) {
        bestExitDist = d;
        exitCoord = { row: r, col: c };
      }
    }
  }

  grid[exitCoord.row][exitCoord.col].category = 'EXIT';

  // 5. Protected starting sanctuary (3x3 around start + safe nearby spawn tiles for 1-4 players)
  const startNeighbors = getNeighbors(startCoord, size, size, 'octagonal').filter(
    (c) => grid[c.row][c.col].category !== 'VOID' && coordKey(c) !== coordKey(exitCoord),
  );
  const startSpawns: Coord[] = [startCoord, ...startNeighbors.slice(0, 3)];

  const protectedKeys = new Set<string>([
    coordKey(startCoord),
    coordKey(exitCoord),
    ...startSpawns.map(coordKey),
    ...getNeighbors(startCoord, size, size, 'octagonal').map(coordKey),
  ]);

  // 5b. Parche 9A.1/9A.2: Resolve Floor Mechanics (0-2 Seals, Seal Guardians, Vision Obelisk, Complete/Small Secret Rooms, Chains & Scaled Magic Wells)
  const resolvedMods = resolveFloorModifiers(
    config.floor,
    config.floorConfig,
    rng,
    config.playerCount,
  );
  const maxCriticalPower = DUNGEON_BALANCE.maxCriticalPathMonsterPower(config.floor);
  const tier1Power1Def = MONSTER_CATALOG.find((m) => m.power === 1) ?? MONSTERS_BY_TIER[1][0];

  const pickGuardianDef = () => {
    const tier = pickWeightedTier(config.floor, rng);
    const preferred = MONSTERS_BY_TIER[tier].filter((m) => m.power <= maxCriticalPower);
    if (preferred.length > 0) return preferred[rng.nextInt(preferred.length)];
    const fallback = MONSTER_CATALOG.filter((m) => m.power <= maxCriticalPower);
    return fallback.length > 0 ? fallback[fallback.length - 1] : tier1Power1Def;
  };

  let portalSealsTotal = 0;
  let guardianPlaced = false;
  let portalHidden = false;
  let secretSwitchCount = 0;
  let secretRoomSealed = false;
  let sealedRoomRect: RoomRect | null = null;
  let secretSwitchACoord: Coord | null = null;

  // Boss Floor tracking
  let bossCoord: Coord | null = null;
  let bossName: string | undefined;
  let bossDefinitionId: string | undefined;
  let ritualAltarsTotal = 0;
  let minorAltarSpec:
    | { coord: Coord; altarKind: 'strength' | 'trait'; powerBonus?: number; grantedTrait?: ReturnType<typeof rollProceduralMonsterTraits>[number] }
    | null = null;

  // Helper: check if sealing a candidate room + its entry barrier doors keeps EXIT & >= 70% of dungeon connected in Zone 0
  const findSealableSecretRoom = (): { room: RoomRect; doors: Coord[]; interior: Coord[] } | null => {
    const candidateRooms = rng.shuffle(
      rooms.filter((r) => r.id !== 0 && r.id !== farthestRoom.id),
    );
    const totalWalkableBefore = computeBfsDistances(grid, startCoord).size;

    for (const room of candidateRooms) {
      const interior: Coord[] = [];
      const interiorSet = new Set<string>();
      for (let r = room.row; r < room.row + room.height; r += 1) {
        for (let c = room.col; c < room.col + room.width; c += 1) {
          const key = coordKey({ row: r, col: c });
          if (protectedKeys.has(key)) {
            interior.length = 0;
            break;
          }
          interior.push({ row: r, col: c });
          interiorSet.add(key);
        }
        if (interior.length === 0) break;
      }
      if (interior.length < 4) continue;

      // Identify ALL corridor entry tiles orthogonally touching this room (1, 2, or more barrier accesses!)
      const doorMap = new Map<string, Coord>();
      let touchesProtected = false;
      for (const cell of interior) {
        for (const n of getNeighbors(cell, size, size, 'orthogonal')) {
          const nKey = coordKey(n);
          if (interiorSet.has(nKey)) continue;
          if (grid[n.row][n.col].category === 'VOID') continue;
          if (protectedKeys.has(nKey)) {
            touchesProtected = true;
            break;
          }
          doorMap.set(nKey, n);
        }
        if (touchesProtected) break;
      }
      if (touchesProtected || doorMap.size === 0) continue;

      const doors = Array.from(doorMap.values());
      const blockedSet = new Set<string>([...interiorSet, ...doorMap.keys()]);

      // Verify Zone 0 connectivity via BFS with `blockedSet` treated as VOID!
      const q: Coord[] = [startCoord];
      const vis = new Set<string>([coordKey(startCoord)]);
      while (q.length > 0) {
        const curr = q.shift()!;
        for (const n of getNeighbors(curr, size, size, 'orthogonal')) {
          const nk = coordKey(n);
          if (vis.has(nk) || blockedSet.has(nk)) continue;
          if (grid[n.row][n.col].category === 'VOID') continue;
          vis.add(nk);
          q.push(n);
        }
      }

      if (
        vis.has(coordKey(exitCoord)) &&
        vis.size === totalWalkableBefore - blockedSet.size &&
        vis.size >= Math.floor(totalWalkableBefore * 0.62)
      ) {
        return { room, doors, interior };
      }
    }
    return null;
  };

  // A. Try building a Complete Secret Room (1-2+ barriers, traps/monsters/scroll, optional chained Seal/Guardian or Switch B)
  if (
    resolvedMods.secretSwitch &&
    (resolvedMods.secretRoomType === 'full' || resolvedMods.secretRoomType === 'chained')
  ) {
    const candidate = findSealableSecretRoom();
    if (candidate) {
      secretRoomSealed = true;
      sealedRoomRect = candidate.room;
      const groupA = 'secret-a';

      // Close all barrier doors & room interior cells as VOID with `secretAnnex`
      for (const door of candidate.doors) {
        grid[door.row][door.col].category = 'VOID';
        grid[door.row][door.col].secretAnnex = {
          groupId: groupA,
          isDoor: true,
          hiddenCategory: 'EMPTY',
        };
      }
      for (const cell of candidate.interior) {
        grid[cell.row][cell.col].category = 'VOID';
        grid[cell.row][cell.col].secretAnnex = {
          groupId: groupA,
          isDoor: false,
          hiddenCategory: 'EMPTY',
        };
      }

      // Populate Complete Secret Room interior!
      const shuffledInterior = rng.shuffle(candidate.interior);
      let cursor = 0;

      // 1. Guaranteed Permanent Stat Scroll (inventory consumable!)
      if (cursor < shuffledInterior.length) {
        const scrollCell = shuffledInterior[cursor++];
        grid[scrollCell.row][scrollCell.col].secretAnnex = {
          groupId: groupA,
          isDoor: false,
          hiddenCategory: 'POWERUP',
          hiddenPowerup: rollPermanentStatScroll(rng),
        };
      }

      // 2. If chained + portal has seals, place 1 Seal inside the Complete Secret Room (Guardian or Altar!)
      if (resolvedMods.secretRoomType === 'chained' && resolvedMods.portalSeals > 0 && cursor < shuffledInterior.length) {
        const sealCell = shuffledInterior[cursor++];
        if (resolvedMods.guardianSeal && !guardianPlaced) {
          guardianPlaced = true;
          portalSealsTotal += 1;
          const gInst = createSealGuardianInstance(
            pickGuardianDef(),
            config.floor,
            config.playerCount,
            rng,
          );
          if (gInst.power > maxCriticalPower) gInst.power = maxCriticalPower;
          grid[sealCell.row][sealCell.col].secretAnnex = {
            groupId: groupA,
            isDoor: false,
            hiddenCategory: 'DANGER',
            hiddenDangerSubtype: 'MONSTER',
            hiddenMonster: gInst,
          };
        } else {
          portalSealsTotal += 1;
          grid[sealCell.row][sealCell.col].secretAnnex = {
            groupId: groupA,
            isDoor: false,
            hiddenCategory: 'SPECIAL',
            hiddenSpecialFeature: {
              kind: 'portal_seal_altar',
              name: 'Altar de Sello',
              activated: false,
            },
          };
        }
      }

      // 3. Optional Chained Switch B inside the Complete Secret Room opening a secondary bonus Scroll alcove!
      if (resolvedMods.secretRoomType === 'chained' && cursor < shuffledInterior.length) {
        const interiorKeySet = new Set(candidate.interior.map(coordKey));
        let pocketDoor: Coord | null = null;
        let pocketChamber: Coord | null = null;

        for (const cell of shuffledInterior.slice(cursor)) {
          const ortho = getNeighbors(cell, size, size, 'orthogonal');
          const adjVoid = ortho.find((n) => {
            if (grid[n.row][n.col].category !== 'VOID' || grid[n.row][n.col].secretAnnex) return false;
            const nOrtho = getNeighbors(n, size, size, 'orthogonal');
            return nOrtho.every(
              (nn) =>
                interiorKeySet.has(coordKey(nn)) ||
                (grid[nn.row][nn.col].category === 'VOID' && !grid[nn.row][nn.col].secretAnnex),
            );
          });
          if (adjVoid) {
            pocketDoor = adjVoid;
            pocketChamber =
              getNeighbors(adjVoid, size, size, 'orthogonal').find(
                (n) =>
                  grid[n.row][n.col].category === 'VOID' &&
                  !grid[n.row][n.col].secretAnnex &&
                  !interiorKeySet.has(coordKey(n)),
              ) ?? null;
            break;
          }
        }

        if (pocketDoor) {
          const switchBCell = shuffledInterior[cursor++];
          const groupB = 'secret-b';
          secretSwitchCount += 1;
          grid[switchBCell.row][switchBCell.col].secretAnnex = {
            groupId: groupA,
            isDoor: false,
            hiddenCategory: 'SPECIAL',
            hiddenSpecialFeature: {
              kind: 'secret_switch',
              name: 'Interruptor Secreto II',
              groupId: groupB,
              activated: false,
            },
          };
          if (pocketChamber) {
            grid[pocketDoor.row][pocketDoor.col].secretAnnex = {
              groupId: groupB,
              isDoor: true,
              hiddenCategory: 'EMPTY',
            };
            grid[pocketChamber.row][pocketChamber.col].secretAnnex = {
              groupId: groupB,
              isDoor: false,
              hiddenCategory: 'POWERUP',
              hiddenPowerup: rollPermanentStatScroll(rng),
            };
          } else {
            grid[pocketDoor.row][pocketDoor.col].secretAnnex = {
              groupId: groupB,
              isDoor: true,
              hiddenCategory: 'POWERUP',
              hiddenPowerup: rollPermanentStatScroll(rng),
            };
          }
        }
      }

      // 4. Add 1-2 Traps and/or 1 Monster inside the Complete Secret Room for true dungeon feel!
      if (cursor < shuffledInterior.length) {
        const trapCell = shuffledInterior[cursor++];
        grid[trapCell.row][trapCell.col].secretAnnex = {
          groupId: groupA,
          isDoor: false,
          hiddenCategory: 'DANGER',
          hiddenDangerSubtype: 'TRAP',
        };
      }
      if (cursor < shuffledInterior.length && !guardianPlaced) {
        const monCell = shuffledInterior[cursor++];
        const tier = pickWeightedTier(config.floor, rng);
        const def = MONSTERS_BY_TIER[tier][rng.nextInt(MONSTERS_BY_TIER[tier].length)];
        const inst = createMonsterInstance(
          def,
          rollProceduralMonsterTraits(def.tier, config.floor, rng),
        );
        if (inst.power > maxCriticalPower) inst.power = maxCriticalPower;
        grid[monCell.row][monCell.col].secretAnnex = {
          groupId: groupA,
          isDoor: false,
          hiddenCategory: 'DANGER',
          hiddenDangerSubtype: 'MONSTER',
          hiddenMonster: inst,
        };
      }
    }
  }

  // Compute articulation points (cut vertices) across the walkable graph BEFORE placing guardians & monsters
  const articulationKeys = computeArticulationPointKeys(grid);

  // Compute Zone 0 (strictly reachable tiles BEFORE any secret switch is activated!)
  const zone0Distances = computeBfsDistances(grid, startCoord);
  const placementCandidates: Coord[] = [];
  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) {
      const tile = grid[row][col];
      if (
        tile.category === 'EMPTY' &&
        !protectedKeys.has(tile.id) &&
        zone0Distances.has(tile.id)
      ) {
        placementCandidates.push({ row, col });
      }
    }
  }

  const shuffled = rng.shuffle(placementCandidates);
  const usedSpecialKeys = new Set<string>();
  const criticalObjectiveCoords: Coord[] = [exitCoord];

  const pickZone0Coord = (preferNonFarthestRoom: boolean, requireOpenRoom = false): Coord | null => {
    const available = shuffled.filter((c) => !usedSpecialKeys.has(coordKey(c)));
    if (available.length === 0) return null;

    if (requireOpenRoom) {
      const openNonStart = available.find(
        (c) =>
          isOpenRoomBypassTile(grid, c, rooms, articulationKeys) &&
          !(
            c.row >= rooms[0].row &&
            c.row < rooms[0].row + rooms[0].height &&
            c.col >= rooms[0].col &&
            c.col < rooms[0].col + rooms[0].width
          ),
      );
      if (openNonStart) {
        usedSpecialKeys.add(coordKey(openNonStart));
        return openNonStart;
      }
    }

    if (preferNonFarthestRoom) {
      const inOtherRoom = available.find(
        (c) =>
          isCoordInsideAnyRoom(c, rooms) &&
          !(
            c.row >= farthestRoom.row &&
            c.row < farthestRoom.row + farthestRoom.height &&
            c.col >= farthestRoom.col &&
            c.col < farthestRoom.col + farthestRoom.width
          ) &&
          !(
            c.row >= rooms[0].row &&
            c.row < rooms[0].row + rooms[0].height &&
            c.col >= rooms[0].col &&
            c.col < rooms[0].col + rooms[0].width
          ),
      );
      if (inOtherRoom) {
        usedSpecialKeys.add(coordKey(inOtherRoom));
        return inOtherRoom;
      }
    }

    const inAnyRoom = available.find((c) => isCoordInsideAnyRoom(c, rooms));
    const chosen = inAnyRoom ?? available[0];
    usedSpecialKeys.add(coordKey(chosen));
    return chosen;
  };

  // Place Switch A in Zone 0 if a Complete Secret Room was sealed above
  if (secretRoomSealed) {
    const swCoord = pickZone0Coord(false);
    if (swCoord) {
      secretSwitchACoord = swCoord;
      secretSwitchCount += 1;
      const swTile = grid[swCoord.row][swCoord.col];
      swTile.category = 'SPECIAL';
      swTile.specialFeature = {
        kind: 'secret_switch',
        name: 'Interruptor Secreto',
        groupId: 'secret-a',
        activated: false,
      };
      criticalObjectiveCoords.push(swCoord);
    } else if (sealedRoomRect) {
      // Safety rollback: if no Zone 0 tile was free for Switch A, unseal room so nothing is unreachable
      for (let r = 0; r < size; r += 1) {
        for (let c = 0; c < size; c += 1) {
          if (grid[r][c].secretAnnex) {
            grid[r][c].category = 'EMPTY';
            grid[r][c].secretAnnex = undefined;
          }
        }
      }
      secretRoomSealed = false;
      portalSealsTotal = 0;
      guardianPlaced = false;
      secretSwitchCount = 0;
    }
  }

  // B. Small Secret Annex (2-4 cells behind a Zone 0 wall) when secretSwitch is enabled and no Complete Room was sealed
  if (resolvedMods.secretSwitch && !secretRoomSealed) {
    const wallCandidates: Array<{ door: Coord; chambers: Coord[] }> = [];
    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) {
        if (grid[r][c].category !== 'VOID' || grid[r][c].secretAnnex) continue;
        const door: Coord = { row: r, col: c };
        const ortho = getNeighbors(door, size, size, 'orthogonal');
        const walkableTouch = ortho.filter(
          (n) => grid[n.row][n.col].category !== 'VOID' && zone0Distances.has(coordKey(n)),
        );
        if (walkableTouch.length !== 1) continue;
        if (
          walkableTouch.some(
            (n) =>
              protectedKeys.has(coordKey(n)) ||
              (n.row === exitCoord.row && n.col === exitCoord.col),
          )
        ) {
          continue;
        }
        // Gather 1-3 isolated VOID chamber cells behind `door` (2-4 total cells)
        const chambers: Coord[] = [];
        const doorKey = coordKey(door);
        const firstChamber = ortho.find((n) => {
          if (grid[n.row][n.col].category !== 'VOID' || grid[n.row][n.col].secretAnnex) return false;
          const cNeighbors = getNeighbors(n, size, size, 'orthogonal');
          return cNeighbors.every(
            (cn) =>
              coordKey(cn) === doorKey ||
              (grid[cn.row][cn.col].category === 'VOID' && !grid[cn.row][cn.col].secretAnnex),
          );
        });
        if (firstChamber) {
          chambers.push(firstChamber);
          const taken = new Set<string>([doorKey, coordKey(firstChamber)]);
          for (const extra of getNeighbors(firstChamber, size, size, 'orthogonal')) {
            if (chambers.length >= 3) break;
            const ek = coordKey(extra);
            if (taken.has(ek)) continue;
            if (grid[extra.row][extra.col].category !== 'VOID' || grid[extra.row][extra.col].secretAnnex) continue;
            const eNeighbors = getNeighbors(extra, size, size, 'orthogonal');
            const isolated = eNeighbors.every(
              (en) =>
                taken.has(coordKey(en)) ||
                (grid[en.row][en.col].category === 'VOID' && !grid[en.row][en.col].secretAnnex),
            );
            if (isolated) {
              chambers.push(extra);
              taken.add(ek);
            }
          }
        }
        wallCandidates.push({ door, chambers });
      }
    }

    const multiCell = rng.shuffle(wallCandidates.filter((w) => w.chambers.length >= 1));
    const singleCell = rng.shuffle(wallCandidates.filter((w) => w.chambers.length === 0));
    const chosenAnnex = multiCell[0] ?? singleCell[0] ?? null;

    if (chosenAnnex) {
      const switchCoord = pickZone0Coord(false);
      if (switchCoord) {
        secretSwitchACoord = switchCoord;
        secretSwitchCount += 1;
        const groupA = 'secret-a';
        const switchTile = grid[switchCoord.row][switchCoord.col];
        switchTile.category = 'SPECIAL';
        switchTile.specialFeature = {
          kind: 'secret_switch',
          name: 'Interruptor Secreto',
          groupId: groupA,
          activated: false,
        };
        criticalObjectiveCoords.push(switchCoord);

        const permanentScroll = rollPermanentStatScroll(rng);
        if (chosenAnnex.chambers.length > 0) {
          grid[chosenAnnex.door.row][chosenAnnex.door.col].secretAnnex = {
            groupId: groupA,
            isDoor: true,
            hiddenCategory: 'EMPTY',
          };
          const treasureIdx = chosenAnnex.chambers.length - 1;
          for (let i = 0; i < chosenAnnex.chambers.length; i += 1) {
            const ch = chosenAnnex.chambers[i];
            grid[ch.row][ch.col].secretAnnex =
              i === treasureIdx
                ? {
                    groupId: groupA,
                    isDoor: false,
                    hiddenCategory: 'POWERUP',
                    hiddenPowerup: permanentScroll,
                  }
                : {
                    groupId: groupA,
                    isDoor: false,
                    hiddenCategory: 'EMPTY',
                  };
          }
        } else {
          grid[chosenAnnex.door.row][chosenAnnex.door.col].secretAnnex = {
            groupId: groupA,
            isDoor: true,
            hiddenCategory: 'POWERUP',
            hiddenPowerup: permanentScroll,
          };
        }
      }
    }
  }

  // C. Place remaining Portal Seals (Altars & low-stealth Seal Guardians) in guaranteed Zone 0!
  const remainingSeals = Math.max(0, resolvedMods.portalSeals - portalSealsTotal);
  for (let s = 0; s < remainingSeals; s += 1) {
    const placeAsGuardian = resolvedMods.guardianSeal && !guardianPlaced;
    const sealCoord = pickZone0Coord(true, placeAsGuardian);
    if (!sealCoord) break;

    if (placeAsGuardian) {
      guardianPlaced = true;
      portalSealsTotal += 1;
      const gTile = grid[sealCoord.row][sealCoord.col];
      const gInst = createSealGuardianInstance(
        pickGuardianDef(),
        config.floor,
        config.playerCount,
        rng,
      );
      if (gInst.power > maxCriticalPower) gInst.power = maxCriticalPower;
      gTile.category = 'DANGER';
      gTile.dangerSubtype = 'MONSTER';
      gTile.monster = gInst;
      criticalObjectiveCoords.push(sealCoord);
    } else {
      portalSealsTotal += 1;
      const altarTile = grid[sealCoord.row][sealCoord.col];
      altarTile.category = 'SPECIAL';
      altarTile.specialFeature = {
        kind: 'portal_seal_altar',
        name: 'Altar de Sello',
        activated: false,
      };
      criticalObjectiveCoords.push(sealCoord);
    }
  }

  // D. Hidden Portal -> hide EXIT until Vision Obelisk (Blue mechanism) in Zone 0 is activated
  if (resolvedMods.hiddenPortal) {
    const obeliskCoord = pickZone0Coord(true);
    if (obeliskCoord) {
      portalHidden = true;
      grid[exitCoord.row][exitCoord.col].portalHidden = true;
      const obTile = grid[obeliskCoord.row][obeliskCoord.col];
      obTile.category = 'SPECIAL';
      obTile.specialFeature = {
        kind: 'portal_obelisk',
        name: 'Obelisco de Visión',
        activated: false,
      };
      criticalObjectiveCoords.push(obeliskCoord);
    }
  }

  // E. Rare Magic Wells (Yellow resource channel; scaled horizontally with entityScale for 1–4P)
  for (let w = 0; w < resolvedMods.magicWellCount; w += 1) {
    const wellCoord = pickZone0Coord(false);
    if (!wellCoord) break;
    const heal = rollMagicWellHeal(rng, resolvedMods.magicWellHeal);
    const wellTile = grid[wellCoord.row][wellCoord.col];
    wellTile.category = 'MAGIC_WELL';
    wellTile.magicWell = {
      hp: heal.hp,
      mana: heal.mana,
      used: false,
    };
  }

  // F. Milestone Boss Floors (Floors 5, 10, 15, ...): Place Boss in farthestRoom & 2–3 Ritual Altars reachable WITHOUT crossing Boss!
  if (resolvedMods.isBossFloor) {
    const archetype = getBossArchetypeForFloor(config.floor);
    const bossInstance = createBossInstance(archetype);
    if (config.playerCount === 1 && bossInstance.bossBasePower !== undefined) {
      bossInstance.bossBasePower = Math.max(
        COMBAT_BALANCE.minMonsterPower,
        bossInstance.bossBasePower + BOSS_BALANCE.BOSS_SP_POWER_OFFSET,
      );
      bossInstance.power =
        bossInstance.bossBasePower + (bossInstance.bossAltarPowerBonus ?? 0);
    }

    // Choose a tile in farthestRoom (excluding exitCoord & protectedKeys) that does not cut off other rooms
    const farthestCandidates: Coord[] = [];
    for (let r = farthestRoom.row; r < farthestRoom.row + farthestRoom.height; r += 1) {
      for (let c = farthestRoom.col; c < farthestRoom.col + farthestRoom.width; c += 1) {
        const key = coordKey({ row: r, col: c });
        if (
          grid[r][c].category === 'EMPTY' &&
          !protectedKeys.has(key) &&
          !usedSpecialKeys.has(key)
        ) {
          farthestCandidates.push({ row: r, col: c });
        }
      }
    }

    const computeReachableWithout = (blockedKey: string): Set<string> => {
      const q: Coord[] = [startCoord];
      const vis = new Set<string>([coordKey(startCoord)]);
      while (q.length > 0) {
        const curr = q.shift()!;
        for (const n of getNeighbors(curr, size, size, 'orthogonal')) {
          const nk = coordKey(n);
          if (vis.has(nk) || nk === blockedKey) continue;
          if (grid[n.row][n.col].category === 'VOID') continue;
          vis.add(nk);
          q.push(n);
        }
      }
      return vis;
    };

    const shuffledFarthest = rng.shuffle(farthestCandidates);
    let chosenBossCoord: Coord | null = null;
    let reachableWithoutBoss = new Set<string>();

    for (const cand of shuffledFarthest) {
      const vis = computeReachableWithout(coordKey(cand));
      if (vis.size >= Math.floor(zone0Distances.size * 0.72)) {
        chosenBossCoord = cand;
        reachableWithoutBoss = vis;
        break;
      }
    }
    if (!chosenBossCoord) {
      chosenBossCoord = shuffledFarthest[0] ?? pickZone0Coord(false, true);
      if (chosenBossCoord) {
        reachableWithoutBoss = computeReachableWithout(coordKey(chosenBossCoord));
      }
    }

    if (chosenBossCoord) {
      bossCoord = chosenBossCoord;
      usedSpecialKeys.add(coordKey(chosenBossCoord));
      bossName = bossInstance.name;
      bossDefinitionId = bossInstance.definitionId;

      const bossTile = grid[chosenBossCoord.row][chosenBossCoord.col];
      bossTile.category = 'DANGER';
      bossTile.dangerSubtype = 'MONSTER';
      bossTile.monster = bossInstance;
      // Floor 5 & 15 Bosses start visible once discovered, Floor 10 Shadow Stalker stays hidden at extreme stealth!
      bossTile.visibility = 'hidden';

      // Place each Ritual Altar in reachableWithoutBoss (strictly avoiding Boss tile & protected start!)
      const altarCandidates = shuffled.filter(
        (c) =>
          !usedSpecialKeys.has(coordKey(c)) &&
          reachableWithoutBoss.has(coordKey(c)) &&
          isCoordInsideAnyRoom(c, rooms) &&
          !(
            c.row >= rooms[0].row &&
            c.row < rooms[0].row + rooms[0].height &&
            c.col >= rooms[0].col &&
            c.col < rooms[0].col + rooms[0].width
          ),
      );
      const fallbackAltarCandidates = shuffled.filter(
        (c) => !usedSpecialKeys.has(coordKey(c)) && reachableWithoutBoss.has(coordKey(c)),
      );
      const altarPool = altarCandidates.length >= archetype.altars.length
        ? altarCandidates
        : [...altarCandidates, ...fallbackAltarCandidates];

      let placedCount = 0;
      for (const spec of archetype.altars) {
        const coord = altarPool.find((c) => !usedSpecialKeys.has(coordKey(c)));
        if (!coord) break;
        usedSpecialKeys.add(coordKey(coord));
        const aTile = grid[coord.row][coord.col];
        aTile.category = 'SPECIAL';
        aTile.specialFeature = {
          kind: 'ritual_altar',
          altarKind: spec.altarKind,
          name: spec.name,
          powerBonus: spec.powerBonus,
          stealthBonus: spec.stealthBonus,
          grantedTrait: spec.grantedTrait,
          isMinor: false,
          activated: false,
        };
        criticalObjectiveCoords.push(coord);
        placedCount += 1;
      }
      ritualAltarsTotal = placedCount;

      const hasReachableWell = shuffled.some((coord) => {
        const tile = grid[coord.row][coord.col];
        return (
          reachableWithoutBoss.has(coordKey(coord)) &&
          tile.category === 'MAGIC_WELL' &&
          tile.magicWell !== undefined
        );
      });
      if (!hasReachableWell) {
        const wellCoord = shuffled.find(
          (coord) =>
            reachableWithoutBoss.has(coordKey(coord)) &&
            !usedSpecialKeys.has(coordKey(coord)) &&
            grid[coord.row][coord.col].category === 'EMPTY',
        );
        if (wellCoord) {
          usedSpecialKeys.add(coordKey(wellCoord));
          const heal = rollMagicWellHeal(rng, resolvedMods.magicWellHeal);
          const wellTile = grid[wellCoord.row][wellCoord.col];
          wellTile.category = 'MAGIC_WELL';
          wellTile.magicWell = { hp: heal.hp, mana: heal.mana, used: false };
        }
      }
    }
  } else if (resolvedMods.minorRitualAltar) {
    // Minor Ritual Altar on advanced non-boss floors (6+): empowers regular floor monsters until destroyed!
    const minorCoord = pickZone0Coord(true);
    if (minorCoord) {
      const isStrength = rng.next() < 0.55;
      const traitPool = BOSS_BALANCE.minorAltarTraitPool;
      const chosenTrait = isStrength ? undefined : traitPool[rng.nextInt(traitPool.length)];
      const mTile = grid[minorCoord.row][minorCoord.col];
      mTile.category = 'SPECIAL';
      mTile.specialFeature = {
        kind: 'ritual_altar',
        altarKind: isStrength ? 'strength' : 'trait',
        name: isStrength ? 'Altar Menor de Fuerza' : 'Altar Menor de Rasgo',
        powerBonus: isStrength ? BOSS_BALANCE.minorAltarPowerBonus : undefined,
        grantedTrait: chosenTrait,
        isMinor: true,
        activated: false,
      };
      minorAltarSpec = {
        coord: minorCoord,
        altarKind: isStrength ? 'strength' : 'trait',
        powerBonus: isStrength ? BOSS_BALANCE.minorAltarPowerBonus : undefined,
        grantedTrait: chosenTrait,
      };
      criticalObjectiveCoords.push(minorCoord);
    }
  }

  // Mark switch A as used for danger/powerup filtering
  void secretSwitchACoord;
  const remainingCandidates = shuffled.filter((c) => !usedSpecialKeys.has(coordKey(c)));

  // 6. Place POWERUP tiles using weighted rarity table (ITEM_LOOT_WEIGHTS; respects minFloor & 8/8 Magic Pouch cap)
  const excludeMagicPouch = Boolean(config.excludeMagicPouch);
  const powerupTarget = Math.min(
    config.powerupCount,
    Math.max(2, Math.floor(remainingCandidates.length * 0.2)),
  );
  const powerupCoords = remainingCandidates.slice(0, powerupTarget);
  for (let i = 0; i < powerupCoords.length; i += 1) {
    const coord = powerupCoords[i];
    const tile = grid[coord.row][coord.col];
    tile.category = 'POWERUP';
    tile.powerup = rollPowerupPayload(rng, config.floor, excludeMagicPouch);
  }

  // 7. Place DANGER tiles (TRAP + tiered MONSTER) enforcing anti-softlock corridor & bottleneck rule:
  //    - Monsters with power > 1 may ONLY spawn inside rooms and NEVER in narrow 1-tile corridors.
  //    - Top-tier monsters for the floor may NEVER spawn in 1-tile corridors OR articulation points.
  const floorTierWeights = DUNGEON_BALANCE.getMonsterTierWeights(config.floor);
  const topTier = getTopTierForFloor(config.floor);
  const lowestTier = getLowestTierForFloor(config.floor);
  const nonTopMaxTier =
    floorTierWeights.length > 1
      ? (Math.max(
          lowestTier,
          ...floorTierWeights.filter((w) => w.tier < topTier).map((w) => w.tier),
        ) as MonsterTier)
      : lowestTier;
  const lowestTierLowPowerDef =
    MONSTERS_BY_TIER[lowestTier].find((m) => m.power <= 1) ??
    MONSTERS_BY_TIER[lowestTier][0] ??
    tier1Power1Def;

  const dangerCandidates = remainingCandidates.slice(powerupTarget);
  const totalDangerCount = Math.max(
    6,
    Math.min(
      Math.floor(dangerCandidates.length * 0.45),
      Math.round(dangerCandidates.length * config.dangerDensity),
    ),
  );
  const targetMonsterCount = Math.max(2, Math.round(totalDangerCount * config.monsterRatio));

  const selectedDangers = dangerCandidates.slice(0, totalDangerCount);
  const openRoomDangerCandidates = selectedDangers.filter((c) =>
    isOpenRoomBypassTile(grid, c, rooms, articulationKeys),
  );
  const bottleneckDangerCandidates = selectedDangers.filter(
    (c) => !isOpenRoomBypassTile(grid, c, rooms, articulationKeys),
  );

  let monstersPlaced = 0;

  for (const coord of openRoomDangerCandidates) {
    const tile = grid[coord.row][coord.col];
    tile.category = 'DANGER';
    if (monstersPlaced < targetMonsterCount) {
      const tier = pickWeightedTier(config.floor, rng);
      const tierPool = MONSTERS_BY_TIER[tier];
      const def = tierPool[rng.nextInt(tierPool.length)];
      tile.dangerSubtype = 'MONSTER';
      tile.monster = createMonsterInstance(
        def,
        rollProceduralMonsterTraits(def.tier, config.floor, rng),
      );
      monstersPlaced += 1;
    } else {
      tile.dangerSubtype = 'TRAP';
      tile.trapVariant = rollTrapVariant(config.floor, rng);
    }
  }

  for (const coord of bottleneckDangerCandidates) {
    const tile = grid[coord.row][coord.col];
    tile.category = 'DANGER';
    const isNarrow = !isCoordInsideAnyRoom(coord, rooms) || isNarrowCorridorTile(grid, coord);
    if (monstersPlaced < targetMonsterCount && !isNarrow) {
      // Articulation point inside a room: restrict strictly below floor's top tier (PWR 1 on Floor 1)
      const tier = pickWeightedTier(config.floor, rng, nonTopMaxTier);
      const tierPool = MONSTERS_BY_TIER[tier];
      const safeDef =
        floorTierWeights.length <= 1
          ? tier1Power1Def
          : tierPool[rng.nextInt(tierPool.length)];
      tile.dangerSubtype = 'MONSTER';
      tile.monster = createMonsterInstance(
        safeDef,
        rollProceduralMonsterTraits(safeDef.tier, config.floor, rng),
      );
      monstersPlaced += 1;
    } else {
      tile.dangerSubtype = 'TRAP';
      tile.trapVariant = rollTrapVariant(config.floor, rng);
    }
  }

  // 8. BFS critical-path & Staged Solvability Anti-Softlock Validation:
  //    Ensures EXIT, Switch A, Vision Obelisk, Altars & Seal Guardians are ALL reachable without impossible monsters!
  const allowedDefs = MONSTER_CATALOG.filter((m) => m.power <= maxCriticalPower);
  const safestDef = allowedDefs[allowedDefs.length - 1] ?? tier1Power1Def;

  for (const objectiveCoord of criticalObjectiveCoords) {
    if (!hasSafeCriticalPath(grid, startCoord, objectiveCoord, maxCriticalPower)) {
      const fallbackPath = findShortestWalkablePath(
        grid,
        startCoord,
        objectiveCoord,
        Boolean(bossCoord),
      );
      for (const coord of fallbackPath) {
        const tile = grid[coord.row][coord.col];
        if (isTileLivingMonster(tile) && tile.monster && tile.monster.power > maxCriticalPower) {
          if (tile.monster.isBoss) {
            // Never downgrade or replace the floor's Milestone Boss
            continue;
          }
          if (tile.monster.isGuardian) {
            tile.monster.power = maxCriticalPower;
          } else {
            const isNarrow =
              !isCoordInsideAnyRoom(coord, rooms) || isNarrowCorridorTile(grid, coord);
            const replacement = isNarrow ? tier1Power1Def : safestDef;
            tile.monster = createMonsterInstance(
              replacement,
              rollProceduralMonsterTraits(replacement.tier, config.floor, rng),
            );
          }
        }
      }
    }
  }

  // Final staged dependency check (including switched secret rooms!)
  const solvability = validateFloorSolvability(grid, startCoord, exitCoord, maxCriticalPower);
  if (!solvability.solvable) {
    // Safety fallback: clamp any oversized monster inside secretAnnexes to maxCriticalPower
    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) {
        const mon = grid[r][c].secretAnnex?.hiddenMonster;
        if (mon && mon.power > maxCriticalPower) {
          mon.power = maxCriticalPower;
        }
      }
    }
  }

  // Apply Minor Ritual Altar buff (if present on Floor 6+) to living non-boss room monsters
  // (never pushes narrow-corridor monsters above PWR 1 and never gives traits to Tier 1 monsters)
  if (minorAltarSpec) {
    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) {
        const t = grid[r][c];
        if (!isTileLivingMonster(t) || !t.monster || t.monster.isBoss) continue;
        const isNarrow =
          !isCoordInsideAnyRoom({ row: r, col: c }, rooms) || isNarrowCorridorTile(grid, { row: r, col: c });
        if (minorAltarSpec.altarKind === 'strength' && minorAltarSpec.powerBonus) {
          if (isNarrow) continue;
          t.monster.power += minorAltarSpec.powerBonus;
          t.monster.altarMinionPowerBonus =
            (t.monster.altarMinionPowerBonus ?? 0) + minorAltarSpec.powerBonus;
        } else if (
          minorAltarSpec.altarKind === 'trait' &&
          minorAltarSpec.grantedTrait &&
          t.monster.tier >= 2 &&
          !t.monster.abilities.includes(minorAltarSpec.grantedTrait)
        ) {
          t.monster.abilities.push(minorAltarSpec.grantedTrait);
          t.monster.altarMinionTrait = minorAltarSpec.grantedTrait;
        }
      }
    }
  }

  // Final Anti-Bottleneck Enforcement Pass:
  // No top-tier non-boss living monster may remain on a 1-tile corridor or articulation point.
  const openBypassSwapPool: Coord[] = rng.shuffle(
    placementCandidates.filter((c) => isOpenRoomBypassTile(grid, c, rooms, articulationKeys)),
  );
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const tile = grid[r][c];
      if (!isTileLivingMonster(tile) || !tile.monster || tile.monster.isBoss) continue;
      if (!isTopTierMonsterForFloor(tile.monster, config.floor)) continue;
      const coord: Coord = { row: r, col: c };
      const isBottleneck =
        isNarrowCorridorTile(grid, coord) || articulationKeys.has(coordKey(coord));
      if (!isBottleneck) continue;

      const swapCoord = openBypassSwapPool.find((sc) => {
        const st = grid[sc.row][sc.col];
        if (sc.row === r && sc.col === c) return false;
        if (st.category === 'EMPTY') return true;
        if (st.category === 'DANGER' && st.dangerSubtype === 'TRAP' && !st.disarmed && !st.destroyed) {
          return true;
        }
        if (
          isTileLivingMonster(st) &&
          st.monster &&
          !st.monster.isBoss &&
          !st.monster.isGuardian &&
          !isTopTierMonsterForFloor(st.monster, config.floor)
        ) {
          return true;
        }
        return false;
      });

      if (swapCoord) {
        const st = grid[swapCoord.row][swapCoord.col];
        const prevMonster = tile.monster;
        if (st.category === 'EMPTY') {
          st.category = 'DANGER';
          st.dangerSubtype = 'MONSTER';
          st.monster = prevMonster;
          tile.category = 'EMPTY';
          tile.dangerSubtype = undefined;
          tile.monster = undefined;
        } else if (st.category === 'DANGER' && st.dangerSubtype === 'TRAP') {
          const prevTrapVariant = st.trapVariant;
          st.dangerSubtype = 'MONSTER';
          st.monster = prevMonster;
          st.trapVariant = undefined;
          tile.dangerSubtype = 'TRAP';
          tile.trapVariant = prevTrapVariant;
          tile.monster = undefined;
        } else if (isTileLivingMonster(st) && st.monster) {
          const otherMonster = st.monster;
          st.monster = prevMonster;
          tile.monster = otherMonster;
        }
      } else {
        const preserveGuardian = Boolean(tile.monster.isGuardian);
        const preserveSeal = Boolean(tile.monster.holdsSeal);
        const downgradeDef =
          floorTierWeights.length <= 1 || isNarrowCorridorTile(grid, coord)
            ? tier1Power1Def
            : lowestTierLowPowerDef;
        const downgraded = createMonsterInstance(
          downgradeDef,
          rollProceduralMonsterTraits(downgradeDef.tier, config.floor, rng),
        );
        if (preserveGuardian) downgraded.isGuardian = true;
        if (preserveSeal) downgraded.holdsSeal = true;
        tile.monster = downgraded;
      }
    }
  }

  // 9. Compute radar signals across all non-VOID tiles
  computeRadarSignals(grid);

  const isBossFloorActive = Boolean(resolvedMods.isBossFloor && bossCoord);
  const portalSealed = isBossFloorActive || portalSealsTotal > 0;
  const floorMechanics: FloorMechanicsState = {
    biomeId: resolvedMods.biomeId,
    portalSealed,
    portalSealsTotal,
    portalSealsBroken: 0,
    portalKeyCollected: !portalSealed,
    portalHidden,
    portalRevealed: false,
    hasSecretSwitch: secretSwitchCount > 0,
    secretPassageOpened: false,
    secretSwitchCount,
    secretPassagesOpened: 0,
    isBossFloor: isBossFloorActive,
    bossName,
    bossDefinitionId,
    bossDefeated: !isBossFloorActive,
    ritualAltarsTotal,
    ritualAltarsRemaining: ritualAltarsTotal,
    hasMinorRitualAltar: Boolean(minorAltarSpec),
    minorRitualAltarActive: Boolean(minorAltarSpec),
  };

  return {
    grid,
    rooms,
    startCoord,
    startSpawns,
    exitCoord,
    floorMechanics,
  };
}
