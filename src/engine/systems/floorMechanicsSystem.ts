import { DUNGEON_BALANCE, FLOOR_MECHANICS_BALANCE, MULTIPLAYER_SCALING } from '../config/balance';
import { PERMANENT_SCROLL_ITEM_IDS } from '../data/items';
import {
  MONSTERS_BY_TIER,
  createMonsterInstance,
  rollProceduralMonsterTraits,
} from '../data/monsters';
import { cloneGrid, coordKey, getNeighbors, isTileLivingMonster } from '../grid';
import type { SeededRNG } from '../rng';
import type {
  BiomeId,
  Coord,
  FloorConfig,
  FloorModifiers,
  HeroState,
  MonsterDefinition,
  PowerupPayload,
  Tile,
  TileMonsterInstance,
} from '../types';

export interface ResolvedFloorModifiers {
  biomeId: BiomeId;
  portalSeals: 0 | 1 | 2;
  guardianSeal: boolean;
  hiddenPortal: boolean;
  secretSwitch: boolean;
  secretRoomType: 'small' | 'full' | 'chained';
  magicWell: boolean;
  magicWellCount: number;
  magicWellHeal?: { hp: number; mana: number };
}

/**
 * Resolves Parche 9A.1/9A.2 floor modifiers (and future Hito 9B Biomes/Expeditions):
 * - Explicit flags inside `floorConfig.modifiers` are obeyed deterministically.
 * - Magic Well spawn rate & count scale horizontally with `MULTIPLAYER_SCALING.entityScale`.
 * - Standard-mode pacing curve:
 *   * Floor 1: clean exploration (0 seals, no hidden portal, optional small secret annex only).
 *   * Floors 2-3: 1 active portal mechanic (1-seal Altar/Guardian OR Hidden Portal) + chance of small/full secret room.
 *   * Floors 4+: 2-seal portals & chained Switch -> Full Secret Room -> Seal/Guardian.
 */
export function resolveFloorModifiers(
  floor: number,
  floorConfig: FloorConfig | undefined,
  rng: SeededRNG,
  playerCount = 1,
): ResolvedFloorModifiers {
  const mods: FloorModifiers = floorConfig?.modifiers ?? {};
  const biomeId: BiomeId = floorConfig?.biomeId ?? 'standard';
  const safePlayers = Math.max(1, Math.min(4, Math.floor(playerCount)));
  const entityScale = MULTIPLAYER_SCALING.entityScale[safePlayers] ?? 1.0;

  // Magic Well roll (rare recovery resource, scaled horizontally by party entityScale)
  const baseWellChance = Math.min(
    FLOOR_MECHANICS_BALANCE.magicWellMaxChance,
    FLOOR_MECHANICS_BALANCE.magicWellBaseChance + Math.max(0, floor - 1) * 0.03,
  );
  let magicWellCount = 0;
  if (typeof mods.magicWell === 'boolean') {
    magicWellCount = mods.magicWell ? 1 : 0;
  } else {
    const firstChance = Math.min(0.85, baseWellChance * entityScale);
    if (rng.next() < firstChance) {
      magicWellCount = 1;
      if (safePlayers >= 3 && entityScale > 1.5) {
        const extraChance = Math.min(0.5, baseWellChance * (entityScale - 1.0));
        if (rng.next() < extraChance) {
          magicWellCount = Math.min(MULTIPLAYER_SCALING.maxCoopMagicWells, 2);
        }
      }
    }
  }
  const magicWell = magicWellCount > 0;

  // Portal seals & hidden portal resolution
  let portalSeals: 0 | 1 | 2 = 0;
  let hiddenPortal = false;

  const hasExplicitPortalMod =
    typeof mods.portalSeals === 'number' ||
    typeof mods.sealedPortal === 'boolean' ||
    typeof mods.hiddenPortal === 'boolean';

  if (hasExplicitPortalMod) {
    if (typeof mods.portalSeals === 'number') {
      portalSeals = Math.max(0, Math.min(2, Math.round(mods.portalSeals))) as 0 | 1 | 2;
    } else if (mods.sealedPortal) {
      portalSeals = 1;
    }
    hiddenPortal = Boolean(mods.hiddenPortal);
  } else if (floor >= FLOOR_MECHANICS_BALANCE.minFloorForComplexMechanics) {
    const sealedP = FLOOR_MECHANICS_BALANCE.sealedPortalChance(floor);
    const hiddenP = FLOOR_MECHANICS_BALANCE.hiddenPortalChance(floor);
    const roll = rng.next();
    if (roll < sealedP) {
      const wantsTwo =
        floor >= FLOOR_MECHANICS_BALANCE.minFloorForTwoSeals &&
        rng.next() < FLOOR_MECHANICS_BALANCE.twoSealsConditionalChance(floor);
      portalSeals = wantsTwo ? 2 : 1;
    } else if (roll < sealedP + hiddenP) {
      hiddenPortal = true;
    }
  }

  const guardianSeal =
    portalSeals > 0
      ? typeof mods.guardianSeal === 'boolean'
        ? mods.guardianSeal
        : rng.next() < FLOOR_MECHANICS_BALANCE.guardianSealConditionalChance(floor)
      : false;

  // Secret Switch & Secret Room style
  const secretSwitch =
    typeof mods.secretSwitch === 'boolean'
      ? mods.secretSwitch
      : rng.next() < FLOOR_MECHANICS_BALANCE.secretSwitchChance(floor);

  let secretRoomType: 'small' | 'full' | 'chained' = 'small';
  if (mods.secretRoomType) {
    secretRoomType = mods.secretRoomType;
  } else if (secretSwitch) {
    if (floor < FLOOR_MECHANICS_BALANCE.minFloorForComplexMechanics) {
      secretRoomType = 'small';
    } else if (
      floor >= FLOOR_MECHANICS_BALANCE.minFloorForTwoSeals &&
      portalSeals >= 2 &&
      rng.next() < 0.65
    ) {
      secretRoomType = 'chained';
    } else if (rng.next() < FLOOR_MECHANICS_BALANCE.fullSecretRoomConditionalChance(floor)) {
      secretRoomType = 'full';
    } else {
      secretRoomType = 'small';
    }
  }

  return {
    biomeId,
    portalSeals,
    guardianSeal,
    hiddenPortal,
    secretSwitch,
    secretRoomType,
    magicWell,
    magicWellCount,
    magicWellHeal: mods.magicWellHeal,
  };
}

/**
 * Rolls HP/MP recovery amounts (1..3 combinations; +3/+3 is rarest) for a Magic Well.
 */
export function rollMagicWellHeal(
  rng: SeededRNG,
  override?: { hp: number; mana: number },
): { hp: number; mana: number } {
  if (override) {
    return {
      hp: Math.max(1, Math.min(3, Math.round(override.hp))),
      mana: Math.max(1, Math.min(3, Math.round(override.mana))),
    };
  }
  const presets = FLOOR_MECHANICS_BALANCE.magicWellPresets;
  const totalWeight = presets.reduce((sum, p) => sum + p.weight, 0);
  let roll = rng.next() * totalWeight;
  for (const preset of presets) {
    roll -= preset.weight;
    if (roll <= 0) {
      return { hp: preset.hp, mana: preset.mana };
    }
  }
  return { hp: presets[0].hp, mana: presets[0].mana };
}

/**
 * Parche 9A.1: Permanent Stat Scrolls are now normal Inventory Consumables (`scroll_*`),
 * so players can store them, activate them on demand, or drop them to share with allies in MP.
 */
export function rollPermanentStatScroll(
  rng: SeededRNG,
): Extract<PowerupPayload, { kind: 'consumable' }> {
  const itemId = PERMANENT_SCROLL_ITEM_IDS[rng.nextInt(PERMANENT_SCROLL_ITEM_IDS.length)];
  return {
    kind: 'consumable',
    itemId,
  };
}

/**
 * Computes the weighted average monster stealth for a given `floor`
 * (Parche 9A.2: identical monster strength & Tier curve for 1P–4P).
 */
export function computeFloorAverageStealth(floor: number, _playerCount = 1): number {
  const weights = DUNGEON_BALANCE.getMonsterTierWeights(floor);
  let weightedSum = 0;
  let totalWeight = 0;
  for (const entry of weights) {
    const pool = MONSTERS_BY_TIER[entry.tier];
    if (!pool || pool.length === 0) continue;
    const tierAvg = pool.reduce((s, m) => s + m.stealth, 0) / pool.length;
    weightedSum += tierAvg * entry.weight;
    totalWeight += entry.weight;
  }
  return totalWeight > 0 ? weightedSum / totalWeight : 2;
}

/**
 * Creates a Seal Guardian monster with noticeably LOWER stealth than the floor average
 * (`min(baseStealth - 2, floorAvgStealth - 2)`, min 0) so players reliably detect it
 * instead of being punished by ambiguous purple clues.
 * Parche 9A.2: Zero multiplayer power/stealth inflation (same strength as Single Player).
 */
export function createSealGuardianInstance(
  def: MonsterDefinition,
  floor: number,
  _playerCount = 1,
  rng?: SeededRNG,
): TileMonsterInstance {
  const traits = rng ? rollProceduralMonsterTraits(def.tier, floor, rng) : [];
  const base = createMonsterInstance(def, traits);
  const floorAvg = computeFloorAverageStealth(floor);
  const reduction = FLOOR_MECHANICS_BALANCE.guardianStealthReduction;
  const reducedStealth = Math.max(
    0,
    Math.min(base.stealth - reduction, Math.floor(floorAvg) - reduction),
  );

  return {
    ...base,
    stealth: reducedStealth,
    isGuardian: true,
    holdsSeal: true,
  };
}

/**
 * Drinks from an active Magic Well, restoring up to `well.hp` HP and `well.mana` MP
 * (capped at hero maxHp/maxMana), cleansing any active Curse (`isCursed = false`),
 * and marking the well as dry (`used = true`). Works even if HP and MP are full!
 */
export function drinkFromMagicWell(
  hero: HeroState,
  tile: Tile,
): {
  ok: boolean;
  hero: HeroState;
  hpRestored: number;
  manaRestored: number;
  wellHp: number;
  wellMana: number;
  curseCleansed: boolean;
  blindCleansed: boolean;
} {
  if (tile.category !== 'MAGIC_WELL' || !tile.magicWell || tile.magicWell.used) {
    return {
      ok: false,
      hero,
      hpRestored: 0,
      manaRestored: 0,
      wellHp: 0,
      wellMana: 0,
      curseCleansed: false,
      blindCleansed: false,
    };
  }

  const { hp: wellHp, mana: wellMana } = tile.magicWell;
  const nextHp = Math.min(hero.maxHp, hero.hp + wellHp);
  const nextMana = Math.min(hero.maxMana, hero.mana + wellMana);
  const hpRestored = Math.max(0, nextHp - hero.hp);
  const manaRestored = Math.max(0, nextMana - hero.mana);
  const curseCleansed = Boolean(hero.isCursed);
  const blindCleansed = Boolean(hero.isBlinded);

  tile.magicWell = {
    ...tile.magicWell,
    used: true,
  };
  tile.collected = true;

  return {
    ok: true,
    hero: {
      ...hero,
      hp: nextHp,
      mana: nextMana,
      isCursed: false,
      isBlinded: false,
    },
    hpRestored,
    manaRestored,
    wellHp,
    wellMana,
    curseCleansed,
    blindCleansed,
  };
}

/**
 * Opens EVERY closed `secretAnnex` barrier/room tile matching `groupId` in `grid`.
 * - Door barriers (`isDoor === true`) become revealed immediately with `justUnlocked = true`.
 * - Interior room tiles become walkable (`hidden`) with `justUnlocked = true` so their
 *   outline glows without spoiling hidden traps/monsters inside.
 * Caller MUST invoke `computeRadarSignals(grid)` right after!
 */
export function openSecretGroupInGrid(
  grid: Tile[][],
  groupId?: string,
): {
  opened: boolean;
  doorAt: Coord | null;
  doorCoords: Coord[];
  isFullRoom: boolean;
  revealedCoords: Coord[];
} {
  const doorCoords: Coord[] = [];
  const revealedCoords: Coord[] = [];
  let unlockedCount = 0;

  for (let row = 0; row < grid.length; row += 1) {
    for (let col = 0; col < grid[row].length; col += 1) {
      const tile = grid[row][col];
      if (!tile.secretAnnex) continue;
      if (groupId && tile.secretAnnex.groupId !== groupId) continue;

      const annex = tile.secretAnnex;
      tile.category = annex.hiddenCategory;
      tile.dangerSubtype = annex.hiddenDangerSubtype;
      tile.trapVariant = annex.hiddenTrapVariant;
      tile.monster = annex.hiddenMonster
        ? { ...annex.hiddenMonster, abilities: [...annex.hiddenMonster.abilities] }
        : undefined;
      tile.powerup = annex.hiddenPowerup ? { ...annex.hiddenPowerup } : undefined;
      tile.specialFeature = annex.hiddenSpecialFeature
        ? { ...annex.hiddenSpecialFeature }
        : undefined;
      tile.secretAnnex = undefined;
      tile.sealed = false;
      tile.collected = false;
      tile.disarmed = false;
      tile.destroyed = false;
      tile.justUnlocked = true;
      unlockedCount += 1;

      if (annex.isDoor) {
        doorCoords.push({ row, col });
        tile.visibility = 'revealed';
        revealedCoords.push({ row, col });
      } else {
        tile.visibility = 'hidden';
      }
    }
  }

  return {
    opened: doorCoords.length > 0,
    doorAt: doorCoords[0] ?? null,
    doorCoords,
    isFullRoom: unlockedCount >= 5,
    revealedCoords,
  };
}

export interface FloorSolvabilityReport {
  solvable: boolean;
  reachableSwitches: number;
  totalSwitches: number;
  reachableSeals: number;
  totalSeals: number;
  obeliskReachable: boolean;
  exitReachable: boolean;
}

/**
 * Parche 9A.1 Mathematical Anti-Softlock Validator (Staged Dependency BFS):
 * Simulates traversing from `startCoord` over non-VOID tiles (respecting `maxAllowedPower`),
 * iteratively triggering every reachable `secret_switch` (opening its barriers) until a fixed
 * point is reached, and verifies that EVERY required Seal Altar, Seal Guardian, Vision Obelisk,
 * Secret Switch, and the EXIT portal are reachable without any circular dependency lock!
 */
export function validateFloorSolvability(
  grid: readonly (readonly Tile[])[],
  startCoord: Coord,
  exitCoord: Coord,
  maxAllowedPower: number = Infinity,
): FloorSolvabilityReport {
  const simGrid = cloneGrid(grid);
  const rows = simGrid.length;
  const cols = simGrid[0]?.length ?? 0;

  const activatedGroups = new Set<string>();
  let visited = new Set<string>();

  const runPass = (): boolean => {
    visited = new Set<string>([coordKey(startCoord)]);
    const queue: Coord[] = [startCoord];
    let openedNewGroup = false;

    while (queue.length > 0) {
      const current = queue.shift()!;
      const curTile = simGrid[current.row][current.col];

      // Trigger any reachable secret switch in simulation
      if (
        curTile.category === 'SPECIAL' &&
        curTile.specialFeature?.kind === 'secret_switch' &&
        !activatedGroups.has(curTile.specialFeature.groupId)
      ) {
        activatedGroups.add(curTile.specialFeature.groupId);
        openSecretGroupInGrid(simGrid, curTile.specialFeature.groupId);
        openedNewGroup = true;
      }

      for (const n of getNeighbors(current, rows, cols, 'orthogonal')) {
        const key = coordKey(n);
        if (visited.has(key)) continue;
        const nTile = simGrid[n.row][n.col];
        if (nTile.category === 'VOID') continue;
        if (
          isTileLivingMonster(nTile) &&
          nTile.monster &&
          nTile.monster.power > maxAllowedPower
        ) {
          continue;
        }
        visited.add(key);
        queue.push(n);
      }
    }

    return openedNewGroup;
  };

  // Fixed-point loop across switch dependency chains (e.g., Switch A -> Room -> Switch B -> Annex)
  let guard = 0;
  while (runPass() && guard < 10) {
    guard += 1;
  }

  let totalSwitches = 0;
  let reachableSwitches = 0;
  let totalSeals = 0;
  let reachableSeals = 0;
  let hasObelisk = false;
  let obeliskReachable = true;

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const t = simGrid[r][c];
      const key = coordKey({ row: r, col: c });
      const isReachable = visited.has(key);

      if (t.category === 'VOID' && t.secretAnnex) {
        // Still locked behind an unreachable switch!
        if (t.secretAnnex.hiddenSpecialFeature?.kind === 'secret_switch') {
          totalSwitches += 1;
        } else if (t.secretAnnex.hiddenSpecialFeature?.kind === 'portal_seal_altar') {
          totalSeals += 1;
        } else if (t.secretAnnex.hiddenSpecialFeature?.kind === 'portal_obelisk') {
          hasObelisk = true;
          obeliskReachable = false;
        } else if (t.secretAnnex.hiddenMonster?.holdsSeal) {
          totalSeals += 1;
        }
        continue;
      }

      if (t.category === 'SPECIAL' && t.specialFeature) {
        if (t.specialFeature.kind === 'secret_switch') {
          totalSwitches += 1;
          if (isReachable) reachableSwitches += 1;
        } else if (t.specialFeature.kind === 'portal_seal_altar') {
          totalSeals += 1;
          if (isReachable) reachableSeals += 1;
        } else if (t.specialFeature.kind === 'portal_obelisk') {
          hasObelisk = true;
          obeliskReachable = isReachable;
        }
      } else if (isTileLivingMonster(t) && t.monster?.holdsSeal) {
        totalSeals += 1;
        if (isReachable) reachableSeals += 1;
      }
    }
  }

  const exitReachable = visited.has(coordKey(exitCoord));
  const solvable =
    exitReachable &&
    reachableSwitches === totalSwitches &&
    reachableSeals === totalSeals &&
    (!hasObelisk || obeliskReachable);

  return {
    solvable,
    reachableSwitches,
    totalSwitches,
    reachableSeals,
    totalSeals,
    obeliskReachable: !hasObelisk || obeliskReachable,
    exitReachable,
  };
}
