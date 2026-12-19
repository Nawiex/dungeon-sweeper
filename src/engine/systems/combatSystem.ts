import { COMBAT_BALANCE } from '../config/balance';
import type { HeroState, TileMonsterInstance } from '../types';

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
 * Total effective PERCEPTION of a hero including floor-scoped buffs:
 * - Consumable `Elixir de Claridad` (`itemTempPerceptionBonus`)
 * Resets automatically on floor change.
 */
export function getEffectivePerception(hero: HeroState): number {
  return hero.perception + hero.itemTempPerceptionBonus;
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
      /** Mana drained on victory when fighting a MANA_DRAIN monster (always active unless dispelled). */
      manaDrained: number;
      /** True if the defeated monster carried the CURSED trait and afflicts the hero. */
      cursedApplied: boolean;
    }
  | {
      victory: false;
      damage: DamageResolution;
      previousMonsterPower: number;
      newMonsterPower: number;
      powerLost: number;
      armorBroken: boolean;
      manaDrained: number;
      remainingTraits: TileMonsterInstance['abilities'];
    };

/**
 * 100% deterministic combat resolution with Monster Traits and floor-scoped Power buffs.
 * On victory (`effectivePower >= monster.power`), `advanceIntoTile` follows `COMBAT_BALANCE.advanceOnVictory`
 * (false: monster is destroyed & tile freed while hero remains on its original tile).
 */
export function resolveMonsterCombat(
  hero: HeroState,
  monster: TileMonsterInstance,
): CombatOutcome {
  if (getEffectivePower(hero) >= monster.power) {
    const hasManaDrain = monster.abilities.includes('MANA_DRAIN');
    const manaDrained = hasManaDrain
      ? Math.min(hero.mana, COMBAT_BALANCE.manaDrainTraitAmount)
      : 0;
    return {
      victory: true,
      xpGained: monster.xpReward,
      advanceIntoTile: COMBAT_BALANCE.advanceOnVictory,
      manaDrained,
      cursedApplied: monster.abilities.includes('CURSED'),
    };
  }

  const isBrutal = monster.abilities.includes('BRUTAL');
  const isArmored = monster.abilities.includes('ARMORED');
  const hasManaDrain = monster.abilities.includes('MANA_DRAIN');

  const rawDamage = isBrutal ? COMBAT_BALANCE.brutalTraitDamage : monster.damage;
  const damage = applyDamageToHero(hero, rawDamage);

  const manaDrained = hasManaDrain
    ? Math.min(damage.hero.mana, COMBAT_BALANCE.manaDrainTraitAmount)
    : 0;
  if (manaDrained > 0) {
    damage.hero = {
      ...damage.hero,
      mana: damage.hero.mana - manaDrained,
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
    remainingTraits,
  };
}
