import type {
  CampfireSupplyId,
  CampfireSupplyOption,
  ConsumableItemId,
  EquipmentSlotId,
  EquipmentTier,
  ExpeditionLength,
  ItemRarity,
  JobId,
  LevelUpChoice,
  MonsterTier,
  MonsterTrait,
  PassiveItemId,
  ShopOfferKind,
} from '../types';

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

export const STARTING_LOCKPICKS = 5;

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
  lockpicks: STARTING_LOCKPICKS,
  gold: 20,
  level: 1,
  xp: 0,
  inventorySlots: 4,
} as const;

export const GOLD_BALANCE = {
  STARTING_GOLD: 20,
  monsterKillGoldByTier: {
    1: 6,
    2: 12,
    3: 18,
    4: 26,
    5: 36,
    6: 48,
    7: 60,
  } as Record<MonsterTier, number>,
  bossKillGoldMultiplier: 2.5,
  trapDisarmGoldBase: 4,
  specialTrapDisarmGoldBonus: 2,
  yellowTreasureBonusGold: (floor: number): number => 4 + Math.floor(Math.max(1, floor) * 1.5),
  goldPouchBase: 14,
  goldPouchPerFloor: 4,
  FLOOR_CLEAR_GOLD_BASE: 14,
  FLOOR_CLEAR_GOLD_PER_FLOOR: 6,
  getFloorClearGold: (floor: number): number =>
    GOLD_BALANCE.FLOOR_CLEAR_GOLD_BASE +
    Math.max(1, floor) * GOLD_BALANCE.FLOOR_CLEAR_GOLD_PER_FLOOR,
  SELL_PRICE_RATIO: 0.5,
} as const;

export const EQUIPMENT_BALANCE = {
  MAX_TIER: 3 as EquipmentTier,
  CAP_BONUS_PER_TIER: 1,
  SLOT_TO_STAT: {
    sword: 'power',
    lenses: 'perception',
    armor: 'vitality',
    crown: 'mana',
  } as Record<EquipmentSlotId, LevelUpChoice>,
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
    tier1: 3,
    tier2: 5,
    tier3: 7,
  },
  /** Mana cost for Lv 2 basic active Job powers. */
  activeAbilityManaCost: 1,
  /** Mana cost for Lv 7 Ultimate Job powers (Stun, Cloak of Shadows, Antimagic Shield, Power Infusion). */
  ULTIMATE_MANA_COST: 2,
  /** Hard global binary cap for Arcane Shield (0 or 1 across the entire game). */
  MAX_SHIELD: 1,
  /** Warrior Lv 2 (Golpe Demoledor): permanent POWER reduction in 3x3 (rebalanced to -1). */
  crushingBlowPowerReduction: 1,
  /** Warrior Lv 5 (Regeneración de Combate): personal +1 HP on floor clear & major floor objectives (Altar / Guardian / Boss). */
  warriorVigorFloorHeal: 1,
  warriorObjectiveHeal: 1,
  /** Rogue Lv 5 (Master Alchemist): permanent POWER reduction from improvised poison. */
  ROGUE_ALCHEMY_POISON_POWER: 2,
  /** Rogue Lv 7 Ultimate (Cloak of Shadows): charges granted per cast. */
  ROGUE_SHADOW_CHARGES: 4,
  /** Mage starting Mana bonus (+1 MP => starts at 4/4 MP). */
  MAGE_STARTING_MANA_BONUS: 1,
  /** Mage Lv 3 (Dispel): Chebyshev radius for 5x5 target grid (radius 2 => 5x5). */
  MAGE_DISPEL_RANGE: 2,
  /** Mage Lv 5 Passive (Runa Arcana 7x7): extends Exploration Rune to 7x7 AND reveals hidden monsters completely in 1 cast. */
  MAGE_FAR_SIGHT_RUNE_RANGE: 3,
  /** Cleric Lv 3 (Heal): HP restored to an ally (or self) within 3x3. */
  clericHealAmount: 2,
  clericHealRadius: 1,
  /** Cleric Lv 5 (Fortuna): independent 25% roll per living Lv 5+ Cleric on any team loot pickup; bonus goes to Cleric. */
  CLERIC_LUCK_CHANCE: 0.25,
  /** Cleric Lv 7 (Power Infusion): temporary +1 POWER for all party members for the current floor. */
  powerInfusionBonus: 1,
  POWER_INFUSION_STACKABLE: false,
} as const;

export const LEVEL_UP_HP_RECOVER = 2;
export const LEVEL_UP_MANA_RECOVER = 2;

export const PROGRESSION_BALANCE = {
  /** Configurable XP curve coefficients up to `xpLinearTailStartLevel`: `linear * level + round(quadratic * (level - 1)^2)`. */
  xpCurveLinearCoeff: 12,
  xpCurveQuadraticCoeff: 3,
  /** Level at which XP progression switches from quadratic to a smooth linear tail (eliminates Lv 6+ / Floor 10-15 XP walls). */
  xpLinearTailStartLevel: 6,
  /** Additional XP required per level above `xpLinearTailStartLevel` (+25 XP/level). */
  xpLinearTailStep: 25,
  /** Smooth XP curve: 12, 27, 48, 75, 108, 147, 172, 197, 222, 247... */
  xpForNextLevel: (level: number): number => {
    const safeLevel = Math.max(1, Math.floor(level));
    const tailStart = PROGRESSION_BALANCE.xpLinearTailStartLevel;
    if (safeLevel <= tailStart) {
      return (
        PROGRESSION_BALANCE.xpCurveLinearCoeff * safeLevel +
        Math.round(PROGRESSION_BALANCE.xpCurveQuadraticCoeff * Math.pow(safeLevel - 1, 2))
      );
    }
    const anchor =
      PROGRESSION_BALANCE.xpCurveLinearCoeff * tailStart +
      Math.round(PROGRESSION_BALANCE.xpCurveQuadraticCoeff * Math.pow(tailStart - 1, 2));
    return anchor + (safeLevel - tailStart) * PROGRESSION_BALANCE.xpLinearTailStep;
  },
  /** Base XP for disarming a hidden trap; total base = `TRAP_DISARM_BASE_XP + currentFloor`. */
  TRAP_DISARM_BASE_XP: 2,
  /** Extra XP granted when disarming a special variant trap (`DEADLY`, `DRAIN`, `CURSED`, `BLINDING`). */
  SPECIAL_TRAP_DISARM_BONUS_XP: 2,
  /** XP awarded upon reaching EXIT and completing a floor: `currentFloor * FLOOR_CLEAR_XP_MULTIPLIER`. */
  FLOOR_CLEAR_XP_MULTIPLIER: 2,
  /** Multiplier for base monster XP reward: `tier * 3` (T1:3, T2:6, T3:9, T4:12, T5:15, T6:18, T7:21). */
  monsterXpPerTier: 3,
  /** Floor scaling bonus XP added to every defeated monster (`+floor * 1`). */
  MONSTER_FLOOR_XP_BONUS_PER_FLOOR: 1,
  /** Extra XP granted per active special trait on a defeated monster (`+3 XP` per trait). */
  MONSTER_TRAIT_XP_BONUS: 3,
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
  /** Mana drained on EVERY combat (win or bounce) by monsters carrying the MANA_DRAIN trait. */
  manaDrainTraitAmount: 1,
  /** Effective POWER penalty while hero is afflicted by Curse (non-stackable, min 1 effective POWER). */
  CURSE_POWER_PENALTY: 2,
  /** Minimum effective POWER a cursed hero can drop to. */
  minHeroEffectivePower: 1,
  /** Effective PERCEPTION penalty while hero is afflicted by Blinded (non-stackable, min 0 effective PERCEPTION). */
  BLIND_PERCEPTION_PENALTY: 2,
  /** Minimum effective PERCEPTION a blinded hero can drop to. */
  minHeroEffectivePerception: 0,
  /** Damage inflicted by DEADLY traps (Shield absorbs first). */
  deadlyTrapDamage: 2,
  /** Mana drained when stepping on a DRAIN trap. */
  drainTrapManaLoss: 1,
  /** Floor 1 spawns strictly NORMAL traps; Floor 2+ progressively introduces DEADLY, DRAIN, CURSED & BLINDING traps. */
  specialTrapMinFloor: 2,
  specialTrapChance: (floor: number): number =>
    floor < 2 ? 0 : Math.min(0.45, 0.16 + (floor - 2) * 0.06),
  /** Weighted distribution when rolling a special trap variant on Floor 2+. */
  specialTrapVariantWeights: [
    { variant: 'DEADLY' as const, weight: 30 },
    { variant: 'DRAIN' as const, weight: 26 },
    { variant: 'CURSED' as const, weight: 22 },
    { variant: 'BLINDING' as const, weight: 22 },
  ],
  /** Procedural monster variant probabilities by Tier (species stay traitless; traits roll per instance). */
  proceduralTraitPool: ['BRUTAL', 'ARMORED', 'MANA_DRAIN', 'CURSED', 'BLINDING'] as const,
  proceduralTraitChancesByTier: {
    1: { oneTrait: 0, twoTraits: 0 },
    2: { oneTrait: 0.35, twoTraits: 0 },
    3: { oneTrait: 0.55, twoTraits: 0 },
    4: { oneTrait: 0.55, twoTraits: 0.15 },
    5: { oneTrait: 0.55, twoTraits: 0.15 },
    6: { oneTrait: 0.55, twoTraits: 0.3 },
    7: { oneTrait: 0.55, twoTraits: 0.3 },
  } as Record<MonsterTier, { oneTrait: number; twoTraits: number }>,
  /** Early floors (<= 3) cap monsters at max 1 procedural trait. */
  maxTraitsEarlyFloorLimit: 3,
  /** Anti-unfair combo: floors <= 5 forbid CURSED + MANA_DRAIN simultaneously on the same monster. */
  forbidCurseDrainComboMaxFloor: 5,
} as const;

export const PERCEPTION_BALANCE = {
  /** 8-neighbor 3x3 perception, radar, Disable Device, and Sello Rúnico reach. */
  detectionNeighborhood: 'octagonal' as 'octagonal' | 'orthogonal',
  /** diff <= 0 => full; 1..2 => shadow ('?'); 3+ => hidden. */
  shadowMaxStealthDiff: 2,
} as const;

export const MAX_INVENTORY_SLOTS = 8;

export const INVENTORY_BALANCE = {
  initialSlots: INITIAL_PLAYER_STATS.inventorySlots,
  maxSlotsCap: MAX_INVENTORY_SLOTS,
  radarScrollRadius: 1,
  /** Poción de Vida rebalanced to +2 HP. */
  healthPotionHeal: 2,
  manaPotionRestore: 2,
  /** Elixir de Fuerza: temporary +POWER for the current floor (configurable 1 or 2). */
  TEMP_POWER_ITEM_BONUS: 1,
  /** Elixir de Claridad: temporary +PERCEPTION for the current floor (+ immediate 3x3 scan). */
  TEMP_PERCEPTION_ITEM_BONUS: 2,
  /** Vial de Veneno: Chebyshev targeting radius (`2` => 5x5, configurable to `1` => 3x3) and permanent -POWER reduction. */
  VENOM_VIAL_RANGE: 2,
  VENOM_VIAL_POWER_REDUCTION: JOB_BALANCE.ROGUE_ALCHEMY_POISON_POWER,
  /** Pergamino de Dispel: Chebyshev targeting radius (`2` => 5x5). */
  DISPEL_SCROLL_RANGE: 2,
  /** Pergamino de Destierro: Chebyshev targeting radius (`1` => 3x3). */
  BANISH_SCROLL_RANGE: 1,
  /** Poción de Recuperación: restores HP and MP simultaneously. */
  RECOVERY_POTION_HP: 2,
  RECOVERY_POTION_MANA: 2,
  /** Bonus granted when converting a Magic Pouch at 8/8 max slots (SP or full 8/8 party). */
  magicPouchMaxedBonusLockpicks: 2,
  magicPouchMaxedBonusMana: 1,
} as const;

export interface WeightedLootEntry {
  kind: 'lockpicks' | 'gold' | 'passive' | 'consumable';
  id: 'lockpicks' | 'gold_pouch' | PassiveItemId | ConsumableItemId;
  rarity: Exclude<ItemRarity, 'secret'>;
  weight: number;
  minFloor?: number;
}

/**
 * Weighted rarity table controlling yellow floor loot drops and Cleric Luck rolls:
 * - Common (16–20): Health Potion, Mana Potion, Lockpicks, Gold Pouch
 * - Uncommon (9–11): Radar Scroll, Arcane Blessing, Dispel Scroll, Clarity Elixir, Venom Vial
 * - Rare (6): Power Elixir, Recovery Potion, Cleanse Elixir (Floor 2+), Magic Pouch (filtered at 8/8 cap)
 * - Epic (1–3): Phoenix Feather, Banish Scroll, Stat Gems (Floor 2+), Runic Equipment (Floor 2+)
 * - Legendary (1): King's Gem (Floor 4+)
 */
export const ITEM_LOOT_WEIGHTS: readonly WeightedLootEntry[] = [
  // Common
  { kind: 'consumable', id: 'health_potion', rarity: 'common', weight: 20 },
  { kind: 'consumable', id: 'mana_potion', rarity: 'common', weight: 20 },
  { kind: 'lockpicks', id: 'lockpicks', rarity: 'common', weight: 20 },
  { kind: 'gold', id: 'gold_pouch', rarity: 'common', weight: 16 },
  // Uncommon
  { kind: 'consumable', id: 'radar_scroll', rarity: 'uncommon', weight: 11 },
  { kind: 'consumable', id: 'arcane_blessing_scroll', rarity: 'uncommon', weight: 11 },
  { kind: 'consumable', id: 'dispel_scroll', rarity: 'uncommon', weight: 11, minFloor: 2 },
  { kind: 'consumable', id: 'clarity_elixir', rarity: 'uncommon', weight: 10 },
  { kind: 'consumable', id: 'venom_vial', rarity: 'uncommon', weight: 9 },
  // Rare
  { kind: 'consumable', id: 'power_elixir', rarity: 'rare', weight: 6 },
  { kind: 'consumable', id: 'recovery_potion', rarity: 'rare', weight: 6, minFloor: 2 },
  { kind: 'consumable', id: 'cleanse_elixir', rarity: 'rare', weight: 6, minFloor: 2 },
  { kind: 'passive', id: 'magic_pouch', rarity: 'rare', weight: 6 },
  // Epic
  { kind: 'consumable', id: 'phoenix_scroll', rarity: 'epic', weight: 3 },
  { kind: 'consumable', id: 'banish_scroll', rarity: 'epic', weight: 3, minFloor: 2 },
  { kind: 'consumable', id: 'scroll_power', rarity: 'epic', weight: 1, minFloor: 2 },
  { kind: 'consumable', id: 'scroll_perception', rarity: 'epic', weight: 1, minFloor: 2 },
  { kind: 'consumable', id: 'scroll_vitality', rarity: 'epic', weight: 1, minFloor: 2 },
  { kind: 'consumable', id: 'scroll_mana', rarity: 'epic', weight: 1, minFloor: 2 },
  { kind: 'consumable', id: 'runic_sword', rarity: 'epic', weight: 1, minFloor: 2 },
  { kind: 'consumable', id: 'arcane_lenses', rarity: 'epic', weight: 1, minFloor: 2 },
  { kind: 'consumable', id: 'runic_armor', rarity: 'epic', weight: 1, minFloor: 2 },
  { kind: 'consumable', id: 'magic_crown', rarity: 'epic', weight: 1, minFloor: 2 },
  // Legendary
  { kind: 'consumable', id: 'kings_gem', rarity: 'legendary', weight: 1, minFloor: 4 },
];

export interface ShopCatalogEntry {
  kind: ShopOfferKind;
  itemId?: ConsumableItemId;
  lockpicksAmount?: number;
  price: number;
  minFloor: number;
  weight: number;
  tierBucket: 'common' | 'uncommon' | 'rare_epic';
}

export const SHOP_BALANCE = {
  OFFER_COUNT: 6,
  LOCKPICK_BUNDLE_AMOUNT: 3,
  REST_HEAL_HP: 2,
  REST_HEAL_MANA: 2,
  SERVICE_PRICES: {
    lockpicks: 14,
    rest_heal: 16,
    magic_pouch: 42,
  },
  ITEM_PRICES: {
    health_potion: 14,
    mana_potion: 14,
    recovery_potion: 26,
    radar_scroll: 18,
    arcane_blessing_scroll: 22,
    dispel_scroll: 22,
    clarity_elixir: 20,
    venom_vial: 20,
    power_elixir: 28,
    cleanse_elixir: 24,
    banish_scroll: 38,
    phoenix_scroll: 40,
    scroll_power: 44,
    scroll_perception: 44,
    scroll_vitality: 44,
    scroll_mana: 44,
    runic_sword: 46,
    arcane_lenses: 46,
    runic_armor: 46,
    magic_crown: 46,
    kings_gem: 68,
  } as Record<ConsumableItemId, number>,
  CATALOG: [
    // Common bucket
    { kind: 'consumable', itemId: 'health_potion', price: 14, minFloor: 1, weight: 22, tierBucket: 'common' },
    { kind: 'consumable', itemId: 'mana_potion', price: 14, minFloor: 1, weight: 22, tierBucket: 'common' },
    { kind: 'lockpicks', lockpicksAmount: 3, price: 14, minFloor: 1, weight: 20, tierBucket: 'common' },
    { kind: 'rest_heal', price: 16, minFloor: 1, weight: 16, tierBucket: 'common' },
    // Uncommon bucket
    { kind: 'consumable', itemId: 'radar_scroll', price: 18, minFloor: 1, weight: 14, tierBucket: 'uncommon' },
    { kind: 'consumable', itemId: 'clarity_elixir', price: 20, minFloor: 1, weight: 13, tierBucket: 'uncommon' },
    { kind: 'consumable', itemId: 'venom_vial', price: 20, minFloor: 1, weight: 13, tierBucket: 'uncommon' },
    { kind: 'consumable', itemId: 'arcane_blessing_scroll', price: 22, minFloor: 1, weight: 14, tierBucket: 'uncommon' },
    { kind: 'consumable', itemId: 'dispel_scroll', price: 22, minFloor: 2, weight: 13, tierBucket: 'uncommon' },
    { kind: 'consumable', itemId: 'cleanse_elixir', price: 24, minFloor: 2, weight: 10, tierBucket: 'uncommon' },
    // Rare / Epic / Legendary bucket
    { kind: 'consumable', itemId: 'recovery_potion', price: 26, minFloor: 2, weight: 12, tierBucket: 'rare_epic' },
    { kind: 'consumable', itemId: 'power_elixir', price: 28, minFloor: 1, weight: 12, tierBucket: 'rare_epic' },
    { kind: 'magic_pouch', price: 42, minFloor: 2, weight: 8, tierBucket: 'rare_epic' },
    { kind: 'consumable', itemId: 'banish_scroll', price: 38, minFloor: 2, weight: 7, tierBucket: 'rare_epic' },
    { kind: 'consumable', itemId: 'phoenix_scroll', price: 40, minFloor: 2, weight: 7, tierBucket: 'rare_epic' },
    { kind: 'consumable', itemId: 'scroll_power', price: 44, minFloor: 3, weight: 5, tierBucket: 'rare_epic' },
    { kind: 'consumable', itemId: 'scroll_perception', price: 44, minFloor: 3, weight: 5, tierBucket: 'rare_epic' },
    { kind: 'consumable', itemId: 'scroll_vitality', price: 44, minFloor: 3, weight: 5, tierBucket: 'rare_epic' },
    { kind: 'consumable', itemId: 'scroll_mana', price: 44, minFloor: 3, weight: 5, tierBucket: 'rare_epic' },
    { kind: 'consumable', itemId: 'runic_sword', price: 46, minFloor: 2, weight: 6, tierBucket: 'rare_epic' },
    { kind: 'consumable', itemId: 'arcane_lenses', price: 46, minFloor: 2, weight: 6, tierBucket: 'rare_epic' },
    { kind: 'consumable', itemId: 'runic_armor', price: 46, minFloor: 2, weight: 6, tierBucket: 'rare_epic' },
    { kind: 'consumable', itemId: 'magic_crown', price: 46, minFloor: 2, weight: 6, tierBucket: 'rare_epic' },
    { kind: 'consumable', itemId: 'kings_gem', price: 68, minFloor: 4, weight: 3, tierBucket: 'rare_epic' },
  ] as readonly ShopCatalogEntry[],
} as const;

/** Rarity weights for Campfire / Starting Supply choices (aligned with ITEM_LOOT_WEIGHTS). */
export const SUPPLY_RARITY_WEIGHTS: Record<CampfireSupplyId, { weight: number; minFloor?: number }> = {
  heal_2_hp: { weight: 20 },
  add_2_lockpicks: { weight: 20 },
  give_health_potion: { weight: 20 },
  give_mana_potion: { weight: 20 },
  give_arcane_blessing_scroll: { weight: 11 },
  give_radar_scroll: { weight: 11 },
  give_clarity_elixir: { weight: 10 },
  give_venom_vial: { weight: 9 },
  give_power_elixir: { weight: 6 },
  give_cleanse_elixir: { weight: 6, minFloor: 2 },
  give_phoenix_scroll: { weight: 3 },
};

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
 * Parche 9A.2: Cooperative XP multiplier by player count (horizontal exploration scaling).
 */
export const MP_XP_MULTIPLIER: Record<number, number> = {
  1: 1.0,
  2: 1.55,
  3: 2.0,
  4: 2.45,
};

/**
 * Parche 9A.2: Horizontal Multiplayer scaling tables for 1 to 4 players.
 * More map area and more entities (monsters, traps, loot, wells), SAME monster strength & Tier curve as Single Player.
 */
export const MULTIPLAYER_SCALING = {
  /** Horizontal map area scale by player count (1P: 1.0x, 2P: 1.3x, 3P: 1.6x, 4P: 1.9x). */
  mapScale: {
    1: 1.0,
    2: 1.3,
    3: 1.6,
    4: 1.9,
  } as Record<number, number>,
  /** Horizontal entity count scale (monsters, traps, powerups, magic wells) by player count. */
  entityScale: {
    1: 1.0,
    2: 1.35,
    3: 1.7,
    4: 2.0,
  } as Record<number, number>,
  /** Required XP multiplier by player count. */
  xpMultiplier: MP_XP_MULTIPLIER,
  /** Performance & visual readability caps for 2–4P horizontal expansion. */
  maxCoopGridSize: 30,
  maxCoopRooms: 10,
  maxCoopDangerDensity: 0.36,
  maxCoopPowerups: 14,
  maxCoopMagicWells: 2,
  /** Extra loop corridors added in larger 3–4P dungeons to maintain flanking & anti-softlock routes. */
  extraLoopCorridorsBonus: {
    1: 0,
    2: 0,
    3: 1,
    4: 1,
  } as Record<number, number>,
  /** Parche 9A.2: Zero monster stat inflation in Multiplayer (identical strength to Single Player). */
  MP_MONSTER_POWER_BONUS: 0,
  MP_MONSTER_STEALTH_BONUS: 0,
  /**
   * Parche 9A.2: Multiplayer uses the EXACT same mixed-ecosystem Tier distribution as Single Player.
   */
  getCoopMonsterTierWeights: (floor: number, _playerCount = 1): TierWeightEntry[] =>
    DUNGEON_BALANCE.getMonsterTierWeights(floor),
} as const;

export interface ScaledDungeonParams {
  gridSize: number;
  roomCount: number;
  dangerDensity: number;
  powerupCount: number;
  mapScale: number;
  entityScale: number;
}

/**
 * Computes horizontally scaled dungeon geometry & entity counts for 1–4 players.
 * Shared by both Single Player (`gameEngine.ts`) and Cooperative Multiplayer (`coopEngine.ts`).
 */
export function computeScaledDungeonParams(floor: number, playerCount: number): ScaledDungeonParams {
  const safeFloor = Math.max(1, Math.floor(floor));
  const safePlayers = Math.max(1, Math.min(4, Math.floor(playerCount)));

  const mapScale = MULTIPLAYER_SCALING.mapScale[safePlayers] ?? 1.0;
  const entityScale = MULTIPLAYER_SCALING.entityScale[safePlayers] ?? 1.0;

  const gridCap =
    safePlayers > 1 ? MULTIPLAYER_SCALING.maxCoopGridSize : DUNGEON_BALANCE.maxGridSize;
  const roomCap =
    safePlayers > 1 ? MULTIPLAYER_SCALING.maxCoopRooms : DUNGEON_BALANCE.maxRooms;
  const powerupCap =
    safePlayers > 1 ? MULTIPLAYER_SCALING.maxCoopPowerups : DUNGEON_BALANCE.maxPowerupCount;
  const densityCap =
    safePlayers > 1
      ? MULTIPLAYER_SCALING.maxCoopDangerDensity
      : DUNGEON_BALANCE.maxDangerDensity;

  // Single-player baseline for this floor
  const spGridSize = Math.min(
    DUNGEON_BALANCE.maxGridSize,
    DUNGEON_BALANCE.baseGridSize + Math.floor((safeFloor - 1) / 2),
  );
  const spRoomCount = Math.min(
    DUNGEON_BALANCE.maxRooms,
    DUNGEON_BALANCE.minRooms + (safeFloor >= 2 ? 1 : 0) + (safeFloor >= 4 ? 1 : 0),
  );
  const spDangerDensity = Math.min(
    DUNGEON_BALANCE.maxDangerDensity,
    DUNGEON_BALANCE.baseDangerDensity + (safeFloor - 1) * DUNGEON_BALANCE.dangerDensityPerFloor,
  );
  const spPowerupCount = Math.min(
    DUNGEON_BALANCE.maxPowerupCount,
    DUNGEON_BALANCE.basePowerupCount +
      Math.floor((safeFloor - 1) / DUNGEON_BALANCE.powerupBonusEveryFloors),
  );

  // Horizontal scaling:
  // - Linear grid side scales by sqrt(mapScale) so 2D walkable area scales proportionally to mapScale
  // - Room count scales directly by mapScale
  // - Danger density adjusts by (entityScale / mapScale) so total monsters & traps scale by entityScale
  // - Powerups scale directly by entityScale
  const rawGridSize = Math.min(gridCap, Math.round(spGridSize * Math.sqrt(mapScale)));
  const gridSize = BOSS_BALANCE.isBossFloor(safeFloor)
    ? Math.max(ROOM_BALANCE.bossFloorMinGridSize, rawGridSize)
    : rawGridSize;
  const roomCount = Math.max(
    DUNGEON_BALANCE.minRooms,
    Math.min(roomCap, Math.round(spRoomCount * mapScale)),
  );
  const densityRatio = mapScale > 0 ? entityScale / mapScale : 1.0;
  const dangerDensity = Math.min(densityCap, Number((spDangerDensity * densityRatio).toFixed(4)));
  const powerupCount = Math.max(1, Math.min(powerupCap, Math.round(spPowerupCount * entityScale)));

  return {
    gridSize,
    roomCount,
    dangerDensity,
    powerupCount,
    mapScale,
    entityScale,
  };
}

export const PHOENIX_CAMPFIRE_SUPPLY: CampfireSupplyOption = {
  id: 'give_phoenix_scroll',
  name: 'Pluma de Fénix',
  shortTag: 'Revive (3HP/3MP)',
  description:
    'Ítem épico: revive a un aliado en Modo Fantasma con 3 HP y 3 Maná (o evita tu propia muerte).',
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
    shortTag: '+3 Ganzúas',
    description: 'Añade 3 ganzúas para desarmar trampas con seguridad.',
  },
  {
    id: 'give_arcane_blessing_scroll',
    name: 'Pergamino de Bendición Arcana',
    shortTag: '+1 Escudo (Inv.)',
    description: `Añade un Pergamino de Bendición Arcana (+1 escudo azul que absorbe daño y bloquea estados alterados, máx. ${JOB_BALANCE.MAX_SHIELD}) a tu inventario.`,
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
    id: 'give_venom_vial',
    name: 'Vial de Veneno',
    shortTag: `-2 POD (${INVENTORY_BALANCE.VENOM_VIAL_RANGE * 2 + 1}×${INVENTORY_BALANCE.VENOM_VIAL_RANGE * 2 + 1})`,
    description: `Añade un Vial de Veneno (reduce permanentemente -${INVENTORY_BALANCE.VENOM_VIAL_POWER_REDUCTION} POD a un monstruo objetivo, mín. 1) a tu inventario.`,
  },
  {
    id: 'give_power_elixir',
    name: 'Elixir de Fuerza',
    shortTag: `+${INVENTORY_BALANCE.TEMP_POWER_ITEM_BONUS} POD Piso`,
    description: `Añade un Elixir de Fuerza (+${INVENTORY_BALANCE.TEMP_POWER_ITEM_BONUS} POD por todo un piso) al inventario.`,
  },
  {
    id: 'give_clarity_elixir',
    name: 'Elixir de Claridad',
    shortTag: `+${INVENTORY_BALANCE.TEMP_PERCEPTION_ITEM_BONUS} PER Piso`,
    description: `Añade un Elixir de Claridad (+${INVENTORY_BALANCE.TEMP_PERCEPTION_ITEM_BONUS} PER por todo un piso) al inventario.`,
  },
  {
    id: 'give_cleanse_elixir',
    name: 'Elixir de Purificación',
    shortTag: 'Limpiar estados',
    description:
      'Añade un Elixir de Purificación (uso propio: limpia Maldición y Ceguera; suéltalo para compartirlo con aliados).',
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
    shortTag: '+3 Ganzúas',
    description: 'Empieza con 3 ganzúas extra para desarmar trampas con seguridad.',
  },
  {
    id: 'give_arcane_blessing_scroll',
    name: 'Pergamino de Bendición Arcana',
    shortTag: '+1 Escudo (Inv.)',
    description: `Añade un Pergamino de Bendición Arcana (+1 escudo azul y protección contra estados alterados, máx. ${JOB_BALANCE.MAX_SHIELD}) a tu inventario inicial.`,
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
    id: 'give_venom_vial',
    name: 'Vial de Veneno',
    shortTag: `-2 POD (${INVENTORY_BALANCE.VENOM_VIAL_RANGE * 2 + 1}×${INVENTORY_BALANCE.VENOM_VIAL_RANGE * 2 + 1})`,
    description: `Añade un Vial de Veneno (-${INVENTORY_BALANCE.VENOM_VIAL_POWER_REDUCTION} POD permanente a un monstruo objetivo) a tu inventario inicial.`,
  },
  {
    id: 'give_power_elixir',
    name: 'Elixir de Fuerza',
    shortTag: `+${INVENTORY_BALANCE.TEMP_POWER_ITEM_BONUS} POD Piso`,
    description: `Añade un Elixir de Fuerza (+${INVENTORY_BALANCE.TEMP_POWER_ITEM_BONUS} POD por todo el piso) a tu inventario inicial.`,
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

export const DEFAULT_EXPEDITION_LENGTH: ExpeditionLength = 'MEDIUM';

export interface ExpeditionLengthMeta {
  id: ExpeditionLength;
  totalFloors: number;
  bossFloors: readonly number[];
}

export const EXPEDITION_LENGTH_CONFIG: Record<ExpeditionLength, ExpeditionLengthMeta> = {
  SHORT: { id: 'SHORT', totalFloors: 5, bossFloors: [5] },
  MEDIUM: { id: 'MEDIUM', totalFloors: 10, bossFloors: [5, 10] },
  LONG: { id: 'LONG', totalFloors: 15, bossFloors: [5, 10, 15] },
} as const;

export const BOSS_BALANCE = {
  /** Bosses appear every 5 floors (5, 10, 15, and 20, 25, 30... in Endless Mode). */
  bossFloorInterval: 5,
  isBossFloor: (floor: number): boolean => floor >= 5 && floor % 5 === 0,
  /** Strength Ritual Altar: +3 POWER to the floor Boss while standing. */
  strengthAltarBossPowerBonus: 3,
  /** Base Boss POWER offset in Single Player only. */
  BOSS_SP_POWER_OFFSET: -1,
  /** Veil Ritual Altar (Floor 10): +3 Stealth to the Shadow Stalker Boss while standing. */
  veilAltarBossStealthBonus: 3,
  /** Trait Ritual Altar (Floor 15): pool of traits bestowed upon the Abyss Sovereign while standing. */
  traitAltarPool: ['ARMORED', 'CURSED', 'BLINDING'] as readonly MonsterTrait[],
  /** Endless mode bonus base power added to Bosses per full 15-floor cycle (Floors 20+). */
  endlessCyclePowerStep: 4,
  /** Advanced non-boss floors (6+) can occasionally spawn 1 Minor Ritual Altar empowering regular floor monsters. */
  minorAltarMinFloor: 6,
  minorAltarChance: (floor: number): number =>
    floor < 6 || (floor >= 5 && floor % 5 === 0)
      ? 0
      : Math.min(0.38, 0.24 + (floor - 6) * 0.03),
  minorAltarPowerBonus: 1,
  minorAltarTraitPool: ['ARMORED', 'CURSED', 'BLINDING'] as readonly MonsterTrait[],
} as const;

export const ROOM_BALANCE = {
  regularMinSize: 4,
  regularMaxSize: 6,
  fallbackMinSize: 3,
  minibossMinSize: 5,
  minibossMaxSize: 6,
  isMinibossFloor: (floor: number): boolean =>
    floor >= 3 &&
    !BOSS_BALANCE.isBossFloor(floor) &&
    (floor === 3 || floor === 7 || floor === 12 || (floor >= 17 && (floor - 2) % 5 === 0)),
  bossMinSize: 7,
  bossMaxSize: 9,
  bossMinDistinctSideEntrances: 2,
  bossTargetDistinctSideEntrances: 3,
  bossFloorMinGridSize: 20,
} as const;

export const MULTITILE_BALANCE = {
  /** Dedicated 2x2 Mini-Boss spawn floors (plus Endless: 17, 22, 27...). */
  minibossFloors: [3, 7, 12] as readonly number[],
  isMiniBossSpawnFloor: (floor: number): boolean =>
    floor >= 3 &&
    !BOSS_BALANCE.isBossFloor(floor) &&
    (floor === 3 || floor === 7 || floor === 12 || (floor >= 17 && (floor - 2) % 5 === 0)),
  minibossCorePowerOffset: -1,
  minibossFlankPowerOffset: 0,
  minibossFlankStealthOffset: -1,
  minibossBonusXpPerTier: 5,
  minibossBonusXpFlat: 6,
  minibossBonusGoldPerTier: 10,
  minibossBonusGoldFlat: 15,
  minibossRareDropPool: [
    'scroll_power',
    'scroll_perception',
    'scroll_vitality',
    'scroll_mana',
    'runic_sword',
    'arcane_lenses',
    'runic_armor',
    'magic_crown',
    'kings_gem',
  ] as readonly ConsumableItemId[],
  bossFlankPowerOffset: -1,
  bossFlankStealthOffset: 0,
  bossPhase2CorePowerReduction: 2,
  bossPhase2MinCorePower: 2,
  bossPhase2HazardCount: { min: 4, max: 7 },
  bossPhase2LavaCount: 3,
  bossPhase2IceCount: 4,
  bossBonusGoldFlat: 30,
  bossBonusGoldPerTier: 12,
  bossBonusXpFlat: 10,
} as const;

export const AFFIX_BALANCE = {
  elitePowerBonus: 1,
  eliteXpBonus: 4,
  eliteGoldMultiplier: 1.5,
  championPowerBonus: 2,
  championXpBonus: 8,
  championGoldMultiplier: 2.0,
  commanderAuraPowerBonus: 1,
  ambusherAuraStealthBonus: 1,
  avatarPowerPerAlly: 1,
  trapmasterVariants: ['DEADLY', 'DRAIN', 'CURSED', 'BLINDING'] as const,
  individualMinFloor: 2,
  championMinFloor: 3,
  roomAuraMinFloor: 2,
  advancedRoomAuraMinFloor: 3,
  mpSpawnMultiplier: 1.35,
  getIndividualAffixChance: (floor: number, playerCount = 1): number => {
    if (floor < AFFIX_BALANCE.individualMinFloor) return 0;
    const base = Math.min(0.42, 0.14 + (floor - 2) * 0.05);
    return Math.min(0.65, base * (playerCount > 1 ? AFFIX_BALANCE.mpSpawnMultiplier : 1));
  },
  getChampionShare: (floor: number): number => {
    if (floor < AFFIX_BALANCE.championMinFloor) return 0;
    return Math.min(0.45, 0.22 + (floor - 3) * 0.04);
  },
  getRoomAuraChance: (floor: number, playerCount = 1): number => {
    if (floor < AFFIX_BALANCE.roomAuraMinFloor) return 0;
    const base = Math.min(0.5, 0.18 + (floor - 2) * 0.06);
    return Math.min(0.7, base * (playerCount > 1 ? AFFIX_BALANCE.mpSpawnMultiplier : 1));
  },
} as const;

export const DUNGEON_BALANCE = {
  baseGridSize: 18,
  maxGridSize: 24,
  minRooms: 4,
  maxRooms: 6,
  extraLoopCorridors: 2,
  /** Maximum monster POWER allowed along the guaranteed BFS critical path to EXIT (supports Tier 1–7). */
  maxCriticalPathMonsterPower: (floor: number): number => {
    if (floor <= 1) return 2;
    if (floor === 2) return 4;
    if (floor === 3) return 6;
    if (floor === 4) return 7;
    if (floor === 5) return 8;
    if (floor === 6) return 10;
    if (floor === 7) return 13;
    return Math.min(22, 13 + (floor - 7) * 3);
  },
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
  lockpickBundleMin: 2,
  lockpickBundleMax: 3,
  /**
   * Mixed progressive Tier distribution table by floor bracket (Tiers 1–7):
   * Always retains manageable lower/mid tiers alongside controlled high-tier elites.
   * - Floor 1:    100% T1
   * - Floor 2:    65% T1 · 35% T2
   * - Floor 3:    40% T1 · 45% T2 · 15% T3
   * - Floor 4:    25% T1 · 40% T2 · 30% T3 · 5% T4
   * - Floor 5:    15% T1 · 30% T2 · 35% T3 · 20% T4
   * - Floors 6–7: 10% T1 · 20% T2 · 35% T3 · 25% T4 · 10% T5
   * - Floors 8–9: 15% T2 · 25% T3 · 30% T4 · 20% T5 · 10% T6
   * - Floors 10+: 10% T2 · 20% T3 · 25% T4 · 20% T5 · 15% T6 · 10% T7
   */
  monsterTierDistribution: {
    floor1: [{ tier: 1, weight: 100 }] as readonly TierWeightEntry[],
    floor2: [
      { tier: 1, weight: 65 },
      { tier: 2, weight: 35 },
    ] as readonly TierWeightEntry[],
    floor3: [
      { tier: 1, weight: 40 },
      { tier: 2, weight: 45 },
      { tier: 3, weight: 15 },
    ] as readonly TierWeightEntry[],
    floor4: [
      { tier: 1, weight: 25 },
      { tier: 2, weight: 40 },
      { tier: 3, weight: 30 },
      { tier: 4, weight: 5 },
    ] as readonly TierWeightEntry[],
    floor5: [
      { tier: 1, weight: 15 },
      { tier: 2, weight: 30 },
      { tier: 3, weight: 35 },
      { tier: 4, weight: 20 },
    ] as readonly TierWeightEntry[],
    floors6to7: [
      { tier: 1, weight: 10 },
      { tier: 2, weight: 20 },
      { tier: 3, weight: 35 },
      { tier: 4, weight: 25 },
      { tier: 5, weight: 10 },
    ] as readonly TierWeightEntry[],
    floors8to9: [
      { tier: 2, weight: 15 },
      { tier: 3, weight: 25 },
      { tier: 4, weight: 30 },
      { tier: 5, weight: 20 },
      { tier: 6, weight: 10 },
    ] as readonly TierWeightEntry[],
    floors10Plus: [
      { tier: 2, weight: 10 },
      { tier: 3, weight: 20 },
      { tier: 4, weight: 25 },
      { tier: 5, weight: 20 },
      { tier: 6, weight: 15 },
      { tier: 7, weight: 10 },
    ] as readonly TierWeightEntry[],
  } as const,
  /** Returns the mixed progressive Tier weight table for the given floor (same for 1P–4P). */
  getMonsterTierWeights: (floor: number): TierWeightEntry[] => {
    if (floor <= 1) return [...DUNGEON_BALANCE.monsterTierDistribution.floor1];
    if (floor === 2) return [...DUNGEON_BALANCE.monsterTierDistribution.floor2];
    if (floor === 3) return [...DUNGEON_BALANCE.monsterTierDistribution.floor3];
    if (floor === 4) return [...DUNGEON_BALANCE.monsterTierDistribution.floor4];
    if (floor === 5) return [...DUNGEON_BALANCE.monsterTierDistribution.floor5];
    if (floor <= 7) return [...DUNGEON_BALANCE.monsterTierDistribution.floors6to7];
    if (floor <= 9) return [...DUNGEON_BALANCE.monsterTierDistribution.floors8to9];
    return [...DUNGEON_BALANCE.monsterTierDistribution.floors10Plus];
  },
} as const;
