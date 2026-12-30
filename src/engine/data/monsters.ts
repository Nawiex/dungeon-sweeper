import {
  AFFIX_BALANCE,
  BOSS_BALANCE,
  COMBAT_BALANCE,
  PROGRESSION_BALANCE,
} from '../config/balance';
import type { SeededRNG } from '../rng';
import type {
  MonsterDefinition,
  MonsterTier,
  MonsterTrait,
  RitualAltarKind,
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
  BLINDING: {
    id: 'BLINDING',
    name: 'Cegador',
    shortTag: '👁✕',
    description: `Al combatirlo aplica Ceguera (-${COMBAT_BALANCE.BLIND_PERCEPTION_PENALTY} PER efectiva el resto del piso, mín. 0).`,
  },
  ELITE: {
    id: 'ELITE',
    name: 'Élite',
    shortTag: '★',
    description: `+${AFFIX_BALANCE.elitePowerBonus} POD y mayor recompensa de XP y Oro.`,
  },
  CHAMPION: {
    id: 'CHAMPION',
    name: 'Campeón',
    shortTag: '♛',
    description: `+${AFFIX_BALANCE.championPowerBonus} POD y gran recompensa de XP y Oro.`,
  },
  COMMANDER: {
    id: 'COMMANDER',
    name: 'Comandante',
    shortTag: '▲',
    description: `Aura de sala: +${AFFIX_BALANCE.commanderAuraPowerBonus} POD a los demás monstruos de esta sala.`,
  },
  AMBUSHER: {
    id: 'AMBUSHER',
    name: 'Emboscador',
    shortTag: '◈',
    description: `Aura de sala: +${AFFIX_BALANCE.ambusherAuraStealthBonus} SIG a los demás monstruos de esta sala.`,
  },
  TRAPMASTER: {
    id: 'TRAPMASTER',
    name: 'Maestro Trampero',
    shortTag: '⚙',
    description: 'Aura de sala: mejora las trampas normales de esta sala a variantes especiales.',
  },
  AVATAR: {
    id: 'AVATAR',
    name: 'Avatar',
    shortTag: '✦',
    description: `Gana +${AFFIX_BALANCE.avatarPowerPerAlly} POD por cada otro monstruo vivo en esta sala.`,
  },
};

/**
 * Declarative monster catalog spanning Tiers 1 through 7.
 * All base species carry `abilities: []` by default: traits are assigned procedurally
 * per spawned instance via `rollProceduralMonsterTraits(tier, floor, rng)` so every
 * run features both common variants and randomized elite variants.
 * - Tier 1 (3 XP):  power 1–2,   stealth 1–2
 * - Tier 2 (6 XP):  power 3–4,   stealth 3–5
 * - Tier 3 (9 XP):  power 4–6,   stealth 5–6
 * - Tier 4 (12 XP): power 6–7,   stealth 7–8
 * - Tier 5 (15 XP): power 8–10,  stealth 9–10
 * - Tier 6 (18 XP): power 13–16, stealth 11–12
 * - Tier 7 (21 XP): power 18–22, stealth 13–14
 */
export const MONSTER_CATALOG: readonly MonsterDefinition[] = [
  // Tier 1 (3 XP)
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

  // Tier 2 (6 XP)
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
    abilities: [],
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
    abilities: [],
  },

  // Tier 3 (9 XP)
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
    abilities: [],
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
    abilities: [],
  },

  // Tier 4 (12 XP)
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
    abilities: [],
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
    abilities: [],
  },

  // Tier 5 (15 XP)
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
    abilities: [],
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
    abilities: [],
  },

  // Tier 6 (18 XP, Power 13–16, Stealth 11–12)
  {
    id: 'abyssal_archlich',
    name: 'Archiliche Abisal',
    tier: 6,
    power: 13,
    stealth: 12,
    damage: 1,
    xpReward: 6 * PROGRESSION_BALANCE.monsterXpPerTier,
    visualId: 'archlich',
    idleAnimation: 'spirit',
    animationType: 'float',
    abilities: [],
  },
  {
    id: 'magma_colossus',
    name: 'Coloso de Magma',
    tier: 6,
    power: 16,
    stealth: 11,
    damage: 1,
    xpReward: 6 * PROGRESSION_BALANCE.monsterXpPerTier,
    visualId: 'magma_colossus',
    idleAnimation: 'beast',
    animationType: 'breathe',
    abilities: [],
  },

  // Tier 7 (21 XP, Power 18–22, Stealth 13–14)
  {
    id: 'void_overlord',
    name: 'Señor del Vacío',
    tier: 7,
    power: 18,
    stealth: 14,
    damage: 1,
    xpReward: 7 * PROGRESSION_BALANCE.monsterXpPerTier,
    visualId: 'void_overlord',
    idleAnimation: 'spirit',
    animationType: 'float',
    abilities: [],
  },
  {
    id: 'crystal_hydra',
    name: 'Hidra Cristalina',
    tier: 7,
    power: 22,
    stealth: 13,
    damage: 1,
    xpReward: 7 * PROGRESSION_BALANCE.monsterXpPerTier,
    visualId: 'crystal_hydra',
    idleAnimation: 'beast',
    animationType: 'sway',
    abilities: [],
  },
];

export const MONSTERS_BY_TIER: Record<MonsterTier, readonly MonsterDefinition[]> = {
  1: MONSTER_CATALOG.filter((m) => m.tier === 1),
  2: MONSTER_CATALOG.filter((m) => m.tier === 2),
  3: MONSTER_CATALOG.filter((m) => m.tier === 3),
  4: MONSTER_CATALOG.filter((m) => m.tier === 4),
  5: MONSTER_CATALOG.filter((m) => m.tier === 5),
  6: MONSTER_CATALOG.filter((m) => m.tier === 6),
  7: MONSTER_CATALOG.filter((m) => m.tier === 7),
};

/**
 * Procedurally rolls 0, 1, or 2 monster traits for a newly spawned instance based on Tier & Floor:
 * - Tier 1: always 0 traits (common).
 * - Floors <= 3: capped at max 1 trait.
 * - Anti-unfair combo: floors <= 5 forbid CURSED + MANA_DRAIN together on the same monster.
 */
export function rollProceduralMonsterTraits(
  tier: MonsterTier,
  floor: number,
  rng: SeededRNG,
): MonsterTrait[] {
  if (tier <= 1) return [];

  const odds = COMBAT_BALANCE.proceduralTraitChancesByTier[tier] ?? {
    oneTrait: 0,
    twoTraits: 0,
  };
  const roll = rng.next();
  let traitCount = 0;

  if (roll < odds.twoTraits) {
    traitCount = 2;
  } else if (roll < odds.twoTraits + odds.oneTrait) {
    traitCount = 1;
  }

  // Floors 1..3 cap at max 1 trait per monster
  if (floor <= COMBAT_BALANCE.maxTraitsEarlyFloorLimit) {
    traitCount = Math.min(1, traitCount);
  }

  if (traitCount === 0) return [];

  const shuffled = rng.shuffle([...COMBAT_BALANCE.proceduralTraitPool]);
  const chosen: MonsterTrait[] = shuffled.slice(0, traitCount);

  // Anti-unfair combo rule: avoid CURSED + MANA_DRAIN together on low/mid floors (<= 5)
  if (
    chosen.length === 2 &&
    floor <= COMBAT_BALANCE.forbidCurseDrainComboMaxFloor &&
    chosen.includes('CURSED') &&
    chosen.includes('MANA_DRAIN')
  ) {
    const safeAlt = shuffled.find((t) => t !== 'CURSED' && t !== 'MANA_DRAIN');
    if (safeAlt) {
      chosen[1] = safeAlt;
    }
  }

  return chosen;
}

/**
 * Hito 10B: Rolls individual (`ELITE` or `CHAMPION`, mutually exclusive) and room-aura
 * (`COMMANDER`, `AMBUSHER`, `TRAPMASTER`, `AVATAR`) affixes for a non-boss monster.
 */
export function rollMonsterAffixes(
  _tier: MonsterTier,
  floor: number,
  playerCount: number,
  inRoom: boolean,
  existingRoomAuras: ReadonlySet<MonsterTrait> | null,
  rng: SeededRNG,
): MonsterTrait[] {
  const result: MonsterTrait[] = [];

  // 1. Individual buff (ELITE vs CHAMPION strictly mutually exclusive)
  const indChance = AFFIX_BALANCE.getIndividualAffixChance(floor, playerCount);
  if (indChance > 0 && rng.next() < indChance) {
    const champShare = AFFIX_BALANCE.getChampionShare(floor);
    if (champShare > 0 && rng.next() < champShare) {
      result.push('CHAMPION');
    } else {
      result.push('ELITE');
    }
  }

  // 2. Room aura (only inside formal rooms, never in narrow corridors)
  if (inRoom) {
    const auraChance = AFFIX_BALANCE.getRoomAuraChance(floor, playerCount);
    if (auraChance > 0 && rng.next() < auraChance) {
      const pool: MonsterTrait[] =
        floor >= AFFIX_BALANCE.advancedRoomAuraMinFloor
          ? ['COMMANDER', 'AMBUSHER', 'TRAPMASTER', 'AVATAR']
          : ['COMMANDER', 'AMBUSHER'];
      const available = existingRoomAuras
        ? pool.filter((a) => !existingRoomAuras.has(a))
        : pool;
      if (available.length > 0) {
        const chosen = available[rng.nextInt(available.length)];
        result.push(chosen);
      }
    }
  }

  return result;
}

export function createMonsterInstance(
  definition: MonsterDefinition,
  proceduralTraits?: readonly MonsterTrait[],
): TileMonsterInstance {
  const abilities = proceduralTraits ? [...proceduralTraits] : [...definition.abilities];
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
    abilities,
    revealLevel: 'hidden',
    defeated: false,
    hasSpecialTraits: abilities.length > 0,
    basePower: definition.power,
    baseStealth: definition.stealth,
    permanentWeakening: 0,
    affixPowerBonus: 0,
    commanderPowerBonus: 0,
    avatarPowerBonus: 0,
    ambusherStealthBonus: 0,
  };
}

export interface BossAltarSpec {
  altarKind: RitualAltarKind;
  name: string;
  powerBonus?: number;
  stealthBonus?: number;
  grantedTrait?: MonsterTrait;
}

export interface BossArchetype {
  definition: MonsterDefinition;
  altars: readonly BossAltarSpec[];
}

export const BOSS_CATALOG: Record<
  'boss_ritual_lord' | 'boss_shadow_stalker' | 'boss_abyss_sovereign',
  MonsterDefinition
> = {
  boss_ritual_lord: {
    id: 'boss_ritual_lord',
    name: 'Señor del Ritual',
    tier: 5,
    power: 8,
    stealth: 2,
    damage: 2,
    xpReward: 25,
    visualId: 'boss_ritual_lord',
    idleAnimation: 'beast',
    animationType: 'breathe',
    abilities: [],
  },
  boss_shadow_stalker: {
    id: 'boss_shadow_stalker',
    name: 'Acechador de las Sombras',
    tier: 6,
    power: 11,
    stealth: 4,
    damage: 2,
    xpReward: 35,
    visualId: 'boss_shadow_stalker',
    idleAnimation: 'spirit',
    animationType: 'float',
    abilities: [],
  },
  boss_abyss_sovereign: {
    id: 'boss_abyss_sovereign',
    name: 'Soberano del Abismo',
    tier: 7,
    power: 14,
    stealth: 5,
    damage: 2,
    xpReward: 50,
    visualId: 'boss_abyss_sovereign',
    idleAnimation: 'beast',
    animationType: 'breathe',
    abilities: [],
  },
};

/**
 * Returns the Milestone Boss archetype and its Ritual Altars for any Boss Floor (5, 10, 15, 20...).
 */
export function getBossArchetypeForFloor(floor: number): BossArchetype {
  const cycleIdx = Math.floor(Math.max(0, floor - 1) / 15);
  const endlessPowerBoost = cycleIdx * BOSS_BALANCE.endlessCyclePowerStep;
  const mod = floor % 15;

  if (mod === 5) {
    const def = BOSS_CATALOG.boss_ritual_lord;
    return {
      definition: { ...def, power: def.power + endlessPowerBoost },
      altars: [
        {
          altarKind: 'strength',
          name: 'Altar de Fuerza',
          powerBonus: BOSS_BALANCE.strengthAltarBossPowerBonus,
        },
        {
          altarKind: 'strength',
          name: 'Altar de Fuerza',
          powerBonus: BOSS_BALANCE.strengthAltarBossPowerBonus,
        },
      ],
    };
  }

  if (mod === 10) {
    const def = BOSS_CATALOG.boss_shadow_stalker;
    return {
      definition: { ...def, power: def.power + endlessPowerBoost },
      altars: [
        {
          altarKind: 'veil',
          name: 'Altar de Velo',
          stealthBonus: BOSS_BALANCE.veilAltarBossStealthBonus,
        },
        {
          altarKind: 'veil',
          name: 'Altar de Velo',
          stealthBonus: BOSS_BALANCE.veilAltarBossStealthBonus,
        },
        {
          altarKind: 'veil',
          name: 'Altar de Velo',
          stealthBonus: BOSS_BALANCE.veilAltarBossStealthBonus,
        },
      ],
    };
  }

  // Floor 15, 30, ... — Final Boss: Abyss Sovereign (Strength + Trait Altars)
  const def = BOSS_CATALOG.boss_abyss_sovereign;
  return {
    definition: { ...def, power: def.power + endlessPowerBoost },
    altars: [
      {
        altarKind: 'strength',
        name: 'Altar de Fuerza',
        powerBonus: BOSS_BALANCE.strengthAltarBossPowerBonus,
      },
      {
        altarKind: 'trait',
        name: 'Altar de Armadura',
        grantedTrait: 'ARMORED',
      },
      {
        altarKind: 'trait',
        name: 'Altar de Maldición',
        grantedTrait: 'CURSED',
      },
    ],
  };
}

export function createBossInstance(archetype: BossArchetype): TileMonsterInstance {
  const def = archetype.definition;
  let altarPowerBonus = 0;
  let altarPowerCount = 0;
  let altarStealthBonus = 0;
  const altarTraits: MonsterTrait[] = [];

  for (const altar of archetype.altars) {
    if (altar.altarKind === 'strength' && altar.powerBonus) {
      altarPowerBonus += altar.powerBonus;
      altarPowerCount += 1;
    } else if (altar.altarKind === 'veil' && altar.stealthBonus) {
      altarStealthBonus += altar.stealthBonus;
    } else if (altar.altarKind === 'trait' && altar.grantedTrait) {
      if (!altarTraits.includes(altar.grantedTrait)) {
        altarTraits.push(altar.grantedTrait);
      }
    }
  }

  return {
    definitionId: def.id,
    name: def.name,
    tier: def.tier,
    power: def.power + altarPowerBonus,
    stealth: def.stealth + altarStealthBonus,
    damage: def.damage,
    xpReward: def.xpReward,
    visualId: def.visualId,
    idleAnimation: def.idleAnimation,
    animationType: def.animationType,
    abilities: [...altarTraits],
    revealLevel: 'hidden',
    defeated: false,
    isBoss: true,
    bossBasePower: def.power,
    bossAltarPowerBonus: altarPowerBonus,
    bossAltarPowerCount: altarPowerCount,
    bossBaseStealth: def.stealth,
    bossAltarStealthBonus: altarStealthBonus,
    bossAltarTraits: [...altarTraits],
  };
}
