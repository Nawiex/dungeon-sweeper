import {
  AFFIX_BALANCE,
  BOSS_BALANCE,
  COMBAT_BALANCE,
  PROGRESSION_BALANCE,
} from '../config/balance';
import { BIOME_SPAWN_BALANCE } from '../config/biomeBalance';
import type { SeededRNG } from '../rng';
import type {
  BiomeId,
  BiomeTier,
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
    biomes: ['CATACOMBS', 'SPORE_SWAMP', 'FROZEN_PEAK'],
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
    biomes: ['CATACOMBS', 'ENCHANTED_FOREST', 'VOLCANIC_ABYSS'],
  },
  {
    id: 'zombie',
    name: 'Zombie',
    tier: 1,
    power: 1,
    stealth: 1,
    damage: 1,
    xpReward: 1 * PROGRESSION_BALANCE.monsterXpPerTier,
    visualId: 'zombie',
    idleAnimation: 'beast',
    animationType: 'sway',
    abilities: [],
    biomes: ['CATACOMBS', 'SPORE_SWAMP'],
  },
  {
    id: 'bandit',
    name: 'Bandido',
    tier: 1,
    power: 2,
    stealth: 2,
    damage: 1,
    xpReward: 1 * PROGRESSION_BALANCE.monsterXpPerTier,
    visualId: 'bandit',
    idleAnimation: 'beast',
    animationType: 'breathe',
    abilities: [],
    biomes: ['CATACOMBS', 'ENCHANTED_FOREST'],
  },
  {
    id: 'dark_fairy',
    name: 'Hada Oscura',
    tier: 1,
    power: 2,
    stealth: 3,
    damage: 1,
    xpReward: 1 * PROGRESSION_BALANCE.monsterXpPerTier,
    visualId: 'dark_fairy',
    idleAnimation: 'spirit',
    animationType: 'float',
    abilities: [],
    biomes: ['ENCHANTED_FOREST'],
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
    biomes: ['CATACOMBS', 'ENCHANTED_FOREST', 'SPORE_SWAMP'],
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
    biomes: ['CATACOMBS', 'FROZEN_PEAK', 'VOLCANIC_ABYSS'],
  },
  {
    id: 'orc',
    name: 'Orco',
    tier: 2,
    power: 3,
    stealth: 3,
    damage: 1,
    xpReward: 2 * PROGRESSION_BALANCE.monsterXpPerTier,
    visualId: 'orc',
    idleAnimation: 'beast',
    animationType: 'breathe',
    abilities: [],
    biomes: ['CATACOMBS', 'ENCHANTED_FOREST'],
  },
  {
    id: 'giant_toad',
    name: 'Sapo Gigante',
    tier: 2,
    power: 3,
    stealth: 4,
    damage: 1,
    xpReward: 2 * PROGRESSION_BALANCE.monsterXpPerTier,
    visualId: 'giant_toad',
    idleAnimation: 'slime',
    animationType: 'bounce',
    abilities: [],
    biomes: ['SPORE_SWAMP'],
  },
  {
    id: 'giant_spider',
    name: 'Araña Gigante',
    tier: 2,
    power: 3,
    stealth: 5,
    damage: 1,
    xpReward: 2 * PROGRESSION_BALANCE.monsterXpPerTier,
    visualId: 'giant_spider',
    idleAnimation: 'beast',
    animationType: 'sway',
    abilities: [],
    biomes: ['ENCHANTED_FOREST', 'CATACOMBS'],
  },
  {
    id: 'shadow_wolf',
    name: 'Lobo Sombrío',
    tier: 2,
    power: 3,
    stealth: 5,
    damage: 1,
    xpReward: 2 * PROGRESSION_BALANCE.monsterXpPerTier,
    visualId: 'shadow_wolf',
    idleAnimation: 'beast',
    animationType: 'breathe',
    abilities: [],
    biomes: ['ENCHANTED_FOREST'],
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
    biomes: ['CATACOMBS', 'FROZEN_PEAK', 'SPORE_SWAMP'],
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
    biomes: ['CATACOMBS', 'VOLCANIC_ABYSS', 'FROZEN_PEAK'],
  },
  {
    id: 'mummy',
    name: 'Momia',
    tier: 3,
    power: 4,
    stealth: 4,
    damage: 1,
    xpReward: 3 * PROGRESSION_BALANCE.monsterXpPerTier,
    visualId: 'mummy',
    idleAnimation: 'beast',
    animationType: 'sway',
    abilities: [],
    biomes: ['CATACOMBS'],
  },
  {
    id: 'gargoyle',
    name: 'Gárgola',
    tier: 3,
    power: 4,
    stealth: 5,
    damage: 1,
    xpReward: 3 * PROGRESSION_BALANCE.monsterXpPerTier,
    visualId: 'gargoyle',
    idleAnimation: 'spirit',
    animationType: 'float',
    abilities: [],
    biomes: ['CATACOMBS'],
  },
  {
    id: 'earth_elemental',
    name: 'Elemental de Tierra',
    tier: 3,
    power: 5,
    stealth: 4,
    damage: 1,
    xpReward: 3 * PROGRESSION_BALANCE.monsterXpPerTier,
    visualId: 'earth_elemental',
    idleAnimation: 'beast',
    animationType: 'breathe',
    abilities: [],
    biomes: ['CATACOMBS', 'ENCHANTED_FOREST'],
  },
  {
    id: 'water_elemental',
    name: 'Elemental de Agua',
    tier: 3,
    power: 5,
    stealth: 5,
    damage: 1,
    xpReward: 3 * PROGRESSION_BALANCE.monsterXpPerTier,
    visualId: 'water_elemental',
    idleAnimation: 'spirit',
    animationType: 'float',
    abilities: [],
    biomes: ['SPORE_SWAMP', 'FROZEN_PEAK'],
  },
  {
    id: 'winter_wolf',
    name: 'Lobo Albino',
    tier: 3,
    power: 5,
    stealth: 6,
    damage: 1,
    xpReward: 3 * PROGRESSION_BALANCE.monsterXpPerTier,
    visualId: 'winter_wolf',
    idleAnimation: 'beast',
    animationType: 'breathe',
    abilities: [],
    biomes: ['FROZEN_PEAK'],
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
    biomes: ['CATACOMBS', 'SPORE_SWAMP', 'VOLCANIC_ABYSS'],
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
    biomes: ['FROZEN_PEAK', 'ENCHANTED_FOREST'],
  },
  {
    id: 'swamp_witch',
    name: 'Bruja del Pantano',
    tier: 4,
    power: 6,
    stealth: 7,
    damage: 1,
    xpReward: 4 * PROGRESSION_BALANCE.monsterXpPerTier,
    visualId: 'swamp_witch',
    idleAnimation: 'spirit',
    animationType: 'float',
    abilities: [],
    biomes: ['SPORE_SWAMP'],
  },
  {
    id: 'lesser_demon',
    name: 'Demonio Menor',
    tier: 4,
    power: 6,
    stealth: 7,
    damage: 1,
    xpReward: 4 * PROGRESSION_BALANCE.monsterXpPerTier,
    visualId: 'lesser_demon',
    idleAnimation: 'spirit',
    animationType: 'float',
    abilities: [],
    biomes: ['VOLCANIC_ABYSS'],
  },
  {
    id: 'ice_elemental',
    name: 'Elemental de Hielo',
    tier: 4,
    power: 7,
    stealth: 7,
    damage: 1,
    xpReward: 4 * PROGRESSION_BALANCE.monsterXpPerTier,
    visualId: 'ice_elemental',
    idleAnimation: 'spirit',
    animationType: 'float',
    abilities: [],
    biomes: ['FROZEN_PEAK'],
  },
  {
    id: 'fire_elemental',
    name: 'Elemental de Fuego',
    tier: 4,
    power: 7,
    stealth: 7,
    damage: 1,
    xpReward: 4 * PROGRESSION_BALANCE.monsterXpPerTier,
    visualId: 'fire_elemental',
    idleAnimation: 'spirit',
    animationType: 'float',
    abilities: [],
    biomes: ['VOLCANIC_ABYSS'],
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
    biomes: ['CATACOMBS', 'SPORE_SWAMP', 'FROZEN_PEAK'],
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
    biomes: ['VOLCANIC_ABYSS', 'FROZEN_PEAK'],
  },
  {
    id: 'fallen_knight',
    name: 'Caballero Caído',
    tier: 5,
    power: 8,
    stealth: 8,
    damage: 1,
    xpReward: 5 * PROGRESSION_BALANCE.monsterXpPerTier,
    visualId: 'fallen_knight',
    idleAnimation: 'beast',
    animationType: 'breathe',
    abilities: [],
    biomes: ['CATACOMBS', 'VOLCANIC_ABYSS'],
  },
  {
    id: 'vampire',
    name: 'Vampiro',
    tier: 5,
    power: 8,
    stealth: 10,
    damage: 1,
    xpReward: 5 * PROGRESSION_BALANCE.monsterXpPerTier,
    visualId: 'vampire',
    idleAnimation: 'spirit',
    animationType: 'float',
    abilities: [],
    biomes: ['CATACOMBS', 'ENCHANTED_FOREST'],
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
    biomes: ['CATACOMBS', 'SPORE_SWAMP'],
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
    biomes: ['VOLCANIC_ABYSS'],
  },
  {
    id: 'void_knight',
    name: 'Caballero del Vacío',
    tier: 6,
    power: 13,
    stealth: 11,
    damage: 1,
    xpReward: 6 * PROGRESSION_BALANCE.monsterXpPerTier,
    visualId: 'void_knight',
    idleAnimation: 'beast',
    animationType: 'breathe',
    abilities: [],
    biomes: ['VOLCANIC_ABYSS'],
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
    biomes: ['VOLCANIC_ABYSS', 'CATACOMBS', 'SPORE_SWAMP'],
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
    biomes: ['FROZEN_PEAK', 'ENCHANTED_FOREST'],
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
 * Returns all native 1x1 monsters assigned to `biomeId` at `tier`.
 */
export function getMonstersForBiomeAndTier(
  biomeId: BiomeId,
  tier: MonsterTier,
): readonly MonsterDefinition[] {
  return MONSTERS_BY_TIER[tier].filter((m) => m.biomes?.includes(biomeId));
}

/**
 * Hito 11A: Thematic biome monster picker with ELITE / CHAMPION promotion fallback:
 * 1. Prioritizes native biome monsters at `targetTier`.
 * 2. When `allowPromotion` is true and native pool is empty (`0`) or sparse (`<= 1`),
 *    promotes a native monster from `targetTier - 1` with `ELITE` (Floor 2+) or `CHAMPION` (Floor 3+).
 * 3. On Biome Tier 1 (Floor 2+), optionally promotes a native monster to `ELITE` as density compensation.
 * 4. Strictly 0% `CHAMPION` on Floor 1–2.
 */
export function pickBiomeMonsterForTier(
  biomeId: BiomeId,
  biomeTier: BiomeTier,
  targetTier: MonsterTier,
  floor: number,
  rng: SeededRNG,
  allowPromotion = true,
): { def: MonsterDefinition; promotedAffix?: 'ELITE' | 'CHAMPION' } {
  const nativeAtTier = getMonstersForBiomeAndTier(biomeId, targetTier);
  const canPromoteElite = allowPromotion && floor >= BIOME_SPAWN_BALANCE.promotionEliteMinFloor;
  const canPromoteChamp = allowPromotion && floor >= BIOME_SPAWN_BALANCE.promotionChampionMinFloor;

  const rollPromotionAffix = (): 'ELITE' | 'CHAMPION' => {
    if (canPromoteChamp && rng.next() < BIOME_SPAWN_BALANCE.getPromotionChampionShare(floor)) {
      return 'CHAMPION';
    }
    return 'ELITE';
  };

  if (canPromoteElite && targetTier > 1) {
    const prevTier = (targetTier - 1) as MonsterTier;
    const nativePrev = getMonstersForBiomeAndTier(biomeId, prevTier);
    const shouldPromoteSparse =
      nativeAtTier.length === 0 ||
      (nativeAtTier.length <= BIOME_SPAWN_BALANCE.sparseNativeThreshold &&
        rng.next() < (BIOME_SPAWN_BALANCE.sparsePromotionChanceByBiomeTier[biomeTier] ?? 0.3));
    if (nativePrev.length > 0 && shouldPromoteSparse) {
      return {
        def: nativePrev[rng.nextInt(nativePrev.length)],
        promotedAffix: rollPromotionAffix(),
      };
    }
  }

  if (nativeAtTier.length > 0) {
    const def = nativeAtTier[rng.nextInt(nativeAtTier.length)];
    if (
      canPromoteElite &&
      biomeTier === 1 &&
      floor >= 2 &&
      rng.next() < BIOME_SPAWN_BALANCE.tier1CompensationEliteChance
    ) {
      return { def, promotedAffix: 'ELITE' };
    }
    return { def };
  }

  // Fallback to global tier pool only if biome has no native at targetTier or promotable targetTier - 1
  const globalPool = MONSTERS_BY_TIER[targetTier];
  return { def: globalPool[rng.nextInt(globalPool.length)] };
}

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
  | 'boss_ritual_lord'
  | 'boss_shadow_stalker'
  | 'boss_abyss_sovereign'
  | 'red_dragon'
  | 'abyssal_dragon'
  | 'crystal_dragon',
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
  red_dragon: {
    id: 'red_dragon',
    name: 'Dragón Rojo',
    tier: 6,
    power: 10,
    stealth: 3,
    damage: 2,
    xpReward: 40,
    visualId: 'red_dragon',
    idleAnimation: 'beast',
    animationType: 'breathe',
    abilities: [],
    biomes: ['VOLCANIC_ABYSS'],
  },
  crystal_dragon: {
    id: 'crystal_dragon',
    name: 'Dragón de Cristal',
    tier: 6,
    power: 11,
    stealth: 4,
    damage: 2,
    xpReward: 42,
    visualId: 'dragon',
    idleAnimation: 'beast',
    animationType: 'float',
    abilities: [],
    biomes: ['FROZEN_PEAK'],
  },
  abyssal_dragon: {
    id: 'abyssal_dragon',
    name: 'Dragón Abisal',
    tier: 7,
    power: 13,
    stealth: 4,
    damage: 2,
    xpReward: 55,
    visualId: 'abyssal_dragon',
    idleAnimation: 'spirit',
    animationType: 'breathe',
    abilities: [],
    biomes: ['CATACOMBS', 'SPORE_SWAMP'],
  },
};

export interface MiniBossDefinition extends MonsterDefinition {
  size: 2;
  biomes: readonly BiomeId[];
}

/**
 * Hito 11B: Dedicated 2x2 Mini-Boss catalog (5 new species + 2 eligible large creatures).
 * Stored separately from 1x1 `MONSTER_CATALOG` so existing Tier stat-range tests remain clean.
 */
export const MINIBOSS_CATALOG: readonly MiniBossDefinition[] = [
  {
    id: 'giant_turtle',
    name: 'Tortuga Gigante',
    tier: 3,
    power: 6,
    stealth: 3,
    damage: 2,
    xpReward: 18,
    visualId: 'giant_turtle',
    idleAnimation: 'beast',
    animationType: 'breathe',
    abilities: ['ARMORED'],
    size: 2,
    biomes: ['SPORE_SWAMP', 'FROZEN_PEAK'],
  },
  {
    id: 'guardian_tree',
    name: 'Árbol Guardián',
    tier: 4,
    power: 7,
    stealth: 4,
    damage: 2,
    xpReward: 22,
    visualId: 'guardian_tree',
    idleAnimation: 'beast',
    animationType: 'sway',
    abilities: [],
    size: 2,
    biomes: ['ENCHANTED_FOREST'],
  },
  {
    id: 'giant',
    name: 'Gigante',
    tier: 5,
    power: 9,
    stealth: 4,
    damage: 2,
    xpReward: 26,
    visualId: 'giant',
    idleAnimation: 'beast',
    animationType: 'breathe',
    abilities: ['BRUTAL'],
    size: 2,
    biomes: ['ENCHANTED_FOREST', 'FROZEN_PEAK', 'CATACOMBS'],
  },
  {
    id: 'yeti',
    name: 'Yeti',
    tier: 5,
    power: 9,
    stealth: 5,
    damage: 2,
    xpReward: 26,
    visualId: 'yeti',
    idleAnimation: 'beast',
    animationType: 'sway',
    abilities: [],
    size: 2,
    biomes: ['FROZEN_PEAK'],
  },
  {
    id: 'fire_giant',
    name: 'Gigante de Fuego',
    tier: 6,
    power: 12,
    stealth: 5,
    damage: 2,
    xpReward: 32,
    visualId: 'fire_giant',
    idleAnimation: 'beast',
    animationType: 'breathe',
    abilities: ['BRUTAL'],
    size: 2,
    biomes: ['VOLCANIC_ABYSS'],
  },
  {
    id: 'magma_colossus',
    name: 'Coloso de Magma',
    tier: 6,
    power: 13,
    stealth: 4,
    damage: 2,
    xpReward: 34,
    visualId: 'magma_colossus',
    idleAnimation: 'beast',
    animationType: 'breathe',
    abilities: ['ARMORED'],
    size: 2,
    biomes: ['VOLCANIC_ABYSS'],
  },
  {
    id: 'crystal_hydra',
    name: 'Hidra Cristalina',
    tier: 7,
    power: 16,
    stealth: 6,
    damage: 2,
    xpReward: 40,
    visualId: 'crystal_hydra',
    idleAnimation: 'beast',
    animationType: 'sway',
    abilities: ['MANA_DRAIN'],
    size: 2,
    biomes: ['FROZEN_PEAK', 'CATACOMBS'],
  },
];

export function pickMiniBossForFloor(
  floor: number,
  biomeId: BiomeId,
  rng: SeededRNG,
  overrideId?: string,
): MiniBossDefinition {
  if (overrideId) {
    const exact = MINIBOSS_CATALOG.find((m) => m.id === overrideId);
    if (exact) return exact;
  }
  const maxTier: MonsterTier =
    floor <= 4 ? 3 : floor <= 8 ? 5 : floor <= 11 ? 6 : 7;
  const minTier: MonsterTier =
    floor <= 4 ? 3 : floor <= 8 ? 4 : 5;
  const byBiome = MINIBOSS_CATALOG.filter(
    (m) => m.biomes.includes(biomeId) && m.tier >= minTier && m.tier <= maxTier,
  );
  if (byBiome.length > 0) {
    return byBiome[rng.nextInt(byBiome.length)];
  }
  const byBiomeAny = MINIBOSS_CATALOG.filter(
    (m) => m.biomes.includes(biomeId) && m.tier <= maxTier,
  );
  if (byBiomeAny.length > 0) {
    return byBiomeAny[rng.nextInt(byBiomeAny.length)];
  }
  const byTier = MINIBOSS_CATALOG.filter((m) => m.tier <= maxTier);
  return byTier.length > 0 ? byTier[byTier.length - 1] : MINIBOSS_CATALOG[0];
}

/**
 * Returns the Milestone Boss archetype and its Ritual Altars for any Boss Floor (5, 10, 15, 20...).
 * Supports explicit `bossOverride` (`red_dragon`, `crystal_dragon`, `abyssal_dragon`, etc.)
 * andEndless Colossal Dragon encounters (Floors 20+).
 */
export function getBossArchetypeForFloor(
  floor: number,
  biomeId?: BiomeId,
  bossOverride?: string,
): BossArchetype {
  const cycleIdx = Math.floor(Math.max(0, floor - 1) / 15);
  const endlessPowerBoost = cycleIdx * BOSS_BALANCE.endlessCyclePowerStep;
  const mod = floor % 15;

  if (bossOverride && bossOverride in BOSS_CATALOG) {
    const def = BOSS_CATALOG[bossOverride as keyof typeof BOSS_CATALOG];
    const overrideAltars: readonly BossAltarSpec[] =
      bossOverride === 'red_dragon'
        ? [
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
          ]
        : bossOverride === 'crystal_dragon'
          ? [
              {
                altarKind: 'veil',
                name: 'Altar de Velo',
                stealthBonus: BOSS_BALANCE.veilAltarBossStealthBonus,
              },
              {
                altarKind: 'trait',
                name: 'Altar de Drenaje',
                grantedTrait: 'MANA_DRAIN',
              },
            ]
          : [
              {
                altarKind: 'strength',
                name: 'Altar de Fuerza',
                powerBonus: BOSS_BALANCE.strengthAltarBossPowerBonus,
              },
              {
                altarKind: 'trait',
                name: 'Altar de Maldición',
                grantedTrait: 'CURSED',
              },
            ];
    return {
      definition: { ...def, power: def.power + endlessPowerBoost },
      altars: overrideAltars,
    };
  }

  // Endless mode dragon rotation on floors 20, 25, 35, 40...
  if (floor >= 20 && mod !== 0) {
    const dragonKey =
      biomeId === 'VOLCANIC_ABYSS'
        ? 'red_dragon'
        : biomeId === 'FROZEN_PEAK'
          ? 'crystal_dragon'
          : 'abyssal_dragon';
    const def = BOSS_CATALOG[dragonKey];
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
      ],
    };
  }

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
