import { MANA_BALANCE, PERCEPTION_BALANCE } from '../config/balance';
import { getNeighbors, isTileActiveTrap, isTileLivingMonster } from '../grid';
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
 * Deterministic 3-level perception evaluation:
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
  effectivePerception: number;
  outcome: 'trap_revealed' | 'full' | 'shadow' | 'undetected_monster' | 'no_danger';
  monsterName?: string;
  power?: number;
}

/**
 * Enhanced Sello Rúnico inspection on an unsealed hidden tile (+2 PER):
 * - TRAP: visually reveals trap on this single tile (`radarScanned = true`) + safety lock (`sealed = true`)
 * - MONSTER: evaluates 3-level perception with `+2 PER` (full / shadow '?' / undetected with seal)
 * - NO DANGER (empty / item / exit): leaves unsealed and reports no danger present
 */
export function inspectHiddenTileWithRuneSeal(
  tile: Tile,
  basePerception: number,
): RuneSealHiddenResult {
  const effectivePerception = basePerception + MANA_BALANCE.runeSealPerceptionBonus;

  if (isTileActiveTrap(tile)) {
    tile.radarScanned = true;
    tile.sealed = true;
    return {
      effectivePerception,
      outcome: 'trap_revealed',
    };
  }

  if (isTileLivingMonster(tile) && tile.monster) {
    const inspection = inspectTileWithPerception(tile, effectivePerception);
    if (inspection.newLevel === 'full') {
      return {
        effectivePerception,
        outcome: 'full',
        monsterName: inspection.monsterName,
        power: inspection.power,
      };
    }
    if (inspection.newLevel === 'shadow') {
      return {
        effectivePerception,
        outcome: 'shadow',
      };
    }
    // Stealth too high (difference >= 3): keep red safety seal on hidden tile
    tile.sealed = true;
    return {
      effectivePerception,
      outcome: 'undetected_monster',
    };
  }

  // No danger on this tile (empty, powerup, exit)
  tile.sealed = false;
  return {
    effectivePerception,
    outcome: 'no_danger',
  };
}

export interface RuneSealShadowResult {
  effectivePerception: number;
  outcome: 'full' | 'still_shadow';
  monsterName?: string;
  power?: number;
}

/**
 * Deep Sello Rúnico inspection directly on a Shadow Monster ('?') with +4 PER:
 * Upgrades to full reveal (sprite + exact POWER + traits) if `diff <= 0`.
 */
export function inspectShadowMonsterWithRuneSeal(
  tile: Tile,
  basePerception: number,
): RuneSealShadowResult {
  const effectivePerception =
    basePerception + MANA_BALANCE.shadowInspectPerceptionBonus;
  const inspection = inspectTileWithPerception(tile, effectivePerception);

  if (inspection.newLevel === 'full') {
    return {
      effectivePerception,
      outcome: 'full',
      monsterName: inspection.monsterName,
      power: inspection.power,
    };
  }

  return {
    effectivePerception,
    outcome: 'still_shadow',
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
