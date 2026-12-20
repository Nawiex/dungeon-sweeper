import {
  CAMPFIRE_SUPPLY_POOL,
  COMBAT_BALANCE,
  DUNGEON_BALANCE,
  INVENTORY_BALANCE,
  ITEM_LOOT_WEIGHTS,
  JOB_BALANCE,
  MAX_INVENTORY_SLOTS,
  PHOENIX_CAMPFIRE_SUPPLY,
  PROGRESSION_BALANCE,
  STARTING_SUPPLY_POOL,
  SUPPLY_RARITY_WEIGHTS,
} from '../config/balance';
import { getItemDefinition } from '../data/items';
import { isAbilityUnlocked } from '../data/jobs';
import {
  floodFillReveal,
  getNeighbors,
  isInBounds,
  isOctagonallyAdjacent,
  isTileActiveTrap,
  isTileLivingMonster,
  isWithin3x3Inclusive,
} from '../grid';
import type { SeededRNG } from '../rng';
import type {
  CampfireSupplyId,
  CampfireSupplyOption,
  ConsumableItemId,
  Coord,
  HeroFacing,
  HeroState,
  JobId,
  MonsterVisualId,
  Tile,
  TrapVariant,
} from '../types';
import { addConsumableToInventory, applyPassiveItem } from './inventorySystem';
import type { DetectedMonsterEntry } from './perceptionSystem';

export function getFacingDelta(facing: HeroFacing): Coord {
  switch (facing) {
    case 'UP':
      return { row: -1, col: 0 };
    case 'DOWN':
      return { row: 1, col: 0 };
    case 'LEFT':
      return { row: 0, col: -1 };
    case 'RIGHT':
      return { row: 0, col: 1 };
  }
}

export function deltaToFacing(dRow: number, dCol: number, fallback: HeroFacing): HeroFacing {
  if (dRow < 0) return 'UP';
  if (dRow > 0) return 'DOWN';
  if (dCol < 0) return 'LEFT';
  if (dCol > 0) return 'RIGHT';
  return fallback;
}

/**
 * Trap disarm XP scales with floor (`TRAP_DISARM_BASE_XP + floor`),
 * adds `+SPECIAL_TRAP_DISARM_BONUS_XP` (`+2 XP`) for special trap variants (`DEADLY`, `DRAIN`, `CURSED`, `BLINDING`),
 * and adds `+ROGUE_TRAP_BONUS_XP` (`+3 XP`) for Rogue Lv 5+ Passive (Maestro Trampero).
 */
export function getTrapDisarmXp(
  hero: HeroState,
  floor: number,
  trapVariant?: TrapVariant,
): number {
  const baseXp = PROGRESSION_BALANCE.TRAP_DISARM_BASE_XP + Math.max(1, floor);
  const variantBonus =
    trapVariant && trapVariant !== 'NORMAL'
      ? PROGRESSION_BALANCE.SPECIAL_TRAP_DISARM_BONUS_XP
      : 0;
  const rogueBonus = isAbilityUnlocked(hero.job, 'trap_master', hero.level)
    ? JOB_BALANCE.ROGUE_TRAP_BONUS_XP
    : 0;
  return baseXp + variantBonus + rogueBonus;
}

/**
 * True when Mage has unlocked Lv 5 Passive (`mage_far_sight` / Runa Arcana 7x7):
 * extends Exploration Rune to 7x7 AND reveals hidden monsters completely in 1 single cast.
 */
export function hasMageArcaneRune(hero: HeroState): boolean {
  return isAbilityUnlocked(hero.job, 'mage_far_sight', hero.level);
}

/**
 * Returns Chebyshev radius for the hero's Exploration Rune (1 MP):
 * - Standard heroes: radius 1 (3x3)
 * - Mage Lv 5+ Passive (`mage_far_sight` / Runa Arcana 7x7): radius 3 (7x7)
 */
export function getRuneSealRange(hero: HeroState): number {
  if (hasMageArcaneRune(hero)) {
    return JOB_BALANCE.MAGE_FAR_SIGHT_RUNE_RANGE;
  }
  return 1;
}

/**
 * Returns all tile IDs valid for casting the Exploration Rune around `hero`
 * (3x3 for standard heroes, 7x7 for Mage Lv 4+ with Runa a Distancia).
 */
export function getRuneSealTargetTileIds(
  grid: readonly (readonly Tile[])[],
  hero: HeroState,
): Set<string> {
  const result = new Set<string>();
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const radius = getRuneSealRange(hero);

  for (let dRow = -radius; dRow <= radius; dRow += 1) {
    for (let dCol = -radius; dCol <= radius; dCol += 1) {
      if (dRow === 0 && dCol === 0) continue;
      const r = hero.position.row + dRow;
      const c = hero.position.col + dCol;
      if (r < 0 || r >= rows || c < 0 || c >= cols) continue;
      const tile = grid[r][c];
      if (tile.category === 'VOID') continue;
      const isHidden = tile.visibility === 'hidden';
      const isShadowMonster =
        tile.visibility === 'revealed' &&
        isTileLivingMonster(tile) &&
        tile.monster?.revealLevel === 'shadow';
      if (isHidden || isShadowMonster) {
        result.add(tile.id);
      }
    }
  }
  return result;
}

/**
 * Passive Lv 5 Warrior (Regeneración de Combate): heals +1 HP on floor clear (living only).
 */
export function applyWarriorVigorOnFloorClear(hero: HeroState): {
  hero: HeroState;
  healed: number;
} {
  if (hero.isGhost || !isAbilityUnlocked(hero.job, 'warrior_vigor', hero.level)) {
    return { hero, healed: 0 };
  }
  const nextHp = Math.min(hero.maxHp, hero.hp + JOB_BALANCE.warriorVigorFloorHeal);
  const healed = nextHp - hero.hp;
  return {
    hero: { ...hero, hp: nextHp },
    healed,
  };
}

/**
 * Passive Lv 5 Rogue (Manos Ágiles): gains +1 personal Lockpick on floor clear (living only).
 */
export function applyRogueNimbleHandsOnFloorClear(hero: HeroState): {
  hero: HeroState;
  gained: number;
} {
  if (hero.isGhost || !isAbilityUnlocked(hero.job, 'trap_master', hero.level)) {
    return { hero, gained: 0 };
  }
  const gained = JOB_BALANCE.rogueFloorLockpicks;
  return {
    hero: { ...hero, lockpicks: hero.lockpicks + gained },
    gained,
  };
}

export type MajorFloorObjectiveKind = 'ritual_altar' | 'secret_switch' | 'guardian' | 'boss';

export interface ObjectivePassiveProc {
  heroId: string;
  heroName: string;
  job: JobId;
  at: Coord;
  detail: string;
}

/**
 * Applies Lv 5 Personal Passives for EVERY living party member upon completing a major floor objective:
 * - Warrior (`warrior_vigor` / Regeneración de Combate): +1 HP on Ritual Altar, Guardian, or Boss.
 * - Rogue (`trap_master` / Manos Ágiles): +1 Lockpick on Ritual Altar, Secret Switch, Guardian, or Boss.
 */
export function applyMajorObjectivePassives(
  party: readonly HeroState[],
  objective: MajorFloorObjectiveKind,
): { party: HeroState[]; procs: ObjectivePassiveProc[] } {
  const procs: ObjectivePassiveProc[] = [];
  const triggersWarrior =
    objective === 'ritual_altar' || objective === 'guardian' || objective === 'boss';
  const triggersRogue =
    objective === 'ritual_altar' ||
    objective === 'secret_switch' ||
    objective === 'guardian' ||
    objective === 'boss';

  const nextParty = party.map((member) => {
    if (member.isGhost) return member;

    if (triggersWarrior && isAbilityUnlocked(member.job, 'warrior_vigor', member.level)) {
      const nextHp = Math.min(member.maxHp, member.hp + JOB_BALANCE.warriorObjectiveHeal);
      const healed = nextHp - member.hp;
      if (healed > 0) {
        procs.push({
          heroId: member.id,
          heroName: member.name,
          job: member.job,
          at: { ...member.position },
          detail: `+${healed} HP`,
        });
        return { ...member, hp: nextHp };
      }
      return member;
    }

    if (triggersRogue && isAbilityUnlocked(member.job, 'trap_master', member.level)) {
      const gained = JOB_BALANCE.rogueObjectiveLockpicks;
      procs.push({
        heroId: member.id,
        heroName: member.name,
        job: member.job,
        at: { ...member.position },
        detail: `+${gained} Ganzúa`,
      });
      return { ...member, lockpicks: member.lockpicks + gained };
    }

    return member;
  });

  return { party: nextParty, procs };
}

/**
 * Returns tile IDs of 3x3 adjacent (8-neighbor) revealed living monsters
 * eligible for Warrior Lv 3 `Golpe Demoledor`.
 */
export function getCrushingBlowTargetIds(
  grid: readonly (readonly Tile[])[],
  heroPosition: Coord,
): Set<string> {
  const result = new Set<string>();
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  for (const coord of getNeighbors(heroPosition, rows, cols, 'octagonal')) {
    const tile = grid[coord.row][coord.col];
    if (
      tile.visibility === 'revealed' &&
      isTileLivingMonster(tile) &&
      tile.monster &&
      tile.monster.revealLevel !== 'hidden'
    ) {
      result.add(tile.id);
    }
  }
  return result;
}

/**
 * Warrior Lv 3 Active: Golpe Demoledor (-1 POWER, min 1 on revealed monster in 3x3).
 */
export function executeCrushingBlow(
  hero: HeroState,
  grid: Tile[][],
  target: Coord,
):
  | { ok: false; detail: string }
  | {
      ok: true;
      hero: HeroState;
      monsterName: string;
      previousPower: number;
      newPower: number;
    } {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  if (!isInBounds(target, rows, cols) || !isOctagonallyAdjacent(hero.position, target)) {
    return { ok: false, detail: 'Selecciona un monstruo revelado dentro del 3×3.' };
  }

  const tile = grid[target.row][target.col];
  if (
    tile.visibility !== 'revealed' ||
    !isTileLivingMonster(tile) ||
    !tile.monster ||
    tile.monster.revealLevel === 'hidden'
  ) {
    return { ok: false, detail: 'No hay ningún monstruo revelado en esa casilla.' };
  }

  const previousPower = tile.monster.power;
  const newPower = Math.max(
    COMBAT_BALANCE.minMonsterPower,
    previousPower - JOB_BALANCE.crushingBlowPowerReduction,
  );
  const lost = previousPower - newPower;
  tile.monster.power = newPower;
  if (tile.monster.isBoss && tile.monster.bossBasePower !== undefined && lost > 0) {
    tile.monster.bossBasePower = Math.max(
      COMBAT_BALANCE.minMonsterPower,
      tile.monster.bossBasePower - lost,
    );
  }

  return {
    ok: true,
    hero: { ...hero, mana: hero.mana - JOB_BALANCE.activeAbilityManaCost },
    monsterName: tile.monster.revealLevel === 'full' ? tile.monster.name : 'Monstruo Sombrío',
    previousPower,
    newPower,
  };
}

/**
 * Warrior Lv 10 Ultimate (2 Maná): Stun — expels a revealed or shadow monster within 3x3
 * from the battlefield, clearing its tile (0 XP, does not count as combat kill).
 * Caller recalculates radar signals immediately afterwards.
 */
export function executeWarriorStun(
  hero: HeroState,
  grid: Tile[][],
  target: Coord,
):
  | { ok: false; detail: string }
  | {
      ok: true;
      hero: HeroState;
      monsterName: string;
      monsterVisualId: MonsterVisualId;
    } {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  if (!isInBounds(target, rows, cols) || !isOctagonallyAdjacent(hero.position, target)) {
    return { ok: false, detail: 'Selecciona un monstruo revelado o sombrío dentro del 3×3.' };
  }

  const tile = grid[target.row][target.col];
  if (
    tile.visibility !== 'revealed' ||
    !isTileLivingMonster(tile) ||
    !tile.monster ||
    tile.monster.revealLevel === 'hidden'
  ) {
    return { ok: false, detail: 'No hay ningún monstruo objetivo en esa casilla.' };
  }

  if (tile.monster.isBoss) {
    return { ok: false, detail: 'No puedes expulsar a un Boss con Aturdir.' };
  }

  const monsterName =
    tile.monster.revealLevel === 'full' ? tile.monster.name : 'Monstruo Sombrío';
  const monsterVisualId = tile.monster.visualId;

  // Expel monster from battlefield: tile becomes clear & walkable (0 XP)
  tile.monster.defeated = true;
  tile.visibility = 'revealed';
  tile.sealed = false;

  return {
    ok: true,
    hero: { ...hero, mana: hero.mana - JOB_BALANCE.ULTIMATE_MANA_COST },
    monsterName,
    monsterVisualId,
  };
}

/**
 * Rogue Lv 7 Ultimate (2 Maná): Sweep — Guaranteed Total Revelation in 5x5 (`SWEEP_RADIUS = 2`, 25 tiles, independent of Perception/Stealth):
 * - Monsters: immediately revealed completely (`revealLevel = 'full'`, sprite + exact POWER + ALL traits).
 * - Traps: immediately revealed without detonating or auto-disarming (`radarScanned = true`), exposing exact variant.
 * - Safe / Loot / Wells / Special / Visible EXIT hidden tiles: revealed permanently without collecting or triggering.
 */
export function executeRogueSweep(
  hero: HeroState,
  grid: Tile[][],
): {
  hero: HeroState;
  detected: DetectedMonsterEntry[];
  trapsRevealed: number;
  tilesRevealed: number;
} {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const radius = JOB_BALANCE.SWEEP_RADIUS;
  const detected: DetectedMonsterEntry[] = [];
  let trapsRevealed = 0;
  let tilesRevealed = 0;

  for (let dRow = -radius; dRow <= radius; dRow += 1) {
    for (let dCol = -radius; dCol <= radius; dCol += 1) {
      const coord = { row: hero.position.row + dRow, col: hero.position.col + dCol };
      if (!isInBounds(coord, rows, cols)) continue;
      const tile = grid[coord.row][coord.col];
      if (tile.category === 'VOID') continue;

      // 1. Living Monster -> guaranteed FULL reveal (ignores Stealth & Perception!)
      if (isTileLivingMonster(tile) && tile.monster) {
        const wasNotFull = tile.monster.revealLevel !== 'full' || tile.visibility !== 'revealed';
        tile.monster.revealLevel = 'full';
        tile.visibility = 'revealed';
        tile.sealed = false;
        if (wasNotFull) {
          detected.push({
            at: coord,
            level: 'full',
            monsterName: tile.monster.name,
            power: tile.monster.power,
          });
        }
        continue;
      }

      // 2. Active Trap -> reveal safely without detonating, showing exact trapVariant
      if (isTileActiveTrap(tile)) {
        if (!tile.radarScanned) {
          tile.radarScanned = true;
          trapsRevealed += 1;
        }
        continue;
      }

      // 3. Other hidden tiles (safe floor, POWERUP, MAGIC_WELL, SPECIAL, visible EXIT) -> reveal without collecting/activating
      if (tile.visibility === 'hidden') {
        if (
          tile.category === 'POWERUP' ||
          tile.category === 'MAGIC_WELL' ||
          tile.category === 'SPECIAL' ||
          tile.category === 'EXIT'
        ) {
          tile.visibility = 'revealed';
          tile.sealed = false;
          tilesRevealed += 1;
        } else {
          const rev = floodFillReveal(grid, coord);
          if (rev.length === 0) {
            tile.visibility = 'revealed';
            tile.sealed = false;
          }
          tilesRevealed += Math.max(1, rev.length);
        }
      }
    }
  }

  return {
    hero: { ...hero, mana: hero.mana - JOB_BALANCE.ULTIMATE_MANA_COST },
    detected,
    trapsRevealed,
    tilesRevealed,
  };
}

/**
 * Mage Lv 2 Active (`mage_dispel` / DISPEL, 1 MP):
 * Returns valid tile IDs within the 5x5 grid (`MAGE_DISPEL_RANGE = 2`, including self):
 * 1. Any tile holding a living cursed hero (self or ally).
 * 2. Any tile with a living revealed monster carrying >= 1 special trait, OR a living Shadow Monster ('?').
 * 3. Any tile with a revealed (`radarScanned`) active cursed trap.
 */
export function getDispelTargetIds(
  grid: readonly (readonly Tile[])[],
  heroPosition: Coord,
  party: readonly HeroState[],
): Set<string> {
  const result = new Set<string>();
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const radius = JOB_BALANCE.MAGE_DISPEL_RANGE;

  const afflictedHeroCoords = new Set<string>();
  for (const member of party) {
    if (!member.isGhost && (member.isCursed || member.isBlinded)) {
      afflictedHeroCoords.add(`${member.position.row}-${member.position.col}`);
    }
  }

  for (let dRow = -radius; dRow <= radius; dRow += 1) {
    for (let dCol = -radius; dCol <= radius; dCol += 1) {
      const r = heroPosition.row + dRow;
      const c = heroPosition.col + dCol;
      if (r < 0 || r >= rows || c < 0 || c >= cols) continue;
      const tile = grid[r][c];
      if (tile.category === 'VOID') continue;

      if (afflictedHeroCoords.has(tile.id)) {
        result.add(tile.id);
        continue;
      }

      if (tile.visibility === 'revealed' && isTileLivingMonster(tile) && tile.monster) {
        if (tile.monster.revealLevel === 'shadow' || tile.monster.abilities.length > 0) {
          result.add(tile.id);
          continue;
        }
      }

      if (
        isTileActiveTrap(tile) &&
        tile.radarScanned &&
        tile.trapVariant &&
        tile.trapVariant !== 'NORMAL'
      ) {
        result.add(tile.id);
      }
    }
  }

  return result;
}

/**
 * Mage Lv 2 Active (`mage_dispel` / DISPEL, 1 MP, 5x5 radius 2):
 * - On self or living cursed ally: immediately removes Curse (`isCursed = false`).
 * - On revealed or shadow living monster: permanently strips all special traits
 *   (`CURSED`, `ARMORED`, `BRUTAL`, `MANA_DRAIN`), turning it into a standard enemy.
 * - On revealed cursed trap: removes `cursedTrap` (turns it into a standard trap).
 */
export function executeMageDispel(
  hero: HeroState,
  party: readonly HeroState[],
  grid: Tile[][],
  target: Coord,
):
  | { ok: false; detail: string }
  | {
      ok: true;
      party: HeroState[];
      hero: HeroState;
      targetKind: 'hero' | 'monster' | 'trap';
      targetHeroId?: string;
      targetHeroName?: string;
      monsterName?: string;
      detail: string;
    } {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;

  if (!isInBounds(target, rows, cols)) {
    return { ok: false, detail: 'Destino fuera del mapa.' };
  }

  const dist = Math.max(
    Math.abs(target.row - hero.position.row),
    Math.abs(target.col - hero.position.col),
  );
  if (dist > JOB_BALANCE.MAGE_DISPEL_RANGE) {
    return {
      ok: false,
      detail: `Fuera del alcance 5×5 (máx. ${JOB_BALANCE.MAGE_DISPEL_RANGE} casillas).`,
    };
  }

  const tile = grid[target.row][target.col];
  if (tile.category === 'VOID') {
    return { ok: false, detail: 'No puedes lanzar Disipar sobre el abismo (VOID).' };
  }

  const spendMana = (list: readonly HeroState[]): HeroState[] =>
    list.map((m) =>
      m.id === hero.id ? { ...m, mana: m.mana - JOB_BALANCE.activeAbilityManaCost } : m,
    );

  // 1. Cleanse Curse and/or Blinded on self or any living afflicted ally standing on `target`
  const afflictedTarget = party.find(
    (m) =>
      !m.isGhost &&
      (m.isCursed || m.isBlinded) &&
      m.position.row === target.row &&
      m.position.col === target.col,
  );
  if (afflictedTarget) {
    const nextParty = spendMana(party).map((m) =>
      !m.isGhost && m.position.row === target.row && m.position.col === target.col
        ? { ...m, isCursed: false, isBlinded: false }
        : m,
    );
    const updatedHero = nextParty.find((m) => m.id === hero.id) ?? {
      ...hero,
      mana: hero.mana - JOB_BALANCE.activeAbilityManaCost,
      isCursed: hero.id === afflictedTarget.id ? false : hero.isCursed,
      isBlinded: hero.id === afflictedTarget.id ? false : hero.isBlinded,
    };
    const cleansedLabel =
      afflictedTarget.isCursed && afflictedTarget.isBlinded
        ? `Maldición y Ceguera eliminadas de ${afflictedTarget.name}`
        : afflictedTarget.isBlinded
          ? `Ceguera eliminada de ${afflictedTarget.name}`
          : `Maldición eliminada de ${afflictedTarget.name}`;
    return {
      ok: true,
      party: nextParty,
      hero: updatedHero,
      targetKind: 'hero',
      targetHeroId: afflictedTarget.id,
      targetHeroName: afflictedTarget.name,
      detail: cleansedLabel,
    };
  }

  // 2. Strip all special traits from a revealed or shadow living monster
  if (tile.visibility === 'revealed' && isTileLivingMonster(tile) && tile.monster) {
    const mon = tile.monster;
    if (mon.revealLevel === 'full' && mon.abilities.length === 0) {
      return { ok: false, detail: 'Ese monstruo no tiene rasgos especiales que disipar.' };
    }
    const strippedCount = mon.abilities.length;
    mon.abilities = [];
    const nextParty = spendMana(party);
    const updatedHero = nextParty.find((m) => m.id === hero.id) ?? {
      ...hero,
      mana: hero.mana - JOB_BALANCE.activeAbilityManaCost,
    };
    const displayName = mon.revealLevel === 'full' ? mon.name : 'Monstruo Sombrío';
    return {
      ok: true,
      party: nextParty,
      hero: updatedHero,
      targetKind: 'monster',
      monsterName: displayName,
      detail:
        strippedCount > 0
          ? `Rasgos eliminados de ${displayName}`
          : `${displayName} purificado (sin rasgos activos)`,
    };
  }

  // 3. Purify ANY revealed special trap (DEADLY, DRAIN, or CURSED) -> converts to NORMAL (1 HP)
  if (
    isTileActiveTrap(tile) &&
    tile.radarScanned &&
    tile.trapVariant &&
    tile.trapVariant !== 'NORMAL'
  ) {
    tile.trapVariant = 'NORMAL';
    const nextParty = spendMana(party);
    const updatedHero = nextParty.find((m) => m.id === hero.id) ?? {
      ...hero,
      mana: hero.mana - JOB_BALANCE.activeAbilityManaCost,
    };
    return {
      ok: true,
      party: nextParty,
      hero: updatedHero,
      targetKind: 'trap',
      detail: 'Trampa especial purificada a Normal (1 HP)',
    };
  }

  return {
    ok: false,
    detail:
      'Elige un monstruo con rasgos, una trampa especial revelada o un héroe maldito en 5×5.',
  };
}

/**
 * Consumable `venom_vial` (Vial de Veneno):
 * Returns tile IDs of all revealed living monsters (full with power > minMonsterPower OR shadow '?')
 * within `INVENTORY_BALANCE.VENOM_VIAL_RANGE` (5x5 by default, configurable in `balance.ts`).
 */
export function getVenomVialTargetIds(
  grid: readonly (readonly Tile[])[],
  heroPosition: Coord,
): Set<string> {
  const result = new Set<string>();
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const radius = INVENTORY_BALANCE.VENOM_VIAL_RANGE;

  for (let dRow = -radius; dRow <= radius; dRow += 1) {
    for (let dCol = -radius; dCol <= radius; dCol += 1) {
      if (dRow === 0 && dCol === 0) continue;
      const r = heroPosition.row + dRow;
      const c = heroPosition.col + dCol;
      if (r < 0 || r >= rows || c < 0 || c >= cols) continue;
      const tile = grid[r][c];
      if (tile.visibility !== 'revealed' || !isTileLivingMonster(tile) || !tile.monster) continue;
      if (
        tile.monster.revealLevel === 'shadow' ||
        tile.monster.power > COMBAT_BALANCE.minMonsterPower
      ) {
        result.add(tile.id);
      }
    }
  }

  return result;
}

/**
 * Executes `venom_vial` on a revealed or shadow living monster within `VENOM_VIAL_RANGE`,
 * permanently reducing its POWER by `VENOM_VIAL_POWER_REDUCTION` (-2 POD, min 1).
 * Does NOT consume Mana; caller removes the consumed inventory slot only when `ok === true`.
 */
export function executeVenomVial(
  hero: HeroState,
  grid: Tile[][],
  target: Coord,
):
  | { ok: false; detail: string }
  | {
      ok: true;
      monsterName: string;
      previousPower: number;
      newPower: number;
      powerLost: number;
      detail: string;
    } {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  if (!isInBounds(target, rows, cols)) {
    return { ok: false, detail: 'Destino fuera del mapa.' };
  }

  const dist = Math.max(
    Math.abs(target.row - hero.position.row),
    Math.abs(target.col - hero.position.col),
  );
  if (dist === 0 || dist > INVENTORY_BALANCE.VENOM_VIAL_RANGE) {
    return {
      ok: false,
      detail: `Fuera de alcance (máx. ${INVENTORY_BALANCE.VENOM_VIAL_RANGE} casillas).`,
    };
  }

  const tile = grid[target.row][target.col];
  if (tile.visibility !== 'revealed' || !isTileLivingMonster(tile) || !tile.monster) {
    return { ok: false, detail: 'Elige un monstruo revelado o sombrío dentro del alcance.' };
  }

  const mon = tile.monster;
  if (mon.revealLevel === 'full' && mon.power <= COMBAT_BALANCE.minMonsterPower) {
    return { ok: false, detail: 'Ese monstruo ya tiene el PODER mínimo (1).' };
  }

  const previousPower = mon.power;
  const newPower = Math.max(
    COMBAT_BALANCE.minMonsterPower,
    previousPower - INVENTORY_BALANCE.VENOM_VIAL_POWER_REDUCTION,
  );
  const powerLost = previousPower - newPower;
  mon.power = newPower;
  if (mon.isBoss && mon.bossBasePower !== undefined && powerLost > 0) {
    mon.bossBasePower = Math.max(COMBAT_BALANCE.minMonsterPower, mon.bossBasePower - powerLost);
  }

  const displayName = mon.revealLevel === 'full' ? mon.name : 'Monstruo Sombrío';
  return {
    ok: true,
    monsterName: displayName,
    previousPower,
    newPower,
    powerLost,
    detail:
      mon.revealLevel === 'full'
        ? `${displayName}: -${powerLost} POD (→ ${newPower})`
        : `${displayName} envenenado (-${INVENTORY_BALANCE.VENOM_VIAL_POWER_REDUCTION} POD)`,
  };
}

/**
 * Mage Lv 7 Ultimate (2 MP): Escudo Antimágico (Antimagic Shield) —
 * Grants Arcane Shield (`shield = MAX_SHIELD = 1`) to ALL living party members simultaneously.
 * Anti-waste guard: if EVERY living party member already has `shield >= MAX_SHIELD`,
 * blocks casting without spending Mana (`reason: 'max_shield'`).
 */
export function executeMageAntimagicShield(
  caster: HeroState,
  party: readonly HeroState[],
):
  | { ok: false; reason: 'max_shield'; detail: string }
  | { ok: true; party: HeroState[]; hero: HeroState; shieldedCount: number } {
  const living = party.filter((m) => !m.isGhost);
  const needsShield = living.some((m) => m.shield < JOB_BALANCE.MAX_SHIELD);
  if (!needsShield) {
    return {
      ok: false,
      reason: 'max_shield',
      detail: 'Todo el equipo ya tiene Escudo Arcano.',
    };
  }

  let shieldedCount = 0;
  const updatedParty = party.map((member) => {
    const nextMana =
      member.id === caster.id
        ? member.mana - JOB_BALANCE.ULTIMATE_MANA_COST
        : member.mana;
    if (member.isGhost) {
      return { ...member, mana: nextMana };
    }
    const nextShield = Math.min(JOB_BALANCE.MAX_SHIELD, Math.max(member.shield, 1));
    if (nextShield > member.shield) {
      shieldedCount += 1;
    }
    return {
      ...member,
      mana: nextMana,
      shield: nextShield,
    };
  });

  const updatedCaster = updatedParty.find((m) => m.id === caster.id) ?? {
    ...caster,
    mana: caster.mana - JOB_BALANCE.ULTIMATE_MANA_COST,
    shield: Math.min(JOB_BALANCE.MAX_SHIELD, Math.max(caster.shield, 1)),
  };

  return {
    ok: true,
    party: updatedParty,
    hero: updatedCaster,
    shieldedCount,
  };
}

/**
 * Cleric Lv 3 Active: Returns non-VOID tile IDs in 3x3 around Cleric (including self)
 * to highlight the Heal range.
 */
export function getClericHealTargetTileIds(
  grid: readonly (readonly Tile[])[],
  casterPosition: Coord,
): Set<string> {
  const result = new Set<string>();
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const radius = JOB_BALANCE.clericHealRadius;

  for (let dRow = -radius; dRow <= radius; dRow += 1) {
    for (let dCol = -radius; dCol <= radius; dCol += 1) {
      const r = casterPosition.row + dRow;
      const c = casterPosition.col + dCol;
      if (r < 0 || r >= rows || c < 0 || c >= cols) continue;
      const tile = grid[r][c];
      if (tile.category === 'VOID') continue;
      result.add(tile.id);
    }
  }

  return result;
}

/**
 * Cleric Lv 3 Active: Heal (+2 HP to ally or self within 3x3).
 * Signature accepts `party` and `targetEntityId` ready for Hito 6 cooperative multiplayer.
 */
export function executeClericHeal(
  caster: HeroState,
  party: readonly HeroState[],
  targetEntityId: string,
):
  | { ok: false; reason: 'invalid_target' | 'full_hp'; detail: string }
  | { ok: true; party: HeroState[]; targetName: string; healedAmount: number } {
  const target = party.find((member) => member.id === targetEntityId);
  if (!target || !isWithin3x3Inclusive(caster.position, target.position)) {
    return {
      ok: false,
      reason: 'invalid_target',
      detail: 'Selecciona un aliado (o a ti mismo) dentro del área 3×3.',
    };
  }

  if (target.hp >= target.maxHp) {
    return {
      ok: false,
      reason: 'full_hp',
      detail: `${target.name} ya tiene el HP al máximo.`,
    };
  }

  const nextHp = Math.min(target.maxHp, target.hp + JOB_BALANCE.clericHealAmount);
  const healedAmount = nextHp - target.hp;

  const updatedParty = party.map((member) => {
    let next = { ...member };
    if (member.id === caster.id) {
      next.mana = member.mana - JOB_BALANCE.activeAbilityManaCost;
    }
    if (member.id === target.id) {
      next.hp = nextHp;
    }
    return next;
  });

  return {
    ok: true,
    party: updatedParty,
    targetName: target.name,
    healedAmount,
  };
}

/**
 * Cleric Lv 5 Passive: Fortuna (25% independent roll per living Lv 5+ Cleric whenever ANY party member
 * picks up yellow loot). The bonus reward goes directly to THAT Cleric's inventory (or drops onto the
 * Cleric's floor tile if their inventory is full).
 */
export function rollClericBlessingOfLuck(
  hero: HeroState,
  rng: SeededRNG,
  floor = 2,
  grid?: Tile[][],
):
  | { triggered: false; hero: HeroState }
  | {
      triggered: true;
      hero: HeroState;
      bonusDetail: string;
      droppedAt?: Coord;
      droppedItemId?: ConsumableItemId;
    } {
  if (hero.isGhost || !isAbilityUnlocked(hero.job, 'blessing_of_luck', hero.level)) {
    return { triggered: false, hero };
  }

  if (rng.next() >= JOB_BALANCE.CLERIC_LUCK_CHANCE) {
    return { triggered: false, hero };
  }

  const pool = ITEM_LOOT_WEIGHTS.filter((entry) => {
    if (entry.minFloor !== undefined && floor < entry.minFloor) return false;
    if (hero.inventorySlots >= MAX_INVENTORY_SLOTS && entry.id === 'magic_pouch') return false;
    return true;
  });
  const totalWeight = pool.reduce((acc, e) => acc + e.weight, 0);
  let pick = rng.next() * totalWeight;
  let chosen = pool[0];
  for (const entry of pool) {
    pick -= entry.weight;
    if (pick <= 0) {
      chosen = entry;
      break;
    }
  }

  if (chosen.kind === 'lockpicks') {
    const span = DUNGEON_BALANCE.lockpickBundleMax - DUNGEON_BALANCE.lockpickBundleMin + 1;
    const amount = DUNGEON_BALANCE.lockpickBundleMin + rng.nextInt(span);
    return {
      triggered: true,
      hero: { ...hero, lockpicks: hero.lockpicks + amount },
      bonusDetail: `+${amount} Ganzúa${amount > 1 ? 's' : ''}`,
    };
  }

  if (chosen.kind === 'passive') {
    const passiveId = chosen.id as 'arcane_shield' | 'magic_pouch';
    const def = getItemDefinition(passiveId);
    return {
      triggered: true,
      hero: applyPassiveItem(hero, passiveId),
      bonusDetail: `${def.name} (${def.shortTag})`,
    };
  }

  const consumableId = chosen.id as Exclude<
    typeof chosen.id,
    'lockpicks' | 'arcane_shield' | 'magic_pouch'
  >;
  const def = getItemDefinition(consumableId);
  const added = addConsumableToInventory(hero, consumableId);
  if (added.added) {
    return {
      triggered: true,
      hero: added.hero,
      bonusDetail: `${def.name} (Inventario)`,
    };
  }

  // Inventory is full -> drop the bonus item directly onto the Cleric's standing tile (or nearest open tile)
  if (grid) {
    const rows = grid.length;
    const cols = grid[0]?.length ?? 0;
    const candidates: Coord[] = [
      hero.position,
      ...getNeighbors(hero.position, rows, cols, 'orthogonal'),
    ];
    for (const c of candidates) {
      const tile = grid[c.row]?.[c.col];
      if (!tile || tile.category === 'VOID' || tile.category === 'EXIT') continue;
      if (tile.droppedItem) continue;
      if (isTileLivingMonster(tile) || isTileActiveTrap(tile)) continue;
      tile.droppedItem = consumableId;
      tile.visibility = 'revealed';
      return {
        triggered: true,
        hero,
        bonusDetail: `${def.name} (al suelo)`,
        droppedAt: { ...c },
        droppedItemId: consumableId,
      };
    }
  }

  // Last-resort fallback if every surrounding tile already has a dropped item
  return {
    triggered: true,
    hero: { ...hero, lockpicks: hero.lockpicks + 1 },
    bonusDetail: '+1 Ganzúa (inventario lleno)',
  };
}

/**
 * Cleric Lv 10 Active: Power Infusion (+1 temporary POWER for all `party[]` members for the current floor).
 * Iterates over `party[]` directly to support Hito 6 cooperative multiplayer.
 */
export function executePowerInfusion(
  caster: HeroState,
  party: readonly HeroState[],
):
  | { ok: false; reason: 'already_active'; detail: string }
  | { ok: true; party: HeroState[]; bonus: number } {
  if (!JOB_BALANCE.POWER_INFUSION_STACKABLE && caster.powerInfusionActive) {
    return {
      ok: false,
      reason: 'already_active',
      detail: 'Power Infusion ya está activo en este piso.',
    };
  }

  const bonus = JOB_BALANCE.powerInfusionBonus;
  const updatedParty = party.map((member) => ({
    ...member,
    mana:
      member.id === caster.id
        ? member.mana - JOB_BALANCE.ULTIMATE_MANA_COST
        : member.mana,
    tempPowerBonus: member.tempPowerBonus + bonus,
    powerInfusionActive: true,
  }));

  return {
    ok: true,
    party: updatedParty,
    bonus,
  };
}

/** Weighted sampling without replacement for Campfire & Starting Supply modals. */
function pickWeightedDistinctSupplies(
  pool: readonly CampfireSupplyOption[],
  count: number,
  rng: SeededRNG,
  floor: number,
): CampfireSupplyOption[] {
  const eligible = pool.filter((opt) => {
    const meta = SUPPLY_RARITY_WEIGHTS[opt.id];
    if (meta?.minFloor !== undefined && floor < meta.minFloor) return false;
    return true;
  });
  const remaining = [...eligible];
  const chosen: CampfireSupplyOption[] = [];

  while (chosen.length < count && remaining.length > 0) {
    const totalWeight = remaining.reduce(
      (sum, opt) => sum + (SUPPLY_RARITY_WEIGHTS[opt.id]?.weight ?? 10),
      0,
    );
    let roll = rng.next() * totalWeight;
    let pickIdx = 0;
    for (let i = 0; i < remaining.length; i += 1) {
      roll -= SUPPLY_RARITY_WEIGHTS[remaining[i].id]?.weight ?? 10;
      if (roll <= 0) {
        pickIdx = i;
        break;
      }
    }
    chosen.push(remaining.splice(pickIdx, 1)[0]);
  }

  return chosen;
}

/**
 * Rolls 3 distinct weighted supplies for the between-floor Campfire rest modal.
 * In Multiplayer, when at least one ally is in Ghost Mode (`hasDeadAlly`), guarantees
 * the rare Phoenix Scroll (`give_phoenix_scroll`) appears as one of the 3 choices!
 */
export function rollCampfireChoices(
  rng: SeededRNG,
  hasDeadAlly = false,
  nextFloor = 2,
): CampfireSupplyOption[] {
  if (hasDeadAlly) {
    const others = pickWeightedDistinctSupplies(CAMPFIRE_SUPPLY_POOL, 2, rng, nextFloor);
    return rng.shuffle([PHOENIX_CAMPFIRE_SUPPLY, ...others]);
  }
  return pickWeightedDistinctSupplies(CAMPFIRE_SUPPLY_POOL, 3, rng, nextFloor);
}

/**
 * Rolls 3 distinct weighted Starting Supplies for Floor 01 (strictly excluding HP heal/rest & Floor 2+ items).
 */
export function rollStartingSupplyChoices(rng: SeededRNG): CampfireSupplyOption[] {
  return pickWeightedDistinctSupplies(STARTING_SUPPLY_POOL, 3, rng, 1);
}

/**
 * Applies the selected Starting Supply or Campfire supply.
 */
export function applyCampfireSupply(
  hero: HeroState,
  supplyId: CampfireSupplyId,
): { hero: HeroState; supplyName: string; detail: string } {
  const allOptions = [
    ...STARTING_SUPPLY_POOL,
    ...CAMPFIRE_SUPPLY_POOL,
    PHOENIX_CAMPFIRE_SUPPLY,
  ];
  const option = allOptions.find((s) => s.id === supplyId) ?? CAMPFIRE_SUPPLY_POOL[0];

  switch (supplyId) {
    case 'heal_2_hp': {
      const nextHp = Math.min(hero.maxHp, hero.hp + 2);
      const nextMana = Math.min(hero.maxMana, hero.mana + 2);
      const gainedHp = nextHp - hero.hp;
      const gainedMp = nextMana - hero.mana;
      const parts: string[] = [];
      if (gainedHp > 0) parts.push(`+${gainedHp} HP`);
      if (gainedMp > 0) parts.push(`+${gainedMp} MP`);
      return {
        hero: { ...hero, hp: nextHp, mana: nextMana },
        supplyName: option.name,
        detail: parts.length > 0 ? `${parts.join(' y ')} restaurado` : 'HP y Maná ya al máximo',
      };
    }
    case 'add_2_lockpicks':
      return {
        hero: { ...hero, lockpicks: hero.lockpicks + 2 },
        supplyName: option.name,
        detail: '+2 Ganzúas',
      };
    case 'give_health_potion':
    case 'give_mana_potion':
    case 'give_radar_scroll':
    case 'give_arcane_blessing_scroll':
    case 'give_venom_vial':
    case 'give_power_elixir':
    case 'give_clarity_elixir':
    case 'give_cleanse_elixir':
    case 'give_phoenix_scroll': {
      const consumableId =
        supplyId === 'give_health_potion'
          ? 'health_potion'
          : supplyId === 'give_mana_potion'
            ? 'mana_potion'
            : supplyId === 'give_radar_scroll'
              ? 'radar_scroll'
              : supplyId === 'give_arcane_blessing_scroll'
                ? 'arcane_blessing_scroll'
                : supplyId === 'give_venom_vial'
                  ? 'venom_vial'
                  : supplyId === 'give_power_elixir'
                    ? 'power_elixir'
                    : supplyId === 'give_clarity_elixir'
                      ? 'clarity_elixir'
                      : supplyId === 'give_cleanse_elixir'
                        ? 'cleanse_elixir'
                        : 'phoenix_scroll';
      const res = addConsumableToInventory(hero, consumableId);
      if (res.added) {
        return {
          hero: res.hero,
          supplyName: option.name,
          detail: 'Guardado en inventario',
        };
      }
      // Hito 6.1: Never discard consumable reward when inventory is full — queue for floor start drop!
      return {
        hero: {
          ...hero,
          pendingFloorDrops: [...(hero.pendingFloorDrops ?? []), consumableId],
        },
        supplyName: option.name,
        detail: 'Inventario lleno (caerá al suelo al iniciar el piso)',
      };
    }
  }
}
