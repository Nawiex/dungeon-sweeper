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

export type BiomeId = 'standard' | 'haunted_castle' | 'swamp' | 'fairy_forest';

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
}

export interface FloorConfig {
  biomeId?: BiomeId;
  expeditionId?: string;
  expeditionLength?: ExpeditionLength;
  totalFloors?: number;
  modifiers?: FloorModifiers;
}

export interface FloorMechanicsState {
  biomeId: BiomeId;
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

export type DangerSubtype = 'TRAP' | 'MONSTER';

export type TrapVariant = 'NORMAL' | 'DEADLY' | 'DRAIN' | 'CURSED' | 'BLINDING';

export type MonsterTier = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type MonsterRevealLevel = 'hidden' | 'shadow' | 'full';

export type MonsterTrait = 'BRUTAL' | 'ARMORED' | 'MANA_DRAIN' | 'CURSED' | 'BLINDING';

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
  | 'boss_ritual_lord'
  | 'boss_shadow_stalker'
  | 'boss_abyss_sovereign';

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
}

export type PassiveItemId = 'arcane_shield' | 'magic_pouch';

export type PermanentScrollItemId =
  | 'scroll_power'
  | 'scroll_perception'
  | 'scroll_vitality'
  | 'scroll_mana';

export type ConsumableItemId =
  | 'health_potion'
  | 'mana_potion'
  | 'radar_scroll'
  | 'power_elixir'
  | 'clarity_elixir'
  | 'cleanse_elixir'
  | 'venom_vial'
  | 'arcane_blessing_scroll'
  | 'phoenix_scroll'
  | PermanentScrollItemId;

export type ItemId = PassiveItemId | ConsumableItemId;

export type ItemKind = 'passive' | 'consumable';

export type ItemRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'secret';

export type ItemEffect =
  | { type: 'add_shield'; amount: number }
  | { type: 'add_inventory_slot'; amount: number }
  | { type: 'heal_hp'; amount: number }
  | { type: 'restore_mana'; amount: number }
  | { type: 'radar_scan'; radius: number }
  | { type: 'temp_power_floor'; amount: number }
  | { type: 'temp_perception_floor'; amount: number }
  | { type: 'cleanse_self' }
  | { type: 'venom_weaken'; radius: number; powerReduction: number }
  | { type: 'phoenix_revive'; reviveHp: number; reviveMana: number }
  | { type: 'permanent_stat'; stat: LevelUpChoice; amount: number };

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

export interface RoomRect {
  id: number;
  row: number;
  col: number;
  height: number;
  width: number;
  center: Coord;
}

export type LevelUpChoice = 'power' | 'perception' | 'vitality' | 'mana';

export type CampfireSupplyId =
  | 'heal_2_hp'
  | 'add_2_lockpicks'
  | 'give_arcane_blessing_scroll'
  | 'give_health_potion'
  | 'give_mana_potion'
  | 'give_radar_scroll'
  | 'give_power_elixir'
  | 'give_clarity_elixir'
  | 'give_cleanse_elixir'
  | 'give_venom_vial'
  | 'give_phoenix_scroll';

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
  | 'sealed'
  | 'not_adjacent'
  | 'level_up_pending'
  | 'game_over';

export type DisarmBlockReason =
  | 'out_of_bounds'
  | 'void'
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
  | { type: 'lockpicks_collected'; heroId?: string; at: Coord; amount: number; totalLockpicks: number }
  | {
      type: 'passive_collected';
      heroId?: string;
      at: Coord;
      itemId: PassiveItemId;
      itemName: string;
      shortTag: string;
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
    }
  | {
      type: 'consumable_blocked';
      heroId?: string;
      at: Coord;
      reason:
        | 'empty_slot'
        | 'full_hp'
        | 'full_mana'
        | 'max_shield'
        | 'already_active'
        | 'no_fallen_allies'
        | 'no_cleanse_targets'
        | 'no_status_ailments'
        | 'no_venom_targets'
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
  hero: HeroState;
  /** Hito 6B: All party heroes (length 1 in SP, 1..4 in MP). `hero` mirrors the local/primary hero. */
  party: HeroState[];
  /** Number of players in the run (1..4) for cooperative XP scaling. */
  playerCount: number;
  status: GameStatus;
  campfireChoices: CampfireSupplyOption[];
  lastFloorClearXp: number;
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
