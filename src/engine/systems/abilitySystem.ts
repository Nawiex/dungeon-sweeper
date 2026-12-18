import {
  CAMPFIRE_SUPPLY_POOL,
  COMBAT_BALANCE,
  DUNGEON_BALANCE,
  JOB_BALANCE,
  PHOENIX_CAMPFIRE_SUPPLY,
  PROGRESSION_BALANCE,
  STARTING_SUPPLY_POOL,
} from '../config/balance';
import { CONSUMABLE_ITEM_IDS, PASSIVE_ITEM_IDS, getItemDefinition } from '../data/items';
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
  Coord,
  HeroFacing,
  HeroState,
  MonsterVisualId,
  Tile,
} from '../types';
import { getEffectivePerception } from './combatSystem';
import { addConsumableToInventory, applyPassiveItem } from './inventorySystem';
import {
  inspectTileWithPerception,
  runPerceptionDetection,
} from './perceptionSystem';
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
 * Trap disarm XP scales with floor: `TRAP_DISARM_BASE_XP + floor`.
 * Passive Lv 7 Rogue (Maestro Trampero) adds `+ROGUE_TRAP_BONUS_XP` (`+3 XP`).
 */
export function getTrapDisarmXp(hero: HeroState, floor: number): number {
  const baseXp = PROGRESSION_BALANCE.TRAP_DISARM_BASE_XP + Math.max(1, floor);
  if (isAbilityUnlocked(hero.job, 'trap_master', hero.level)) {
    return baseXp + JOB_BALANCE.ROGUE_TRAP_BONUS_XP;
  }
  return baseXp;
}

/**
 * Passive Lv 7 Mage (Sifón Arcano): recovers +1 Mana (up to maxMana) upon completing a floor.
 */
export function applyMageArcaneSiphonOnFloorClear(hero: HeroState): {
  hero: HeroState;
  manaRecovered: number;
} {
  if (!isAbilityUnlocked(hero.job, 'arcane_siphon', hero.level)) {
    return { hero, manaRecovered: 0 };
  }
  const nextMana = Math.min(hero.maxMana, hero.mana + JOB_BALANCE.mageSiphonFloorMana);
  const manaRecovered = nextMana - hero.mana;
  return {
    hero: { ...hero, mana: nextMana },
    manaRecovered,
  };
}

/**
 * Passive Lv 7 Warrior (Vigor del Guerrero): heals +1 HP on floor clear.
 */
export function applyWarriorVigorOnFloorClear(hero: HeroState): {
  hero: HeroState;
  healed: number;
} {
  if (!isAbilityUnlocked(hero.job, 'warrior_vigor', hero.level)) {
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
  tile.monster.power = newPower;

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
 * Rogue Lv 10 Ultimate (2 Maná): Sweep (3x3 perception sweep with +2 PER applying 3-level perception).
 */
export function executeRogueSweep(
  hero: HeroState,
  grid: Tile[][],
): { hero: HeroState; detected: DetectedMonsterEntry[]; effectivePerception: number } {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const radius = JOB_BALANCE.rogueSweepRadius;
  const effectivePerception =
    getEffectivePerception(hero) + JOB_BALANCE.rogueSweepPerceptionBonus;
  const detected: DetectedMonsterEntry[] = [];

  for (let dRow = -radius; dRow <= radius; dRow += 1) {
    for (let dCol = -radius; dCol <= radius; dCol += 1) {
      const coord = { row: hero.position.row + dRow, col: hero.position.col + dCol };
      if (!isInBounds(coord, rows, cols)) continue;
      const tile = grid[coord.row][coord.col];
      if (tile.category === 'VOID') continue;

      const inspection = inspectTileWithPerception(tile, effectivePerception);
      if (
        inspection.upgraded &&
        (inspection.newLevel === 'shadow' || inspection.newLevel === 'full')
      ) {
        detected.push({
          at: coord,
          level: inspection.newLevel,
          monsterName: inspection.monsterName,
          power: inspection.power,
        });
      }
    }
  }

  return {
    hero: { ...hero, mana: hero.mana - JOB_BALANCE.ULTIMATE_MANA_COST },
    detected,
    effectivePerception,
  };
}

/**
 * Mage Lv 3 Active: Returns all non-VOID tile IDs within the 7x7 Clairvoyance grid
 * (`CLAIRVOYANCE_RADIUS = 3`).
 */
export function getClairvoyanceTargetIds(
  grid: readonly (readonly Tile[])[],
  heroPosition: Coord,
): Set<string> {
  const result = new Set<string>();
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const radius = JOB_BALANCE.CLAIRVOYANCE_RADIUS;

  for (let dRow = -radius; dRow <= radius; dRow += 1) {
    for (let dCol = -radius; dCol <= radius; dCol += 1) {
      const r = heroPosition.row + dRow;
      const c = heroPosition.col + dCol;
      if (r < 0 || r >= rows || c < 0 || c >= cols) continue;
      const tile = grid[r][c];
      if (tile.category === 'VOID') continue;
      result.add(tile.id);
    }
  }

  return result;
}

/**
 * Mage Lv 3 Active: Clarividencia (7x7 remote exploration without moving or taking damage):
 * - Safe/numeric: reveals (with flood-fill if 0 signals) + runs passive 3x3 Perception around target.
 * - TRAP: visually reveals trap without detonating (`radarScanned = true`) + passive 3x3 Perception.
 * - MONSTER: evaluates passive Perception on target without starting combat + passive 3x3 Perception.
 * - POWERUP / EXIT: reveals tile without collecting/entering + passive 3x3 Perception.
 */
export function executeMageClairvoyance(
  hero: HeroState,
  grid: Tile[][],
  target: Coord,
):
  | { ok: false; detail: string }
  | {
      ok: true;
      hero: HeroState;
      detected: DetectedMonsterEntry[];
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
  if (dist > JOB_BALANCE.CLAIRVOYANCE_RADIUS) {
    return {
      ok: false,
      detail: `Fuera del alcance 7×7 (máx. ${JOB_BALANCE.CLAIRVOYANCE_RADIUS} casillas).`,
    };
  }

  const tile = grid[target.row][target.col];
  if (tile.category === 'VOID') {
    return { ok: false, detail: 'No puedes explorar el abismo (VOID).' };
  }

  const detected: DetectedMonsterEntry[] = [];
  let detail = '';

  if (isTileActiveTrap(tile)) {
    tile.radarScanned = true;
    detail = '¡Trampa revelada a distancia sin detonar!';
  } else if (isTileLivingMonster(tile) && tile.monster) {
    const inspection = inspectTileWithPerception(tile, getEffectivePerception(hero));
    if (inspection.upgraded && (inspection.newLevel === 'full' || inspection.newLevel === 'shadow')) {
      detected.push({
        at: target,
        level: inspection.newLevel,
        monsterName: inspection.monsterName,
        power: inspection.power,
      });
    }
    if (tile.monster.revealLevel === 'full') {
      detail = `Monstruo avistado: ${tile.monster.name} (PWR ${tile.monster.power})`;
    } else if (tile.monster.revealLevel === 'shadow') {
      detail = 'Monstruo Sombrío (?) avistado a distancia';
    } else {
      detail = 'Visión nebulosa (sigilo enemigo demasiado alto)';
    }
  } else if (tile.category === 'EXIT') {
    tile.visibility = 'revealed';
    tile.sealed = false;
    detail = '¡Portal de Salida avistado a distancia!';
  } else if (tile.category === 'POWERUP' && !tile.collected) {
    tile.visibility = 'revealed';
    tile.sealed = false;
    detail = '¡Botín (Power-up) avistado a distancia!';
  } else {
    const revealed = tile.visibility === 'hidden' ? floodFillReveal(grid, target) : [];
    detail =
      revealed.length > 1
        ? `${revealed.length} casillas reveladas a distancia`
        : 'Casilla explorada a distancia';
  }

  // Run Mage's passive 3x3 perception centered on the target tile
  const areaDetections = runPerceptionDetection(grid, target, getEffectivePerception(hero));
  detected.push(...areaDetections);

  return {
    ok: true,
    hero: { ...hero, mana: hero.mana - JOB_BALANCE.activeAbilityManaCost },
    detected,
    detail,
  };
}

/**
 * Mage Lv 10 Active: Validates whether `target` is a legal Teleport destination
 * inside the 5x5 grid centered on hero (`TELEPORT_RADIUS = 2`).
 */
export function isValidTeleportTarget(
  hero: HeroState,
  grid: readonly (readonly Tile[])[],
  target: Coord,
): { valid: false; detail: string } | { valid: true } {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;

  if (!isInBounds(target, rows, cols)) {
    return { valid: false, detail: 'Destino fuera del mapa. Maná conservado.' };
  }

  if (target.row === hero.position.row && target.col === hero.position.col) {
    return { valid: false, detail: 'No puedes teletransportarte a tu propia casilla.' };
  }

  const chebyshevDist = Math.max(
    Math.abs(target.row - hero.position.row),
    Math.abs(target.col - hero.position.col),
  );
  if (chebyshevDist > JOB_BALANCE.TELEPORT_RADIUS) {
    return {
      valid: false,
      detail: `Fuera de alcance (máx. ${JOB_BALANCE.TELEPORT_RADIUS} casillas).`,
    };
  }

  const tile = grid[target.row][target.col];
  if (tile.category === 'VOID') {
    return { valid: false, detail: 'Destino en el abismo (VOID). Maná conservado.' };
  }

  if (tile.visibility === 'hidden' && tile.sealed) {
    return { valid: false, detail: 'Casilla protegida por Sello Rúnico.' };
  }

  return { valid: true };
}

/**
 * Returns tile IDs of all valid Teleport targets within the 5x5 grid centered on `heroPosition`.
 */
export function getTeleportTargetIds(
  grid: readonly (readonly Tile[])[],
  heroPosition: Coord,
): Set<string> {
  const result = new Set<string>();
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const radius = JOB_BALANCE.TELEPORT_RADIUS;

  for (let dRow = -radius; dRow <= radius; dRow += 1) {
    for (let dCol = -radius; dCol <= radius; dCol += 1) {
      if (dRow === 0 && dCol === 0) continue;
      const r = heroPosition.row + dRow;
      const c = heroPosition.col + dCol;
      if (r < 0 || r >= rows || c < 0 || c >= cols) continue;
      const tile = grid[r][c];
      if (tile.category === 'VOID') continue;
      if (tile.visibility === 'hidden' && tile.sealed) continue;
      result.add(tile.id);
    }
  }

  return result;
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
 * Cleric Lv 7 Passive: Blessing of Luck (25% chance to award 1 random extra loot on POWERUP pickup).
 */
export function rollClericBlessingOfLuck(
  hero: HeroState,
  rng: SeededRNG,
): { triggered: false; hero: HeroState } | { triggered: true; hero: HeroState; bonusDetail: string } {
  if (!isAbilityUnlocked(hero.job, 'blessing_of_luck', hero.level)) {
    return { triggered: false, hero };
  }

  if (rng.next() >= JOB_BALANCE.CLERIC_LUCK_CHANCE) {
    return { triggered: false, hero };
  }

  const roll = rng.next();
  if (roll < 0.34) {
    const span = DUNGEON_BALANCE.lockpickBundleMax - DUNGEON_BALANCE.lockpickBundleMin + 1;
    const amount = DUNGEON_BALANCE.lockpickBundleMin + rng.nextInt(span);
    return {
      triggered: true,
      hero: { ...hero, lockpicks: hero.lockpicks + amount },
      bonusDetail: `+${amount} Ganzúa${amount > 1 ? 's' : ''}`,
    };
  }

  if (roll < 0.67) {
    const passiveId = PASSIVE_ITEM_IDS[rng.nextInt(PASSIVE_ITEM_IDS.length)];
    const def = getItemDefinition(passiveId);
    return {
      triggered: true,
      hero: applyPassiveItem(hero, passiveId),
      bonusDetail: `${def.name} (${def.shortTag})`,
    };
  }

  const consumableId = CONSUMABLE_ITEM_IDS[rng.nextInt(CONSUMABLE_ITEM_IDS.length)];
  const def = getItemDefinition(consumableId);
  const added = addConsumableToInventory(hero, consumableId);
  if (added.added) {
    return {
      triggered: true,
      hero: added.hero,
      bonusDetail: `${def.name} (Inventario)`,
    };
  }

  // Fallback to +1 lockpick if inventory is full so Blessing of Luck is never wasted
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

/**
 * Rolls 3 distinct random supplies for the between-floor Campfire rest modal.
 * In Multiplayer, when at least one ally is in Ghost Mode (`hasDeadAlly`), guarantees
 * the rare Phoenix Scroll (`give_phoenix_scroll`) appears as one of the 3 choices!
 */
export function rollCampfireChoices(
  rng: SeededRNG,
  hasDeadAlly = false,
): CampfireSupplyOption[] {
  const shuffled = rng.shuffle(CAMPFIRE_SUPPLY_POOL);
  if (hasDeadAlly) {
    return rng.shuffle([PHOENIX_CAMPFIRE_SUPPLY, shuffled[0], shuffled[1]]);
  }
  return shuffled.slice(0, 3);
}

/**
 * Rolls 3 distinct random Starting Supplies for Floor 01 (strictly excluding HP heal/rest options).
 */
export function rollStartingSupplyChoices(rng: SeededRNG): CampfireSupplyOption[] {
  return rng.shuffle(STARTING_SUPPLY_POOL).slice(0, 3);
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
    case 'add_1_shield': {
      const nextShield = Math.min(JOB_BALANCE.MAX_SHIELD, hero.shield + 1);
      const gained = nextShield - hero.shield;
      return {
        hero: { ...hero, shield: nextShield },
        supplyName: option.name,
        detail:
          gained > 0
            ? '+1 Escudo temporal'
            : `Escudo ya al máximo (${JOB_BALANCE.MAX_SHIELD})`,
      };
    }
    case 'give_health_potion':
    case 'give_mana_potion':
    case 'give_radar_scroll':
    case 'give_power_elixir':
    case 'give_clarity_elixir':
    case 'give_phoenix_scroll': {
      const consumableId =
        supplyId === 'give_health_potion'
          ? 'health_potion'
          : supplyId === 'give_mana_potion'
            ? 'mana_potion'
            : supplyId === 'give_radar_scroll'
              ? 'radar_scroll'
              : supplyId === 'give_power_elixir'
                ? 'power_elixir'
                : supplyId === 'give_clarity_elixir'
                  ? 'clarity_elixir'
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
