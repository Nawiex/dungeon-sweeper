import {
  AFFIX_BALANCE,
  COMBAT_BALANCE,
  GOLD_BALANCE,
  PROGRESSION_BALANCE,
} from '../config/balance';
import type { HeroState, TileMonsterInstance } from '../types';

/**
 * Total XP granted for defeating `monster` on `floor`:
 * `base (tier * 3) + floor * MONSTER_FLOOR_XP_BONUS_PER_FLOOR + trait/affix bonuses`.
 * `ELITE` grants `+4 XP`, `CHAMPION` grants `+8 XP`, and other active traits/auras grant `+3 XP` each.
 */
export function getMonsterKillXp(monster: TileMonsterInstance, floor = 1): number {
  const floorBonus = Math.max(1, floor) * PROGRESSION_BALANCE.MONSTER_FLOOR_XP_BONUS_PER_FLOOR;
  let traitBonus = 0;
  for (const trait of monster.abilities) {
    if (trait === 'CHAMPION') {
      traitBonus += AFFIX_BALANCE.championXpBonus;
    } else if (trait === 'ELITE') {
      traitBonus += AFFIX_BALANCE.eliteXpBonus;
    } else {
      traitBonus += PROGRESSION_BALANCE.MONSTER_TRAIT_XP_BONUS;
    }
  }
  return monster.xpReward + floorBonus + traitBonus;
}

/**
 * Total gold granted for defeating `monster`:
 * `baseTierGold * bossMultiplier * elite/championMultiplier`.
 */
export function getMonsterKillGold(monster: TileMonsterInstance): number {
  const baseGold = GOLD_BALANCE.monsterKillGoldByTier[monster.tier] ?? 6;
  const bossMult = monster.isBoss ? GOLD_BALANCE.bossKillGoldMultiplier : 1;
  const affixMult = monster.abilities.includes('CHAMPION')
    ? AFFIX_BALANCE.championGoldMultiplier
    : monster.abilities.includes('ELITE')
      ? AFFIX_BALANCE.eliteGoldMultiplier
      : 1;
  return Math.round(baseGold * bossMult * affixMult);
}

/**
 * Total effective POWER of a hero including floor-scoped buffs & Curse debuff:
 * - Cleric Lv 7 `Power Infusion` (`tempPowerBonus`)
 * - Consumable `Elixir de Fuerza` (`itemTempPowerBonus`)
 * - Curse debuff (`isCursed`: -CURSE_POWER_PENALTY, floored at minHeroEffectivePower = 1)
 * All floor-scoped modifiers reset automatically on floor descent.
 */
export function getEffectivePower(hero: HeroState): number {
  const penalty = hero.isCursed ? COMBAT_BALANCE.CURSE_POWER_PENALTY : 0;
  return Math.max(
    COMBAT_BALANCE.minHeroEffectivePower,
    hero.power + hero.tempPowerBonus + hero.itemTempPowerBonus - penalty,
  );
}

/**
 * Total effective PERCEPTION of a hero including floor-scoped buffs & Blinded debuff:
 * - Consumable `Elixir de Claridad` (`itemTempPerceptionBonus`)
 * - Blinded debuff (`isBlinded`: -BLIND_PERCEPTION_PENALTY, floored at minHeroEffectivePerception = 0)
 * Resets automatically on floor change.
 */
export function getEffectivePerception(hero: HeroState): number {
  const penalty = hero.isBlinded ? COMBAT_BALANCE.BLIND_PERCEPTION_PENALTY : 0;
  return Math.max(
    COMBAT_BALANCE.minHeroEffectivePerception,
    hero.perception + hero.itemTempPerceptionBonus - penalty,
  );
}

export interface DamageResolution {
  hero: HeroState;
  damageTaken: number;
  shieldAbsorbed: number;
  hpLost: number;
  isDead: boolean;
}

/**
 * Deterministic damage absorption: Shield (blue hearts) absorbs damage before HP (red hearts).
 */
export function applyDamageToHero(hero: HeroState, amount: number): DamageResolution {
  const damageTaken = Math.max(0, amount);
  const shieldAbsorbed = Math.min(hero.shield, damageTaken);
  const remainingDamage = damageTaken - shieldAbsorbed;
  const hpLost = Math.min(hero.hp, remainingDamage);

  const nextHero: HeroState = {
    ...hero,
    shield: hero.shield - shieldAbsorbed,
    hp: hero.hp - hpLost,
  };

  return {
    hero: nextHero,
    damageTaken,
    shieldAbsorbed,
    hpLost,
    isDead: nextHero.hp <= 0,
  };
}

export type CombatOutcome =
  | {
      victory: true;
      xpGained: number;
      /** Controlled by `COMBAT_BALANCE.advanceOnVictory` (false in Hito 5.2: hero holds original tile). */
      advanceIntoTile: boolean;
      /** Mana drained on victory when fighting a MANA_DRAIN monster (always active unless dispelled or blocked by Shield). */
      manaDrained: number;
      /** True if the defeated monster carried the CURSED trait and afflicts the hero (unless blocked by Shield). */
      cursedApplied: boolean;
      /** True if the defeated monster carried the BLINDING trait and afflicts the hero (unless blocked by Shield). */
      blindedApplied: boolean;
      /** 1 when Arcane Shield was consumed on victory to block CURSED, BLINDING, and/or MANA_DRAIN. */
      shieldAbsorbed: number;
      /** True when Arcane Shield blocked the CURSED affliction on this victory. */
      shieldBlockedCurse: boolean;
      /** True when Arcane Shield blocked the BLINDING affliction on this victory. */
      shieldBlockedBlind: boolean;
      /** True when Arcane Shield blocked the MANA_DRAIN affliction on this victory. */
      shieldBlockedDrain: boolean;
    }
  | {
      victory: false;
      damage: DamageResolution;
      previousMonsterPower: number;
      newMonsterPower: number;
      powerLost: number;
      armorBroken: boolean;
      manaDrained: number;
      blindedApplied: boolean;
      shieldBlockedDrain: boolean;
      shieldBlockedBlind: boolean;
      remainingTraits: TileMonsterInstance['abilities'];
    };

/**
 * 100% deterministic combat resolution with Monster Traits, Arcane Shield status immunity,
 * and floor-scoped Power buffs.
 * On victory (`effectivePower >= monster.power`), `advanceIntoTile` follows `COMBAT_BALANCE.advanceOnVictory`
 * (false: monster is destroyed & tile freed while hero remains on its original tile).
 */
export function resolveMonsterCombat(
  hero: HeroState,
  monster: TileMonsterInstance,
  floor = 1,
): CombatOutcome {
  if (getEffectivePower(hero) >= monster.power) {
    const xpGained = getMonsterKillXp(monster, floor);
    const hasManaDrain = monster.abilities.includes('MANA_DRAIN');
    const hasCurse = monster.abilities.includes('CURSED');
    const hasBlind = monster.abilities.includes('BLINDING');
    const wouldDrain = hasManaDrain && hero.mana > 0;
    const wouldCurse = hasCurse && !hero.isCursed;
    const wouldBlind = hasBlind && !hero.isBlinded;

    // Arcane Shield on victory: consumes 1 shield ONLY if a negative status would actually apply
    if (hero.shield > 0 && (wouldDrain || wouldCurse || wouldBlind)) {
      return {
        victory: true,
        xpGained,
        advanceIntoTile: COMBAT_BALANCE.advanceOnVictory,
        manaDrained: 0,
        cursedApplied: false,
        blindedApplied: false,
        shieldAbsorbed: 1,
        shieldBlockedCurse: wouldCurse,
        shieldBlockedBlind: wouldBlind,
        shieldBlockedDrain: wouldDrain,
      };
    }

    const manaDrained = wouldDrain
      ? Math.min(hero.mana, COMBAT_BALANCE.manaDrainTraitAmount)
      : 0;
    return {
      victory: true,
      xpGained,
      advanceIntoTile: COMBAT_BALANCE.advanceOnVictory,
      manaDrained,
      cursedApplied: hasCurse,
      blindedApplied: hasBlind,
      shieldAbsorbed: 0,
      shieldBlockedCurse: false,
      shieldBlockedBlind: false,
      shieldBlockedDrain: false,
    };
  }

  const isBrutal = monster.abilities.includes('BRUTAL');
  const isArmored = monster.abilities.includes('ARMORED');
  const hasManaDrain = monster.abilities.includes('MANA_DRAIN');
  const hasBlind = monster.abilities.includes('BLINDING');

  const rawDamage = isBrutal ? COMBAT_BALANCE.brutalTraitDamage : monster.damage;
  const damage = applyDamageToHero(hero, rawDamage);

  // If Arcane Shield absorbed damage on bounce, it ALSO blocks MANA_DRAIN and BLINDING from the same hit!
  const shieldBlockedDrain =
    hasManaDrain && damage.shieldAbsorbed > 0 && damage.hero.mana > 0;
  const shieldBlockedBlind =
    hasBlind && damage.shieldAbsorbed > 0 && !damage.hero.isBlinded;
  const manaDrained =
    hasManaDrain && damage.shieldAbsorbed === 0
      ? Math.min(damage.hero.mana, COMBAT_BALANCE.manaDrainTraitAmount)
      : 0;
  const blindedApplied = hasBlind && damage.shieldAbsorbed === 0 && !damage.isDead;
  if (manaDrained > 0 || blindedApplied) {
    damage.hero = {
      ...damage.hero,
      mana: damage.hero.mana - manaDrained,
      isBlinded: damage.hero.isBlinded || blindedApplied,
    };
  }

  const previousMonsterPower = monster.power;
  let newMonsterPower = previousMonsterPower;
  let powerLost = 0;
  let armorBroken = false;
  let remainingTraits = [...monster.abilities];

  if (isArmored) {
    armorBroken = true;
    remainingTraits = remainingTraits.filter((trait) => trait !== 'ARMORED');
  } else {
    newMonsterPower = Math.max(
      COMBAT_BALANCE.minMonsterPower,
      previousMonsterPower - COMBAT_BALANCE.combatBounceMonsterPowerLoss,
    );
    powerLost = previousMonsterPower - newMonsterPower;
  }

  return {
    victory: false,
    damage,
    previousMonsterPower,
    newMonsterPower,
    powerLost,
    armorBroken,
    manaDrained,
    blindedApplied,
    shieldBlockedDrain,
    shieldBlockedBlind,
    remainingTraits,
  };
}
