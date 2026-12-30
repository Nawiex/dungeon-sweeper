export interface Coord {
  row: number;
  col: number;
}

export type HeroFacing = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

export type JobId = 'WARRIOR' | 'ROGUE' | 'MAGE' | 'CLERIC';

export type AbilityId =
  | 'crushing_blow'
  | 'warrior_vigor'
  | 'warrior_stun'
  | 'shadow_hands'
  | 'master_alchemist'
  | 'rogue_shadow_cloak'
  | 'mage_dispel'
  | 'mage_far_sight'
  | 'mage_antimagic_shield'
  | 'cleric_heal'
  | 'blessing_of_luck'
  | 'power_infusion';

export type AbilityKind = 'active' | 'passive';

export type AbilityTargeting =
  | 'none'
  | 'adjacent_monster'
  | 'adjacent_hidden'
  | 'dispel_5x5'
  | 'ally_3x3';

export interface JobAbilityDefinition {
  id: AbilityId;
  name: string;
  kind: AbilityKind;
  unlockLevel: number;
  manaCost: number;
  targeting: AbilityTargeting;
  shortDesc: string;
  description: string;
}

export interface JobDefinition {
  id: JobId;
  name: string;
  tagline: string;
  startingBonusLabel: string;
  startingBonus: {
    hp?: number;
    maxHp?: number;
    power?: number;
    perception?: number;
    maxMana?: number;
    mana?: number;
  };
  abilities: readonly [JobAbilityDefinition, JobAbilityDefinition, JobAbilityDefinition];
}

export type TileCategory =
  | 'VOID'
  | 'EMPTY'
  | 'DANGER'
  | 'EXIT'
  | 'POWERUP'
  | 'MAGIC_WELL'
  | 'SPECIAL';

export type BiomeId =
  | 'CATACOMBS'
  | 'ENCHANTED_FOREST'
  | 'SPORE_SWAMP'
  | 'FROZEN_PEAK'
  | 'VOLCANIC_ABYSS';

export type BiomeTier = 1 | 2 | 3 | 4 | 5 | 6;

export type BiomeRoomEffect =
  | 'DARKNESS'
  | 'TRAPS_DENSE'
  | 'OVERGROWTH'
  | 'SILENCE_ZONE'
  | 'SPORE_FOG'
  | 'TOXIC_MIASMA'
  | 'FRAGILE_ICE'
  | 'CRYSTAL_MIRROR'
  | 'LAVA_TILES';

export type MirrorDirection = 'N' | 'S' | 'E' | 'W';

export type ExpeditionLength = 'SHORT' | 'MEDIUM' | 'LONG';

export type RitualAltarKind = 'strength' | 'veil' | 'trait';

export interface FloorModifiers {
  /** Legacy shorthand: `true` sets `portalSeals = 1` when `portalSeals` is omitted. */
  sealedPortal?: boolean;
  /** Parche 9A.1: Number of seals locking the EXIT portal (0, 1, or 2). */
  portalSeals?: 0 | 1 | 2;
  /** Parche 9A.1: When true (and portalSeals >= 1), assigns a Seal Guardian monster to hold one seal. */
  guardianSeal?: boolean;
  /** Portal starts hidden (invisible & inactive) until the party activates the Vision Obelisk. */
  hiddenPortal?: boolean;
  /** Spawns a Secret Switch that opens hidden runic barriers. */
  secretSwitch?: boolean;
  /** Parche 9A.1: Secret area size/complexity ('small' annex, 'full' room, or 'chained' room holding a seal/switch). */
  secretRoomType?: 'small' | 'full' | 'chained';
  /** Spawns a rare Magic Well (+HP/+MP confirmation tile) on this floor. */
  magicWell?: boolean;
  /** Optional explicit HP/MP values for Magic Well (useful for custom biomes or deterministic tests). */
  magicWellHeal?: { hp: number; mana: number };
  /** Forces or suppresses a minor Ritual Altar on non-boss floors (floor 6+). */
  minorRitualAltar?: boolean;
  /** Hito 11B: Optional explicit 3x3 Colossal Boss definition override (e.g. 'red_dragon', 'crystal_dragon', 'abyssal_dragon'). */
  bossOverride?: string;
  /** Hito 11B: Optional explicit 2x2 Mini-Boss definition override (e.g. 'giant_turtle', 'fire_giant'). */
  miniBossOverride?: string;
}

export interface FloorConfig {
  biomeId?: BiomeId;
  biomeTier?: BiomeTier;
  expeditionId?: string;
  expeditionLength?: ExpeditionLength;
  totalFloors?: number;
  modifiers?: FloorModifiers;
  /** Hito 11B: Optional explicit 3x3 Colossal Boss definition override (e.g. 'red_dragon', 'crystal_dragon', 'abyssal_dragon'). */
  bossOverride?: string;
  /** Hito 11B: Optional explicit 2x2 Mini-Boss definition override (e.g. 'giant_turtle', 'fire_giant'). */
  miniBossOverride?: string;
}

export interface FloorMechanicsState {
  biomeId: BiomeId;
  biomeTier: BiomeTier;
  activeBiomeEffects: BiomeRoomEffect[];
  portalSealed: boolean;
  /** Total seals required to unlock the EXIT portal on this floor (0, 1, or 2). */
  portalSealsTotal: number;
  /** Seals already broken by Altars or defeating Seal Guardians. */
  portalSealsBroken: number;
  /** Backwards-compatible alias: true once all required seals are broken (or portalSealsTotal === 0). */
  portalKeyCollected: boolean;
  portalHidden: boolean;
  portalRevealed: boolean;
  hasSecretSwitch: boolean;
  secretPassageOpened: boolean;
  secretSwitchCount: number;
  secretPassagesOpened: number;
  /** Milestone Boss Floor fields (Floors 5, 10, 15, and every 5 floors in Endless Mode). */
  isBossFloor: boolean;
  bossName?: string;
  bossDefinitionId?: string;
  bossDefeated: boolean;
  ritualAltarsTotal: number;
  ritualAltarsRemaining: number;
  /** Minor Ritual Altar on advanced non-boss floors (6+). */
  hasMinorRitualAltar: boolean;
  minorRitualAltarActive: boolean;
}

export interface MagicWellState {
  hp: number;
  mana: number;
  used: boolean;
}

export type SpecialFeatureState =
  | { kind: 'portal_seal_altar'; name: string; activated: boolean }
  | { kind: 'portal_obelisk'; name: string; activated: boolean }
  | { kind: 'secret_switch'; name: string; groupId: string; activated: boolean }
  | {
      kind: 'ritual_altar';
      altarKind: RitualAltarKind;
      name: string;
      powerBonus?: number;
      minionPowerBonus?: number;
      stealthBonus?: number;
      grantedTrait?: MonsterTrait;
      isMinor?: boolean;
      activated: boolean;
    }
  | {
      kind: 'biome_altar';
      name: string;
      targetRoomId: string;
      effect: BiomeRoomEffect;
      activated: boolean;
    };

export interface SecretAnnexCell {
  groupId: string;
  isDoor: boolean;
  hiddenCategory: 'EMPTY' | 'POWERUP' | 'DANGER' | 'SPECIAL';
  hiddenDangerSubtype?: DangerSubtype;
  hiddenTrapVariant?: TrapVariant;
  hiddenMonster?: TileMonsterInstance;
  hiddenPowerup?: PowerupPayload;
  hiddenSpecialFeature?: SpecialFeatureState;
}

export type DangerSubtype = 'TRAP' | 'MONSTER' | 'LAVA';

export type TrapVariant = 'NORMAL' | 'DEADLY' | 'DRAIN' | 'CURSED' | 'BLINDING';

export type MonsterTier = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type MonsterRevealLevel = 'hidden' | 'shadow' | 'full';

export type MonsterTrait =
  | 'BRUTAL'
  | 'ARMORED'
  | 'MANA_DRAIN'
  | 'CURSED'
  | 'BLINDING'
  | 'ELITE'
  | 'CHAMPION'
  | 'COMMANDER'
  | 'AMBUSHER'
  | 'TRAPMASTER'
  | 'AVATAR';

export type TileVisibility = 'hidden' | 'revealed';

export type SignalColor =
  | 'none'
  | 'red'
  | 'blue'
  | 'yellow'
  | 'orange'
  | 'purple'
  | 'green'
  | 'white';

export interface TileSignals {
  danger: number;
  exit: number;
  powerup: number;
  total: number;
  color: SignalColor;
}

export type MonsterVisualId =
  | 'slime'
  | 'bat'
  | 'goblin'
  | 'skeleton'
  | 'mimic'
  | 'golem'
  | 'wraith'
  | 'dragon'
  | 'lich'
  | 'titan'
  | 'archlich'
  | 'magma_colossus'
  | 'void_overlord'
  | 'crystal_hydra'
  | 'zombie'
  | 'bandit'
  | 'dark_fairy'
  | 'orc'
  | 'giant_toad'
  | 'giant_spider'
  | 'shadow_wolf'
  | 'mummy'
  | 'gargoyle'
  | 'earth_elemental'
  | 'water_elemental'
  | 'winter_wolf'
  | 'swamp_witch'
  | 'lesser_demon'
  | 'ice_elemental'
  | 'fire_elemental'
  | 'fallen_knight'
  | 'vampire'
  | 'void_knight'
  | 'giant_turtle'
  | 'guardian_tree'
  | 'giant'
  | 'yeti'
  | 'fire_giant'
  | 'red_dragon'
  | 'crystal_dragon'
  | 'abyssal_dragon'
  | 'frost_stalker'
  | 'eclipse_acolyte'
  | 'boss_ritual_lord'
  | 'boss_shadow_stalker'
  | 'boss_abyss_sovereign';

export type MultiTileKind = 'MINIBOSS' | 'BOSS';

export type MultiTileSize = 2 | 3;

export type MultiTilePartRole = 'core' | 'flank' | 'body';

export type BossPhase = 1 | 2;

export interface MultiTileFlankPart {
  flankId: string;
  labelEs: string;
  labelEn: string;
  row: number;
  col: number;
  relRow: number;
  relCol: number;
}

export interface MultiTileBossState {
  id: string;
  kind: MultiTileKind;
  size: MultiTileSize;
  definitionId: string;
  name: string;
  visualId: MonsterVisualId;
  tier: MonsterTier;
  roomId: string;
  originRow: number;
  originCol: number;
  coreRow: number;
  coreCol: number;
  phase: BossPhase;
  silhouetteRevealed: boolean;
  defeated: boolean;
  flanks: MultiTileFlankPart[];
  coreMonster: TileMonsterInstance;
  phase2CorePower?: number;
  bonusXp: number;
  bonusGold: number;
}

export interface MultiTileFootprintRef {
  bossId: string;
  kind: MultiTileKind;
  size: MultiTileSize;
  role: MultiTilePartRole;
  flankId?: string;
  flankLabelEs?: string;
  flankLabelEn?: string;
}

export type MonsterIdleType = 'slime' | 'spirit' | 'beast';

export type MonsterAnimationType = 'bounce' | 'float' | 'breathe' | 'sway';

export interface MonsterDefinition {
  id: string;
  name: string;
  tier: MonsterTier;
  power: number;
  stealth: number;
  damage: number;
  xpReward: number;
  visualId: MonsterVisualId;
  idleAnimation: MonsterIdleType;
  animationType: MonsterAnimationType;
  abilities: readonly MonsterTrait[];
  /** Hito 11A: Biome affinities for thematic 1x1 spawning. */
  biomes?: readonly BiomeId[];
}

export interface TileMonsterInstance {
  definitionId: string;
  name: string;
  tier: MonsterTier;
  power: number;
  stealth: number;
  damage: number;
  xpReward: number;
  visualId: MonsterVisualId;
  idleAnimation: MonsterIdleType;
  animationType: MonsterAnimationType;
  abilities: MonsterTrait[];
  revealLevel: MonsterRevealLevel;
  defeated: boolean;
  /** Parche 9A.1: True if this monster is a Seal Guardian (blue aura, lower stealth, purple radar). */
  isGuardian?: boolean;
  /** Parche 9A.1: True while this living Guardian still holds an unbroken portal seal. */
  holdsSeal?: boolean;
  /** Anti-MapHack MP hint on Shadow Monsters: true if it holds >=1 special trait (without leaking which ones) for Cleanse Elixir anti-waste targeting. */
  hasSpecialTraits?: boolean;
  /** True if this monster is a Milestone Floor Boss (Floors 5, 10, 15, ...). */
  isBoss?: boolean;
  /** Base POWER of a Boss before active Ritual Altar Strength bonuses (updated when permanently weakened). */
  bossBasePower?: number;
  /** Current POWER bonus actively granted by standing Strength Ritual Altars. */
  bossAltarPowerBonus?: number;
  /** Count of standing Strength Ritual Altars currently buffing this Boss's POWER. */
  bossAltarPowerCount?: number;
  /** Base Stealth of a Boss before active Veil Ritual Altar bonuses. */
  bossBaseStealth?: number;
  /** Current Stealth bonus actively granted by standing Veil Ritual Altars. */
  bossAltarStealthBonus?: number;
  /** Traits currently sustained by standing Trait Ritual Altars on this floor. */
  bossAltarTraits?: MonsterTrait[];
  /** Bonus POWER currently applied to a regular floor monster by active Strength/Minor Ritual Altars. */
  altarMinionPowerBonus?: number;
  /** Trait currently applied to a regular floor monster by an active Minor Trait Ritual Altar. */
  altarMinionTrait?: MonsterTrait;
  /** Hito 10B: Base species POWER before individual/room affixes & permanent weakening. */
  basePower?: number;
  /** Hito 10B: Base species STEALTH before room Ambusher aura. */
  baseStealth?: number;
  /** Hito 10B: Cumulative permanent POWER loss (combat bounce, Crushing Blow, Venom Vial). */
  permanentWeakening?: number;
  /** Hito 10B: Individual affix POWER bonus (+1 ELITE or +2 CHAMPION). */
  affixPowerBonus?: number;
  /** Hito 10B: Room aura POWER bonus (+1 from living COMMANDER ally in same roomId). */
  commanderPowerBonus?: number;
  /** Hito 10B: Avatar self POWER bonus (+1 per other living monster in same roomId). */
  avatarPowerBonus?: number;
  /** Hito 10B: Room aura STEALTH bonus (+1 from living AMBUSHER ally in same roomId). */
  ambusherStealthBonus?: number;
  /** Hito 10C: Biome room aura STEALTH bonus (+1 from active OVERGROWTH in same roomId). */
  biomeStealthBonus?: number;
  /** Hito 11B: Multi-tile Mini-Boss / Colossal Boss metadata. */
  isMiniBoss?: boolean;
  isMultiTilePart?: boolean;
  multiTileBossId?: string;
  multiTileRole?: MultiTilePartRole;
  multiTileFlankId?: string;
  flankLabelEs?: string;
  flankLabelEn?: string;
}

export type PassiveItemId = 'arcane_shield' | 'magic_pouch';

export type PermanentScrollItemId =
  | 'gem_power'
  | 'gem_perception'
  | 'gem_vitality'
  | 'gem_mana';

export type StatGemItemId = PermanentScrollItemId;

export type EquipmentSlotId = 'sword' | 'lenses' | 'armor' | 'crown';

export type EquipmentTier = 0 | 1 | 2 | 3;

export interface HeroEquipmentState {
  sword: EquipmentTier;
  lenses: EquipmentTier;
  armor: EquipmentTier;
  crown: EquipmentTier;
}

export type RunicEquipmentItemId =
  | 'runic_sword'
  | 'arcane_lenses'
  | 'runic_armor'
  | 'magic_crown';

export type ShopOfferKind = 'consumable' | 'lockpicks' | 'rest_heal' | 'magic_pouch';

export interface ShopOffer {
  offerId: string;
  kind: ShopOfferKind;
  itemId?: ConsumableItemId;
  lockpicksAmount?: number;
  price: number;
  sold: boolean;
  isGhostPhoenixGuarantee?: boolean;
}

export type ConsumableItemId =
  | 'health_potion'
  | 'mana_potion'
  | 'recovery_potion'
  | 'radar_scroll'
  | 'power_elixir'
  | 'clarity_elixir'
  | 'cleanse_elixir'
  | 'dispel_scroll'
  | 'banish_scroll'
  | 'venom_vial'
  | 'shield_scroll'
  | 'phoenix_feather'
  | 'kings_gem'
  | RunicEquipmentItemId
  | PermanentScrollItemId;

export type ItemId = PassiveItemId | ConsumableItemId;

export type ItemKind = 'passive' | 'consumable';

export type ItemRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary' | 'secret';

export type ItemEffect =
  | { type: 'add_shield'; amount: number }
  | { type: 'add_inventory_slot'; amount: number }
  | { type: 'heal_hp'; amount: number }
  | { type: 'restore_mana'; amount: number }
  | { type: 'recover_hp_mana'; hpAmount: number; manaAmount: number }
  | { type: 'radar_scan'; radius: number }
  | { type: 'temp_power_floor'; amount: number }
  | { type: 'temp_perception_floor'; amount: number }
  | { type: 'cleanse_self' }
  | { type: 'dispel_scroll'; radius: number }
  | { type: 'banish_monster'; radius: number }
  | { type: 'venom_weaken'; radius: number; powerReduction: number }
  | { type: 'phoenix_revive'; reviveHp: number; reviveMana: number }
  | { type: 'permanent_stat'; stat: LevelUpChoice; amount: number }
  | { type: 'kings_gem_choice'; amount: number }
  | { type: 'upgrade_equipment'; slot: EquipmentSlotId };

export interface ItemDefinition {
  id: ItemId;
  name: string;
  kind: ItemKind;
  rarity: ItemRarity;
  description: string;
  shortTag: string;
  effect: ItemEffect;
}

export type PowerupPayload =
  | { kind: 'lockpicks'; amount: number }
  | { kind: 'gold'; amount: number }
  | { kind: 'passive'; itemId: PassiveItemId }
  | { kind: 'consumable'; itemId: ConsumableItemId };

export interface Tile {
  id: string;
  row: number;
  col: number;
  category: TileCategory;
  dangerSubtype?: DangerSubtype;
  /** Trap variant on DANGER/TRAP tiles: NORMAL (1 HP), DEADLY (2 HP), DRAIN (1 HP + -1 MP), CURSED (1 HP + Curse). */
  trapVariant?: TrapVariant;
  monster?: TileMonsterInstance;
  powerup?: PowerupPayload;
  /** Hito 9A: Rare Magic Well recovery tile (emits YELLOW radar signal while unused). */
  magicWell?: MagicWellState;
  /** Hito 9A/9A.1: Blue-channel floor mechanism (Seal Altar, Vision Obelisk, or Secret Switch). */
  specialFeature?: SpecialFeatureState;
  /** Hito 9A: True on EXIT tile while hiddenPortal modifier is active and unrevealed. */
  portalHidden?: boolean;
  /** Hito 9A/9A.1: Stored ONLY on closed VOID wall cells belonging to an unopened secret barrier/room (stripped by server sanitizer). */
  secretAnnex?: SecretAnnexCell;
  /** Parche 9A.1: Persistent cyan-gold highlight glow on newly unlocked secret passage tiles until entered/revealed. */
  justUnlocked?: boolean;
  /** Hito 10B: Formal room identifier (`'room-0'`, etc.) for interior room tiles; `null` for corridors; `undefined` for VOID. */
  roomId?: string | null;
  /** Hito 10B: True when a NORMAL trap was temporarily upgraded by a living TRAPMASTER in the same room. */
  trapmasterUpgraded?: boolean;
  /** Hito 10C: Remaining departures before a fragile ice tile breaks (3 -> 2 -> 1 -> 0). */
  iceDurability?: number;
  /** Hito 10C: True once a fragile ice tile has shattered and become impassable. */
  brokenIce?: boolean;
  /** Hito 10C: True when this tile reflects a neighboring tile's radar clue (CRYSTAL_MIRROR). */
  isMirrorTile?: boolean;
  /** v0.14.3: Strictly orthogonal direction ('N'|'S'|'E'|'W', Manhattan distance = 1) reflected by this mirror tile. */
  mirrorDir?: MirrorDirection;
  /** Hito 10C: Source coord whose true signal is copied onto this mirror tile (stripped by server sanitizer). */
  mirrorSource?: Coord;
  /** Hito 10C: Passive perception stealth threshold for revealing hidden Lava tiles. */
  lavaStealth?: number;
  /** Hito 11B: Reference to a 2x2 Mini-Boss or 3x3 Colossal Boss occupying this footprint tile. */
  multiTileRef?: MultiTileFootprintRef;
  /** Hito 6B: Player-dropped consumable item (separate entity that NEVER affects yellow radar counts). */
  droppedItem?: ConsumableItemId;
  visibility: TileVisibility;
  sealed: boolean;
  disarmed: boolean;
  destroyed: boolean;
  collected: boolean;
  radarScanned: boolean;
  runeVariant: number;
  crackVariant: number;
  signals: TileSignals;
}

export type RoomRole = 'START' | 'NORMAL' | 'TREASURE' | 'SECRET' | 'MINIBOSS' | 'BOSS';

export interface RoomBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface RoomRect {
  id: number;
  /** Hito 10B: Formal string room ID matching `tile.roomId`. */
  roomId: string;
  row: number;
  col: number;
  height: number;
  width: number;
  center: Coord;
  /** Hito 10B: Normalized top-left bounds `{ x: col, y: row, width, height }`. */
  bounds: RoomBounds;
  /** Hito 10B: Structural role assigned during dungeon generation. */
  role: RoomRole;
  /** Hito 10B: Room IDs directly connected via corridor graph edges. */
  connectedRoomIds: string[];
  /** Hito 10B: Corridor access coordinates (`roomId === null`) orthogonally bordering this room. */
  entrances: Coord[];
  /** Hito 10C: Active environmental biome effect(s) assigned to this room. */
  biomeEffect?: BiomeRoomEffect | null;
  biomeEffects?: BiomeRoomEffect[];
  /** Hito 10C: True while this room's environmental biome effect(s) are still active. */
  effectActive?: boolean;
}

export type Room = RoomRect;

export type LevelUpChoice = 'power' | 'perception' | 'vitality' | 'mana';

export type CampfireSupplyId =
  | 'heal_2_hp'
  | 'add_2_lockpicks'
  | 'give_shield_scroll'
  | 'give_health_potion'
  | 'give_mana_potion'
  | 'give_radar_scroll'
  | 'give_power_elixir'
  | 'give_clarity_elixir'
  | 'give_cleanse_elixir'
  | 'give_venom_vial'
  | 'give_phoenix_feather';

export interface CampfireSupplyOption {
  id: CampfireSupplyId;
  name: string;
  shortTag: string;
  description: string;
}

export type LogCategory = 'combat' | 'perception' | 'trap' | 'loot';

export interface RunLogEntry {
  id: number;
  floor: number;
  turn: number;
  step: number;
  category: LogCategory;
  message: string;
}

export interface RunStats {
  monstersDefeated: number;
  trapsDisarmed: number;
  deathCause: string | null;
}

export interface HeroState {
  /** Entity identifier prepared for future Hito 6 cooperative party targeting. */
  id: string;
  name: string;
  job: JobId;
  position: Coord;
  facing: HeroFacing;
  hp: number;
  maxHp: number;
  shield: number;
  mana: number;
  maxMana: number;
  power: number;
  /** Temporary floor-scoped POWER bonus from Cleric Lv 10 Power Infusion. Resets on floor change. */
  tempPowerBonus: number;
  powerInfusionActive: boolean;
  /** Temporary floor-scoped POWER bonus from Elixir de Fuerza (coexists with Power Infusion). */
  itemTempPowerBonus: number;
  powerElixirActive: boolean;
  perception: number;
  /** Temporary floor-scoped PERCEPTION bonus from Elixir de Claridad. Resets on floor change. */
  itemTempPerceptionBonus: number;
  clarityElixirActive: boolean;
  lockpicks: number;
  level: number;
  xp: number;
  xpToNextLevel: number;
  pendingLevelUps: number;
  /** Ordered queue of exact levels reached (e.g. [3, 4]) so each Level-Up modal announces its own power unlock. */
  pendingLevelUpLevels: number[];
  inventorySlots: number;
  inventory: ConsumableItemId[];
  /** Hito 6.1: Consumable rewards picked when inventory was full; auto-dropped on next floor spawn. */
  pendingFloorDrops: ConsumableItemId[];
  steps: number;
  /** Hito 6B: True when defeated (0 HP) and spectating/roaming in Ghost Mode. */
  isGhost: boolean;
  /** True while afflicted by Curse (-CURSE_POWER_PENALTY effective POWER until floor clear, Magic Well, or Mage DISPEL). */
  isCursed: boolean;
  /** True while afflicted by Blinded (-BLIND_PERCEPTION_PENALTY effective PERCEPTION, min 0, until floor clear, Magic Well, or Dispel/Cleanse). */
  isBlinded: boolean;
  /** Rogue Lv 7: Cloak of Shadows remains active until manually canceled or reaching a safe tile after its last charge. */
  shadowCloakActive: boolean;
  shadowCloakCharges: number;
  /** Hito 6B MP: True while living hero is standing on or adjacent to the EXIT portal ready to descend. */
  atExitPortal: boolean;
  /** Hito 10A: Personal gold currency earned from combat, traps, treasures, and floor clears. */
  gold: number;
  /** Hito 10A: Equipped Runic Gear raising permanent stat caps (+1 per tier, max Tier III). */
  equipment: HeroEquipmentState;
  /** Hito 10A: Personal between-floor Merchant Shop stock (rolled per player on floor clear). */
  shopInventory: ShopOffer[];
  /** Hito 10A: True once the player clicked Ready to descend from the Shop. */
  shopReady: boolean;
  /** Hito 10A MP: True when a Ghost bought a guaranteed Phoenix Feather in the Shop to auto-revive next floor. */
  pendingPhoenixShopRevive?: boolean;
  /** Hito 6B MP: Individual between-floor Campfire choices and pick state. */
  campfireChoices: CampfireSupplyOption[];
  campfirePicked: boolean;
}

export type GameStatus =
  | 'starting_supply'
  | 'playing'
  | 'floor_cleared'
  | 'expedition_victory'
  | 'lost';

export interface DungeonConfig {
  floor: number;
  gridSize: number;
  roomCount: number;
  dangerDensity: number;
  monsterRatio: number;
  powerupCount: number;
  heroName?: string;
  job?: JobId;
  seed?: number;
  /** Number of players in the run (1 for SP, 1..4 for MP) driving dungeon & XP scaling. */
  playerCount?: number;
  /** When true on Floor 1, starts in 'starting_supply' modal (1 of 3 non-heal rewards). */
  withStartingSupply?: boolean;
  /** Hito 9A: Optional biome/expedition modifiers for complex floor generation. */
  floorConfig?: FloorConfig;
  /** When true (all living heroes already at MAX_INVENTORY_SLOTS = 8), excludes Magic Pouch from yellow floor loot. */
  excludeMagicPouch?: boolean;
  /** Hito 10A: Equipment slots already at Tier III across all living heroes (filtered from yellow floor loot). */
  maxedEquipmentSlots?: EquipmentSlotId[];
  /** Selected expedition duration ('SHORT' = 5, 'MEDIUM' = 10, 'LONG' = 15). Defaults to 'MEDIUM'. */
  expeditionLength?: ExpeditionLength;
  /** True once the player(s) beat the final milestone floor and chose to continue in Endless Mode. */
  infiniteMode?: boolean;
}

export interface ResolvedDungeonConfig extends Omit<DungeonConfig, 'heroName' | 'job'> {
  heroName: string;
  job: JobId;
  seed: number;
  playerCount: number;
  expeditionLength: ExpeditionLength;
  infiniteMode: boolean;
  floorConfig?: FloorConfig;
}

export type MoveBlockReason =
  | 'out_of_bounds'
  | 'void'
  | 'broken_ice'
  | 'sealed'
  | 'not_adjacent'
  | 'level_up_pending'
  | 'game_over';

export type DisarmBlockReason =
  | 'out_of_bounds'
  | 'void'
  | 'cannot_disarm_lava'
  | 'not_adjacent'
  | 'not_hidden'
  | 'no_lockpicks'
  | 'level_up_pending'
  | 'game_over';

export type AbilityBlockReason =
  | 'locked'
  | 'passive'
  | 'no_mana'
  | 'wrong_job'
  | 'invalid_target'
  | 'boss_immune'
  | 'max_shield'
  | 'full_hp'
  | 'already_active'
  | 'no_targets_in_area'
  | 'blocked_destination'
  | 'level_up_pending'
  | 'game_over';

export type GameEvent =
  | { type: 'floor_started'; floor: number; start: Coord; revealedCoords: Coord[] }
  | { type: 'hero_moved'; from: Coord; to: Coord; revealedCoords: Coord[] }
  | {
      type: 'monster_detected';
      heroId?: string;
      at: Coord;
      level: 'shadow' | 'full';
      source?: 'passive';
      monsterName?: string;
      power?: number;
    }
  | {
      type: 'combat_victory';
      heroId?: string;
      from: Coord;
      at: Coord;
      monsterName: string;
      visualId: MonsterVisualId;
      tier: MonsterTier;
      xpGained: number;
      goldGained?: number;
      manaDrained?: number;
      cursedApplied?: boolean;
      blindedApplied?: boolean;
      shieldAbsorbed?: number;
      shieldBlockedCurse?: boolean;
      shieldBlockedBlind?: boolean;
      shieldBlockedDrain?: boolean;
    }
  | {
      type: 'combat_bounce';
      heroId?: string;
      from: Coord;
      at: Coord;
      monsterName: string;
      visualId: MonsterVisualId;
      previousMonsterPower: number;
      newMonsterPower: number;
      powerLost: number;
      armorBroken: boolean;
      manaDrained: number;
      damageTaken: number;
      shieldAbsorbed: number;
      hpLost: number;
      blindedApplied?: boolean;
      shieldBlockedDrain?: boolean;
      shieldBlockedCurse?: boolean;
      shieldBlockedBlind?: boolean;
    }
  | {
      type: 'trap_triggered';
      heroId?: string;
      at: Coord;
      trapVariant?: TrapVariant;
      damageTaken: number;
      shieldAbsorbed: number;
      hpLost: number;
      manaDrained?: number;
      cursedApplied?: boolean;
      blindedApplied?: boolean;
      shieldBlockedDrain?: boolean;
      shieldBlockedCurse?: boolean;
      shieldBlockedBlind?: boolean;
    }
  | {
      type: 'trap_disarmed';
      heroId?: string;
      at: Coord;
      xpGained: number;
      goldGained?: number;
      remainingLockpicks: number;
      viaShadowHands?: boolean;
    }
  | {
      type: 'disarm_hit_monster';
      heroId?: string;
      at: Coord;
      monsterName: string;
      power: number;
      remainingLockpicks: number;
      viaShadowHands?: boolean;
    }
  | {
      type: 'lockpick_broken';
      heroId?: string;
      at: Coord;
      remainingLockpicks: number;
      revealedCoords: Coord[];
      viaShadowHands?: boolean;
    }
  | { type: 'disarm_blocked'; heroId?: string; at: Coord; reason: DisarmBlockReason }
  | {
      type: 'rune_seal_cast';
      heroId?: string;
      at: Coord;
      mode: 'inspect_hidden' | 'inspect_shadow';
      manaSpent: number;
      outcome: 'safe_revealed' | 'trap_revealed' | 'shadow' | 'full';
      revealedCategory?: 'EMPTY' | 'POWERUP' | 'EXIT' | 'MAGIC_WELL' | 'SPECIAL';
      revealedCoords?: Coord[];
      monsterName?: string;
      power?: number;
    }
  | { type: 'rune_seal_blocked'; heroId?: string; at: Coord; reason: 'out_of_range' }
  | { type: 'seal_removed'; heroId?: string; at: Coord }
  | { type: 'mana_insufficient'; heroId?: string; at: Coord; required: number; current: number }
  | { type: 'lockpicks_collected'; heroId?: string; at: Coord; amount: number; totalLockpicks: number; goldGained?: number }
  | { type: 'gold_collected'; heroId?: string; at: Coord; amount: number; totalGold: number }
  | {
      type: 'passive_collected';
      heroId?: string;
      at: Coord;
      itemId: PassiveItemId;
      itemName: string;
      shortTag: string;
      goldGained?: number;
    }
  | {
      type: 'magic_pouch_left_for_party';
      heroId?: string;
      at: Coord;
    }
  | {
      type: 'magic_pouch_converted';
      heroId?: string;
      at: Coord;
      lockpicksGained: number;
      manaGained: number;
    }
  | {
      type: 'consumable_collected';
      heroId?: string;
      at: Coord;
      itemId: ConsumableItemId;
      itemName: string;
      goldGained?: number;
    }
  | {
      type: 'cleric_luck_triggered';
      heroId?: string;
      heroName?: string;
      at: Coord;
      bonusDetail: string;
    }
  | { type: 'inventory_full'; heroId?: string; at: Coord; itemName: string }
  | {
      type: 'consumable_used';
      heroId?: string;
      at: Coord;
      itemId: ConsumableItemId;
      itemName: string;
      detail: string;
      cleanseTarget?: 'hero' | 'monster' | 'trap';
      targetHeroId?: string;
      targetHeroName?: string;
      /** Present when `itemId === 'venom_vial'` permanently lowers a monster's POWER. */
      venomPowerLost?: number;
      venomNewPower?: number;
      venomMonsterName?: string;
      improvisedPoison?: boolean;
      /** Present when `itemId === 'dispel_scroll'` strips 1 random trait from a monster. */
      dispelledTrait?: MonsterTrait;
      /** Present when `DISPEL` weakens room auras or reverts TRAPMASTER traps. */
      roomAuraWeakened?: boolean;
      revertedTraps?: number;
      /** Present when `itemId === 'banish_scroll'` expels a monster (0 XP). */
      expelledVisualId?: MonsterVisualId;
      banishedMonsterName?: string;
    }
  | {
      type: 'equipment_upgraded';
      heroId?: string;
      at: Coord;
      slot: EquipmentSlotId;
      itemId: ConsumableItemId;
      itemName: string;
      newTier: EquipmentTier;
    }
  | {
      type: 'shop_bought';
      heroId?: string;
      offerId: string;
      label: string;
      price: number;
      remainingGold: number;
      ghostPhoenixQueued?: boolean;
    }
  | {
      type: 'shop_sold';
      heroId?: string;
      itemId: ConsumableItemId;
      itemName: string;
      goldEarned: number;
      totalGold: number;
    }
  | {
      type: 'shop_blocked';
      heroId?: string;
      reason:
        | 'insufficient_gold'
        | 'inventory_full'
        | 'already_sold'
        | 'equipment_max_tier'
        | 'max_inventory_slots'
        | 'shop_ready_locked'
        | 'not_in_shop';
    }
  | {
      type: 'consumable_blocked';
      heroId?: string;
      at: Coord;
      reason:
        | 'empty_slot'
        | 'full_hp'
        | 'full_mana'
        | 'full_hp_and_mana'
        | 'max_shield'
        | 'already_active'
        | 'no_fallen_allies'
        | 'no_cleanse_targets'
        | 'no_status_ailments'
        | 'no_venom_targets'
        | 'no_dispel_targets'
        | 'no_banish_targets'
        | 'boss_immune'
        | 'equipment_max_tier'
        | 'missing_stat_choice'
        | 'stat_cap_reached'
        | 'invalid_target'
        | 'level_up_pending'
        | 'game_over';
      itemName?: string;
      stat?: LevelUpChoice;
      capLevel?: number;
    }
  | {
      type: 'item_dropped';
      heroId?: string;
      at: Coord;
      itemId: ConsumableItemId;
      itemName: string;
      heroName?: string;
    }
  | { type: 'pending_drop_spawned'; at: Coord; heroName: string; itemId: ConsumableItemId; itemName: string }
  | { type: 'player_removed_from_match'; heroId: string; heroName: string; reason: 'timeout' | 'left' }
  | { type: 'hero_entered_portal'; at: Coord; heroId: string; heroName: string; inPortalCount: number; livingCount: number }
  | {
      type: 'item_drop_blocked';
      heroId?: string;
      at: Coord;
      reason: 'empty_slot' | 'tile_occupied' | 'invalid_tile' | 'ghost_mode' | 'game_over';
    }
  | {
      type: 'phoenix_auto_revive';
      at: Coord;
      heroId: string;
      heroName: string;
      hp: number;
      mana: number;
    }
  | {
      type: 'phoenix_ally_revived';
      at: Coord;
      casterName: string;
      targetHeroId: string;
      targetHeroName: string;
      hp: number;
      mana: number;
    }
  | { type: 'player_became_ghost'; at: Coord; heroId: string; heroName: string; cause: string }
  | { type: 'level_up_ready'; newLevel: number; pendingCount: number; manaRefilled: boolean }
  | {
      type: 'level_up_chosen';
      heroId?: string;
      choice: LevelUpChoice;
      hpRecovered: number;
      manaRecovered: number;
      isGhost: boolean;
    }
  | { type: 'ability_unlocked'; heroId?: string; abilityId: AbilityId; abilityName: string; unlockLevel: number }
  | {
      type: 'ability_used';
      heroId?: string;
      abilityId: AbilityId;
      abilityName: string;
      at: Coord;
      detail: string;
      expelledVisualId?: MonsterVisualId;
      dispelTarget?: 'monster' | 'hero' | 'trap';
      dispelledTrait?: MonsterTrait;
      roomAuraWeakened?: boolean;
      revertedTraps?: number;
      targetHeroId?: string;
      targetHeroName?: string;
    }
  | {
      type: 'ability_blocked';
      heroId?: string;
      abilityId: AbilityId;
      at: Coord;
      reason: AbilityBlockReason;
      detail: string;
    }
  | { type: 'starting_supply_chosen'; supplyId: CampfireSupplyId; supplyName: string; detail: string }
  | { type: 'campfire_supply_chosen'; supplyId: CampfireSupplyId; supplyName: string; detail: string }
  | { type: 'hero_arrived_exit'; at: Coord; heroId: string }
  | { type: 'portal_sealed_blocked'; at: Coord; heroId: string; sealsBroken: number; sealsTotal: number }
  | {
      type: 'portal_seal_broken';
      at: Coord;
      heroId: string;
      heroName: string;
      source: 'altar' | 'guardian';
      sourceName: string;
      sealsBroken: number;
      sealsTotal: number;
      portalUnlocked: boolean;
    }
  | {
      type: 'portal_revealed';
      at: Coord;
      exitAt: Coord;
      heroId: string;
      heroName: string;
      obeliskName: string;
    }
  | {
      type: 'secret_passage_opened';
      at: Coord;
      doorAt: Coord;
      doorCoords: Coord[];
      heroId: string;
      heroName: string;
      isFullRoom: boolean;
      revealedCoords: Coord[];
    }
  | {
      type: 'magic_well_arrived';
      at: Coord;
      heroId: string;
      hp: number;
      mana: number;
    }
  | {
      type: 'magic_well_drunk';
      at: Coord;
      heroId: string;
      heroName: string;
      hpRestored: number;
      manaRestored: number;
      wellHp: number;
      wellMana: number;
      curseCleansed?: boolean;
      blindCleansed?: boolean;
    }
  | {
      type: 'biome_altar_activated';
      at: Coord;
      heroId: string;
      heroName: string;
      targetRoomId: string;
      effect: BiomeRoomEffect;
      altarName: string;
    }
  | {
      type: 'ice_cracked';
      at: Coord;
      heroId?: string;
      remainingUses: number;
      broken: boolean;
    }
  | {
      type: 'lava_triggered';
      heroId?: string;
      at: Coord;
      damageTaken: number;
      shieldAbsorbed: number;
      hpLost: number;
    }
  | {
      type: 'lava_detected';
      heroId?: string;
      at: Coord;
      source: 'passive' | 'rune';
    }
  | {
      type: 'ritual_altar_destroyed';
      at: Coord;
      heroId: string;
      heroName: string;
      altarKind: RitualAltarKind;
      altarName: string;
      isMinor: boolean;
      altarsRemaining: number;
      altarsTotal: number;
      bossWeakenedDetail: string;
    }
  | {
      type: 'boss_defeated';
      at: Coord;
      heroId: string;
      heroName: string;
      bossName: string;
      bossDefinitionId: string;
      portalUnlocked: boolean;
    }
  | {
      type: 'multitile_silhouette_revealed';
      bossId: string;
      bossName: string;
      kind: MultiTileKind;
      size: MultiTileSize;
      roomId: string;
    }
  | {
      type: 'multitile_core_invulnerable';
      heroId?: string;
      at: Coord;
      bossName: string;
      remainingFlanks: number;
      remainingAltars: number;
    }
  | {
      type: 'flank_defeated';
      heroId?: string;
      at: Coord;
      bossId: string;
      bossName: string;
      flankId: string;
      flankLabelEs: string;
      flankLabelEn: string;
      remainingFlanks: number;
      coreNowVulnerable: boolean;
    }
  | {
      type: 'miniboss_defeated';
      heroId?: string;
      at: Coord;
      bossId: string;
      bossName: string;
      xpBonus: number;
      goldBonus: number;
      droppedItemId?: ConsumableItemId;
      droppedItemName?: string;
    }
  | {
      type: 'boss_phase2_triggered';
      bossId: string;
      bossName: string;
      visualId: MonsterVisualId;
      roomId: string;
      pushedPlayers: Array<{ heroId: string; to: Coord }>;
      hazardsSpawned: number;
      biomeId: BiomeId;
    }
  | {
      type: 'passive_objective_proc';
      heroId: string;
      heroName: string;
      job: JobId;
      at: Coord;
      detail: string;
    }
  | {
      type: 'expedition_completed';
      floor: number;
      expeditionLength: ExpeditionLength;
      xpGained: number;
    }
  | { type: 'move_blocked'; heroId?: string; at: Coord; reason: MoveBlockReason }
  | {
      type: 'floor_completed';
      floor: number;
      at: Coord;
      xpGained: number;
      goldGained?: number;
      warriorVigorHealed: number;
      mageSiphonMana: number;
    }
  | { type: 'game_lost'; deathCause: string };

export interface GameState {
  config: ResolvedDungeonConfig;
  floor: number;
  expeditionLength: ExpeditionLength;
  infiniteMode: boolean;
  grid: Tile[][];
  rooms: RoomRect[];
  exitCoord: Coord;
  /** Hito 9A: Synchronized complex floor state (sealed/hidden portal, secret passage, biome). */
  floorMechanics: FloorMechanicsState;
  /** Hito 11B: Active 2x2 Mini-Bosses & 3x3 Colossal Bosses on this floor. */
  multiTileBosses?: MultiTileBossState[];
  hero: HeroState;
  /** Hito 6B: All party heroes (length 1 in SP, 1..4 in MP). `hero` mirrors the local/primary hero. */
  party: HeroState[];
  /** Number of players in the run (1..4) for cooperative XP scaling. */
  playerCount: number;
  status: GameStatus;
  campfireChoices: CampfireSupplyOption[];
  /** Hito 10A: Local hero's current Merchant Shop stock during `floor_cleared`. */
  shopOffers: ShopOffer[];
  lastFloorClearXp: number;
  lastFloorClearGold: number;
  runStats: RunStats;
  turn: number;
  events: GameEvent[];
  logs: RunLogEntry[];
  nextLogId: number;
  /** Hito 8D MP: Last client `moveSeq` processed by the authoritative server for this player. */
  lastProcessedMoveSeq?: number;
  /** Delta Sync MP: Monotonic per-room state version stamped by server for ordered delta application. */
  stateVersion?: number;
}
