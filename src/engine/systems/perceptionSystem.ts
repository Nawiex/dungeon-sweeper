import { PERCEPTION_BALANCE } from '../config/balance';
import { BIOME_BALANCE } from '../config/biomeBalance';
import {
  floodFillReveal,
  getNeighbors,
  isTileActiveLava,
  isTileActiveTrap,
  isTileLivingMonster,
} from '../grid';
import type { Coord, MonsterRevealLevel, Tile } from '../types';

export interface DetectedMonsterEntry {
  at: Coord;
  level: 'shadow' | 'full';
  monsterName?: string;
  power?: number;
}

const REVEAL_RANK: Record<MonsterRevealLevel, number> = {
  hidden: 0,
  shadow: 1,
  full: 2,
};

/**
 * Deterministic 3-level passive perception evaluation (used while walking in 3x3):
 * `difference = monsterStealth - effectivePerception`
 * - difference <= 0      -> 'full'   (complete reveal: sprite + exact POWER + traits)
 * - difference is 1 or 2 -> 'shadow' (dark silhouette + glowing eyes + '?')
 * - difference >= 3      -> 'hidden' (undetectable under fog)
 */
export function evaluatePerceptionLevel(
  effectivePerception: number,
  monsterStealth: number,
): MonsterRevealLevel {
  const diff = monsterStealth - effectivePerception;
  if (diff <= 0) return 'full';
  if (diff <= PERCEPTION_BALANCE.shadowMaxStealthDiff) return 'shadow';
  return 'hidden';
}

export interface TileInspectionResult {
  upgraded: boolean;
  newLevel: MonsterRevealLevel;
  monsterName?: string;
  power?: number;
}

/**
 * Inspects a single tile with `effectivePerception`.
 * Strictly monotonic: never downgrades a monster's reveal level.
 */
export function inspectTileWithPerception(
  tile: Tile,
  effectivePerception: number,
): TileInspectionResult {
  if (!isTileLivingMonster(tile) || !tile.monster) {
    return { upgraded: false, newLevel: 'hidden' };
  }

  const evaluated = evaluatePerceptionLevel(effectivePerception, tile.monster.stealth);
  if (REVEAL_RANK[evaluated] > REVEAL_RANK[tile.monster.revealLevel]) {
    tile.monster.revealLevel = evaluated;
    tile.visibility = 'revealed';
    tile.sealed = false;

    return {
      upgraded: true,
      newLevel: evaluated,
      monsterName: evaluated === 'full' ? tile.monster.name : undefined,
      power: evaluated === 'full' ? tile.monster.power : undefined,
    };
  }

  return {
    upgraded: false,
    newLevel: tile.monster.revealLevel,
    monsterName: tile.monster.revealLevel === 'full' ? tile.monster.name : undefined,
    power: tile.monster.revealLevel === 'full' ? tile.monster.power : undefined,
  };
}

export interface RuneSealHiddenResult {
  outcome: 'safe_revealed' | 'trap_revealed' | 'shadow' | 'full';
  isLava?: boolean;
  revealedCategory?: 'EMPTY' | 'POWERUP' | 'EXIT' | 'MAGIC_WELL' | 'SPECIAL';
  revealedCoords?: Coord[];
  monsterName?: string;
  power?: number;
}

/**
 * Hito 8E Deterministic Layered Runa de Exploración (1 MP) on an unsealed hidden tile:
 * 1. Safe tile (EMPTY, POWERUP, or EXIT): permanently revealed immediately (flood-fills empty 0-signal areas).
 * 2. Hidden active TRAP: permanently revealed as a trap (`radarScanned = true`) + safety sealed (`sealed = true`).
 * 3. Hidden living MONSTER:
 *    - Standard hero: guaranteed reveal as Shadow Monster ('?'), never failing or wasting Mana.
 *    - Mage Lv 5+ Passive (`instantFullRevealMonster = true`): skips Shadow ('?') and reveals COMPLETELY in 1 cast!
 */
export function inspectHiddenTileWithRuneSeal(
  grid: Tile[][],
  target: Coord,
  instantFullRevealMonster = false,
): RuneSealHiddenResult {
  const tile = grid[target.row][target.col];

  // Layer 2: Hidden Trap or Lava -> permanently revealed & sealed
  if (isTileActiveLava(tile)) {
    tile.visibility = 'revealed';
    tile.radarScanned = true;
    tile.sealed = true;
    return {
      outcome: 'trap_revealed',
      isLava: true,
    };
  }

  if (isTileActiveTrap(tile)) {
    tile.radarScanned = true;
    tile.sealed = true;
    return {
      outcome: 'trap_revealed',
    };
  }

  // Layer 3: Hidden Monster -> guaranteed Shadow ('?'), or instant FULL reveal for Mage Lv 5+ Passive!
  if (isTileLivingMonster(tile) && tile.monster) {
    if (instantFullRevealMonster) {
      tile.monster.revealLevel = 'full';
      tile.visibility = 'revealed';
      tile.sealed = false;
      return {
        outcome: 'full',
        monsterName: tile.monster.name,
        power: tile.monster.power,
      };
    }
    tile.monster.revealLevel = 'shadow';
    tile.visibility = 'revealed';
    tile.sealed = false;
    return {
      outcome: 'shadow',
    };
  }

  // Layer 1: Safe tile (visible EXIT, SPECIAL, MAGIC_WELL, POWERUP, or EMPTY) -> permanently revealed immediately
  if (tile.category === 'EXIT' && !tile.portalHidden) {
    tile.visibility = 'revealed';
    tile.sealed = false;
    return {
      outcome: 'safe_revealed',
      revealedCategory: 'EXIT',
      revealedCoords: [target],
    };
  }

  if (tile.category === 'SPECIAL' && tile.specialFeature) {
    tile.visibility = 'revealed';
    tile.sealed = false;
    return {
      outcome: 'safe_revealed',
      revealedCategory: 'SPECIAL',
      revealedCoords: [target],
    };
  }

  if (tile.category === 'MAGIC_WELL' && tile.magicWell) {
    tile.visibility = 'revealed';
    tile.sealed = false;
    return {
      outcome: 'safe_revealed',
      revealedCategory: 'MAGIC_WELL',
      revealedCoords: [target],
    };
  }

  if (tile.category === 'POWERUP' && !tile.collected) {
    tile.visibility = 'revealed';
    tile.sealed = false;
    return {
      outcome: 'safe_revealed',
      revealedCategory: 'POWERUP',
      revealedCoords: [target],
    };
  }

  const revealedCoords = floodFillReveal(grid, target);
  if (tile.visibility !== 'revealed') {
    tile.visibility = 'revealed';
    tile.sealed = false;
  }

  return {
    outcome: 'safe_revealed',
    revealedCategory: 'EMPTY',
    revealedCoords: revealedCoords.length > 0 ? revealedCoords : [target],
  };
}

export interface RuneSealShadowResult {
  outcome: 'full';
  monsterName: string;
  power: number;
}

/**
 * Hito 8E Layer 4 — Second Runa de Exploración (1 MP) cast directly on a Shadow Monster ('?'):
 * Deterministically reveals the monster COMPLETELY (real sprite, exact POWER, and traits).
 */
export function inspectShadowMonsterWithRuneSeal(tile: Tile): RuneSealShadowResult {
  if (isTileLivingMonster(tile) && tile.monster) {
    tile.monster.revealLevel = 'full';
    tile.visibility = 'revealed';
    tile.sealed = false;
    return {
      outcome: 'full',
      monsterName: tile.monster.name,
      power: tile.monster.power,
    };
  }

  return {
    outcome: 'full',
    monsterName: 'Monstruo',
    power: 1,
  };
}

/**
 * Passive adjacent 3-level perception scan around `heroPosition`.
 */
export function runPerceptionDetection(
  grid: Tile[][],
  heroPosition: Coord,
  heroPerception: number,
): DetectedMonsterEntry[] {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const neighbors = getNeighbors(
    heroPosition,
    rows,
    cols,
    PERCEPTION_BALANCE.detectionNeighborhood,
  );

  const detected: DetectedMonsterEntry[] = [];

  for (const coord of neighbors) {
    const tile = grid[coord.row][coord.col];
    if (!isTileLivingMonster(tile) || !tile.monster) continue;
    if (tile.monster.revealLevel === 'full') continue;

    const result = inspectTileWithPerception(tile, heroPerception);
    if (result.upgraded && (result.newLevel === 'shadow' || result.newLevel === 'full')) {
      detected.push({
        at: coord,
        level: result.newLevel,
        monsterName: result.monsterName,
        power: result.power,
      });
    }
  }

  return detected;
}

/**
 * Passive perception scan for adjacent hidden Lava tiles (Hito 10C).
 * Reveals lava permanently when `heroPerception >= (tile.lavaStealth ?? BIOME_BALANCE.lava.stealth)`.
 */
export function runLavaPerceptionDetection(
  grid: Tile[][],
  heroPosition: Coord,
  heroPerception: number,
): Coord[] {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const neighbors = getNeighbors(
    heroPosition,
    rows,
    cols,
    PERCEPTION_BALANCE.detectionNeighborhood,
  );
  const revealed: Coord[] = [];

  for (const coord of neighbors) {
    const tile = grid[coord.row][coord.col];
    if (!isTileActiveLava(tile) || tile.visibility === 'revealed') continue;
    const stealth = tile.lavaStealth ?? BIOME_BALANCE.lava.stealth;
    if (heroPerception >= stealth) {
      tile.visibility = 'revealed';
      tile.radarScanned = true;
      tile.sealed = false;
      revealed.push(coord);
    }
  }

  return revealed;
}
