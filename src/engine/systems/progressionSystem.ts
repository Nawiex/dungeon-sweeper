import { MULTIPLAYER_SCALING, PROGRESSION_BALANCE } from '../config/balance';
import { getJobDefinition } from '../data/jobs';
import type { HeroState, JobAbilityDefinition, LevelUpChoice } from '../types';

export function getXpForNextLevel(level: number, playerCount = 1): number {
  const clampedPlayers = Math.max(1, Math.min(4, Math.floor(playerCount)));
  const mult = MULTIPLAYER_SCALING.xpMultiplier[clampedPlayers] ?? 1.0;
  return Math.round(PROGRESSION_BALANCE.xpForNextLevel(level) * mult);
}

/**
 * XP reward granted upon reaching EXIT and completing `floor`:
 * `floor * FLOOR_CLEAR_XP_MULTIPLIER` (Floor 1 = 3, Floor 2 = 6, Floor 5 = 15...).
 */
export function getFloorClearXp(floor: number): number {
  return Math.max(1, floor) * PROGRESSION_BALANCE.FLOOR_CLEAR_XP_MULTIPLIER;
}

export interface XpGainResult {
  hero: HeroState;
  leveledUp: boolean;
  levelsGained: number;
  /** Always false: fixed +2 HP / +2 Mana recovery happens strictly when claiming the level in `applyLevelUpChoice`. */
  manaRefilled: boolean;
  unlockedAbilities: JobAbilityDefinition[];
}

/**
 * Grants XP deterministically (scaled by `playerCount` for cooperative balance),
 * queues exact reached levels in `pendingLevelUpLevels`, and reports newly unlocked Job powers.
 * Does NOT apply HP or Mana recovery here — recovery happens exclusively in `applyLevelUpChoiceDetailed`.
 */
export function grantXp(hero: HeroState, amount: number, playerCount = 1): XpGainResult {
  if (amount <= 0) {
    return {
      hero,
      leveledUp: false,
      levelsGained: 0,
      manaRefilled: false,
      unlockedAbilities: [],
    };
  }

  const startLevel = hero.level;
  let level = hero.level;
  let xp = hero.xp + amount;
  let xpToNextLevel = getXpForNextLevel(level, playerCount);
  let levelsGained = 0;
  const reachedLevels: number[] = [];

  while (xp >= xpToNextLevel) {
    xp -= xpToNextLevel;
    level += 1;
    levelsGained += 1;
    reachedLevels.push(level);
    xpToNextLevel = getXpForNextLevel(level, playerCount);
  }

  const unlockedAbilities: JobAbilityDefinition[] = [];
  if (levelsGained > 0) {
    const jobDef = getJobDefinition(hero.job);
    for (const ability of jobDef.abilities) {
      if (ability.unlockLevel > startLevel && ability.unlockLevel <= level) {
        unlockedAbilities.push(ability);
      }
    }
  }

  const nextQueue = [...hero.pendingLevelUpLevels, ...reachedLevels];

  const nextHero: HeroState = {
    ...hero,
    level,
    xp,
    xpToNextLevel,
    pendingLevelUps: hero.pendingLevelUps + levelsGained,
    pendingLevelUpLevels: nextQueue,
  };

  return {
    hero: nextHero,
    leveledUp: levelsGained > 0,
    levelsGained,
    manaRefilled: false,
    unlockedAbilities,
  };
}

export interface LevelUpApplyResult {
  hero: HeroState;
  hpRecovered: number;
  manaRecovered: number;
}

/**
 * Single deterministic Level-Up claim pipeline (used by both SP and MP server):
 *
 * Step 1 — Apply chosen stat (+1 power, +1 perception, +1 maxHp, or +1 maxMana).
 * Step 2 — Apply fixed recovery ONLY if living (`!hero.isGhost && hero.hp > 0`):
 *          `hp = Math.min(maxHp, hp + LEVEL_UP_HP_RECOVER)` (+2)
 *          `mana = Math.min(maxMana, mana + LEVEL_UP_MANA_RECOVER)` (+2)
 *          (Ghosts / `hp <= 0` receive neither HP nor Mana recovery.)
 * Step 3 — Decrement `pendingLevelUps` and shift `pendingLevelUpLevels`.
 */
export function applyLevelUpChoiceDetailed(
  hero: HeroState,
  choice: LevelUpChoice,
): LevelUpApplyResult {
  if (hero.pendingLevelUps <= 0) {
    return { hero, hpRecovered: 0, manaRecovered: 0 };
  }

  const nextHero: HeroState = { ...hero };

  // Step 1 — Apply chosen stat
  switch (choice) {
    case 'power':
      nextHero.power += 1;
      break;
    case 'perception':
      nextHero.perception += 1;
      break;
    case 'vitality':
      nextHero.maxHp += 1;
      break;
    case 'mana':
      nextHero.maxMana += 1;
      break;
  }

  // Step 2 — Apply base recovery + immediate +1 bonus when raising maxHp or maxMana (living heroes only)
  let hpRecovered = 0;
  let manaRecovered = 0;

  if (!nextHero.isGhost && nextHero.hp > 0) {
    const hpBonus =
      PROGRESSION_BALANCE.LEVEL_UP_HP_RECOVER +
      (choice === 'vitality' ? PROGRESSION_BALANCE.LEVEL_UP_STAT_VITALITY_HEAL : 0);
    const nextHp = Math.min(nextHero.maxHp, nextHero.hp + hpBonus);
    hpRecovered = nextHp - nextHero.hp;
    nextHero.hp = nextHp;

    const manaBonus =
      PROGRESSION_BALANCE.LEVEL_UP_MANA_RECOVER +
      (choice === 'mana' ? PROGRESSION_BALANCE.LEVEL_UP_STAT_MANA_RECOVER : 0);
    const nextMana = Math.min(nextHero.maxMana, nextHero.mana + manaBonus);
    manaRecovered = nextMana - nextHero.mana;
    nextHero.mana = nextMana;
  }

  // Step 3 — Decrement pendingLevelUps & dequeue reached level
  nextHero.pendingLevelUps = Math.max(0, nextHero.pendingLevelUps - 1);
  nextHero.pendingLevelUpLevels = nextHero.pendingLevelUpLevels.slice(1);

  return { hero: nextHero, hpRecovered, manaRecovered };
}

/**
 * Backwards-compatible wrapper returning only the updated `HeroState`.
 */
export function applyLevelUpChoice(hero: HeroState, choice: LevelUpChoice): HeroState {
  return applyLevelUpChoiceDetailed(hero, choice).hero;
}
