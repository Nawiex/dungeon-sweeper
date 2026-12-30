import type { BiomeId, BiomeRoomEffect, BiomeTier } from '../types';

/**
 * Central tunable balance table for Hito 10C (5 Biomes × Tiers 1–6).
 * Keep 100% of biome numeric parameters here so future tuning passes only edit this file.
 * Documentation & testing criteria live in `/docs/BIOMES_BALANCE.md`.
 */
export const ALL_BIOME_IDS: readonly BiomeId[] = [
  'CATACOMBS',
  'ENCHANTED_FOREST',
  'SPORE_SWAMP',
  'FROZEN_PEAK',
  'VOLCANIC_ABYSS',
];

export interface BiomeDefinition {
  id: BiomeId;
  defaultNameEs: string;
  defaultNameEn: string;
  variantA: BiomeRoomEffect;
  variantB: BiomeRoomEffect;
  /** Effects in this biome that spawn a Blue-channel Switch / Altar to deactivate the room. */
  disableableEffects: readonly BiomeRoomEffect[];
}

export const BIOME_CATALOG: Record<BiomeId, BiomeDefinition> = {
  CATACOMBS: {
    id: 'CATACOMBS',
    defaultNameEs: 'Catacumbas',
    defaultNameEn: 'Catacombs',
    variantA: 'DARKNESS',
    variantB: 'TRAPS_DENSE',
    disableableEffects: ['DARKNESS'],
  },
  ENCHANTED_FOREST: {
    id: 'ENCHANTED_FOREST',
    defaultNameEs: 'Bosque Encantado',
    defaultNameEn: 'Enchanted Forest',
    variantA: 'OVERGROWTH',
    variantB: 'SILENCE_ZONE',
    disableableEffects: ['OVERGROWTH', 'SILENCE_ZONE'],
  },
  SPORE_SWAMP: {
    id: 'SPORE_SWAMP',
    defaultNameEs: 'Pantano de Esporas',
    defaultNameEn: 'Spore Swamp',
    variantA: 'SPORE_FOG',
    variantB: 'TOXIC_MIASMA',
    disableableEffects: ['SPORE_FOG'],
  },
  FROZEN_PEAK: {
    id: 'FROZEN_PEAK',
    defaultNameEs: 'Cumbre Helada',
    defaultNameEn: 'Frozen Peak',
    variantA: 'FRAGILE_ICE',
    variantB: 'CRYSTAL_MIRROR',
    disableableEffects: ['CRYSTAL_MIRROR'],
  },
  VOLCANIC_ABYSS: {
    id: 'VOLCANIC_ABYSS',
    defaultNameEs: 'Abismo Volcánico',
    defaultNameEn: 'Volcanic Abyss',
    variantA: 'LAVA_TILES',
    variantB: 'SILENCE_ZONE',
    disableableEffects: ['SILENCE_ZONE'],
  },
};

/**
 * Allowed Biome Tier range by floor bracket:
 * - Floors 1–5:  Tier 1–2
 * - Floors 6–10: Tier 3–4
 * - Floors 11–15: Tier 5–6
 * - Endless (16+): Tier 5–6 (biased toward Tier 6)
 */
export const BIOME_TIER_RANGES_BY_FLOOR = {
  floors1to5: [1, 2] as const,
  floors6to10: [3, 4] as const,
  floors11to15: [5, 6] as const,
  endlessTier6Chance: 0.75,
} as const;

export function getBiomeTierRangeForFloor(floor: number): readonly [BiomeTier, BiomeTier] {
  if (floor <= 5) return BIOME_TIER_RANGES_BY_FLOOR.floors1to5;
  if (floor <= 10) return BIOME_TIER_RANGES_BY_FLOOR.floors6to10;
  return BIOME_TIER_RANGES_BY_FLOOR.floors11to15;
}

/**
 * Density compensation when rolling a Tier 1 biome (visual theme with no active room mechanics):
 * - Floor 1: strictly 0% extra (gentle onboarding curve)
 * - Floor 2+: +10% danger density multiplier
 */
export const TIER_1_DENSITY_COMPENSATION = {
  floor1Bonus: 0,
  floor2PlusBonus: 0.1,
} as const;

export function getTier1DensityCompensation(floor: number, biomeTier: BiomeTier): number {
  if (biomeTier !== 1) return 0;
  return floor <= 1 ? TIER_1_DENSITY_COMPENSATION.floor1Bonus : TIER_1_DENSITY_COMPENSATION.floor2PlusBonus;
}

/**
 * Maximum number of rooms affected by biome environmental mechanics on a floor:
 * - Floor 1:    0 rooms (visual theme only!)
 * - Floors 2–3: 1 room
 * - Floors 4–7: 1–2 rooms
 * - Floors 8+:  2–3 rooms
 */
export const MAX_AFFECTED_ROOMS_BY_FLOOR = {
  floor1: { min: 0, max: 0 },
  floors2to3: { min: 1, max: 1 },
  floors4to7: { min: 1, max: 2 },
  floors8Plus: { min: 2, max: 3 },
} as const;

export function getAffectedRoomCountRange(floor: number): { min: number; max: number } {
  if (floor <= 1) return MAX_AFFECTED_ROOMS_BY_FLOOR.floor1;
  if (floor <= 3) return MAX_AFFECTED_ROOMS_BY_FLOOR.floors2to3;
  if (floor <= 7) return MAX_AFFECTED_ROOMS_BY_FLOOR.floors4to7;
  return MAX_AFFECTED_ROOMS_BY_FLOOR.floors8Plus;
}

/**
 * Maps `(biomeId, tier)` to the environmental room effect(s) active in affected rooms:
 * - Tier 1: `[]` (theme only + optional Tier-1 density compensation on Floor 2+)
 * - Tier 2: `[variantA]`
 * - Tier 3: `[variantB]`
 * - Tiers 4–6: `[variantA, variantB]` (combined, scaling numeric intensity on Tiers 5–6)
 */
export function getBiomeEffectsForTier(biomeId: BiomeId, tier: BiomeTier): BiomeRoomEffect[] {
  const def = BIOME_CATALOG[biomeId];
  if (tier <= 1) return [];
  if (tier === 2) return [def.variantA];
  if (tier === 3) return [def.variantB];
  return [def.variantA, def.variantB];
}

export const BIOME_BALANCE = {
  /** Catacombs — Variant A (`DARKNESS`): Chebyshev vision radius inside affected room (2 => 5×5). */
  darkness: {
    visionRadius: 2,
  },
  /** Catacombs — Variant B (`TRAPS_DENSE`): Extra special-trap probability inside affected rooms. */
  trapsDense: {
    extraSpecialTrapBonusByTier: {
      1: 0,
      2: 0,
      3: 0.18,
      4: 0.22,
      5: 0.28,
      6: 0.35,
    } as Record<BiomeTier, number>,
  },
  /** Enchanted Forest — Variant A (`OVERGROWTH`): Effective STEALTH bonus on monsters in affected room. */
  overgrowth: {
    stealthBonus: 1,
  },
  /** Enchanted Forest & Volcanic Abyss — Variant B (`SILENCE_ZONE`): Extra MP surcharge while inside room. */
  silenceZone: {
    extraManaCost: 1,
  },
  /** Spore Swamp — Variant A (`SPORE_FOG`): Revealed radar numbers render neutral gray until purged. */
  sporeFog: {
    neutralGrayRadar: true,
  },
  /** Spore Swamp — Variant B (`TOXIC_MIASMA`): Extra CURSED/DRAIN probability inside affected room. */
  toxicMiasma: {
    cursedDrainBonusByTier: {
      1: 0,
      2: 0,
      3: 0.25,
      4: 0.3,
      5: 0.38,
      6: 0.45,
    } as Record<BiomeTier, number>,
  },
  /** Frozen Peak — Variant A (`FRAGILE_ICE`): Cracks after `maxUses` departures, becoming `BROKEN_ICE`. */
  fragileIce: {
    maxUses: 3,
    extraLoopCorridors: 2,
    tilesPerRoomByTier: {
      1: 0,
      2: 3,
      3: 0,
      4: 4,
      5: 5,
      6: 6,
    } as Record<BiomeTier, number>,
  },
  /** Frozen Peak — Variant B (`CRYSTAL_MIRROR`): Tiles displaying a neighbor's radar clue until disabled. */
  crystalMirror: {
    tilesPerRoomByTier: {
      1: 0,
      2: 0,
      3: 2,
      4: 3,
      5: 4,
      6: 5,
    } as Record<BiomeTier, number>,
  },
  /** Volcanic Abyss — Variant A (`LAVA_TILES`): Un-disarmable hazard dealing `damage` on EVERY step. */
  lava: {
    damage: 1,
    stealth: 2,
    tilesPerRoomByTier: {
      1: 0,
      2: 2,
      3: 0,
      4: 2,
      5: 3,
      6: 4,
    } as Record<BiomeTier, number>,
  },
} as const;

export const BIOME_ALTAR_DEFAULT_NAMES: Record<BiomeRoomEffect, string> = {
  DARKNESS: 'Brasero de Luz',
  TRAPS_DENSE: 'Mecanismo Antiguo',
  OVERGROWTH: 'Tótem de Maleza',
  SILENCE_ZONE: 'Sello de Silencio',
  SPORE_FOG: 'Altar de Purga',
  TOXIC_MIASMA: 'Altar Tóxico',
  FRAGILE_ICE: 'Núcleo Glacial',
  CRYSTAL_MIRROR: 'Cristal Espejo',
  LAVA_TILES: 'Respiradero Magmático',
};

export const DISABLEABLE_BIOME_EFFECTS: ReadonlySet<BiomeRoomEffect> = new Set([
  'DARKNESS',
  'OVERGROWTH',
  'SILENCE_ZONE',
  'SPORE_FOG',
  'CRYSTAL_MIRROR',
]);

/**
 * Hito 11A: Biome thematic 1x1 monster pool selection & ELITE/CHAMPION promotion rules.
 * Keeps pools thematically cohesive when a biome has 0 or few native species at a Tier,
 * while preventing power spikes on Floors 1–2 (strictly 0% CHAMPION on Floors 1–2).
 */
export const BIOME_SPAWN_BALANCE = {
  promotionEliteMinFloor: 2,
  promotionChampionMinFloor: 3,
  sparseNativeThreshold: 1,
  sparsePromotionChanceByBiomeTier: {
    1: 0.25,
    2: 0.3,
    3: 0.38,
    4: 0.44,
    5: 0.5,
    6: 0.55,
  } as Record<BiomeTier, number>,
  tier1CompensationEliteChance: 0.22,
  getPromotionChampionShare: (floor: number): number =>
    floor < 3 ? 0 : Math.min(0.45, 0.2 + (floor - 3) * 0.05),
} as const;

/**
 * Hito 11B: Biome-to-Multi-Tile Mini-Boss (2x2) and Colossal Boss (3x3) pools.
 */
export const MINIBOSS_BIOME_POOLS: Record<BiomeId, readonly string[]> = {
  CATACOMBS: ['giant', 'crystal_hydra'],
  ENCHANTED_FOREST: ['guardian_tree', 'giant'],
  SPORE_SWAMP: ['giant_turtle', 'guardian_tree'],
  FROZEN_PEAK: ['giant_turtle', 'yeti', 'giant', 'eclipse_titan', 'crystal_hydra'],
  VOLCANIC_ABYSS: ['fire_giant', 'eclipse_titan', 'magma_colossus'],
};

export const COLOSSAL_BOSS_BIOME_MAP: Record<BiomeId, 'red_dragon' | 'crystal_dragon' | 'abyssal_dragon'> = {
  VOLCANIC_ABYSS: 'red_dragon',
  FROZEN_PEAK: 'crystal_dragon',
  CATACOMBS: 'abyssal_dragon',
  ENCHANTED_FOREST: 'abyssal_dragon',
  SPORE_SWAMP: 'abyssal_dragon',
};
