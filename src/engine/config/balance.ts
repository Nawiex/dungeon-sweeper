import type { CampfireSupplyOption, JobId, MonsterTier } from '../types';

/**
 * Central gameplay & difficulty tuning table (Hito 4.1).
 * Edit values here to rebalance stats, movement precision, XP curve, Job powers,
 * radii (3x3 / 5x5 / 7x7), Cleric probabilities, and Tier 1-5 floor scaling.
 */
export const DEFAULT_HERO_NAMES: readonly string[] = [
  'Kaelen',
  'Lyra',
  'Orin',
  'Vespera',
  'Theron',
  'Nyx',
  'Rowan',
  'Aurelia',
  'Caelum',
  'Sera',
];

export const INITIAL_PLAYER_STATS = {
  defaultId: 'player-1',
  defaultName: 'Kaelen',
  defaultJob: 'WARRIOR' as JobId,
  hp: 3,
  maxHp: 3,
  shield: 0,
  mana: 3,
  maxMana: 3,
  power: 1,
  perception: 1,
  lockpicks: 3,
  level: 1,
  xp: 0,
  inventorySlots: 4,
} as const;

export const MOVEMENT_BALANCE = {
  /** Minimum delay (ms) between discrete intentional tile taps. */
  stepCooldownMs: 125,
  /** Delayed Auto Shift (DAS) in ms before held-key continuous movement engages. */
  dasDelayMs: 260,
  /** Controlled cadence (ms) per tile during continuous held-key auto-advance over safe revealed tiles. */
  autoRepeatIntervalMs: 155,
  /** Input buffer window (ms): only accepts a fresh physical keydown within the last 70ms of cooldown. */
  inputBufferWindowMs: 70,
  /** Minimum interval (ms) between two Socket.io `game:move` emissions to prevent duplicate network steps. */
  networkMoveMinIntervalMs: 120,
  /** Hero spring movement physics (~115-130ms crisp visual glide). */
  heroSpringStiffness: 420,
  heroSpringDamping: 30,
  heroSpringMass: 0.72,
  /** Camera spring follow physics. */
  cameraSpringStiffness: 165,
  cameraSpringDamping: 26,
  cameraSpringMass: 0.88,
} as const;

export const JOB_BALANCE = {
  /** Automatic power unlock levels for every Job (Tier 1 Active, Tier 2 Passive, Tier 3 Ultimate). */
  abilityUnlockLevels: {
    tier1: 2,
    tier2: 4,
    tier3: 7,
  },
  /** Mana cost for Lv 2 basic active Job powers. */
  activeAbilityManaCost: 1,
  /** Mana cost for Lv 7 Ultimate Job powers (Stun, Sweep, Teleport, Power Infusion). */
  ULTIMATE_MANA_COST: 2,
  /** Hard cap for blue temporary Shield hearts (Escudo Rúnico, Escudo Arcano, Hoguera). */
  MAX_SHIELD: 3,
  /** Warrior Lv 2 (Golpe Demoledor): permanent POWER reduction in 3x3 (rebalanced to -1). */
  crushingBlowPowerReduction: 1,
  /** Warrior Lv 4 (Vigor del Guerrero): automatic HP healed upon clearing a floor. */
  warriorVigorFloorHeal: 1,
  /** Rogue Lv 4 (Maestro Trampero): extra bonus XP added to base trap disarm XP ((2 + floor) + 3). */
  ROGUE_TRAP_BONUS_XP: 3,
  /** Rogue Lv 7 (Sweep): scan radius (1 => 3x3) and perception bonus. */
  rogueSweepRadius: 1,
  rogueSweepPerceptionBonus: 2,
  /** Mage Lv 2 (Clarividencia): Chebyshev radius for 7x7 remote exploration (radius 3 => 7x7). */
  CLAIRVOYANCE_RADIUS: 3,
  /** Mage Lv 4 (Sifón Arcano): Mana recovered automatically upon completing a floor. */
  mageSiphonFloorMana: 1,
  /** Mage Lv 7 (Teleport): Chebyshev radius for 5x5 target grid (radius 2 => 5x5). */
  TELEPORT_RADIUS: 2,
  /** Cleric Lv 2 (Heal): HP restored to an ally (or self) within 3x3. */
  clericHealAmount: 2,
  clericHealRadius: 1,
  /** Cleric Lv 4 (Blessing of Luck): 25% chance for bonus loot on POWERUP pickup. */
  CLERIC_LUCK_CHANCE: 0.25,
  /** Cleric Lv 7 (Power Infusion): temporary +1 POWER for all party members for the current floor. */
  powerInfusionBonus: 1,
  POWER_INFUSION_STACKABLE: false,
} as const;

export const LEVEL_UP_HP_RECOVER = 2;
export const LEVEL_UP_MANA_RECOVER = 2;

export const PROGRESSION_BALANCE = {
  /** Recalibrated XP curve for Tier*3 rewards: 9, 20, 35, 54, 77, 104... (unchanged) */
  xpForNextLevel: (level: number): number => 9 * level + 2 * (level - 1) * (level - 1),
  /** Base XP for disarming a hidden trap; total base = `TRAP_DISARM_BASE_XP + currentFloor`. */
  TRAP_DISARM_BASE_XP: 2,
  /** XP awarded upon reaching EXIT and completing a floor: `currentFloor * FLOOR_CLEAR_XP_MULTIPLIER`. */
  FLOOR_CLEAR_XP_MULTIPLIER: 3,
  /** Multiplier for monster XP reward: `tier * 3` (T1:3, T2:6, T3:9, T4:12, T5:15). */
  monsterXpPerTier: 3,
  /** Hito 6.2/8F: Base HP recovered once per level-up (living heroes only, capped at maxHp). */
  LEVEL_UP_HP_RECOVER,
  /** Hito 6.2/8F: Base Mana recovered once per level-up (living heroes only, capped at maxMana). */
  LEVEL_UP_MANA_RECOVER,
  /** Hito 8F: Immediate +1 current HP bonus when choosing +1 maxHp (Vitality) on level-up. */
  LEVEL_UP_STAT_VITALITY_HEAL: 1,
  /** Hito 8F: Immediate +1 current Mana bonus when choosing +1 maxMana (Mana) on level-up. */
  LEVEL_UP_STAT_MANA_RECOVER: 1,
} as const;

export const MANA_BALANCE = {
  /** Mana spent when casting Runa de Exploración on a 3x3 hidden tile or 3x3 Shadow Monster (?). */
  runeSealCost: 1,
} as const;

export const COMBAT_BALANCE = {
  /** Duration of the locked combat clash animation sequence in ms (configurable 1000–3000ms). */
  COMBAT_ANIMATION_MS: 1400,
  /** Hito 5.2: Hero stays on original tile upon defeating a monster (no automatic step forward). */
  advanceOnVictory: false,
  /** Damage inflicted when walking into an active trap. */
  trapDetonationDamage: 1,
  /** Permanent POWER lost by a stronger monster when the hero bounces off it (anti-softlock). */
  combatBounceMonsterPowerLoss: 1,
  /** Minimum POWER a weakened monster can be reduced to. */
  minMonsterPower: 1,
  /** Damage dealt on bounce by monsters carrying the BRUTAL trait. */
  brutalTraitDamage: 2,
  /** Extra Mana drained on bounce by monsters carrying the MANA_DRAIN trait. */
  manaDrainTraitAmount: 1,
} as const;

export const PERCEPTION_BALANCE = {
  /** 8-neighbor 3x3 perception, radar, Disable Device, and Sello Rúnico reach. */
  detectionNeighborhood: 'octagonal' as 'octagonal' | 'orthogonal',
  /** diff <= 0 => full; 1..2 => shadow ('?'); 3+ => hidden. */
  shadowMaxStealthDiff: 2,
} as const;

export const INVENTORY_BALANCE = {
  initialSlots: INITIAL_PLAYER_STATS.inventorySlots,
  maxSlotsCap: 8,
  radarScrollRadius: 1,
  /** Poción de Vida rebalanced to +2 HP. */
  healthPotionHeal: 2,
  manaPotionRestore: 2,
  /** Elixir de Fuerza: temporary +POWER for the current floor (configurable 1 or 2). */
  TEMP_POWER_ITEM_BONUS: 1,
  /** Elixir de Claridad: temporary +PERCEPTION for the current floor (+ immediate 3x3 scan). */
  TEMP_PERCEPTION_ITEM_BONUS: 2,
} as const;

/**
 * Hito 9A / Parche 9A.1: Magic Wells, Seal Guardians, 2-Seal Portals & Secret Room balance
 * (prepared for Hito 9B Biomes/Expeditions).
 */
export const FLOOR_MECHANICS_BALANCE = {
  /** Base probability of a rare Magic Well spawning on a standard floor (scales moderately with floor). */
  magicWellBaseChance: 0.28,
  magicWellMaxChance: 0.45,
  /** Weighted HP/MP recovery presets for Magic Wells (1..3 combinations; +3/+3 is rarest). */
  magicWellPresets: [
    { hp: 1, mana: 2, weight: 28 },
    { hp: 2, mana: 1, weight: 28 },
    { hp: 2, mana: 2, weight: 26 },
    { hp: 3, mana: 1, weight: 7 },
    { hp: 1, mana: 3, weight: 7 },
    { hp: 3, mana: 3, weight: 4 },
  ] as readonly { hp: number; mana: number; weight: number }[],
  /** Anti-punishment stealth reduction for Seal Guardian monsters (floorAvg - 2, min 0). */
  guardianStealthReduction: 2,
  /** Floor 1: clean exploration with optional small secret annex only. */
  floor1SmallSecretChance: 0.3,
  /** Floors 2-3: 1 active portal mechanic (1-seal Altar/Guardian OR Hidden Portal) + optional secret area. */
  minFloorForComplexMechanics: 2,
  /** Floors 4+: 2-seal portals & chained Switch -> Full Secret Room -> Seal/Guardian become available. */
  minFloorForTwoSeals: 4,
  sealedPortalChance: (floor: number): number =>
    floor < 2 ? 0 : Math.min(0.48, 0.28 + (floor - 2) * 0.05),
  twoSealsConditionalChance: (floor: number): number =>
    floor < 4 ? 0 : Math.min(0.65, 0.42 + (floor - 4) * 0.08),
  guardianSealConditionalChance: (floor: number): number =>
    floor < 2 ? 0 : Math.min(0.65, 0.45 + (floor - 2) * 0.05),
  hiddenPortalChance: (floor: number): number =>
    floor < 2 ? 0 : Math.min(0.3, 0.18 + (floor - 2) * 0.03),
  secretSwitchChance: (floor: number): number =>
    floor < 2 ? 0.3 : Math.min(0.55, 0.32 + (floor - 2) * 0.06),
  fullSecretRoomConditionalChance: (floor: number): number =>
    floor < 2 ? 0 : floor < 4 ? 0.45 : 0.7,
} as const;

/**
 * Rare Phoenix Scroll balance (auto-revive on lethal damage in SP/MP, or revive fallen ally in MP).
 */
export const PHOENIX_BALANCE = {
  /** Exact HP restored upon revival (capped by maxHp if maxHp < 3). */
  reviveHp: 3,
  /** Exact Mana restored upon revival (capped by maxMana if maxMana < 3). */
  reviveMana: 3,
  /** Low drop chance when rolling a consumable on a yellow POWERUP tile (6% default). */
  rareDropChance: 0.06,
} as const;

/**
 * Cooperative XP multiplier by player count (Hito 6.1 rebalance for specialized 2–4P parties).
 */
export const MP_XP_MULTIPLIER: Record<number, number> = {
  1: 1.0,
  2: 1.8,
  3: 2.6,
  4: 3.4,
};

/**
 * Cooperative scaling tables for 1 to 4 players (dungeon size, rooms, dangers, loot, threat & XP curve).
 */
export const MULTIPLAYER_SCALING = {
  xpMultiplier: MP_XP_MULTIPLIER,
  gridSizeBonus: {
    1: 0,
    2: 3,
    3: 5,
    4: 7,
  } as Record<number, number>,
  maxCoopGridSize: 28,
  roomCountBonus: {
    1: 0,
    2: 2,
    3: 3,
    4: 4,
  } as Record<number, number>,
  maxCoopRooms: 10,
  dangerDensityBonus: {
    1: 0,
    2: 0.035,
    3: 0.06,
    4: 0.085,
  } as Record<number, number>,
  maxCoopDangerDensity: 0.42,
  powerupBonus: {
    1: 0,
    2: 2,
    3: 4,
    4: 6,
  } as Record<number, number>,
  maxCoopPowerups: 14,
  /** Minimum party size that applies extra monster POWER and STEALTH threat bonuses. */
  MP_THREAT_MIN_PLAYERS: 3,
  MP_MONSTER_POWER_BONUS: 1,
  MP_MONSTER_STEALTH_BONUS: 1,
  /**
   * Earlier high-tier introduction for 2+ players (Tier 2 heavier from Floor 1, Tier 3 from Floor 2)
   * while preserving BFS critical-path anti-softlock guarantees.
   */
  getCoopMonsterTierWeights: (floor: number, playerCount: number): TierWeightEntry[] => {
    if (playerCount <= 1) {
      return DUNGEON_BALANCE.getMonsterTierWeights(floor);
    }
    if (floor <= 1) {
      return [
        { tier: 1, weight: 58 },
        { tier: 2, weight: 42 },
      ];
    }
    if (floor === 2) {
      return [
        { tier: 1, weight: 28 },
        { tier: 2, weight: 46 },
        { tier: 3, weight: 26 },
      ];
    }
    if (floor === 3) {
      return [
        { tier: 1, weight: 10 },
        { tier: 2, weight: 40 },
        { tier: 3, weight: 38 },
        { tier: 4, weight: 12 },
      ];
    }
    if (floor === 4) {
      return [
        { tier: 2, weight: 22 },
        { tier: 3, weight: 44 },
        { tier: 4, weight: 30 },
        { tier: 5, weight: 4 },
      ];
    }
    if (floor === 5) {
      return [
        { tier: 2, weight: 10 },
        { tier: 3, weight: 34 },
        { tier: 4, weight: 38 },
        { tier: 5, weight: 18 },
      ];
    }
    return [
      { tier: 3, weight: 20 },
      { tier: 4, weight: 42 },
      { tier: 5, weight: 38 },
    ];
  },
} as const;

export const PHOENIX_CAMPFIRE_SUPPLY: CampfireSupplyOption = {
  id: 'give_phoenix_scroll',
  name: 'Pergamino de Fénix',
  shortTag: 'Revive (3HP/3MP)',
  description:
    'Ítem raro: revive a un aliado en Modo Fantasma con 3 HP y 3 Maná (o evita tu propia muerte).',
};

export const CAMPFIRE_SUPPLY_POOL: readonly CampfireSupplyOption[] = [
  {
    id: 'heal_2_hp',
    name: 'Descanso Reparador',
    shortTag: '+2 HP · +2 MP',
    description: 'Recupera hasta +2 HP y +2 Maná antes de descender al siguiente piso.',
  },
  {
    id: 'add_2_lockpicks',
    name: 'Estuche de Ganzúas',
    shortTag: '+2 Ganzúas',
    description: 'Añade 2 ganzúas para desarmar trampas con seguridad.',
  },
  {
    id: 'add_1_shield',
    name: 'Bendición Arcana',
    shortTag: '+1 Escudo',
    description: `Otorga 1 corazón azul de escudo (máx. ${JOB_BALANCE.MAX_SHIELD}).`,
  },
  {
    id: 'give_mana_potion',
    name: 'Poción de Maná',
    shortTag: '+2 Maná (Inv.)',
    description: 'Añade una Poción de Maná (+2 Maná) a tu inventario.',
  },
  {
    id: 'give_radar_scroll',
    name: 'Pergamino de Radar',
    shortTag: 'Radar 3×3 (Inv.)',
    description: 'Añade un Pergamino de Radar 3×3 a tu inventario.',
  },
  {
    id: 'give_power_elixir',
    name: 'Elixir de Fuerza',
    shortTag: `+${INVENTORY_BALANCE.TEMP_POWER_ITEM_BONUS} PWR Piso`,
    description: `Añade un Elixir de Fuerza (+${INVENTORY_BALANCE.TEMP_POWER_ITEM_BONUS} POWER por todo un piso) al inventario.`,
  },
  {
    id: 'give_clarity_elixir',
    name: 'Elixir de Claridad',
    shortTag: `+${INVENTORY_BALANCE.TEMP_PERCEPTION_ITEM_BONUS} PER Piso`,
    description: `Añade un Elixir de Claridad (+${INVENTORY_BALANCE.TEMP_PERCEPTION_ITEM_BONUS} PER por todo un piso) al inventario.`,
  },
];

/**
 * Allowed Starting Supply Pool at the beginning of a run (Floor 01).
 * Strictly excludes any direct HP healing / Rest option since the hero starts at full HP.
 */
export const STARTING_SUPPLY_POOL: readonly CampfireSupplyOption[] = [
  {
    id: 'add_2_lockpicks',
    name: 'Estuche de Ganzúas',
    shortTag: '+2 Ganzúas',
    description: 'Empieza con 2 ganzúas extra para desarmar trampas con seguridad.',
  },
  {
    id: 'add_1_shield',
    name: 'Bendición Arcana',
    shortTag: '+1 Escudo',
    description: `Empieza con +1 escudo azul temporal (máx. ${JOB_BALANCE.MAX_SHIELD}).`,
  },
  {
    id: 'give_health_potion',
    name: 'Poción de Vida',
    shortTag: `+${INVENTORY_BALANCE.healthPotionHeal} HP (Inv.)`,
    description: `Añade una Poción de Vida (+${INVENTORY_BALANCE.healthPotionHeal} HP) a tu inventario inicial.`,
  },
  {
    id: 'give_mana_potion',
    name: 'Poción de Maná',
    shortTag: `+${INVENTORY_BALANCE.manaPotionRestore} Maná (Inv.)`,
    description: `Añade una Poción de Maná (+${INVENTORY_BALANCE.manaPotionRestore} Maná) a tu inventario inicial.`,
  },
  {
    id: 'give_radar_scroll',
    name: 'Pergamino de Radar',
    shortTag: 'Radar 3×3 (Inv.)',
    description: 'Añade un Pergamino de Radar 3×3 a tu inventario inicial.',
  },
  {
    id: 'give_power_elixir',
    name: 'Elixir de Fuerza',
    shortTag: `+${INVENTORY_BALANCE.TEMP_POWER_ITEM_BONUS} PWR Piso`,
    description: `Añade un Elixir de Fuerza (+${INVENTORY_BALANCE.TEMP_POWER_ITEM_BONUS} POWER por todo el piso) a tu inventario inicial.`,
  },
  {
    id: 'give_clarity_elixir',
    name: 'Elixir de Claridad',
    shortTag: `+${INVENTORY_BALANCE.TEMP_PERCEPTION_ITEM_BONUS} PER Piso`,
    description: `Añade un Elixir de Claridad (+${INVENTORY_BALANCE.TEMP_PERCEPTION_ITEM_BONUS} PER por todo el piso + escaneo 3×3) a tu inventario inicial.`,
  },
];

export interface TierWeightEntry {
  tier: MonsterTier;
  weight: number;
}

export const DUNGEON_BALANCE = {
  baseGridSize: 16,
  maxGridSize: 20,
  minRooms: 3,
  maxRooms: 5,
  extraLoopCorridors: 2,
  /** Maximum monster POWER allowed along the guaranteed BFS critical path to EXIT. */
  maxCriticalPathMonsterPower: (floor: number): number => Math.min(12, floor + 1),
  baseDangerDensity: 0.21,
  dangerDensityPerFloor: 0.016,
  maxDangerDensity: 0.32,
  monsterRatioOfDangers: 0.48,
  basePowerupCount: 4,
  powerupBonusEveryFloors: 2,
  maxPowerupCount: 7,
  powerupDropWeights: {
    lockpicks: 0.32,
    passive: 0.34,
    consumable: 0.34,
  },
  lockpickBundleMin: 1,
  lockpickBundleMax: 2,
  /** Progressive introduction of Tiers 1–5 across dungeon depth. */
  getMonsterTierWeights: (floor: number): TierWeightEntry[] => {
    if (floor <= 1) {
      return [
        { tier: 1, weight: 78 },
        { tier: 2, weight: 22 },
      ];
    }
    if (floor === 2) {
      return [
        { tier: 1, weight: 46 },
        { tier: 2, weight: 44 },
        { tier: 3, weight: 10 },
      ];
    }
    if (floor === 3) {
      return [
        { tier: 1, weight: 22 },
        { tier: 2, weight: 48 },
        { tier: 3, weight: 30 },
      ];
    }
    if (floor === 4) {
      return [
        { tier: 2, weight: 34 },
        { tier: 3, weight: 44 },
        { tier: 4, weight: 22 },
      ];
    }
    if (floor === 5) {
      return [
        { tier: 2, weight: 18 },
        { tier: 3, weight: 38 },
        { tier: 4, weight: 34 },
        { tier: 5, weight: 10 },
      ];
    }
    return [
      { tier: 3, weight: 25 },
      { tier: 4, weight: 43 },
      { tier: 5, weight: 32 },
    ];
  },
} as const;
