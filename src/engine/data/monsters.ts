import { COMBAT_BALANCE, PROGRESSION_BALANCE } from '../config/balance';
import type {
  MonsterDefinition,
  MonsterTier,
  MonsterTrait,
  TileMonsterInstance,
} from '../types';

export interface MonsterTraitMeta {
  id: MonsterTrait;
  name: string;
  shortTag: string;
  description: string;
}

export const MONSTER_TRAIT_META: Record<MonsterTrait, MonsterTraitMeta> = {
  BRUTAL: {
    id: 'BRUTAL',
    name: 'Brutal',
    shortTag: '2×',
    description: `Inflige ${COMBAT_BALANCE.brutalTraitDamage} de daño al rebotar.`,
  },
  ARMORED: {
    id: 'ARMORED',
    name: 'Acorazado',
    shortTag: '🛡',
    description: 'Absorbe el primer desgaste de -1 PWR al rebotar y luego pierde su armadura.',
  },
  MANA_DRAIN: {
    id: 'MANA_DRAIN',
    name: 'Drenaje',
    shortTag: '-M',
    description: `Quita ${COMBAT_BALANCE.manaDrainTraitAmount} MP siempre al combatir (al ganar o rebotar), salvo que se disipe.`,
  },
  CURSED: {
    id: 'CURSED',
    name: 'Maldito',
    shortTag: '☠',
    description: `Al vencerlo aplica Maldición (-${COMBAT_BALANCE.CURSE_POWER_PENALTY} POD efectivo el resto del piso).`,
  },
};

/**
 * Declarative monster catalog spanning Tiers 1 to 5 (Parche 9A.2):
 * Mixes straightforward combatants with lower/medium-Power high-Stealth ambushers
 * so full-Power Warriors face tactical stealth/trap counterplay while Rogues, Mages,
 * and Clerics always have viable targets across every floor.
 * - Tier 1 (3 XP):  power 1–2,  stealth 1–2,  0 traits
 * - Tier 2 (6 XP):  power 3–4,  stealth 3–5,  1 trait  (Goblin = ambusher P3/S5)
 * - Tier 3 (9 XP):  power 4–6,  stealth 5–6,  1–2 traits (Mimic = ambusher P4/S6)
 * - Tier 4 (12 XP): power 6–7,  stealth 7–8,  2 traits (Wraith = ambusher P6/S8)
 * - Tier 5 (15 XP): power 8–10, stealth 9–10, 2 traits incl. BRUTAL (Lich = ambusher P8/S10)
 */
export const MONSTER_CATALOG: readonly MonsterDefinition[] = [
  // Tier 1 (3 XP, 0 traits)
  {
    id: 'slime_indigo',
    name: 'Slime Índigo',
    tier: 1,
    power: 1,
    stealth: 1,
    damage: 1,
    xpReward: 1 * PROGRESSION_BALANCE.monsterXpPerTier,
    visualId: 'slime',
    idleAnimation: 'slime',
    animationType: 'bounce',
    abilities: [],
  },
  {
    id: 'shadow_bat',
    name: 'Murciélago Sombrío',
    tier: 1,
    power: 2,
    stealth: 2,
    damage: 1,
    xpReward: 1 * PROGRESSION_BALANCE.monsterXpPerTier,
    visualId: 'bat',
    idleAnimation: 'spirit',
    animationType: 'float',
    abilities: [],
  },

  // Tier 2 (6 XP, 1 trait)
  {
    id: 'goblin_stalker',
    name: 'Goblin Acechador',
    tier: 2,
    power: 3,
    stealth: 5,
    damage: 1,
    xpReward: 2 * PROGRESSION_BALANCE.monsterXpPerTier,
    visualId: 'goblin',
    idleAnimation: 'beast',
    animationType: 'sway',
    abilities: ['MANA_DRAIN'],
  },
  {
    id: 'runic_skeleton',
    name: 'Esqueleto Rúnico',
    tier: 2,
    power: 4,
    stealth: 3,
    damage: 1,
    xpReward: 2 * PROGRESSION_BALANCE.monsterXpPerTier,
    visualId: 'skeleton',
    idleAnimation: 'beast',
    animationType: 'sway',
    abilities: ['ARMORED', 'CURSED'],
  },

  // Tier 3 (9 XP, 1–2 traits)
  {
    id: 'crystal_mimic',
    name: 'Mímico de Cristal',
    tier: 3,
    power: 4,
    stealth: 6,
    damage: 1,
    xpReward: 3 * PROGRESSION_BALANCE.monsterXpPerTier,
    visualId: 'mimic',
    idleAnimation: 'slime',
    animationType: 'bounce',
    abilities: ['BRUTAL', 'CURSED'],
  },
  {
    id: 'abyss_golem',
    name: 'Gólem Abisal',
    tier: 3,
    power: 6,
    stealth: 5,
    damage: 1,
    xpReward: 3 * PROGRESSION_BALANCE.monsterXpPerTier,
    visualId: 'golem',
    idleAnimation: 'beast',
    animationType: 'breathe',
    abilities: ['ARMORED', 'BRUTAL'],
  },

  // Tier 4 (12 XP, Power 6–7, 2 traits)
  {
    id: 'void_wraith',
    name: 'Espectro del Vacío',
    tier: 4,
    power: 6,
    stealth: 8,
    damage: 1,
    xpReward: 4 * PROGRESSION_BALANCE.monsterXpPerTier,
    visualId: 'wraith',
    idleAnimation: 'spirit',
    animationType: 'float',
    abilities: ['MANA_DRAIN', 'CURSED'],
  },
  {
    id: 'crystal_wyrm',
    name: 'Dragón de Cristal',
    tier: 4,
    power: 7,
    stealth: 7,
    damage: 1,
    xpReward: 4 * PROGRESSION_BALANCE.monsterXpPerTier,
    visualId: 'dragon',
    idleAnimation: 'beast',
    animationType: 'breathe',
    abilities: ['ARMORED', 'BRUTAL'],
  },

  // Tier 5 (15 XP, Power 8–10, 2 traits incl. BRUTAL)
  {
    id: 'astral_lich',
    name: 'Liche Astral',
    tier: 5,
    power: 8,
    stealth: 10,
    damage: 1,
    xpReward: 5 * PROGRESSION_BALANCE.monsterXpPerTier,
    visualId: 'lich',
    idleAnimation: 'spirit',
    animationType: 'float',
    abilities: ['MANA_DRAIN', 'BRUTAL', 'CURSED'],
  },
  {
    id: 'eclipse_titan',
    name: 'Titán del Eclipse',
    tier: 5,
    power: 10,
    stealth: 9,
    damage: 1,
    xpReward: 5 * PROGRESSION_BALANCE.monsterXpPerTier,
    visualId: 'titan',
    idleAnimation: 'beast',
    animationType: 'breathe',
    abilities: ['ARMORED', 'BRUTAL'],
  },
];

export const MONSTERS_BY_TIER: Record<MonsterTier, readonly MonsterDefinition[]> = {
  1: MONSTER_CATALOG.filter((m) => m.tier === 1),
  2: MONSTER_CATALOG.filter((m) => m.tier === 2),
  3: MONSTER_CATALOG.filter((m) => m.tier === 3),
  4: MONSTER_CATALOG.filter((m) => m.tier === 4),
  5: MONSTER_CATALOG.filter((m) => m.tier === 5),
};

export function createMonsterInstance(definition: MonsterDefinition): TileMonsterInstance {
  return {
    definitionId: definition.id,
    name: definition.name,
    tier: definition.tier,
    power: definition.power,
    stealth: definition.stealth,
    damage: definition.damage,
    xpReward: definition.xpReward,
    visualId: definition.visualId,
    idleAnimation: definition.idleAnimation,
    animationType: definition.animationType,
    abilities: [...definition.abilities],
    revealLevel: 'hidden',
    defeated: false,
  };
}
