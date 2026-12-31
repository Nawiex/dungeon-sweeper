import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { TRANSLATIONS } from '../i18n/translations';
import {
  ALL_BIOME_IDS,
  ASSET_BUILD_ID,
  ASSET_VERSION,
  AUDIO_MANIFEST,
  BOSS_BALANCE,
  BOSS_CATALOG,
  HERO_PORTRAIT_MANIFEST,
  HERO_SPRITE_MANIFEST,
  MINIBOSS_CATALOG,
  MONSTER_SPRITE_MANIFEST,
  MULTITILE_BALANCE,
  getAudioPath,
  getHeroPortraitPath,
  getHeroSpritePath,
  getMonsterSpritePath,
  getMultiTilePerimeterCoords,
  getRemainingFlanksCount,
  isMultiTileCoreVulnerable,
  CAMPFIRE_SUPPLY_POOL,
  CONSUMABLE_ITEM_IDS,
  DUNGEON_BALANCE,
  EXPEDITION_LENGTH_CONFIG,
  GOLD_BALANCE,
  INVENTORY_BALANCE,
  ITEM_LOOT_WEIGHTS,
  JOB_BALANCE,
  LEVEL_UP_HP_RECOVER,
  LEVEL_UP_MANA_RECOVER,
  MAX_INVENTORY_SLOTS,
  MONSTERS_BY_TIER,
  MONSTER_CATALOG,
  MP_XP_MULTIPLIER,
  MULTIPLAYER_SCALING,
  PASSIVE_ITEM_IDS,
  PHOENIX_BALANCE,
  PROGRESSION_BALANCE,
  ROOM_BALANCE,
  SHOP_BALANCE,
  STARTING_LOCKPICKS,
  STARTING_SUPPLY_POOL,
  SUPPLY_RARITY_WEIGHTS,
  TUTORIAL_FLOOR_COORDS,
  activateJobAbility,
  advanceToNextFloor,
  buyShopOffer,
  castRuneSeal,
  chooseCampfireSupply,
  chooseLevelUpUpgrade,
  chooseStartingSupply,
  computeArticulationPointKeys,
  computeBfsDistances,
  computeFloorAverageStealth,
  computeRadarSignals,
  computeScaledDungeonParams,
  confirmExitPortal,
  continueEndlessMode,
  coopActivateAbility,
  coopBuyShopOffer,
  coopCastRuneSeal,
  coopChooseCampfireSupply,
  coopChooseLevelUp,
  coopConfirmExitPortal,
  coopContinueEndlessMode,
  coopDisableDevice,
  coopDrinkMagicWell,
  coopDropInventorySlot,
  coopFinishShop,
  coopMovePlayer,
  finishShopAndDescend,
  getItemSellPrice,
  getEffectiveMonsterPower,
  getEffectiveMonsterStealth,
  getAffectedRoomCountRange,
  getBiomeTierRangeForFloor,
  getHeroManaCostSurcharge,
  getMonsterKillGold,
  getTier1DensityCompensation,
  recalculateRoomAffixAuras,
  rollShopOffers,
  sellInventoryItemInShop,
  coopRemovePlayer,
  coopUseInventorySlot,
  coordKey,
  createCoopFloor,
  createFloor,
  createMonsterInstance,
  createSeededRNG,
  createTutorialFloor,
  disableDevice,
  drinkMagicWell,
  dropInventorySlot,
  enforceTutorialFloorSafeguards,
  executeClericHeal,
  executePowerInfusion,
  getDisarmableTileIds,
  getDispelTargets,
  getEffectivePerception,
  getEffectivePower,
  getFloorClearXp,
  getItemDefinition,
  getJobDefinition,
  getMonsterKillXp,
  getNextStatCapRaiseLevel,
  getPermanentStatCap,
  getRuneSealRange,
  getRuneSealTargets,
  getTutorialFloorStep,
  getUsedInventorySlots,
  getVenomVialTargets,
  getWarriorStunTargets,
  getXpForNextLevel,
  grantXp,
  hasSafeCriticalPath,
  isCoordInsideAnyRoom,
  isNarrowCorridorTile,
  isPermanentStatAtCap,
  isTopTierMonsterForFloor,
  isTutorialHazardBlockedMove,
  moveHeroByDelta,
  projectGameStateForPlayer,
  rollClericBlessingOfLuck,
  sanitizeInventory,
  useInventorySlot,
  validateFloorSolvability,
} from './index';
import type { GameState, Tile } from './types';

describe('Dungeon Sweeper Engine — Hito 4.1 (3x3 Reach, T4-T5, Clairvoyance & Cleric)', () => {
  it('enforces rebalanced XP curve (quadratic to Lv 6, +25 linear tail from Lv 7+), Tier*3 monster XP (T1-T7), +2 HP Health Potion, and 4 Jobs', () => {
    expect(getXpForNextLevel(1)).toBe(12);
    expect(getXpForNextLevel(2)).toBe(27);
    expect(getXpForNextLevel(3)).toBe(48);
    expect(getXpForNextLevel(4)).toBe(75);
    expect(getXpForNextLevel(5)).toBe(108);
    expect(getXpForNextLevel(6)).toBe(147);
    expect(getXpForNextLevel(7)).toBe(172);
    expect(getXpForNextLevel(8)).toBe(197);
    expect(getXpForNextLevel(9)).toBe(222);
    expect(getXpForNextLevel(10)).toBe(247);
    expect(PROGRESSION_BALANCE.TRAP_DISARM_BASE_XP).toBe(2);
    expect(PROGRESSION_BALANCE.FLOOR_CLEAR_XP_MULTIPLIER).toBe(2);
    expect(getFloorClearXp(1)).toBe(2);
    expect(getFloorClearXp(2)).toBe(4);
    expect(getFloorClearXp(5)).toBe(10);

    // Tier 1..7 monster XP = tier * 3, and all base species start traitless
    for (const tier of [1, 2, 3, 4, 5, 6, 7] as const) {
      expect(MONSTERS_BY_TIER[tier].length).toBeGreaterThanOrEqual(tier === 7 ? 1 : 2);
      for (const m of MONSTERS_BY_TIER[tier]) {
        expect(m.xpReward).toBe(tier * 3);
        expect(m.abilities).toEqual([]);
      }
    }

    const warrior = createFloor({ floor: 1, seed: 10, job: 'WARRIOR' });
    const rogue = createFloor({ floor: 1, seed: 10, job: 'ROGUE' });
    const mage = createFloor({ floor: 1, seed: 10, job: 'MAGE' });
    const cleric = createFloor({ floor: 1, seed: 10, job: 'CLERIC' });

    expect(warrior.hero.power).toBe(2);
    expect(rogue.hero.perception).toBe(2);
    expect(mage.hero.maxMana).toBe(4);
    expect(mage.hero.mana).toBe(4);
    expect(cleric.hero.maxHp).toBe(4);
    expect(cleric.hero.hp).toBe(4);

    // Health Potion heals +2 HP
    let injured = {
      ...cleric,
      hero: {
        ...cleric.hero,
        hp: 1,
        inventory: ['health_potion'] as typeof cleric.hero.inventory,
      },
    };
    injured = useInventorySlot(injured, 0);
    expect(injured.hero.hp).toBe(3);
  });

  it('enforces 3x3 diagonal reach for Disable Device & Sello Rúnico, and always consumes 1 lockpick on trap disarm', () => {
    let state = createFloor({ floor: 1, seed: 77, job: 'WARRIOR' });
    const { row, col } = state.hero.position;
    const diagTrap = { row: row - 1, col: col + 1 }; // Diagonal inside 3x3
    const farTile = { row: row - 2, col: col + 2 }; // Outside 3x3

    state.grid[diagTrap.row][diagTrap.col].category = 'DANGER';
    state.grid[diagTrap.row][diagTrap.col].dangerSubtype = 'TRAP';
    state.grid[diagTrap.row][diagTrap.col].monster = undefined;
    state.grid[diagTrap.row][diagTrap.col].visibility = 'hidden';
    state.grid[diagTrap.row][diagTrap.col].disarmed = false;
    state.grid[diagTrap.row][diagTrap.col].destroyed = false;

    if (farTile.row >= 0 && farTile.col < state.grid[0].length) {
      state.grid[farTile.row][farTile.col].category = 'EMPTY';
      state.grid[farTile.row][farTile.col].visibility = 'hidden';

      // Sello Rúnico outside 3x3 is blocked without spending Mana
      const blockedSeal = castRuneSeal(state, farTile);
      expect(blockedSeal.hero.mana).toBe(3);
      expect(blockedSeal.events[0]).toMatchObject({
        type: 'rune_seal_blocked',
        reason: 'out_of_range',
      });
    }

    // Sello Rúnico on diagonal inside 3x3 succeeds, reveals trap & seals it
    state = castRuneSeal(state, diagTrap);
    expect(state.hero.mana).toBe(2);
    expect(state.grid[diagTrap.row][diagTrap.col].radarScanned).toBe(true);
    expect(state.grid[diagTrap.row][diagTrap.col].sealed).toBe(true);

    // Disable Device on diagonal trap inside 3x3 ALWAYS consumes 1 lockpick (5 -> 4) and grants 2 + floor(1) = 3 XP (0 Mana!)
    state = disableDevice(state, diagTrap);
    expect(state.grid[diagTrap.row][diagTrap.col].disarmed).toBe(true);
    expect(state.hero.lockpicks).toBe(4);
    expect(state.hero.xp).toBe(3);
    expect(state.hero.mana).toBe(2);
  });

  it('rebalances Warrior Golpe Demoledor to -1 PWR in 3x3 and keeps Rogue Manos de Sombra free in 3x3', () => {
    let warrior = createFloor({ floor: 1, seed: 42, job: 'WARRIOR' });
    warrior = { ...warrior, hero: { ...warrior.hero, level: 10, mana: 3 } };

    const { row, col } = warrior.hero.position;
    const diagMonster = { row: row + 1, col: col + 1 };
    const golem = MONSTER_CATALOG.find((m) => m.id === 'abyss_golem')!; // power 6
    warrior.grid[diagMonster.row][diagMonster.col].category = 'DANGER';
    warrior.grid[diagMonster.row][diagMonster.col].dangerSubtype = 'MONSTER';
    warrior.grid[diagMonster.row][diagMonster.col].monster = {
      ...createMonsterInstance(golem),
      revealLevel: 'full',
    };
    warrior.grid[diagMonster.row][diagMonster.col].visibility = 'revealed';

    // Golpe Demoledor hits diagonal monster in 3x3 for -1 PWR (6 -> 5)
    warrior = activateJobAbility(warrior, 'crushing_blow', diagMonster);
    expect(warrior.grid[diagMonster.row][diagMonster.col].monster?.power).toBe(5);
    expect(warrior.hero.mana).toBe(2);

    // Rogue Lv 3 Manos de Sombra disarms diagonal trap in 3x3 with 0 lockpicks consumed
    let rogue = createFloor({ floor: 3, seed: 99, job: 'ROGUE' });
    rogue = { ...rogue, hero: { ...rogue.hero, level: 7, lockpicks: 0, mana: 3 } };
    const diagTrap = { row: rogue.hero.position.row - 1, col: rogue.hero.position.col - 1 };
    rogue.grid[diagTrap.row][diagTrap.col].category = 'DANGER';
    rogue.grid[diagTrap.row][diagTrap.col].dangerSubtype = 'TRAP';
    rogue.grid[diagTrap.row][diagTrap.col].monster = undefined;
    rogue.grid[diagTrap.row][diagTrap.col].visibility = 'hidden';
    rogue.grid[diagTrap.row][diagTrap.col].disarmed = false;
    rogue.grid[diagTrap.row][diagTrap.col].destroyed = false;

    rogue = activateJobAbility(rogue, 'shadow_hands', diagTrap);
    expect(rogue.grid[diagTrap.row][diagTrap.col].disarmed).toBe(true);
    expect(rogue.hero.lockpicks).toBe(0);
    expect(rogue.hero.xp).toBe(5); // Disarming awards 2 base XP plus the floor bonus.
  });

  it('enforces Mage Rework: +1 MP start (4/4), Lv 3 Dispel (5x5), Lv 5 Arcane Rune (7x7) & Lv 7 Antimagic Shield', () => {
    const mageDef = getJobDefinition('MAGE');
    expect(mageDef.abilities.map((a) => `${a.unlockLevel}:${a.id}`)).toEqual([
      '3:mage_dispel',
      '5:mage_far_sight',
      '7:mage_antimagic_shield',
    ]);

    let state = createFloor({ floor: 1, seed: 314, job: 'MAGE' });
    expect(state.hero.maxMana).toBe(4);
    expect(state.hero.mana).toBe(4);
    expect(getRuneSealRange(state.hero)).toBe(1); // Lv 1 = standard 3x3

    // Exact unlock progression: Lv 3 -> Dispel, Lv 5 -> Far Sight, Lv 7 -> Teleport
    const lv2 = grantXp({ ...state.hero, hp: 1, mana: 0 }, 12); // Lv 1 -> 2
    expect(lv2.hero.level).toBe(2);
    expect(lv2.unlockedAbilities.map((a) => a.id)).toEqual([]);

    const lv3 = grantXp({ ...state.hero, hp: 1, mana: 0 }, 12 + 27); // Lv 1 -> 2 -> 3
    expect(lv3.hero.level).toBe(3);
    expect(lv3.hero.mana).toBe(0);
    expect(lv3.hero.pendingLevelUpLevels).toEqual([2, 3]);
    expect(lv3.unlockedAbilities.map((a) => a.id)).toEqual(['mage_dispel']);

    const lv5 = grantXp({ ...state.hero, hp: 1, mana: 0 }, 12 + 27 + 48 + 75); // Lv 1 -> 5
    expect(lv5.hero.level).toBe(5);
    expect(lv5.unlockedAbilities.map((a) => a.id)).toEqual([
      'mage_dispel',
      'mage_far_sight',
    ]);
    expect(getRuneSealRange(lv5.hero)).toBe(3); // Lv 5+ Far Sight = 7x7 Rune!

    const lv7 = grantXp(lv5.hero, 108 + 147); // Lv 5 -> 7
    expect(lv7.hero.level).toBe(7);
    expect(lv7.unlockedAbilities.map((a) => a.id)).toEqual(['mage_antimagic_shield']);

    // Verify multi-level queue shifts exact levels & applies +2 HP / +2 MP (+1 stat bonus on HP/MP) once per claimed level
    let multi = { ...state, hero: lv3.hero };
    expect(multi.hero.pendingLevelUpLevels[0]).toBe(2);
    multi = chooseLevelUpUpgrade(multi, 'power');
    expect(multi.hero.hp).toBe(3); // 1 + 2 = 3 (capped at maxHp 3)
    expect(multi.hero.mana).toBe(2); // 0 + 2 = 2
    expect(multi.hero.pendingLevelUpLevels[0]).toBe(3);
    multi = chooseLevelUpUpgrade(multi, 'mana');
    expect(multi.hero.maxMana).toBe(5); // 4 + 1 = 5
    expect(multi.hero.mana).toBe(5); // 2 + 2 base + 1 mana stat = 5 (capped at 5)
    expect(multi.hero.pendingLevelUpLevels).toEqual([]);

    // Far Sight (Lv 5+): Exploration Rune works up to distance 3 (7x7)!
    state = { ...state, hero: { ...multi.hero, level: 7, hp: 3, mana: 5, pendingLevelUps: 0 } };
    const { row, col } = state.hero.position;
    const remoteSafe = { row: row - 3, col: col + 2 }; // Distance 3 inside 7x7!
    if (remoteSafe.row >= 0 && remoteSafe.col < state.grid[0].length) {
      state.grid[remoteSafe.row][remoteSafe.col].category = 'EMPTY';
      state.grid[remoteSafe.row][remoteSafe.col].visibility = 'hidden';
      state.grid[remoteSafe.row][remoteSafe.col].sealed = false;

      const runeTargets = getRuneSealTargets(state);
      expect(runeTargets.has(coordKey(remoteSafe))).toBe(true);

      state = castRuneSeal(state, remoteSafe);
      expect(state.hero.mana).toBe(4);
      expect(state.grid[remoteSafe.row][remoteSafe.col].visibility).toBe('revealed');
    }

    // Antimagic Shield works cleanly at Lv 7 (grants binary shield=1 for 2 MP)
    const afterShield = activateJobAbility(state, 'mage_antimagic_shield');
    expect(afterShield.hero.shield).toBe(1);
    expect(afterShield.hero.mana).toBe(state.hero.mana - JOB_BALANCE.ULTIMATE_MANA_COST);
  });

  it('enforces Cleric Job: +1 HP start, Lv 3 Heal (+2 HP, party signature), Lv 7 Blessing of Luck (25%), Lv 10 Power Infusion (floor buff)', () => {
    let cleric = createFloor({ floor: 1, seed: 505, job: 'CLERIC', heroName: 'Aurelia' });
    expect(cleric.hero.maxHp).toBe(4);
    expect(cleric.hero.hp).toBe(4);

    cleric = {
      ...cleric,
      hero: { ...cleric.hero, level: 10, hp: 1, mana: 3 },
    };

    // 1. Lv 3 Heal (+2 HP to self via multiplayer-ready targetEntityId signature)
    const directHeal = executeClericHeal(cleric.hero, [cleric.hero], cleric.hero.id);
    expect(directHeal.ok).toBe(true);
    if (directHeal.ok) {
      expect(directHeal.party[0].hp).toBe(3);
      expect(directHeal.party[0].mana).toBe(2);
    }

    cleric = activateJobAbility(cleric, 'cleric_heal', cleric.hero.position);
    expect(cleric.hero.hp).toBe(3);
    expect(cleric.hero.mana).toBe(2);

    // 2. Lv 7 Blessing of Luck (25% chance verified over deterministic trials)
    let luckProcs = 0;
    const rng = createSeededRNG(12345);
    for (let i = 0; i < 40; i += 1) {
      const res = rollClericBlessingOfLuck(cleric.hero, rng);
      if (res.triggered) luckProcs += 1;
    }
    expect(luckProcs).toBeGreaterThan(2);
    expect(luckProcs).toBeLessThan(25);

    // 3. Lv 10 Power Infusion (2 Mana, +1 temporary POWER to party[], non-stackable, resets on next floor)
    expect(getJobDefinition('CLERIC').abilities[2].manaCost).toBe(JOB_BALANCE.ULTIMATE_MANA_COST);
    const partyInfuse = executePowerInfusion(cleric.hero, [cleric.hero]);
    expect(partyInfuse.ok).toBe(true);
    if (partyInfuse.ok) {
      expect(partyInfuse.party[0].mana).toBe(0); // 2 - 2 = 0
    }

    cleric = activateJobAbility(cleric, 'power_infusion');
    expect(cleric.hero.mana).toBe(0);
    expect(cleric.hero.tempPowerBonus).toBe(JOB_BALANCE.powerInfusionBonus);
    expect(cleric.hero.powerInfusionActive).toBe(true);
    expect(getEffectivePower(cleric.hero)).toBe(2); // Base 1 + Temp 1

    // Non-stackable on same floor (no Mana spent even when mana is restored)
    cleric = { ...cleric, hero: { ...cleric.hero, mana: 3 } };
    const manaAfterInfuse = cleric.hero.mana;
    cleric = activateJobAbility(cleric, 'power_infusion');
    expect(cleric.hero.mana).toBe(manaAfterInfuse);
    expect(cleric.events[0]).toMatchObject({
      type: 'ability_blocked',
      reason: 'already_active',
    });

    // Effective power (2) defeats a Power 2 Shadow Bat WITHOUT auto-advancing into batCoord!
    const clericOrigin = { ...cleric.hero.position };
    const batCoord = { row: cleric.hero.position.row, col: cleric.hero.position.col + 1 };
    const bat = MONSTER_CATALOG.find((m) => m.power === 2)!;
    cleric.grid[batCoord.row][batCoord.col].category = 'DANGER';
    cleric.grid[batCoord.row][batCoord.col].dangerSubtype = 'MONSTER';
    cleric.grid[batCoord.row][batCoord.col].monster = createMonsterInstance(bat);
    cleric.grid[batCoord.row][batCoord.col].visibility = 'revealed';

    cleric = moveHeroByDelta(cleric, 0, 1);
    expect(cleric.hero.position).toEqual(clericOrigin); // Holds original tile!
    expect(cleric.grid[batCoord.row][batCoord.col].monster?.defeated).toBe(true);

    // Player may then voluntarily step into the cleared tile
    cleric = moveHeroByDelta(cleric, 0, 1);
    expect(cleric.hero.position).toEqual(batCoord);

    // Advancing floor resets temporary Power Infusion cleanly
    const floor2 = advanceToNextFloor(cleric, 888);
    expect(floor2.hero.tempPowerBonus).toBe(0);
    expect(floor2.hero.powerInfusionActive).toBe(false);
    expect(getEffectivePower(floor2.hero)).toBe(1);

    // Verify EXIT floor-clear XP (`floor * 2`) triggers Level-Up cleanly BEFORE Campfire choice!
    let lvUp = {
      ...floor2,
      floorMechanics: {
        ...floor2.floorMechanics,
        portalSealed: false,
        portalKeyCollected: true,
        portalHidden: false,
        portalRevealed: true,
      },
      hero: {
        ...floor2.hero,
        level: 2,
        xp: 25,
        xpToNextLevel: 27,
        pendingLevelUps: 0,
        pendingLevelUpLevels: [] as number[],
      },
    };
    const exitCoord = { row: lvUp.hero.position.row - 1, col: lvUp.hero.position.col };
    lvUp.grid[exitCoord.row][exitCoord.col].category = 'EXIT';
    lvUp.grid[exitCoord.row][exitCoord.col].portalHidden = false;
    // Hito 8F: Stepping onto EXIT prompts confirmation first (stays playing until confirmExitPortal)
    lvUp = moveHeroByDelta(lvUp, -1, 0);
    expect(lvUp.status).toBe('playing');
    expect(lvUp.events.some((e) => e.type === 'hero_arrived_exit')).toBe(true);
    lvUp = confirmExitPortal(lvUp);

    expect(lvUp.status).toBe('floor_cleared');
    expect(lvUp.lastFloorClearXp).toBe(4); // Floor 2 * 2 = +4 XP (25 + 4 = 29 -> reaches Lv 3!)
    expect(lvUp.hero.level).toBe(3);
    expect(lvUp.hero.pendingLevelUps).toBe(1);
    expect(lvUp.hero.pendingLevelUpLevels).toEqual([3]);
    expect(lvUp.logs.some((l) => l.message.includes('+4 XP'))).toBe(true);

    // Hito 6.2: Campfire choice is NEVER blocked by pendingLevelUps; carries pendingLevelUps to Floor 3!
    const floor3 = chooseCampfireSupply(lvUp, 'heal_2_hp', 999);
    expect(floor3.floor).toBe(3);
    expect(floor3.status).toBe('playing');
    expect(floor3.hero.pendingLevelUps).toBe(1);
    expect(floor3.hero.pendingLevelUpLevels).toEqual([3]);

    // Player can then claim the pending Level-Up cleanly on Floor 3
    const afterLv3 = chooseLevelUpUpgrade(floor3, 'mana');
    expect(afterLv3.hero.pendingLevelUps).toBe(0);
    expect(afterLv3.hero.maxMana).toBe(4);
  });

  it('spawns Tier 4 & Tier 5 monsters on deeper floors while upholding anti-softlock invariants across 30 seeds', () => {
    let sawTier4 = false;
    let sawTier5 = false;

    for (let seed = 1; seed <= 32; seed += 1) {
      const floor = ((seed - 1) % 8) + 1;
      const state = createFloor({ floor, seed: seed * 131, job: 'CLERIC' });
      const flat = state.grid.flat();
      const walkable = flat.filter((t) => t.category !== 'VOID');

      const dists = computeBfsDistances(state.grid, state.hero.position);
      expect(dists.size).toBe(walkable.length);
      expect(dists.has(coordKey(state.exitCoord))).toBe(true);

      for (const tile of flat) {
        if (tile.category === 'DANGER' && tile.dangerSubtype === 'MONSTER' && tile.monster) {
          if (tile.monster.tier === 4) sawTier4 = true;
          if (tile.monster.tier === 5) sawTier5 = true;
          const isNarrow =
            isNarrowCorridorTile(state.grid, tile) ||
            !isCoordInsideAnyRoom(tile, state.rooms);
          if (isNarrow) {
            expect(tile.monster.power).toBeLessThanOrEqual(1);
          }
        }
      }

      const maxAllowed = DUNGEON_BALANCE.maxCriticalPathMonsterPower(floor);
      expect(
        hasSafeCriticalPath(state.grid, state.hero.position, state.exitCoord, maxAllowed),
      ).toBe(true);
    }

    expect(sawTier4).toBe(true);
    expect(sawTier5).toBe(true);
  });

  it('enforces 3 / 5 / 7 Job unlock progression, 2-Mana cost on Lv 7 Ultimates, and Warrior Stun expulsion (0 XP + radar recalculation)', () => {
    expect(JOB_BALANCE.abilityUnlockLevels).toEqual({ tier1: 3, tier2: 5, tier3: 7 });
    expect(JOB_BALANCE.ULTIMATE_MANA_COST).toBe(2);
    for (const jobId of ['WARRIOR', 'ROGUE', 'MAGE', 'CLERIC'] as const) {
      const [ab1, passive, ult] = getJobDefinition(jobId).abilities;
      expect(ab1.unlockLevel).toBe(3);
      expect(passive.unlockLevel).toBe(5);
      expect(ult.unlockLevel).toBe(7);
      expect(ult.manaCost).toBe(2);
    }

    let warrior = createFloor({ floor: 1, seed: 2026, job: 'WARRIOR' });
    const { row, col } = warrior.hero.position;
    const adjMonster = { row, col: col + 1 };
    const acolyte = MONSTER_CATALOG.find((m) => m.id === 'eclipse_acolyte')!;
    warrior.grid[adjMonster.row][adjMonster.col].category = 'DANGER';
    warrior.grid[adjMonster.row][adjMonster.col].dangerSubtype = 'MONSTER';
    warrior.grid[adjMonster.row][adjMonster.col].monster = {
      ...createMonsterInstance(acolyte),
      revealLevel: 'shadow',
    };
    warrior.grid[adjMonster.row][adjMonster.col].visibility = 'revealed';

    // Ultimate blocked at Lv 6 (unlocks at Lv 7)
    const lv6Blocked = activateJobAbility(
      { ...warrior, hero: { ...warrior.hero, level: 6, mana: 3, xp: 0 } },
      'warrior_stun',
      adjMonster,
    );
    expect(lv6Blocked.events[0]).toMatchObject({
      type: 'ability_blocked',
      reason: 'locked',
    });

    warrior = {
      ...warrior,
      hero: { ...warrior.hero, level: 7, mana: 1, xp: 0 },
    };

    // Recompute initial danger count on hero's tile
    const targets = getWarriorStunTargets(warrior);
    expect(targets.has(coordKey(adjMonster))).toBe(true);

    // Blocked when Mana is only 1 (needs 2 MP)
    const blocked = activateJobAbility(warrior, 'warrior_stun', adjMonster);
    expect(blocked.hero.mana).toBe(1);
    expect(blocked.events[0]).toMatchObject({
      type: 'mana_insufficient',
      required: 2,
    });

    // With 2 Mana, Stun expels the shadow monster, grants 0 XP, does not count combat kill, and recalculates radar
    warrior = { ...warrior, hero: { ...warrior.hero, mana: 2 } };
    const beforeDanger = warrior.grid[row][col].signals.danger;
    const afterStun = activateJobAbility(warrior, 'warrior_stun', adjMonster);

    expect(afterStun.hero.mana).toBe(0);
    expect(afterStun.hero.xp).toBe(0);
    expect(afterStun.runStats.monstersDefeated).toBe(0);
    expect(afterStun.grid[adjMonster.row][adjMonster.col].monster?.defeated).toBe(true);
    expect(afterStun.grid[row][col].signals.danger).toBeLessThanOrEqual(beforeDanger);
    expect(
      afterStun.logs.some(
        (l) => l.message.includes('Stun expulsó a') && l.message.includes('(0 XP)'),
      ),
    ).toBe(true);

    // Cleared tile is now safely walkable
    const moved = moveHeroByDelta(afterStun, 0, 1);
    expect(moved.hero.position).toEqual(adjMonster);
  });

  it('enforces Hito 5.2: floor-scoped Power & Clarity Elixirs (non-stacking, coexisting with Power Infusion) and Starting Supply without heal', () => {
    // 1. Permanent passives replaced by floor-scoped consumable elixirs
    expect(PASSIVE_ITEM_IDS).toEqual(['arcane_shield', 'magic_pouch']);
    expect(CONSUMABLE_ITEM_IDS).toContain('power_elixir');
    expect(CONSUMABLE_ITEM_IDS).toContain('clarity_elixir');
    expect(INVENTORY_BALANCE.TEMP_POWER_ITEM_BONUS).toBe(1);
    expect(INVENTORY_BALANCE.TEMP_PERCEPTION_ITEM_BONUS).toBe(2);

    // 2. Starting Supply pool strictly excludes direct HP healing / rest
    expect(STARTING_SUPPLY_POOL.some((s) => s.id === 'heal_2_hp')).toBe(false);
    let run = createFloor({
      floor: 1,
      seed: 9001,
      job: 'CLERIC',
      withStartingSupply: true,
    });
    expect(run.status).toBe('starting_supply');
    expect(run.campfireChoices.length).toBe(3);
    expect(run.campfireChoices.some((c) => c.id === 'heal_2_hp')).toBe(false);

    // Rejects heal_2_hp if forced, accepts valid starting supply and logs it
    const rejected = chooseStartingSupply(run, 'heal_2_hp');
    expect(rejected.status).toBe('starting_supply');

    run = chooseStartingSupply(run, 'give_power_elixir');
    expect(run.status).toBe('playing');
    expect(run.hero.inventory).toContain('power_elixir');
    expect(run.logs.some((l) => l.message.includes('Suministro inicial:'))).toBe(true);

    // 3. Elixir de Fuerza (+1 PWR floor, non-stackable, coexists with Cleric Power Infusion)
    run = {
      ...run,
      hero: {
        ...run.hero,
        level: 10,
        mana: 3,
        inventory: ['power_elixir', 'power_elixir', 'clarity_elixir', 'clarity_elixir'],
      },
    };
    run = useInventorySlot(run, 0);
    expect(run.hero.powerElixirActive).toBe(true);
    expect(run.hero.itemTempPowerBonus).toBe(1);
    expect(getEffectivePower(run.hero)).toBe(2); // Base 1 + Elixir 1

    // Second Elixir de Fuerza blocked on same floor (item preserved)
    const invBeforeDup = run.hero.inventory.length;
    run = useInventorySlot(run, 0);
    expect(run.hero.inventory.length).toBe(invBeforeDup);
    expect(run.events[0]).toMatchObject({
      type: 'consumable_blocked',
      reason: 'already_active',
    });

    // Coexists with Cleric Power Infusion (+1 +1 = +2 temp POWER!)
    run = activateJobAbility(run, 'power_infusion');
    expect(run.hero.powerInfusionActive).toBe(true);
    expect(run.hero.powerElixirActive).toBe(true);
    expect(getEffectivePower(run.hero)).toBe(3); // Base 1 + Infusion 1 + Elixir 1

    // 4. Elixir de Claridad (+2 PER floor + immediate 3x3 passive perception scan, non-stackable)
    const { row, col } = run.hero.position;
    const hiddenGoblinPos = { row: row - 1, col: col - 1 };
    const goblin = MONSTER_CATALOG.find((m) => m.stealth === 3)!;
    run.grid[hiddenGoblinPos.row][hiddenGoblinPos.col].category = 'DANGER';
    run.grid[hiddenGoblinPos.row][hiddenGoblinPos.col].dangerSubtype = 'MONSTER';
    run.grid[hiddenGoblinPos.row][hiddenGoblinPos.col].monster =
      createMonsterInstance(goblin);
    run.grid[hiddenGoblinPos.row][hiddenGoblinPos.col].visibility = 'hidden';

    // Inventory currently: ['power_elixir', 'clarity_elixir', 'clarity_elixir']
    run = useInventorySlot(run, 1);
    expect(run.hero.clarityElixirActive).toBe(true);
    expect(getEffectivePerception(run.hero)).toBe(3); // Base 1 + Clarity 2
    // Immediate 3x3 scan detected stealth-3 goblin completely!
    expect(
      run.grid[hiddenGoblinPos.row][hiddenGoblinPos.col].monster?.revealLevel,
    ).toBe('full');

    // Second Elixir de Claridad blocked on same floor
    const dupClarity = useInventorySlot(run, 1);
    expect(dupClarity.events[0]).toMatchObject({
      type: 'consumable_blocked',
      reason: 'already_active',
    });

    // 5. All floor-scoped buffs reset cleanly upon descending to Floor 2
    const nextFloor = advanceToNextFloor(run, 4444);
    expect(nextFloor.hero.powerInfusionActive).toBe(false);
    expect(nextFloor.hero.tempPowerBonus).toBe(0);
    expect(nextFloor.hero.powerElixirActive).toBe(false);
    expect(nextFloor.hero.itemTempPowerBonus).toBe(0);
    expect(nextFloor.hero.clarityElixirActive).toBe(false);
    expect(nextFloor.hero.itemTempPerceptionBonus).toBe(0);
    expect(getEffectivePower(nextFloor.hero)).toBe(1);
    expect(getEffectivePerception(nextFloor.hero)).toBe(1);
  });

  it('Hito 6B (Shared): non-blocking LEVEL UP, item drop without immediate re-pickup or radar yellow, and Phoenix Scroll auto-revive (3 HP / 3 MP)', () => {
    let run = createFloor({ floor: 1, seed: 8008, heroName: 'Vex', job: 'WARRIOR' });

    // Find an adjacent safe empty tile to test movement & item drop
    const start = run.hero.position;
    const adjDirs = [
      { dRow: 0, dCol: 1 },
      { dRow: 1, dCol: 0 },
      { dRow: 0, dCol: -1 },
      { dRow: -1, dCol: 0 },
    ];
    const safeDir = adjDirs.find(({ dRow, dCol }) => {
      const t = run.grid[start.row + dRow]?.[start.col + dCol];
      return t && t.category === 'EMPTY';
    })!;
    expect(safeDir).toBeDefined();

    // 1. Non-blocking LEVEL UP: even with pendingLevelUps > 0, hero can still move and drop items!
    run = {
      ...run,
      hero: {
        ...run.hero,
        pendingLevelUps: 1,
        pendingLevelUpLevels: [2],
        inventory: ['health_potion', 'phoenix_feather'],
      },
    };

    // Drop health_potion onto start tile
    const prevYellowNeighborSignal =
      run.grid[start.row + safeDir.dRow][start.col + safeDir.dCol].signals.powerup;
    run = dropInventorySlot(run, 0);
    expect(run.hero.inventory).toEqual(['phoenix_feather']);
    expect(run.grid[start.row][start.col].droppedItem).toBe('health_potion');
    // Dropping an item does NOT add yellow signal to adjacent tiles
    expect(
      run.grid[start.row + safeDir.dRow][start.col + safeDir.dCol].signals.powerup,
    ).toBe(prevYellowNeighborSignal);

    // Move away (even while pendingLevelUps = 1!)
    run = moveHeroByDelta(run, safeDir.dRow, safeDir.dCol);
    expect(run.hero.position).toEqual({
      row: start.row + safeDir.dRow,
      col: start.col + safeDir.dCol,
    });
    // Still on the floor until someone steps back onto it
    expect(run.grid[start.row][start.col].droppedItem).toBe('health_potion');

    // Step back onto start tile -> picks up dropped item!
    run = moveHeroByDelta(run, -safeDir.dRow, -safeDir.dCol);
    expect(run.grid[start.row][start.col].droppedItem).toBeUndefined();
    expect(run.hero.inventory).toContain('health_potion');

    // 2. Phoenix Scroll auto-revive on lethal trap hit (revives to exact 3 HP / 3 MP even if maxHp=5, maxMana=5)
    const trapPos = { row: start.row + safeDir.dRow, col: start.col + safeDir.dCol };
    run.grid[trapPos.row][trapPos.col].category = 'DANGER';
    run.grid[trapPos.row][trapPos.col].dangerSubtype = 'TRAP';
    run.grid[trapPos.row][trapPos.col].visibility = 'hidden';
    run = {
      ...run,
      hero: {
        ...run.hero,
        hp: 1,
        maxHp: 5,
        mana: 0,
        maxMana: 5,
        shield: 0,
        inventory: ['phoenix_feather'],
      },
    };

    run = moveHeroByDelta(run, safeDir.dRow, safeDir.dCol);
    expect(run.status).toBe('playing');
    expect(run.hero.hp).toBe(PHOENIX_BALANCE.reviveHp); // exact 3 HP
    expect(run.hero.mana).toBe(PHOENIX_BALANCE.reviveMana); // exact 3 MP
    expect(run.hero.inventory).toEqual([]);
    expect(run.events.some((e) => e.type === 'phoenix_auto_revive')).toBe(true);
  });

  it('Hito 6B (Coop Engine): 2P scaling, anti-collision, shared XP w/ Ghosts, Cleric coop abilities, Phoenix ally revive, and coordinated EXIT', () => {
    // 1. Scaling checks (1P vs 2P vs 4P)
    expect(getXpForNextLevel(1, 1)).toBe(12);
    expect(getXpForNextLevel(1, 2)).toBe(Math.round(12 * MULTIPLAYER_SCALING.xpMultiplier[2]));
    expect(getXpForNextLevel(1, 4)).toBe(Math.round(12 * MULTIPLAYER_SCALING.xpMultiplier[4]));

    let coop = createCoopFloor(
      1,
      [
        { id: 'p1', name: 'Arion', job: 'WARRIOR' },
        { id: 'p2', name: 'Sera', job: 'CLERIC' },
      ],
      9101,
    );

    expect(coop.playerCount).toBe(2);
    expect(coop.party.length).toBe(2);
    expect(coop.config.gridSize).toBeGreaterThan(DUNGEON_BALANCE.baseGridSize);
    const p1Start = coop.party[0].position;
    const p2Start = coop.party[1].position;
    // Distinct nearby safe spawns in Room 0
    expect(coordKey(p1Start)).not.toBe(coordKey(p2Start));

    // 2. Anti-collision: living p1 cannot step into living p2's tile
    const dRowToP2 = p2Start.row - p1Start.row;
    const dColToP2 = p2Start.col - p1Start.col;
    if (Math.abs(dRowToP2) + Math.abs(dColToP2) === 1) {
      const blocked = coopMovePlayer(coop, 'p1', dRowToP2, dColToP2);
      expect(blocked.party[0].position).toEqual(p1Start);
    }

    // 3. Cooperative Cleric Lv3 Heal on injured ally in 3x3 + Lv10 Power Infusion on all living party members
    coop = {
      ...coop,
      party: coop.party.map((m) =>
        m.id === 'p1'
          ? { ...m, hp: 1, maxHp: 4, power: 5 }
          : { ...m, level: 10, mana: 5, maxMana: 5, position: { row: p1Start.row, col: p1Start.col + 1 } },
      ),
    };
    // Ensure p2's tile is valid EMPTY
    coop.grid[p1Start.row][p1Start.col + 1].category = 'EMPTY';
    coop.grid[p1Start.row][p1Start.col + 1].visibility = 'revealed';

    coop = coopActivateAbility(coop, 'p2', 'cleric_heal', p1Start, 'p1');
    expect(coop.party[0].hp).toBe(3); // +2 HP healed on ally p1!

    coop = coopActivateAbility(coop, 'p2', 'power_infusion');
    expect(coop.party[0].powerInfusionActive).toBe(true);
    expect(coop.party[1].powerInfusionActive).toBe(true);
    expect(getEffectivePower(coop.party[0])).toBe(6);

    // 4. Shared XP (including Ghost!) + Active Phoenix Scroll revives Ghost ally on nearest safe tile
    coop = {
      ...coop,
      party: coop.party.map((m) =>
        m.id === 'p2'
          ? { ...m, hp: 0, isGhost: true, xp: 0, level: 1 }
          : { ...m, xp: 0, level: 1, power: 10, inventory: ['phoenix_feather'] },
      ),
    };
    // Place a weak T3 monster adjacent to p1 so killing it gives 9 XP to the whole team (including Ghost p2)
    const monsterCoord = { row: p1Start.row + 1, col: p1Start.col };
    const t3Monster = MONSTERS_BY_TIER[3][0];
    coop.grid[monsterCoord.row][monsterCoord.col].category = 'DANGER';
    coop.grid[monsterCoord.row][monsterCoord.col].dangerSubtype = 'MONSTER';
    coop.grid[monsterCoord.row][monsterCoord.col].monster = createMonsterInstance(t3Monster);
    coop.grid[monsterCoord.row][monsterCoord.col].visibility = 'hidden';

    coop = coopMovePlayer(coop, 'p1', 1, 0);
    expect(coop.party[0].xp).toBeGreaterThan(0);
    expect(coop.party[1].xp).toBe(coop.party[0].xp); // Ghost received shared XP!

    // Give Ghost a pending level up and verify Ghost can level up without self-reviving
    coop = {
      ...coop,
      party: coop.party.map((m) =>
        m.id === 'p2' ? { ...m, pendingLevelUps: 1, pendingLevelUpLevels: [2] } : m,
      ),
    };
    coop = coopChooseLevelUp(coop, 'p2', 'vitality');
    expect(coop.party[1].maxHp).toBe(5);
    expect(coop.party[1].isGhost).toBe(true);
    expect(coop.party[1].hp).toBe(0);

    // p1 uses Phoenix Scroll to revive Ghost ally p2 with exact 3 HP / 3 Mana on nearest safe free tile!
    coop = coopUseInventorySlot(coop, 'p1', 0, 'p2');
    expect(coop.party[1].isGhost).toBe(false);
    expect(coop.party[1].hp).toBe(PHOENIX_BALANCE.reviveHp);
    expect(coop.party[1].mana).toBe(PHOENIX_BALANCE.reviveMana);
    expect(coop.party[0].inventory).toEqual([]);
    expect(coordKey(coop.party[1].position)).not.toBe(coordKey(coop.party[0].position));

    // 5. Coordinated EXIT (Hito 6.1): multi-player overlap allowed, no-return lock once inside
    const exitPos = coop.exitCoord;
    const exitAdj = [
      { row: exitPos.row, col: exitPos.col - 1 },
      { row: exitPos.row, col: exitPos.col + 1 },
      { row: exitPos.row - 1, col: exitPos.col },
      { row: exitPos.row + 1, col: exitPos.col },
    ].find((c) => {
      const t = coop.grid[c.row]?.[c.col];
      return t && t.category !== 'VOID';
    })!;
    coop.grid[exitAdj.row][exitAdj.col].category = 'EMPTY';
    coop.grid[exitAdj.row][exitAdj.col].visibility = 'revealed';

    coop = {
      ...coop,
      party: coop.party.map((m) =>
        m.id === 'p1'
          ? { ...m, position: { ...exitAdj }, atExitPortal: false }
          : { ...m, position: { ...p1Start }, atExitPortal: false },
      ),
    };

    // p1 steps onto EXIT -> prompted (still not locked, can keep exploring), then confirms -> locked inside!
    coop = coopMovePlayer(coop, 'p1', exitPos.row - exitAdj.row, exitPos.col - exitAdj.col);
    expect(coop.status).toBe('playing');
    expect(coop.party[0].atExitPortal).toBe(false);
    expect(coop.party[0].position).toEqual(exitPos);
    expect(coop.events.some((e) => e.type === 'hero_arrived_exit')).toBe(true);

    coop = coopConfirmExitPortal(coop, 'p1');
    expect(coop.status).toBe('playing');
    expect(coop.party[0].atExitPortal).toBe(true);

    // No-return check: once confirmed, p1 cannot walk back out of EXIT
    const triedLeavePortal = coopMovePlayer(
      coop,
      'p1',
      exitAdj.row - exitPos.row,
      exitAdj.col - exitPos.col,
    );
    expect(triedLeavePortal.party[0].position).toEqual(exitPos);
    expect(triedLeavePortal.party[0].atExitPortal).toBe(true);

    // p2 moves to exitAdj (still NOT inside EXIT) -> floor still waiting!
    coop = {
      ...coop,
      party: coop.party.map((m) =>
        m.id === 'p2' ? { ...m, position: { ...exitAdj }, atExitPortal: false } : m,
      ),
    };
    // Now p2 steps ONTO the same EXIT tile occupied by p1 -> overlap allowed, then confirms -> floor completes!
    coop = coopMovePlayer(coop, 'p2', exitPos.row - exitAdj.row, exitPos.col - exitAdj.col);
    expect(coop.status).toBe('playing');
    expect(coop.party[1].position).toEqual(exitPos);
    coop = coopConfirmExitPortal(coop, 'p2');
    expect(coop.status).toBe('floor_cleared');
    expect(coop.party[1].position).toEqual(exitPos);

    // Both players pick their campfire supply -> Floor 2 generated!
    const p1Choice = coop.party[0].campfireChoices[0].id;
    const p2Choice = coop.party[1].campfireChoices[0].id;
    coop = coopChooseCampfireSupply(coop, 'p1', p1Choice);
    expect(coop.status).toBe('floor_cleared'); // Waiting for p2
    coop = coopChooseCampfireSupply(coop, 'p2', p2Choice);
    expect(coop.status).toBe('playing');
    expect(coop.floor).toBe(2);

    // Projection returns each player's own hero cleanly
    const p2Proj = projectGameStateForPlayer(coop, 'p2');
    expect(p2Proj.hero.id).toBe('p2');
    expect(p2Proj.party.length).toBe(2);

    // Drop item works via coopDropInventorySlot too
    coop = {
      ...coop,
      party: coop.party.map((m) =>
        m.id === 'p1' ? { ...m, inventory: ['mana_potion'] } : m,
      ),
    };
    coop = coopDropInventorySlot(coop, 'p1', 0);
    expect(coop.party[0].inventory).toEqual([]);
  });

  it('Hito 6.1 + Rebalance: full-inventory reward drops on next floor spawn (SP & MP), MP XP multipliers (1.0/1.55/2.00/2.45x), and coopRemovePlayer unblocks EXIT', () => {
    // 1. Horizontal MP XP multiplier
    expect(MP_XP_MULTIPLIER).toEqual({ 1: 1.0, 2: 1.55, 3: 2.0, 4: 2.45 });
    expect(getXpForNextLevel(1, 2)).toBe(Math.round(12 * 1.55));
    expect(getXpForNextLevel(1, 3)).toBe(Math.round(12 * 2.0));
    expect(getXpForNextLevel(1, 4)).toBe(Math.round(12 * 2.45));

    // 2. SP full-inventory Campfire consumable reward -> queued in pendingFloorDrops -> auto-dropped on Floor 2 spawn!
    let spRun = createFloor({ floor: 1, seed: 5511, heroName: 'Lia', job: 'MAGE' });
    spRun = {
      ...spRun,
      status: 'floor_cleared',
      hero: {
        ...spRun.hero,
        inventorySlots: 4,
        inventory: ['health_potion', 'mana_potion', 'radar_scroll', 'power_elixir'],
      },
    };
    const floor2Sp = chooseCampfireSupply(spRun, 'give_clarity_elixir', 5512);
    expect(floor2Sp.floor).toBe(2);
    expect(floor2Sp.hero.inventory.length).toBe(4);
    expect(floor2Sp.hero.pendingFloorDrops).toEqual([]);
    // Clarity Elixir appeared as a droppedItem on Floor 2 spawn (or adjacent) without immediate pickup!
    const spDroppedTiles = floor2Sp.grid
      .flat()
      .filter((t) => t.droppedItem === 'clarity_elixir');
    expect(spDroppedTiles.length).toBe(1);
    expect(
      floor2Sp.logs.some((l) => l.message.includes('apareció en el suelo al iniciar el piso')),
    ).toBe(true);

    // 3. Parche 9A.2: 3P+ Coop dungeon does NOT inflate monster power or stealth (same stats as catalog!)
    const coop3p = createCoopFloor(
      2,
      [
        { id: 'a', name: 'A', job: 'WARRIOR' },
        { id: 'b', name: 'B', job: 'ROGUE' },
        { id: 'c', name: 'C', job: 'MAGE' },
      ],
      7771,
    );
    const roomMonsters = coop3p.grid
      .flat()
      .filter(
        (t) =>
          t.category === 'DANGER' &&
          t.dangerSubtype === 'MONSTER' &&
          t.monster &&
          !t.monster.isGuardian &&
          isCoordInsideAnyRoom({ row: t.row, col: t.col }, coop3p.rooms) &&
          !isNarrowCorridorTile(coop3p.grid, { row: t.row, col: t.col }),
      );
    expect(roomMonsters.length).toBeGreaterThan(0);
    for (const tile of roomMonsters) {
      const def = MONSTER_CATALOG.find((d) => d.id === tile.monster?.definitionId);
      expect(def).toBeDefined();
      expect(tile.monster?.basePower ?? tile.monster?.power).toBe(def?.power);
      expect(tile.monster?.baseStealth ?? tile.monster?.stealth).toBe(def?.stealth);
    }

    // 4. coopRemovePlayer immediately unblocks EXIT when the waiting player is inside EXIT
    const exit = coop3p.exitCoord;
    coop3p.grid[exit.row][exit.col].visibility = 'revealed';
    const waitingAtPortal = {
      ...coop3p,
      party: coop3p.party.map((m) =>
        m.id === 'a' || m.id === 'b'
          ? { ...m, position: { ...exit }, atExitPortal: true }
          : { ...m, atExitPortal: false },
      ),
    };
    const afterTimeout = coopRemovePlayer(waitingAtPortal, 'c', 'timeout');
    expect(afterTimeout.party.length).toBe(2);
    expect(afterTimeout.status).toBe('floor_cleared');
  });

  it('Hito 6.2: fixed +2 HP / +2 MP level-up recovery (no duplicate heal, no Ghost HP heal) and unblocked Campfire on floor-clear level-up in MP', () => {
    expect(LEVEL_UP_HP_RECOVER).toBe(2);
    expect(LEVEL_UP_MANA_RECOVER).toBe(2);

    // 1. Hito 8F: Vitality raises maxHp +1 AND adds +1 current HP on top of base +2 HP (+3 total) & +2 MP!
    let sp = createFloor({ floor: 1, seed: 6201, job: 'WARRIOR' });
    sp = {
      ...sp,
      hero: {
        ...sp.hero,
        hp: 1,
        maxHp: 3,
        mana: 0,
        maxMana: 4,
        pendingLevelUps: 1,
        pendingLevelUpLevels: [2],
      },
    };
    sp = chooseLevelUpUpgrade(sp, 'vitality');
    expect(sp.hero.maxHp).toBe(4);
    expect(sp.hero.hp).toBe(4); // 1 + 2 base + 1 vitality = 4
    expect(sp.hero.mana).toBe(2); // 0 + 2 base = 2
    expect(sp.logs.some((l) => l.message.includes('+3 HP, +2 MP'))).toBe(true);

    // 2. Coop EXIT XP triggers Level-Up -> Campfire succeeds immediately while pendingLevelUps > 0
    //    and carries pendingLevelUps into Floor 2; Ghost gets stat without HP recovery!
    let coop = createCoopFloor(
      2,
      [
        { id: 'p1', name: 'Arion', job: 'WARRIOR' },
        { id: 'p2', name: 'Sera', job: 'CLERIC' },
      ],
      6202,
      undefined,
      { modifiers: { sealedPortal: false, hiddenPortal: false } },
    );
    const exit = coop.exitCoord;
    const adj = [
      { row: exit.row, col: exit.col - 1 },
      { row: exit.row, col: exit.col + 1 },
      { row: exit.row - 1, col: exit.col },
      { row: exit.row + 1, col: exit.col },
    ].find((c) => {
      const t = coop.grid[c.row]?.[c.col];
      return t && t.category !== 'VOID';
    })!;
    coop.grid[adj.row][adj.col].category = 'EMPTY';
    coop.grid[adj.row][adj.col].visibility = 'revealed';

    // Put p1 one step from EXIT near leveling up, and p2 as Ghost near leveling up
    const needXp = coop.party[0].xpToNextLevel - 1;
    coop = {
      ...coop,
      party: coop.party.map((m) =>
        m.id === 'p1'
          ? { ...m, position: { ...adj }, hp: 1, maxHp: 5, mana: 0, maxMana: 5, xp: needXp }
          : { ...m, isGhost: true, hp: 0, maxHp: 4, mana: 0, maxMana: 4, xp: needXp },
      ),
    };

    // p1 steps into EXIT & confirms -> Floor 2 clears (+6 XP) and BOTH p1 & Ghost p2 level up!
    coop = coopMovePlayer(coop, 'p1', exit.row - adj.row, exit.col - adj.col);
    coop = coopConfirmExitPortal(coop, 'p1');
    expect(coop.status).toBe('floor_cleared');
    expect(coop.party[0].pendingLevelUps).toBe(1);
    expect(coop.party[1].pendingLevelUps).toBe(1);

    // Campfire picks succeed IMMEDIATELY even though pendingLevelUps === 1
    coop = coopChooseCampfireSupply(coop, 'p1', coop.party[0].campfireChoices[0].id);
    coop = coopChooseCampfireSupply(coop, 'p2', coop.party[1].campfireChoices[0].id);
    expect(coop.status).toBe('playing');
    expect(coop.floor).toBe(3);
    expect(coop.party[0].pendingLevelUps).toBe(1);
    expect(coop.party[1].pendingLevelUps).toBe(1);

    // Claim Level-Up on Floor 3: living p1 gets +2 HP / +2 MP; Ghost p2 gets maxHp +1 and stays at 0 HP!
    const p1HpBefore = coop.party[0].hp;
    const p1ManaBefore = coop.party[0].mana;
    coop = coopChooseLevelUp(coop, 'p1', 'power');
    expect(coop.party[0].hp).toBe(Math.min(coop.party[0].maxHp, p1HpBefore + 2));
    expect(coop.party[0].mana).toBe(Math.min(coop.party[0].maxMana, p1ManaBefore + 2));

    coop = coopChooseLevelUp(coop, 'p2', 'vitality');
    expect(coop.party[1].maxHp).toBe(5);
    expect(coop.party[1].isGhost).toBe(true);
    expect(coop.party[1].hp).toBe(0);
    expect(coop.party[1].mana).toBe(0);
  });

  it('Hito 6.2 Verification Matrix: exact Mana, Vitality/HP, and Power/Perception cases in both SP and MP', () => {
    const verifySinglePlayer = (
      start: { hp: number; maxHp: number; mana: number; maxMana: number; power?: number; isGhost?: boolean },
      choice: 'power' | 'perception' | 'vitality' | 'mana',
    ) => {
      const base = createFloor({ floor: 1, seed: 6262, job: 'WARRIOR' });
      const prepared = {
        ...base,
        hero: {
          ...base.hero,
          level: 3,
          hp: start.hp,
          maxHp: start.maxHp,
          mana: start.mana,
          maxMana: start.maxMana,
          power: start.power ?? 2,
          isGhost: start.isGhost ?? false,
          pendingLevelUps: 1,
          pendingLevelUpLevels: [3],
        },
      };
      return chooseLevelUpUpgrade(prepared, choice).hero;
    };

    const verifyMultiplayer = (
      start: { hp: number; maxHp: number; mana: number; maxMana: number; power?: number; isGhost?: boolean },
      choice: 'power' | 'perception' | 'vitality' | 'mana',
    ) => {
      const base = createCoopFloor(
        1,
        [
          { id: 'p1', name: 'Arion', job: 'WARRIOR' },
          { id: 'p2', name: 'Lyra', job: 'MAGE' },
        ],
        6263,
      );
      const prepared = {
        ...base,
        party: base.party.map((m) =>
          m.id === 'p1'
            ? {
                ...m,
                level: 3,
                hp: start.hp,
                maxHp: start.maxHp,
                mana: start.mana,
                maxMana: start.maxMana,
                power: start.power ?? 2,
                isGhost: start.isGhost ?? false,
                pendingLevelUps: 1,
                pendingLevelUpLevels: [3],
              }
            : m,
        ),
      };
      return projectGameStateForPlayer(coopChooseLevelUp(prepared, 'p1', choice), 'p1').hero;
    };

    for (const runCase of [verifySinglePlayer, verifyMultiplayer]) {
      // Caso Maná A (Hito 8F): 0/3 Mana -> elige Maná -> +1 maxMana (4), +2 base +1 stat = 3/4 Mana!
      const manaA = runCase({ hp: 3, maxHp: 3, mana: 0, maxMana: 3 }, 'mana');
      expect(manaA.maxMana).toBe(4);
      expect(manaA.mana).toBe(3);
      expect(manaA.pendingLevelUps).toBe(0);

      // Caso Maná B: 1/3 Mana -> elige Maná -> 4/4 Mana (1 + 2 base + 1 stat = 4)
      const manaB = runCase({ hp: 3, maxHp: 3, mana: 1, maxMana: 3 }, 'mana');
      expect(manaB.maxMana).toBe(4);
      expect(manaB.mana).toBe(4);

      // Caso HP A (Hito 8F): 1/4 HP -> elige Vitalidad -> +1 maxHp (5), +2 base +1 stat = 4/5 HP!
      const hpA = runCase({ hp: 1, maxHp: 4, mana: 3, maxMana: 3 }, 'vitality');
      expect(hpA.maxHp).toBe(5);
      expect(hpA.hp).toBe(4);

      // Caso HP B: 3/3 HP -> elige Vitalidad -> 4/4 HP
      const hpB = runCase({ hp: 3, maxHp: 3, mana: 3, maxMana: 3 }, 'vitality');
      expect(hpB.maxHp).toBe(4);
      expect(hpB.hp).toBe(4);

      // Caso Power: 1/3 HP y 1/3 Mana -> elige Power -> +1 PWR, 3/3 HP y 3/3 Mana
      const pwr = runCase({ hp: 1, maxHp: 3, mana: 1, maxMana: 3, power: 2 }, 'power');
      expect(pwr.power).toBe(3);
      expect(pwr.hp).toBe(3);
      expect(pwr.maxHp).toBe(3);
      expect(pwr.mana).toBe(3);
      expect(pwr.maxMana).toBe(3);

      // Caso Fantasma (hp <= 0): elige Maná -> maxMana sube a 4, pero hp=0 y mana NO se recupera
      const ghost = runCase({ hp: 0, maxHp: 3, mana: 0, maxMana: 3, isGhost: true }, 'mana');
      expect(ghost.maxMana).toBe(4);
      expect(ghost.hp).toBe(0);
      expect(ghost.mana).toBe(0);
    }
  });

  it('Hito 8E: Deterministic layered Runa de Exploración (safe permanent reveal, trap reveal+seal, hidden monster -> Shadow ?, Shadow ? -> Full reveal)', () => {
    let run = createFloor({ floor: 1, seed: 8501, heroName: 'RunaTest', job: 'WARRIOR' });
    const { row, col } = run.hero.position;

    // Give hero plenty of Mana and low PER=1 to prove Runa is 100% deterministic regardless of stealth!
    run = {
      ...run,
      hero: {
        ...run.hero,
        perception: 1,
        mana: 10,
        maxMana: 10,
      },
    };

    const emptyCoord = { row: row - 1, col: col - 1 };
    const itemCoord = { row: row - 1, col };
    const exitCoord = { row: row - 1, col: col + 1 };
    const trapCoord = { row, col: col + 1 };
    const monsterCoord = { row: row + 1, col: col + 1 };

    // Stage all 4 deterministic target categories inside hero's 3x3 reach
    const highStealthBoss = MONSTER_CATALOG.find((m) => m.stealth >= 9)!;
    expect(highStealthBoss).toBeDefined();

    run.grid[emptyCoord.row][emptyCoord.col] = {
      ...run.grid[emptyCoord.row][emptyCoord.col],
      category: 'EMPTY',
      dangerSubtype: undefined,
      monster: undefined,
      powerup: undefined,
      visibility: 'hidden',
      sealed: false,
      radarScanned: false,
      disarmed: false,
      destroyed: false,
      signals: { danger: 1, exit: 0, powerup: 0, total: 1, color: 'red' },
    };

    run.grid[itemCoord.row][itemCoord.col] = {
      ...run.grid[itemCoord.row][itemCoord.col],
      category: 'POWERUP',
      dangerSubtype: undefined,
      monster: undefined,
      powerup: { kind: 'consumable', itemId: 'mana_potion' },
      collected: false,
      visibility: 'hidden',
      sealed: false,
      radarScanned: false,
    };

    run.grid[exitCoord.row][exitCoord.col] = {
      ...run.grid[exitCoord.row][exitCoord.col],
      category: 'EXIT',
      dangerSubtype: undefined,
      monster: undefined,
      powerup: undefined,
      visibility: 'hidden',
      sealed: false,
      radarScanned: false,
    };

    run.grid[trapCoord.row][trapCoord.col] = {
      ...run.grid[trapCoord.row][trapCoord.col],
      category: 'DANGER',
      dangerSubtype: 'TRAP',
      monster: undefined,
      powerup: undefined,
      disarmed: false,
      destroyed: false,
      visibility: 'hidden',
      sealed: false,
      radarScanned: false,
    };

    run.grid[monsterCoord.row][monsterCoord.col] = {
      ...run.grid[monsterCoord.row][monsterCoord.col],
      category: 'DANGER',
      dangerSubtype: 'MONSTER',
      monster: createMonsterInstance(highStealthBoss),
      powerup: undefined,
      visibility: 'hidden',
      sealed: false,
      radarScanned: false,
    };

    // Case 1A: Safe empty tile -> permanently revealed immediately
    run = castRuneSeal(run, emptyCoord);
    expect(run.hero.mana).toBe(9);
    expect(run.grid[emptyCoord.row][emptyCoord.col].visibility).toBe('revealed');
    expect(run.grid[emptyCoord.row][emptyCoord.col].sealed).toBe(false);
    expect(run.events[0]).toMatchObject({
      type: 'rune_seal_cast',
      outcome: 'safe_revealed',
      revealedCategory: 'EMPTY',
    });

    // Case 1B: Safe POWERUP tile -> permanently revealed without collecting
    run = castRuneSeal(run, itemCoord);
    expect(run.hero.mana).toBe(8);
    expect(run.grid[itemCoord.row][itemCoord.col].visibility).toBe('revealed');
    expect(run.grid[itemCoord.row][itemCoord.col].collected).toBe(false);
    expect(run.events[0]).toMatchObject({
      type: 'rune_seal_cast',
      outcome: 'safe_revealed',
      revealedCategory: 'POWERUP',
    });

    // Case 1C: Safe EXIT portal -> permanently revealed without descending
    run = castRuneSeal(run, exitCoord);
    expect(run.hero.mana).toBe(7);
    expect(run.status).toBe('playing');
    expect(run.grid[exitCoord.row][exitCoord.col].visibility).toBe('revealed');
    expect(run.events[0]).toMatchObject({
      type: 'rune_seal_cast',
      outcome: 'safe_revealed',
      revealedCategory: 'EXIT',
    });

    // Case 2: Hidden TRAP -> permanently revealed as trap + sealed (ready for lockpick)
    run = castRuneSeal(run, trapCoord);
    expect(run.hero.mana).toBe(6);
    expect(run.grid[trapCoord.row][trapCoord.col].radarScanned).toBe(true);
    expect(run.grid[trapCoord.row][trapCoord.col].sealed).toBe(true);
    expect(run.events[0]).toMatchObject({
      type: 'rune_seal_cast',
      outcome: 'trap_revealed',
    });

    // Case 3: Hidden high-stealth Monster (stealth >= 9 vs hero PER=1) -> GUARANTEED Shadow (?)
    run = castRuneSeal(run, monsterCoord);
    expect(run.hero.mana).toBe(5);
    expect(run.grid[monsterCoord.row][monsterCoord.col].visibility).toBe('revealed');
    expect(run.grid[monsterCoord.row][monsterCoord.col].monster?.revealLevel).toBe('shadow');
    expect(run.events[0]).toMatchObject({
      type: 'rune_seal_cast',
      mode: 'inspect_hidden',
      outcome: 'shadow',
    });

    // Case 4: Second Runa on Shadow Monster (?) -> GUARANTEED full reveal (real sprite, POWER, traits)
    run = castRuneSeal(run, monsterCoord);
    expect(run.hero.mana).toBe(4);
    expect(run.grid[monsterCoord.row][monsterCoord.col].monster?.revealLevel).toBe('full');
    expect(run.events[0]).toMatchObject({
      type: 'rune_seal_cast',
      mode: 'inspect_shadow',
      outcome: 'full',
      monsterName: highStealthBoss.name,
      power: highStealthBoss.power,
    });
  });

  it('Hito 8F: Campfire recovery restores +2 HP & +2 MP, and Portal allows continuing exploration before confirming descent', () => {
    let sp = createFloor({ floor: 1, seed: 8601, job: 'MAGE' });
    const start = sp.hero.position;
    const exitCoord = { row: start.row, col: start.col + 1 };
    sp.grid[exitCoord.row][exitCoord.col].category = 'EXIT';
    sp.grid[exitCoord.row][exitCoord.col].visibility = 'revealed';

    // Lower HP & MP to verify campfire heal_2_hp restores BOTH +2 HP and +2 MP!
    sp = {
      ...sp,
      hero: { ...sp.hero, hp: 1, maxHp: 4, mana: 1, maxMana: 5 },
    };

    // 1. Step onto EXIT -> stays in 'playing' so player can decline and keep exploring!
    sp = moveHeroByDelta(sp, 0, 1);
    expect(sp.status).toBe('playing');
    expect(sp.hero.position).toEqual(exitCoord);
    expect(sp.events.some((e) => e.type === 'hero_arrived_exit')).toBe(true);

    // 2. Player chooses "Seguir explorando" -> walks off EXIT freely!
    sp = moveHeroByDelta(sp, 0, -1);
    expect(sp.status).toBe('playing');
    expect(sp.hero.position).toEqual(start);

    // 3. Player steps back onto EXIT and confirms "Descender" -> floor_cleared!
    sp = moveHeroByDelta(sp, 0, 1);
    expect(sp.events.some((e) => e.type === 'hero_arrived_exit')).toBe(true);
    sp = confirmExitPortal(sp);
    expect(sp.status).toBe('floor_cleared');

    // 4. Choosing Campfire recovery restores +2 HP AND +2 MP (capped at max)
    const floor2 = chooseCampfireSupply(sp, 'heal_2_hp', 8602);
    expect(floor2.floor).toBe(2);
    expect(floor2.hero.hp).toBe(3); // 1 + 2 = 3
    expect(floor2.hero.mana).toBe(3); // 1 + 2 = 3
  });

  it('Hito 9A: Magic Well emits Yellow radar, supports Leave vs Drink (SP & MP), and removes Yellow signal once dry', () => {
    let sp = createFloor({
      floor: 2,
      seed: 9101,
      job: 'MAGE',
      floorConfig: {
        modifiers: {
          magicWell: true,
          magicWellHeal: { hp: 3, mana: 3 },
          sealedPortal: false,
          hiddenPortal: false,
          secretSwitch: false,
        },
      },
    });

    const wellTile = sp.grid.flat().find((t) => t.category === 'MAGIC_WELL')!;
    expect(wellTile).toBeDefined();
    expect(wellTile.magicWell).toEqual({ hp: 3, mana: 3, used: false });

    // Pick an adjacent walkable tile next to the Magic Well to observe Yellow radar count
    const adjToWell = sp.grid
      .flat()
      .find(
        (t) =>
          t.category !== 'VOID' &&
          Math.abs(t.row - wellTile.row) + Math.abs(t.col - wellTile.col) === 1,
      )!;
    expect(adjToWell).toBeDefined();
    const yellowBefore = adjToWell.signals.powerup;
    expect(yellowBefore).toBeGreaterThanOrEqual(1);

    // Move hero onto the Magic Well (injure HP & MP first)
    sp = {
      ...sp,
      hero: {
        ...sp.hero,
        position: { row: adjToWell.row, col: adjToWell.col },
        hp: 1,
        maxHp: 4,
        mana: 1,
        maxMana: 4,
      },
    };
    sp.grid[adjToWell.row][adjToWell.col].visibility = 'revealed';

    const dRow = wellTile.row - adjToWell.row;
    const dCol = wellTile.col - adjToWell.col;
    sp = moveHeroByDelta(sp, dRow, dCol);

    // Stepping on Magic Well emits `magic_well_arrived` WITHOUT auto-consuming ("Dejarlo" leaves well intact!)
    expect(sp.events.some((e) => e.type === 'magic_well_arrived')).toBe(true);
    expect(sp.grid[wellTile.row][wellTile.col].magicWell?.used).toBe(false);
    expect(sp.hero.hp).toBe(1);
    expect(sp.hero.mana).toBe(1);
    expect(sp.grid[adjToWell.row][adjToWell.col].signals.powerup).toBe(yellowBefore);

    // Explicit "Beber" restores +3 HP / +3 MP capped at max, dries well, and drops Yellow count by 1!
    sp = drinkMagicWell(sp, { row: wellTile.row, col: wellTile.col });
    expect(sp.hero.hp).toBe(4);
    expect(sp.hero.mana).toBe(4);
    expect(sp.grid[wellTile.row][wellTile.col].magicWell?.used).toBe(true);
    expect(sp.grid[adjToWell.row][adjToWell.col].signals.powerup).toBe(yellowBefore - 1);
    expect(sp.events.some((e) => e.type === 'magic_well_drunk')).toBe(true);

    // Cooperative sync: P1 drinks -> P2 sees well dried & Yellow count reduced
    let mp = createCoopFloor(
      2,
      [
        { id: 'p1', name: 'Arion', job: 'WARRIOR' },
        { id: 'p2', name: 'Lyra', job: 'MAGE' },
      ],
      9102,
      undefined,
      { modifiers: { magicWell: true, magicWellHeal: { hp: 2, mana: 2 }, sealedPortal: false, hiddenPortal: false, secretSwitch: false } },
    );
    const mpWell = mp.grid.flat().find((t) => t.category === 'MAGIC_WELL')!;
    const mpAdj = mp.grid
      .flat()
      .find(
        (t) =>
          t.category !== 'VOID' &&
          Math.abs(t.row - mpWell.row) + Math.abs(t.col - mpWell.col) === 1,
      )!;
    const mpYellowBefore = mpAdj.signals.powerup;
    mp = {
      ...mp,
      party: mp.party.map((m) =>
        m.id === 'p1'
          ? { ...m, position: { row: mpAdj.row, col: mpAdj.col }, hp: 1, maxHp: 3, mana: 1, maxMana: 3 }
          : m,
      ),
    };
    mp = coopMovePlayer(mp, 'p1', mpWell.row - mpAdj.row, mpWell.col - mpAdj.col);
    expect(mp.events.some((e) => e.type === 'magic_well_arrived')).toBe(true);
    expect(mp.grid[mpWell.row][mpWell.col].magicWell?.used).toBe(false);

    mp = coopDrinkMagicWell(mp, 'p1', { row: mpWell.row, col: mpWell.col });
    expect(mp.party.find((m) => m.id === 'p1')?.hp).toBe(3);
    expect(mp.party.find((m) => m.id === 'p1')?.mana).toBe(3);
    expect(mp.grid[mpWell.row][mpWell.col].magicWell?.used).toBe(true);
    expect(mp.grid[mpAdj.row][mpAdj.col].signals.powerup).toBe(mpYellowBefore - 1);
  });

  it('Hito 9A/9A.1: Sealed Portal blocks descent until Blue-channel Seal Altar is activated (SP & MP)', () => {
    let sp = createFloor({
      floor: 2,
      seed: 9201,
      job: 'WARRIOR',
      floorConfig: {
        modifiers: {
          portalSeals: 1,
          guardianSeal: false,
          hiddenPortal: false,
          secretSwitch: false,
          magicWell: false,
        },
      },
    });

    expect(sp.floorMechanics.portalSealed).toBe(true);
    expect(sp.floorMechanics.portalSealsTotal).toBe(1);
    expect(sp.floorMechanics.portalSealsBroken).toBe(0);

    const altarTile = sp.grid
      .flat()
      .find((t) => t.category === 'SPECIAL' && t.specialFeature?.kind === 'portal_seal_altar')!;
    expect(altarTile).toBeDefined();

    // Altar tile emits BLUE signal (`signals.exit`) on adjacent tiles
    const adjToAltar = sp.grid
      .flat()
      .find(
        (t) =>
          t.category !== 'VOID' &&
          Math.abs(t.row - altarTile.row) + Math.abs(t.col - altarTile.col) === 1,
      )!;
    const altarBlueBefore = adjToAltar.signals.exit;
    expect(altarBlueBefore).toBeGreaterThanOrEqual(1);

    // Step onto sealed EXIT -> emits `portal_sealed_blocked` and refuses `confirmExitPortal`!
    const adjToExit = sp.grid
      .flat()
      .find(
        (t) =>
          t.category !== 'VOID' &&
          Math.abs(t.row - sp.exitCoord.row) + Math.abs(t.col - sp.exitCoord.col) === 1,
      )!;
    sp = { ...sp, hero: { ...sp.hero, position: { row: adjToExit.row, col: adjToExit.col } } };
    sp = moveHeroByDelta(sp, sp.exitCoord.row - adjToExit.row, sp.exitCoord.col - adjToExit.col);
    expect(sp.events.some((e) => e.type === 'portal_sealed_blocked')).toBe(true);
    expect(confirmExitPortal(sp).status).toBe('playing');

    // Step on Seal Altar -> breaks seal, unlocks portal & removes Altar's Blue signal!
    sp = { ...sp, hero: { ...sp.hero, position: { row: adjToAltar.row, col: adjToAltar.col } } };
    sp = moveHeroByDelta(sp, altarTile.row - adjToAltar.row, altarTile.col - adjToAltar.col);
    expect(sp.floorMechanics.portalSealed).toBe(false);
    expect(sp.floorMechanics.portalSealsBroken).toBe(1);
    expect(sp.events.some((e) => e.type === 'portal_seal_broken')).toBe(true);
    expect(sp.grid[adjToAltar.row][adjToAltar.col].signals.exit).toBe(altarBlueBefore - 1);

    // Now stepping onto EXIT prompts descent and confirms cleanly!
    sp = { ...sp, hero: { ...sp.hero, position: { row: adjToExit.row, col: adjToExit.col } } };
    sp = moveHeroByDelta(sp, sp.exitCoord.row - adjToExit.row, sp.exitCoord.col - adjToExit.col);
    expect(sp.events.some((e) => e.type === 'hero_arrived_exit')).toBe(true);
    expect(confirmExitPortal(sp).status).toBe('floor_cleared');
  });

  it('Hito 9A/9A.1: Hidden Portal stays invisible & inactive until Vision Obelisk reveals it and enables Blue signal', () => {
    let sp = createFloor({
      floor: 3,
      seed: 9301,
      job: 'ROGUE',
      floorConfig: {
        modifiers: { portalSeals: 0, hiddenPortal: true, secretSwitch: false, magicWell: false },
      },
    });

    expect(sp.floorMechanics.portalHidden).toBe(true);
    expect(sp.floorMechanics.portalRevealed).toBe(false);
    expect(sp.grid[sp.exitCoord.row][sp.exitCoord.col].portalHidden).toBe(true);

    const obeliskTile = sp.grid
      .flat()
      .find((t) => t.category === 'SPECIAL' && t.specialFeature?.kind === 'portal_obelisk')!;
    expect(obeliskTile).toBeDefined();

    const adjToExit = sp.grid
      .flat()
      .find(
        (t) =>
          t.category !== 'VOID' &&
          Math.abs(t.row - sp.exitCoord.row) + Math.abs(t.col - sp.exitCoord.col) === 1,
      )!;
    const exitBlueBefore = adjToExit.signals.exit;

    // Walking over hidden EXIT does NOT emit `hero_arrived_exit` and cannot confirm descent!
    sp = { ...sp, hero: { ...sp.hero, position: { row: adjToExit.row, col: adjToExit.col } } };
    sp = moveHeroByDelta(sp, sp.exitCoord.row - adjToExit.row, sp.exitCoord.col - adjToExit.col);
    expect(sp.events.some((e) => e.type === 'hero_arrived_exit')).toBe(false);
    expect(confirmExitPortal(sp).status).toBe('playing');

    // Step on Vision Obelisk -> reveals EXIT & adds +1 Blue signal to EXIT's neighbors!
    const adjToObelisk = sp.grid
      .flat()
      .find(
        (t) =>
          t.category !== 'VOID' &&
          Math.abs(t.row - obeliskTile.row) + Math.abs(t.col - obeliskTile.col) === 1,
      )!;
    sp = {
      ...sp,
      hero: { ...sp.hero, position: { row: adjToObelisk.row, col: adjToObelisk.col } },
    };
    sp = moveHeroByDelta(
      sp,
      obeliskTile.row - adjToObelisk.row,
      obeliskTile.col - adjToObelisk.col,
    );
    expect(sp.floorMechanics.portalHidden).toBe(false);
    expect(sp.floorMechanics.portalRevealed).toBe(true);
    expect(sp.grid[sp.exitCoord.row][sp.exitCoord.col].portalHidden).toBe(false);
    expect(sp.grid[sp.exitCoord.row][sp.exitCoord.col].visibility).toBe('revealed');
    expect(sp.grid[adjToExit.row][adjToExit.col].signals.exit).toBe(exitBlueBefore + 1);
    expect(sp.events.some((e) => e.type === 'portal_revealed')).toBe(true);
  });

  it('Parche 9A.1: Secret Room Permanent Stat Scrolls store in inventory, remain on floor when full, and boost stat permanently on use', () => {
    let sp = createFloor({
      floor: 2,
      seed: 9401,
      job: 'CLERIC',
      floorConfig: {
        modifiers: {
          portalSeals: 0,
          hiddenPortal: false,
          secretSwitch: true,
          secretRoomType: 'small',
          magicWell: false,
        },
      },
    });

    const switchTile = sp.grid
      .flat()
      .find((t) => t.category === 'SPECIAL' && t.specialFeature?.kind === 'secret_switch')!;
    expect(switchTile).toBeDefined();

    const adjToSwitch = sp.grid
      .flat()
      .find(
        (t) =>
          t.category !== 'VOID' &&
          Math.abs(t.row - switchTile.row) + Math.abs(t.col - switchTile.col) === 1,
      )!;
    sp = { ...sp, hero: { ...sp.hero, position: { row: adjToSwitch.row, col: adjToSwitch.col } } };
    sp = moveHeroByDelta(sp, switchTile.row - adjToSwitch.row, switchTile.col - adjToSwitch.col);
    expect(sp.floorMechanics.secretPassageOpened).toBe(true);
    expect(sp.events.some((e) => e.type === 'secret_passage_opened')).toBe(true);

    // Find the Permanent Stat Scroll consumable inside the newly opened secret annex
    const scrollTile = sp.grid
      .flat()
      .find(
        (t) =>
          t.category === 'POWERUP' &&
          t.powerup?.kind === 'consumable' &&
          t.powerup.itemId.startsWith('gem_'),
      )!;
    expect(scrollTile).toBeDefined();
    expect(scrollTile.justUnlocked).toBe(true);
    const scrollItemId = (
      scrollTile.powerup as Extract<NonNullable<typeof scrollTile.powerup>, { kind: 'consumable' }>
    ).itemId;

    const adjToScroll = sp.grid
      .flat()
      .find(
        (t) =>
          t.category !== 'VOID' &&
          Math.abs(t.row - scrollTile.row) + Math.abs(t.col - scrollTile.col) === 1,
      )!;

    // 1. If inventory is FULL, stepping on the scroll leaves it on the tile uncollected!
    sp = {
      ...sp,
      hero: {
        ...sp.hero,
        position: { row: adjToScroll.row, col: adjToScroll.col },
        inventorySlots: 4,
        inventory: ['health_potion', 'mana_potion', 'health_potion', 'mana_potion'],
      },
    };
    sp = moveHeroByDelta(sp, scrollTile.row - adjToScroll.row, scrollTile.col - adjToScroll.col);
    expect(sp.events.some((e) => e.type === 'inventory_full')).toBe(true);
    expect(sp.grid[scrollTile.row][scrollTile.col].collected).toBe(false);
    expect(sp.hero.inventory).not.toContain(scrollItemId);

    // 2. With free inventory space, stepping onto the scroll stores it in inventory (NOT auto-applied!)
    const beforePower = sp.hero.power;
    const beforePer = sp.hero.perception;
    const beforeMaxHp = sp.hero.maxHp;
    const beforeMaxMana = sp.hero.maxMana;
    sp = {
      ...sp,
      hero: {
        ...sp.hero,
        position: { row: adjToScroll.row, col: adjToScroll.col },
        inventory: [],
      },
    };
    sp = moveHeroByDelta(sp, scrollTile.row - adjToScroll.row, scrollTile.col - adjToScroll.col);
    expect(sp.grid[scrollTile.row][scrollTile.col].collected).toBe(true);
    expect(sp.hero.inventory).toEqual([scrollItemId]);
    // Stats have NOT changed yet until player actively consumes the scroll
    expect(sp.hero.power).toBe(beforePower);
    expect(sp.hero.perception).toBe(beforePer);
    expect(sp.hero.maxHp).toBe(beforeMaxHp);
    expect(sp.hero.maxMana).toBe(beforeMaxMana);

    // 3. Using the scroll from inventory permanently boosts its stat and consumes the slot!
    sp = useInventorySlot(sp, 0);
    expect(sp.hero.inventory).toEqual([]);
    if (scrollItemId === 'gem_power') expect(sp.hero.power).toBe(beforePower + 1);
    if (scrollItemId === 'gem_perception') expect(sp.hero.perception).toBe(beforePer + 1);
    if (scrollItemId === 'gem_vitality') expect(sp.hero.maxHp).toBe(beforeMaxHp + 1);
    if (scrollItemId === 'gem_mana') expect(sp.hero.maxMana).toBe(beforeMaxMana + 1);
  });

  it('Parche 9A.1: Seal Guardian has reduced stealth, emits natural Purple radar signal, and breaks portal seal upon defeat', () => {
    let sp = createFloor({
      floor: 4,
      seed: 9601,
      job: 'WARRIOR',
      floorConfig: {
        modifiers: {
          portalSeals: 1,
          guardianSeal: true,
          hiddenPortal: false,
          secretSwitch: false,
          magicWell: false,
        },
      },
    });

    const guardianTile = sp.grid
      .flat()
      .find((t) => t.category === 'DANGER' && t.monster?.isGuardian && t.monster.holdsSeal)!;
    expect(guardianTile).toBeDefined();

    // 1. Anti-punishment reduced base stealth: strictly <= max(0, floor(floorAvgStealth) - 2)
    const floorAvg = computeFloorAverageStealth(4, 1);
    expect(guardianTile.monster!.baseStealth ?? guardianTile.monster!.stealth).toBeLessThanOrEqual(
      Math.max(0, Math.floor(floorAvg) - 2),
    );

    // 2. Natural Purple signal: neighbor sees both Red (`danger >= 1`) AND Blue (`exit >= 1`) without double-counting!
    const adjToGuardian = sp.grid
      .flat()
      .find(
        (t) =>
          t.category !== 'VOID' &&
          Math.abs(t.row - guardianTile.row) + Math.abs(t.col - guardianTile.col) === 1,
      )!;
    expect(adjToGuardian.signals.danger).toBeGreaterThanOrEqual(1);
    expect(adjToGuardian.signals.exit).toBeGreaterThanOrEqual(1);
    expect(['purple', 'white']).toContain(adjToGuardian.signals.color);
    const blueBefore = adjToGuardian.signals.exit;

    // 3. Defeating the Seal Guardian in combat breaks the portal seal automatically & removes its Blue signal!
    sp = {
      ...sp,
      hero: {
        ...sp.hero,
        position: { row: adjToGuardian.row, col: adjToGuardian.col },
        power: 20,
      },
    };
    sp = moveHeroByDelta(
      sp,
      guardianTile.row - adjToGuardian.row,
      guardianTile.col - adjToGuardian.col,
    );
    expect(sp.grid[guardianTile.row][guardianTile.col].monster?.defeated).toBe(true);
    expect(sp.floorMechanics.portalSealsBroken).toBe(1);
    expect(sp.floorMechanics.portalSealed).toBe(false);
    expect(sp.grid[adjToGuardian.row][adjToGuardian.col].signals.exit).toBe(blueBefore - 1);
    expect(
      sp.events.some(
        (e) =>
          e.type === 'portal_seal_broken' &&
          e.source === 'guardian' &&
          e.portalUnlocked === true,
      ),
    ).toBe(true);
  });

  it('Parche 9A.1: Staged BFS anti-softlock validation guarantees 100% solvability across 20 seeds of 2-Seal Portals & Chained Complete Secret Rooms', () => {
    let sawTwoSeals = false;
    let sawCompleteSecretRoom = false;

    const nonBossFloors = [4, 6, 7];
    for (let i = 0; i < 20; i += 1) {
      const floor = nonBossFloors[i % nonBossFloors.length];
      const state = createFloor({
        floor,
        seed: 9700 + i * 37,
        job: 'WARRIOR',
        floorConfig: {
          modifiers: {
            portalSeals: 2,
            guardianSeal: true,
            secretSwitch: true,
            secretRoomType: 'chained',
            magicWell: i % 2 === 0,
          },
        },
      });

      const maxAllowed = DUNGEON_BALANCE.maxCriticalPathMonsterPower(floor);
      const report = validateFloorSolvability(
        state.grid,
        state.hero.position,
        state.exitCoord,
        maxAllowed,
      );

      expect(report.solvable).toBe(true);
      expect(report.exitReachable).toBe(true);
      expect(report.reachableSwitches).toBe(report.totalSwitches);
      expect(report.reachableSeals).toBe(report.totalSeals);
      expect(state.floorMechanics.portalSealsTotal).toBe(2);
      expect(state.floorMechanics.portalSealed).toBe(true);

      sawTwoSeals = true;
      const hiddenRoomCells = state.grid
        .flat()
        .filter((t) => t.secretAnnex?.groupId === 'secret-a');
      if (hiddenRoomCells.length >= 5) {
        sawCompleteSecretRoom = true;
      }
    }

    expect(sawTwoSeals).toBe(true);
    expect(sawCompleteSecretRoom).toBe(true);
  });

  it('Rebalance + Tiers 6–7: enforces XP curve (quadratic to Lv 6, +25 linear tail Lv 7+), MP XP multipliers (1.0/1.55/2.0/2.45x), Tier 4–7 stat ranges, and earlier progressive floor distribution', () => {
    // 1. Exact XP formula across levels 1..8 and 1P..4P multipliers
    const expectedBase = [12, 27, 48, 75, 108, 147, 172, 197];
    expectedBase.forEach((xp, idx) => {
      const level = idx + 1;
      expect(getXpForNextLevel(level, 1)).toBe(xp);
      expect(getXpForNextLevel(level, 2)).toBe(Math.round(xp * 1.55));
      expect(getXpForNextLevel(level, 3)).toBe(Math.round(xp * 2.0));
      expect(getXpForNextLevel(level, 4)).toBe(Math.round(xp * 2.45));
    });

    // 2. Monster Tier 4–7 stat ranges
    for (const m of MONSTERS_BY_TIER[4]) {
      expect(m.power).toBeGreaterThanOrEqual(6);
      expect(m.power).toBeLessThanOrEqual(7);
    }
    for (const m of MONSTERS_BY_TIER[5]) {
      expect(m.power).toBeGreaterThanOrEqual(8);
      expect(m.power).toBeLessThanOrEqual(10);
    }
    for (const m of MONSTERS_BY_TIER[6]) {
      expect(m.power).toBeGreaterThanOrEqual(13);
      expect(m.power).toBeLessThanOrEqual(16);
      expect(m.stealth).toBeGreaterThanOrEqual(11);
      expect(m.stealth).toBeLessThanOrEqual(12);
      expect(m.xpReward).toBe(18);
    }
    for (const m of MONSTERS_BY_TIER[7]) {
      expect(m.power).toBeGreaterThanOrEqual(17);
      expect(m.power).toBeLessThanOrEqual(22);
      expect(m.stealth).toBeGreaterThanOrEqual(13);
      expect(m.stealth).toBeLessThanOrEqual(14);
      expect(m.xpReward).toBe(21);
    }

    // 3. Exact configured mixed Tier weight distribution table (same for 1P and 4P!)
    expect(DUNGEON_BALANCE.getMonsterTierWeights(1)).toEqual([
      { tier: 1, weight: 100 },
    ]);
    expect(DUNGEON_BALANCE.getMonsterTierWeights(2)).toEqual([
      { tier: 1, weight: 65 },
      { tier: 2, weight: 35 },
    ]);
    expect(DUNGEON_BALANCE.getMonsterTierWeights(3)).toEqual([
      { tier: 1, weight: 40 },
      { tier: 2, weight: 45 },
      { tier: 3, weight: 15 },
    ]);
    expect(DUNGEON_BALANCE.getMonsterTierWeights(4)).toEqual([
      { tier: 1, weight: 25 },
      { tier: 2, weight: 40 },
      { tier: 3, weight: 30 },
      { tier: 4, weight: 5 },
    ]);
    expect(DUNGEON_BALANCE.getMonsterTierWeights(5)).toEqual([
      { tier: 1, weight: 15 },
      { tier: 2, weight: 30 },
      { tier: 3, weight: 35 },
      { tier: 4, weight: 20 },
    ]);
    expect(DUNGEON_BALANCE.getMonsterTierWeights(6)).toEqual([
      { tier: 1, weight: 10 },
      { tier: 2, weight: 20 },
      { tier: 3, weight: 35 },
      { tier: 4, weight: 25 },
      { tier: 5, weight: 10 },
    ]);
    expect(DUNGEON_BALANCE.getMonsterTierWeights(7)).toEqual(
      DUNGEON_BALANCE.getMonsterTierWeights(6),
    );
    expect(DUNGEON_BALANCE.getMonsterTierWeights(8)).toEqual([
      { tier: 2, weight: 15 },
      { tier: 3, weight: 25 },
      { tier: 4, weight: 30 },
      { tier: 5, weight: 20 },
      { tier: 6, weight: 10 },
    ]);
    expect(DUNGEON_BALANCE.getMonsterTierWeights(9)).toEqual(
      DUNGEON_BALANCE.getMonsterTierWeights(8),
    );
    expect(DUNGEON_BALANCE.getMonsterTierWeights(10)).toEqual([
      { tier: 2, weight: 10 },
      { tier: 3, weight: 20 },
      { tier: 4, weight: 25 },
      { tier: 5, weight: 20 },
      { tier: 6, weight: 15 },
      { tier: 7, weight: 10 },
    ]);
    for (const f of [1, 2, 3, 4, 5, 6, 8, 10]) {
      expect(MULTIPLAYER_SCALING.getCoopMonsterTierWeights(f, 4)).toEqual(
        DUNGEON_BALANCE.getMonsterTierWeights(f),
      );
    }

    // 4. Empirical generation check on Floors 5, 8, and 10+: mixed low+high tiers with 100% BFS solvability!
    const counts5 = new Map<number, number>();
    const counts8 = new Map<number, number>();
    const counts10 = new Map<number, number>();
    for (let i = 0; i < 20; i += 1) {
      const f5 = createFloor({ floor: 5, seed: 9800 + i * 19, job: 'ROGUE' });
      for (const t of f5.grid.flat()) {
        if (t.category === 'DANGER' && t.dangerSubtype === 'MONSTER' && t.monster && !t.monster.isBoss) {
          counts5.set(t.monster.tier, (counts5.get(t.monster.tier) ?? 0) + 1);
        }
      }
      const f8 = createFloor({ floor: 8, seed: 9900 + i * 23, job: 'MAGE' });
      expect(
        hasSafeCriticalPath(
          f8.grid,
          f8.hero.position,
          f8.exitCoord,
          DUNGEON_BALANCE.maxCriticalPathMonsterPower(8),
        ),
      ).toBe(true);
      for (const t of f8.grid.flat()) {
        if (t.category === 'DANGER' && t.dangerSubtype === 'MONSTER' && t.monster) {
          counts8.set(t.monster.tier, (counts8.get(t.monster.tier) ?? 0) + 1);
        }
      }
      const f10 = createFloor({ floor: 10, seed: 9950 + i * 29, job: 'WARRIOR' });
      expect(
        hasSafeCriticalPath(
          f10.grid,
          f10.hero.position,
          f10.exitCoord,
          DUNGEON_BALANCE.maxCriticalPathMonsterPower(10),
        ),
      ).toBe(true);
      for (const t of f10.grid.flat()) {
        if (t.category === 'DANGER' && t.dangerSubtype === 'MONSTER' && t.monster) {
          counts10.set(t.monster.tier, (counts10.get(t.monster.tier) ?? 0) + 1);
        }
      }
    }
    expect(counts5.get(1) ?? 0).toBeGreaterThan(0);
    expect(counts5.get(3) ?? 0).toBeGreaterThan(0);
    expect(counts5.get(4) ?? 0).toBeGreaterThan(0);
    expect(counts5.get(5) ?? 0).toBe(0);
    expect(counts8.get(2) ?? 0).toBeGreaterThan(0);
    expect(counts8.get(6) ?? 0).toBeGreaterThan(0);
    expect(counts8.get(7) ?? 0).toBe(0);
    expect(counts10.get(6) ?? 0).toBeGreaterThan(0);
    expect(counts10.get(7) ?? 0).toBeGreaterThan(0);
  });

  it('Parche 9A.2: Multiplayer horizontal scaling grows map & entities proportionally for 2–4P with ZERO monster stat inflation or Tier advancement and 100% BFS solvability', () => {
    expect(MULTIPLAYER_SCALING.MP_MONSTER_POWER_BONUS).toBe(0);
    expect(MULTIPLAYER_SCALING.MP_MONSTER_STEALTH_BONUS).toBe(0);
    expect(MULTIPLAYER_SCALING.mapScale).toEqual({ 1: 1.0, 2: 1.3, 3: 1.6, 4: 1.9 });
    expect(MULTIPLAYER_SCALING.entityScale).toEqual({ 1: 1.0, 2: 1.35, 3: 1.7, 4: 2.0 });

    // Monotonic scaled dungeon config across 1P -> 2P -> 3P -> 4P
    const p1Cfg = computeScaledDungeonParams(3, 1);
    const p2Cfg = computeScaledDungeonParams(3, 2);
    const p3Cfg = computeScaledDungeonParams(3, 3);
    const p4Cfg = computeScaledDungeonParams(3, 4);
    expect(p1Cfg.gridSize).toBeLessThan(p2Cfg.gridSize);
    expect(p2Cfg.gridSize).toBeLessThan(p3Cfg.gridSize);
    expect(p3Cfg.gridSize).toBeLessThan(p4Cfg.gridSize);
    expect(p1Cfg.powerupCount).toBeLessThan(p2Cfg.powerupCount);
    expect(p2Cfg.powerupCount).toBeLessThan(p3Cfg.powerupCount);
    expect(p3Cfg.powerupCount).toBeLessThan(p4Cfg.powerupCount);

    const makeParty = (n: number) =>
      Array.from({ length: n }, (_, idx) => ({
        id: `p${idx + 1}`,
        name: `Hero${idx + 1}`,
        job: (['WARRIOR', 'ROGUE', 'MAGE', 'CLERIC'] as const)[idx % 4],
      }));

    // Average walkable area & entity counts across 12 seeds on Floor 1 and Floor 4 for 1P..4P
    const avgMetrics = (playerCount: number, floor: number) => {
      let walkable = 0;
      let entities = 0;
      const runs = 12;
      for (let i = 0; i < runs; i += 1) {
        const coop = createCoopFloor(floor, makeParty(playerCount), 9950 + i * 41);
        const flat = coop.grid.flat();
        walkable += flat.filter((t) => t.category !== 'VOID').length;
        entities += flat.filter(
          (t) =>
            t.category === 'DANGER' ||
            t.category === 'POWERUP' ||
            t.category === 'MAGIC_WELL',
        ).length;

        // Verify ZERO monster stat inflation & Floor 1 strictly Tier 1
        for (const t of flat) {
          if (t.category === 'DANGER' && t.dangerSubtype === 'MONSTER' && t.monster) {
            if (floor === 1) {
              expect(t.monster.tier).toBe(1);
            }
            if (!t.monster.isGuardian) {
              const def = MONSTER_CATALOG.find((d) => d.id === t.monster?.definitionId);
              expect(def).toBeDefined();
              expect(t.monster.basePower ?? t.monster.power).toBeLessThanOrEqual(def!.power);
              expect(t.monster.baseStealth ?? t.monster.stealth).toBe(def!.stealth);
            }
          }
        }

        // Verify 100% BFS connectivity & staged anti-softlock solvability even on large 4P maps!
        const maxAllowed = DUNGEON_BALANCE.maxCriticalPathMonsterPower(floor);
        const solvability = validateFloorSolvability(
          coop.grid,
          coop.party[0].position,
          coop.exitCoord,
          maxAllowed,
        );
        expect(solvability.solvable).toBe(true);
        expect(solvability.exitReachable).toBe(true);
      }
      return { walkable: walkable / runs, entities: entities / runs };
    };

    const m1 = avgMetrics(1, 1);
    const m2 = avgMetrics(2, 1);
    const m3 = avgMetrics(3, 1);
    const m4 = avgMetrics(4, 1);

    expect(m2.walkable).toBeGreaterThan(m1.walkable * 1.15);
    expect(m3.walkable).toBeGreaterThan(m2.walkable * 1.1);
    expect(m4.walkable).toBeGreaterThan(m3.walkable * 1.05);

    expect(m2.entities).toBeGreaterThan(m1.entities * 1.15);
    expect(m3.entities).toBeGreaterThan(m2.entities * 1.1);
    expect(m4.entities).toBeGreaterThan(m3.entities * 1.05);

    // Also validate 4P Floor 4 complex mechanics + BFS solvability
    const m4Floor4 = avgMetrics(4, 4);
    expect(m4Floor4.walkable).toBeGreaterThan(m1.walkable * 1.5);
  });

  it('Parche 9A.3: Permanent Stat Cap (base + ceil(level/2)) blocks capped Level-Up & Scrolls while temporary Elixirs ignore cap', () => {
    // Warrior base POWER = 2 -> Lv 1-2 cap = 3, Lv 3-4 cap = 4, Lv 5-6 cap = 5, Lv 7-8 cap = 6
    expect(getPermanentStatCap('WARRIOR', 1, 'power')).toBe(3);
    expect(getPermanentStatCap('WARRIOR', 2, 'power')).toBe(3);
    expect(getPermanentStatCap('WARRIOR', 3, 'power')).toBe(4);
    expect(getPermanentStatCap('WARRIOR', 4, 'power')).toBe(4);
    expect(getPermanentStatCap('WARRIOR', 5, 'power')).toBe(5);
    expect(getNextStatCapRaiseLevel(1)).toBe(3);
    expect(getNextStatCapRaiseLevel(2)).toBe(3);
    expect(getNextStatCapRaiseLevel(3)).toBe(5);
    expect(getNextStatCapRaiseLevel(4)).toBe(5);

    let sp = createFloor({ floor: 1, seed: 9301, job: 'WARRIOR' });
    sp = {
      ...sp,
      hero: {
        ...sp.hero,
        level: 2,
        power: 3, // already at Lv 2 cap (2 + ceil(2/2) = 3)
        pendingLevelUps: 1,
        pendingLevelUpLevels: [2],
        inventory: ['gem_power', 'power_elixir'],
      },
    };
    expect(isPermanentStatAtCap(sp.hero, 'power')).toBe(true);

    // 1. Level-Up choice on capped POWER is rejected without spending pendingLevelUps
    const blockedLvUp = chooseLevelUpUpgrade(sp, 'power');
    expect(blockedLvUp.hero.power).toBe(3);
    expect(blockedLvUp.hero.pendingLevelUps).toBe(1);

    // 2. Permanent Stat Scroll on capped POWER is blocked and NOT consumed!
    const blockedScroll = useInventorySlot(sp, 0);
    expect(blockedScroll.hero.power).toBe(3);
    expect(blockedScroll.hero.inventory).toEqual(['gem_power', 'power_elixir']);
    expect(blockedScroll.events[0]).toMatchObject({
      type: 'consumable_blocked',
      reason: 'stat_cap_reached',
      stat: 'power',
      capLevel: 3,
    });

    // 3. Temporary Power Elixir IGNORES permanent cap (effective POWER rises 3 -> 4!)
    const withElixir = useInventorySlot(sp, 1);
    expect(withElixir.hero.powerElixirActive).toBe(true);
    expect(getEffectivePower(withElixir.hero)).toBe(4);
    expect(withElixir.hero.inventory).toEqual(['gem_power']);
  });

  it('Parche 9A.3: CURSED monsters/traps apply -2 effective POWER, Magic Well cleanses Curse even at full HP/MP, and Mage DISPEL cleanses heroes/monsters/traps', () => {
    let sp = createFloor({
      floor: 3,
      seed: 9302,
      job: 'WARRIOR',
      floorConfig: { modifiers: { magicWell: true, magicWellHeal: { hp: 2, mana: 2 }, sealedPortal: false, hiddenPortal: false, secretSwitch: false } },
    });

    // 1. Defeat a CURSED monster -> Warrior receives Curse (-2 effective POWER, min 1)
    const { row, col } = sp.hero.position;
    const adj = { row, col: col + 1 };
    const cursedDef = MONSTERS_BY_TIER[2][1];
    sp = { ...sp, hero: { ...sp.hero, power: 6, hp: 3, maxHp: 3, mana: 3, maxMana: 3 } };
    sp.grid[adj.row][adj.col].category = 'DANGER';
    sp.grid[adj.row][adj.col].dangerSubtype = 'MONSTER';
    sp.grid[adj.row][adj.col].monster = {
      ...createMonsterInstance(cursedDef, ['CURSED']),
      power: 4,
      revealLevel: 'full',
    };
    sp.grid[adj.row][adj.col].visibility = 'revealed';

    sp = moveHeroByDelta(sp, 0, 1);
    expect(sp.hero.isCursed).toBe(true);
    expect(getEffectivePower(sp.hero)).toBe(4); // 6 - 2 = 4
    expect(sp.events.some((e) => e.type === 'combat_victory' && e.cursedApplied)).toBe(true);

    // Minimum effective POWER floor = 1 even if base power is 2
    expect(getEffectivePower({ ...sp.hero, power: 2, isCursed: true })).toBe(1);

    // 2. Drink from Magic Well while at FULL HP & FULL MP -> still allowed and CLEANSES Curse!
    const wellTile = sp.grid.flat().find((t) => t.category === 'MAGIC_WELL' && t.magicWell && !t.magicWell.used)!;
    expect(wellTile).toBeDefined();
    sp = { ...sp, hero: { ...sp.hero, position: { row: wellTile.row, col: wellTile.col } } };
    sp = drinkMagicWell(sp, { row: wellTile.row, col: wellTile.col });
    expect(sp.hero.isCursed).toBe(false);
    expect(getEffectivePower(sp.hero)).toBe(6);
    expect(sp.events.some((e) => e.type === 'magic_well_drunk' && e.curseCleansed)).toBe(true);

    // 3. Cursed trap detonation applies Curse too
    const trapPos = { row: wellTile.row, col: wellTile.col + 1 };
    if (trapPos.col < sp.grid[0].length) {
      sp.grid[trapPos.row][trapPos.col].category = 'DANGER';
      sp.grid[trapPos.row][trapPos.col].dangerSubtype = 'TRAP';
      sp.grid[trapPos.row][trapPos.col].trapVariant = 'CURSED';
      sp.grid[trapPos.row][trapPos.col].monster = undefined;
      sp.grid[trapPos.row][trapPos.col].disarmed = false;
      sp.grid[trapPos.row][trapPos.col].destroyed = false;
      sp.grid[trapPos.row][trapPos.col].visibility = 'hidden';
      sp.grid[trapPos.row][trapPos.col].sealed = false;

      sp = moveHeroByDelta(sp, 0, 1);
      expect(sp.hero.isCursed).toBe(true);
      expect(sp.events.some((e) => e.type === 'trap_triggered' && e.cursedApplied)).toBe(true);
    }

    // 4. Mage Lv 2 DISPEL (5x5) strips monster traits, purifies revealed cursed trap, and cleanses cursed ally in MP!
    let coop = createCoopFloor(
      3,
      [
        { id: 'mage1', name: 'Vespera', job: 'MAGE' },
        { id: 'war1', name: 'Kaelen', job: 'WARRIOR' },
      ],
      9303,
    );
    const mPos = coop.party[0].position;
    const allyPos = { row: mPos.row, col: mPos.col + 1 };
    const monPos = { row: mPos.row + 2, col: mPos.col }; // dist 2 inside 5x5
    const cursedTrapPos = { row: mPos.row, col: mPos.col + 2 }; // dist 2 inside 5x5

    coop = {
      ...coop,
      party: coop.party.map((m) =>
        m.id === 'mage1'
          ? { ...m, level: 4, mana: 5, maxMana: 5 }
          : { ...m, position: allyPos, isCursed: true },
      ),
    };
    coop.grid[monPos.row][monPos.col].category = 'DANGER';
    coop.grid[monPos.row][monPos.col].dangerSubtype = 'MONSTER';
    coop.grid[monPos.row][monPos.col].monster = {
      ...createMonsterInstance(cursedDef, ['CURSED']),
      revealLevel: 'full',
    };
    coop.grid[monPos.row][monPos.col].visibility = 'revealed';

    coop.grid[cursedTrapPos.row][cursedTrapPos.col].category = 'DANGER';
    coop.grid[cursedTrapPos.row][cursedTrapPos.col].dangerSubtype = 'TRAP';
    coop.grid[cursedTrapPos.row][cursedTrapPos.col].trapVariant = 'CURSED';
    coop.grid[cursedTrapPos.row][cursedTrapPos.col].radarScanned = true;
    coop.grid[cursedTrapPos.row][cursedTrapPos.col].disarmed = false;
    coop.grid[cursedTrapPos.row][cursedTrapPos.col].destroyed = false;
    coop.grid[cursedTrapPos.row][cursedTrapPos.col].visibility = 'hidden';

    const dispelTargets = getDispelTargets(projectGameStateForPlayer(coop, 'mage1'));
    expect(dispelTargets.has(coordKey(allyPos))).toBe(true);
    expect(dispelTargets.has(coordKey(monPos))).toBe(true);
    expect(dispelTargets.has(coordKey(cursedTrapPos))).toBe(true);

    // 4a. Dispel cleanses cursed ally
    coop = coopActivateAbility(coop, 'mage1', 'mage_dispel', allyPos);
    expect(coop.party.find((m) => m.id === 'war1')?.isCursed).toBe(false);
    expect(coop.party.find((m) => m.id === 'mage1')?.mana).toBe(4);

    // 4b. Dispel permanently strips ALL traits from monster
    coop = coopActivateAbility(coop, 'mage1', 'mage_dispel', monPos);
    expect(coop.grid[monPos.row][monPos.col].monster?.abilities).toEqual([]);
    expect(coop.party.find((m) => m.id === 'mage1')?.mana).toBe(3);

    // 4c. Dispel purifies revealed cursed trap into normal trap
    coop = coopActivateAbility(coop, 'mage1', 'mage_dispel', cursedTrapPos);
    expect(coop.grid[cursedTrapPos.row][cursedTrapPos.col].trapVariant).toBe('NORMAL');
    expect(coop.party.find((m) => m.id === 'mage1')?.mana).toBe(2);
  });

  it('Incremento 9A.3+: DRAIN drains -1 MP even on victory (unless dispelled), while ARMORED/BRUTAL stay lossless on victory', () => {
    let sp = createFloor({ floor: 3, seed: 9401, job: 'MAGE' });
    const { row, col } = sp.hero.position;
    const adj = { row, col: col + 1 };

    const drainDef = MONSTERS_BY_TIER[2][0];
    const brutalDef = MONSTERS_BY_TIER[3][0];
    const armoredDef = MONSTERS_BY_TIER[3][1];

    // 1. Defeating a DRAIN monster ALWAYS drains -1 MP
    sp = { ...sp, hero: { ...sp.hero, level: 5, power: 10, hp: 4, maxHp: 4, mana: 5, maxMana: 5 } };
    sp.grid[adj.row][adj.col].category = 'DANGER';
    sp.grid[adj.row][adj.col].dangerSubtype = 'MONSTER';
    sp.grid[adj.row][adj.col].monster = {
      ...createMonsterInstance(drainDef),
      power: 3,
      abilities: ['MANA_DRAIN'],
      revealLevel: 'full',
    };
    sp.grid[adj.row][adj.col].visibility = 'revealed';

    sp = moveHeroByDelta(sp, 0, 1);
    expect(sp.hero.mana).toBe(4);
    expect(sp.hero.hp).toBe(4);
    expect(sp.events.some((e) => e.type === 'combat_victory' && e.manaDrained === 1)).toBe(true);

    // 2. If Mage casts DISPEL first, defeating the former DRAIN monster drains 0 MP
    sp.grid[adj.row][adj.col].category = 'DANGER';
    sp.grid[adj.row][adj.col].dangerSubtype = 'MONSTER';
    sp.grid[adj.row][adj.col].monster = {
      ...createMonsterInstance(drainDef),
      power: 3,
      abilities: ['MANA_DRAIN'],
      revealLevel: 'full',
    };
    sp.grid[adj.row][adj.col].visibility = 'revealed';
    sp = activateJobAbility(sp, 'mage_dispel', adj);
    expect(sp.hero.mana).toBe(3); // 1 MP spent on Dispel
    expect(sp.grid[adj.row][adj.col].monster?.abilities).toEqual([]);

    sp = moveHeroByDelta(sp, 0, 1);
    expect(sp.hero.mana).toBe(3); // 0 MP drained on victory!
    expect(sp.events.some((e) => e.type === 'combat_victory' && !e.manaDrained)).toBe(true);

    // 3. ARMORED & BRUTAL still deal 0 HP / 0 MP penalty on victory
    for (const def of [brutalDef, armoredDef]) {
      sp.grid[adj.row][adj.col].category = 'DANGER';
      sp.grid[adj.row][adj.col].dangerSubtype = 'MONSTER';
      sp.grid[adj.row][adj.col].monster = {
        ...createMonsterInstance(def),
        power: 3,
        abilities: [def === brutalDef ? 'BRUTAL' : 'ARMORED'],
        revealLevel: 'full',
      };
      sp.grid[adj.row][adj.col].visibility = 'revealed';
      const hpBefore = sp.hero.hp;
      const manaBefore = sp.hero.mana;
      sp = moveHeroByDelta(sp, 0, 1);
      expect(sp.hero.hp).toBe(hpBefore);
      expect(sp.hero.mana).toBe(manaBefore);
    }
  });

  it('Incremento 9A.3+: 4 Trap Variants (NORMAL, DEADLY 2 HP, DRAIN 1 HP/-1 MP, CURSED), clean Disarm & expanded Mage DISPEL', () => {
    // 1. Floor 1 traps are strictly NORMAL
    const f1 = createFloor({ floor: 1, seed: 9402, job: 'ROGUE' });
    const f1Traps = f1.grid.flat().filter((t) => t.category === 'DANGER' && t.dangerSubtype === 'TRAP');
    expect(f1Traps.length).toBeGreaterThan(0);
    for (const t of f1Traps) {
      expect(t.trapVariant ?? 'NORMAL').toBe('NORMAL');
    }

    // 2. Floor 5 spawns special variants (DEADLY / DRAIN / CURSED) across seeds
    const seenVariants = new Set<string>();
    for (let s = 9410; s < 9430; s++) {
      const f5 = createFloor({ floor: 5, seed: s, job: 'MAGE' });
      for (const t of f5.grid.flat()) {
        if (t.category === 'DANGER' && t.dangerSubtype === 'TRAP') {
          seenVariants.add(t.trapVariant ?? 'NORMAL');
        }
      }
    }
    expect(seenVariants.has('NORMAL')).toBe(true);
    expect(seenVariants.has('DEADLY')).toBe(true);
    expect(seenVariants.has('DRAIN')).toBe(true);
    expect(seenVariants.has('CURSED')).toBe(true);

    // 3. Stepping on DEADLY deals 2 HP (Shield absorbs 1 first); DRAIN deals 1 HP + -1 MP
    let sp = createFloor({ floor: 3, seed: 9403, job: 'MAGE' });
    sp = { ...sp, hero: { ...sp.hero, level: 4, hp: 5, maxHp: 5, shield: 1, mana: 5, maxMana: 5, lockpicks: 5 } };
    const origin = sp.hero.position;
    const tDeadly = { row: origin.row, col: origin.col + 1 };
    const tDrain = { row: origin.row, col: origin.col + 2 };

    const setTrap = (stateRef: typeof sp, c: { row: number; col: number }, variant: 'NORMAL' | 'DEADLY' | 'DRAIN' | 'CURSED', scanned = false) => {
      const tile = stateRef.grid[c.row][c.col];
      tile.category = 'DANGER';
      tile.dangerSubtype = 'TRAP';
      tile.trapVariant = variant;
      tile.monster = undefined;
      tile.disarmed = false;
      tile.destroyed = false;
      tile.visibility = 'hidden';
      tile.sealed = false;
      tile.radarScanned = scanned;
    };

    setTrap(sp, tDeadly, 'DEADLY', false);
    sp = moveHeroByDelta(sp, 0, 1);
    expect(sp.hero.shield).toBe(0);
    expect(sp.hero.hp).toBe(4); // 2 dmg - 1 shield = 1 HP lost
    expect(sp.events.some((e) => e.type === 'trap_triggered' && e.trapVariant === 'DEADLY' && e.hpLost === 1 && e.shieldAbsorbed === 1)).toBe(true);

    setTrap(sp, tDrain, 'DRAIN', false);
    sp = moveHeroByDelta(sp, 0, 1);
    expect(sp.hero.hp).toBe(3); // 1 HP lost
    expect(sp.hero.mana).toBe(4); // -1 MP drained
    expect(sp.events.some((e) => e.type === 'trap_triggered' && e.trapVariant === 'DRAIN' && e.manaDrained === 1)).toBe(true);

    // 4. Disarming DEADLY / DRAIN / CURSED with Lockpicks neutralizes cleanly (0 HP, 0 MP, 0 Curse)
    const disarmCoord = { row: sp.hero.position.row, col: sp.hero.position.col - 1 };
    for (const v of ['DEADLY', 'DRAIN', 'CURSED'] as const) {
      setTrap(sp, disarmCoord, v, true);
      const hpBefore = sp.hero.hp;
      const manaBefore = sp.hero.mana;
      sp = disableDevice(sp, disarmCoord);
      expect(sp.hero.hp).toBe(hpBefore);
      expect(sp.hero.mana).toBe(manaBefore);
      expect(sp.hero.isCursed).toBe(false);
      expect(sp.grid[disarmCoord.row][disarmCoord.col].disarmed).toBe(true);
    }

    // 5. Mage DISPEL purifies DEADLY, DRAIN, and CURSED revealed traps into NORMAL (and ignores NORMAL)
    for (const v of ['DEADLY', 'DRAIN', 'CURSED'] as const) {
      setTrap(sp, disarmCoord, v, true);
      expect(getDispelTargets(sp).has(coordKey(disarmCoord))).toBe(true);
      sp = activateJobAbility(sp, 'mage_dispel', disarmCoord);
      expect(sp.grid[disarmCoord.row][disarmCoord.col].trapVariant).toBe('NORMAL');
    }
    // Now that it is NORMAL, DISPEL no longer targets it
    expect(getDispelTargets(sp).has(coordKey(disarmCoord))).toBe(false);
  });

  it('Parche Balance+Ítems: Cleanse Elixir is self-only (cleanses own Curse & Blinded, blocked with no_status_ailments when healthy, never strips monster traits)', () => {
    let coop = createCoopFloor(
      3,
      [
        { id: 'p1', name: 'Kaelen', job: 'WARRIOR' },
        { id: 'p2', name: 'Lyra', job: 'ROGUE' },
      ],
      9501,
    );
    const p1Pos = coop.party[0].position;
    const p2Pos = { row: p1Pos.row, col: p1Pos.col + 1 };
    const traitMonPos = { row: p1Pos.row + 1, col: p1Pos.col };
    const drainDef = MONSTERS_BY_TIER[2][0];

    coop = {
      ...coop,
      party: coop.party.map((m) =>
        m.id === 'p1'
          ? { ...m, isCursed: false, isBlinded: false, inventory: ['cleanse_elixir', 'cleanse_elixir'] }
          : { ...m, position: p2Pos, isCursed: true },
      ),
    };
    coop.grid[traitMonPos.row][traitMonPos.col].category = 'DANGER';
    coop.grid[traitMonPos.row][traitMonPos.col].dangerSubtype = 'MONSTER';
    coop.grid[traitMonPos.row][traitMonPos.col].monster = {
      ...createMonsterInstance(drainDef, ['MANA_DRAIN', 'CURSED']),
      revealLevel: 'full',
    };
    coop.grid[traitMonPos.row][traitMonPos.col].visibility = 'revealed';

    // 1. Blocked when caster has no Curse or Blindness (even if ally is cursed or monster has traits!)
    const blocked = coopUseInventorySlot(coop, 'p1', 0, undefined, traitMonPos);
    expect(blocked.party[0].inventory.length).toBe(2);
    expect(blocked.events[0]).toMatchObject({
      type: 'consumable_blocked',
      reason: 'no_status_ailments',
    });
    expect(blocked.grid[traitMonPos.row][traitMonPos.col].monster?.abilities).toEqual(['MANA_DRAIN', 'CURSED']);
    expect(blocked.party.find((m) => m.id === 'p2')?.isCursed).toBe(true);

    // 2. When caster has BOTH Curse and Blindness, using Cleanse Elixir clears both instantly
    coop = {
      ...coop,
      party: coop.party.map((m) => (m.id === 'p1' ? { ...m, isCursed: true, isBlinded: true } : m)),
    };
    coop = coopUseInventorySlot(coop, 'p1', 0);
    expect(coop.party[0].isCursed).toBe(false);
    expect(coop.party[0].isBlinded).toBe(false);
    expect(coop.party[0].inventory.length).toBe(1);
    expect(coop.party.find((m) => m.id === 'p2')?.isCursed).toBe(true); // Ally untouched
  });

  it('Parche Balance+Ítems: Arcane Shield blocks CURSED & DRAIN on victory only when applicable, and blocks secondary effects on bounce/traps without double charge', () => {
    let sp = createFloor({ floor: 3, seed: 9502, job: 'WARRIOR' });
    const { row, col } = sp.hero.position;
    const adj = { row, col: col + 1 };
    const cursedDef = MONSTERS_BY_TIER[2][1];
    const drainDef = MONSTERS_BY_TIER[2][0];

    const placeMon = (
      stateRef: typeof sp,
      def: typeof cursedDef,
      power: number,
      abilities: ('CURSED' | 'MANA_DRAIN')[],
    ) => {
      const tile = stateRef.grid[adj.row][adj.col];
      tile.category = 'DANGER';
      tile.dangerSubtype = 'MONSTER';
      tile.monster = { ...createMonsterInstance(def), power, abilities, revealLevel: 'full' };
      tile.visibility = 'revealed';
      tile.sealed = false;
    };

    // 1. Victory vs CURSED with Shield=1 and NOT cursed -> consumes 1 Shield, blocks Curse!
    sp = { ...sp, hero: { ...sp.hero, power: 10, hp: 3, maxHp: 3, shield: 1, mana: 3, maxMana: 3, isCursed: false } };
    placeMon(sp, cursedDef, 3, ['CURSED']);
    sp = moveHeroByDelta(sp, 0, 1);
    expect(sp.hero.shield).toBe(0);
    expect(sp.hero.isCursed).toBe(false);
    expect(sp.events.some((e) => e.type === 'combat_victory' && e.shieldAbsorbed === 1 && e.shieldBlockedCurse)).toBe(true);

    // 2. Victory vs CURSED with Shield=1 while ALREADY cursed -> does NOT consume Shield!
    sp = { ...sp, hero: { ...sp.hero, shield: 1, isCursed: true } };
    placeMon(sp, cursedDef, 3, ['CURSED']);
    sp = moveHeroByDelta(sp, 0, 1);
    expect(sp.hero.shield).toBe(1);
    expect(sp.hero.isCursed).toBe(true);
    expect(sp.events.some((e) => e.type === 'combat_victory' && !e.shieldAbsorbed)).toBe(true);

    // 3. Victory vs DRAIN with Shield=1 and Mana=3 -> consumes 1 Shield, blocks -1 MP!
    sp = { ...sp, hero: { ...sp.hero, shield: 1, mana: 3, isCursed: false } };
    placeMon(sp, drainDef, 3, ['MANA_DRAIN']);
    sp = moveHeroByDelta(sp, 0, 1);
    expect(sp.hero.shield).toBe(0);
    expect(sp.hero.mana).toBe(3);
    expect(sp.events.some((e) => e.type === 'combat_victory' && e.shieldAbsorbed === 1 && e.shieldBlockedDrain)).toBe(true);

    // 4. Victory vs DRAIN with Shield=1 and Mana=0 -> does NOT consume Shield!
    sp = { ...sp, hero: { ...sp.hero, shield: 1, mana: 0 } };
    placeMon(sp, drainDef, 3, ['MANA_DRAIN']);
    sp = moveHeroByDelta(sp, 0, 1);
    expect(sp.hero.shield).toBe(1);
    expect(sp.hero.mana).toBe(0);
    expect(sp.events.some((e) => e.type === 'combat_victory' && !e.shieldAbsorbed)).toBe(true);

    // 5. Bounce vs DRAIN with Shield=2 and Mana=3 -> consumes ONLY 1 Shield, 0 HP lost, AND blocks -1 MP!
    sp = { ...sp, hero: { ...sp.hero, power: 2, hp: 3, shield: 2, mana: 3 } };
    placeMon(sp, drainDef, 6, ['MANA_DRAIN']);
    sp = moveHeroByDelta(sp, 0, 1);
    expect(sp.hero.shield).toBe(1);
    expect(sp.hero.hp).toBe(3);
    expect(sp.hero.mana).toBe(3);
    expect(sp.events.some((e) => e.type === 'combat_bounce' && e.shieldAbsorbed === 1 && e.manaDrained === 0 && e.shieldBlockedDrain)).toBe(true);

    // 6. Stepping on CURSED trap & DRAIN trap with Shield -> 1 charge absorbs HP AND blocks secondary effect!
    const setTrap = (c: { row: number; col: number }, variant: 'CURSED' | 'DRAIN') => {
      const tile = sp.grid[c.row][c.col];
      tile.category = 'DANGER';
      tile.dangerSubtype = 'TRAP';
      tile.trapVariant = variant;
      tile.monster = undefined;
      tile.disarmed = false;
      tile.destroyed = false;
      tile.visibility = 'hidden';
      tile.sealed = false;
    };

    sp = { ...sp, hero: { ...sp.hero, shield: 2, hp: 3, mana: 3, isCursed: false } };
    setTrap(adj, 'CURSED');
    sp = moveHeroByDelta(sp, 0, 1);
    expect(sp.hero.shield).toBe(1);
    expect(sp.hero.hp).toBe(3);
    expect(sp.hero.isCursed).toBe(false);
    expect(sp.events.some((e) => e.type === 'trap_triggered' && e.shieldAbsorbed === 1 && e.shieldBlockedCurse)).toBe(true);

    const backPos = { row, col };
    setTrap(backPos, 'DRAIN');
    sp = moveHeroByDelta(sp, 0, -1);
    expect(sp.hero.shield).toBe(0);
    expect(sp.hero.hp).toBe(3);
    expect(sp.hero.mana).toBe(3);
    expect(sp.events.some((e) => e.type === 'trap_triggered' && e.shieldAbsorbed === 1 && e.shieldBlockedDrain && !e.manaDrained)).toBe(true);
  });

  it('Parche Variantes+Tiers 6-7: Rogue Lv 3 Shadow Hands consumes 0 lockpicks and never logs broken lockpick on empty tile or hidden monster (SP & MP)', () => {
    let sp = createFloor({ floor: 2, seed: 9601, job: 'ROGUE' });
    sp = { ...sp, hero: { ...sp.hero, level: 3, lockpicks: 3, mana: 4, maxMana: 4 } };
    const { row, col } = sp.hero.position;
    const emptyCoord = { row, col: col + 1 };
    const monCoord = { row: row + 1, col };

    sp.grid[emptyCoord.row][emptyCoord.col].category = 'EMPTY';
    sp.grid[emptyCoord.row][emptyCoord.col].dangerSubtype = undefined;
    sp.grid[emptyCoord.row][emptyCoord.col].monster = undefined;
    sp.grid[emptyCoord.row][emptyCoord.col].visibility = 'hidden';
    sp.grid[emptyCoord.row][emptyCoord.col].sealed = false;

    sp.grid[monCoord.row][monCoord.col].category = 'DANGER';
    sp.grid[monCoord.row][monCoord.col].dangerSubtype = 'MONSTER';
    sp.grid[monCoord.row][monCoord.col].monster = createMonsterInstance(MONSTERS_BY_TIER[2][0]);
    sp.grid[monCoord.row][monCoord.col].visibility = 'hidden';
    sp.grid[monCoord.row][monCoord.col].sealed = false;

    // 1. Shadow Hands on empty tile -> 0 lockpicks spent, -1 MP, proper log message (never "ganzúa rota")
    sp = activateJobAbility(sp, 'shadow_hands', emptyCoord);
    expect(sp.hero.lockpicks).toBe(3);
    expect(sp.hero.mana).toBe(3);
    expect(sp.events.some((e) => e.type === 'lockpick_broken' && e.viaShadowHands === true)).toBe(true);
    const lastEmptyLog = sp.logs[sp.logs.length - 1]?.message ?? '';
    expect(lastEmptyLog).toContain('Sin trampa en esta casilla (sin gastar ganzúa)');
    expect(lastEmptyLog.toLowerCase()).not.toContain('rompió');

    // 2. Shadow Hands on hidden monster -> 0 lockpicks spent, -1 MP, monster revealed, proper log message
    sp = activateJobAbility(sp, 'shadow_hands', monCoord);
    expect(sp.hero.lockpicks).toBe(3);
    expect(sp.hero.mana).toBe(2);
    expect(sp.grid[monCoord.row][monCoord.col].visibility).toBe('revealed');
    expect(sp.events.some((e) => e.type === 'disarm_hit_monster' && e.viaShadowHands === true)).toBe(true);
    const lastMonLog = sp.logs[sp.logs.length - 1]?.message ?? '';
    expect(lastMonLog).toContain('¡Era un monstruo!');
    expect(lastMonLog).toContain('sin gastar ganzúa');
    expect(lastMonLog.toLowerCase()).not.toContain('rota');

    // 3. Same guarantee in Cooperative MP (`coopActivateAbility`)
    let coop = createCoopFloor(2, [{ id: 'r1', name: 'Nyx', job: 'ROGUE' }], 9602);
    coop = {
      ...coop,
      party: coop.party.map((m) => ({ ...m, level: 3, lockpicks: 3, mana: 3, maxMana: 3 })),
    };
    const rPos = coop.party[0].position;
    const mpEmpty = { row: rPos.row, col: rPos.col + 1 };
    coop.grid[mpEmpty.row][mpEmpty.col].category = 'EMPTY';
    coop.grid[mpEmpty.row][mpEmpty.col].dangerSubtype = undefined;
    coop.grid[mpEmpty.row][mpEmpty.col].monster = undefined;
    coop.grid[mpEmpty.row][mpEmpty.col].visibility = 'hidden';

    coop = coopActivateAbility(coop, 'r1', 'shadow_hands', mpEmpty);
    expect(coop.party[0].lockpicks).toBe(3);
    expect(coop.party[0].mana).toBe(2);
    expect(coop.events.some((e) => e.type === 'lockpick_broken' && e.viaShadowHands === true)).toBe(true);
  });

  it('Parche Variantes+Tiers 6-7: procedural monster traits vary per instance of same species, Tier 1 stays common, Floor<=3 caps at 1 trait, and Floor<=5 forbids CURSED+DRAIN combo', () => {
    const speciesVariants = new Map<string, { common: number; traited: number; distinctTraits: Set<string> }>();

    const classicTraitSet = new Set(['BRUTAL', 'ARMORED', 'MANA_DRAIN', 'CURSED', 'BLINDING']);
    for (const floor of [2, 4, 7]) {
      for (let i = 0; i < 20; i += 1) {
        const state = createFloor({ floor, seed: 9700 + floor * 100 + i * 7, job: 'WARRIOR' });
        for (const t of state.grid.flat()) {
          if (t.category === 'DANGER' && t.dangerSubtype === 'MONSTER' && t.monster) {
            const m = t.monster;
            const classicTraits = m.abilities.filter((a) => classicTraitSet.has(a));
            // Tier 1 is always 0 classic procedural traits (Hito 10B room/individual affixes roll separately)
            if (m.tier === 1) {
              expect(classicTraits.length).toBe(0);
            }
            // Early floors (<= 3) cap at max 1 classic procedural trait
            if (floor <= 3) {
              expect(classicTraits.length).toBeLessThanOrEqual(1);
            }
            // Anti-unfair combo: floors <= 5 NEVER combine CURSED + MANA_DRAIN
            if (floor <= 5) {
              expect(
                m.abilities.includes('CURSED') && m.abilities.includes('MANA_DRAIN'),
              ).toBe(false);
            }

            if (m.tier >= 2) {
              let entry = speciesVariants.get(m.definitionId);
              if (!entry) {
                entry = { common: 0, traited: 0, distinctTraits: new Set() };
                speciesVariants.set(m.definitionId, entry);
              }
              if (m.abilities.length === 0) entry.common += 1;
              else {
                entry.traited += 1;
                for (const ab of m.abilities) entry.distinctTraits.add(ab);
              }
            }
          }
        }
      }
    }

    // Confirm Goblin / Skeleton / Golem etc. appear BOTH common (0 traits) AND with multiple varied traits!
    const variedSpecies = Array.from(speciesVariants.values()).filter(
      (s) => s.common > 0 && s.traited > 0 && s.distinctTraits.size >= 3,
    );
    expect(variedSpecies.length).toBeGreaterThanOrEqual(3);
  });

  it('Parche 9A.5: Inventory compaction & getUsedInventorySlots eliminate false "Inventario lleno" after using/dropping a middle slot or syncing sparse arrays', () => {
    // 1. Direct sparse array compaction helper check
    const dirty = ['health_potion', null, 'mana_potion', undefined, 'radar_scroll'] as unknown as (typeof CONSUMABLE_ITEM_IDS)[number][];
    expect(sanitizeInventory(dirty)).toEqual(['health_potion', 'mana_potion', 'radar_scroll']);

    // 2. Use slot 4 of 5 (index 3) and then step onto a new consumable -> MUST pick it up cleanly without "inventory_full"
    let sp = createFloor({ floor: 2, seed: 9811, job: 'WARRIOR' });
    sp = {
      ...sp,
      hero: {
        ...sp.hero,
        hp: 2,
        maxHp: 4,
        inventorySlots: 5,
        inventory: ['mana_potion', 'radar_scroll', 'clarity_elixir', 'health_potion', 'power_elixir'],
      },
    };
    expect(getUsedInventorySlots(sp.hero)).toBe(5);

    // Use slot 4 (index 3 = health_potion) -> 4 items left, strictly compacted
    sp = useInventorySlot(sp, 3);
    expect(sp.hero.inventory).toEqual(['mana_potion', 'radar_scroll', 'clarity_elixir', 'power_elixir']);
    expect(getUsedInventorySlots(sp.hero)).toBe(4);

    // Drop slot 2 (index 1 = radar_scroll) on current revealed tile -> 3 items left, strictly compacted
    sp = dropInventorySlot(sp, 1);
    expect(sp.hero.inventory).toEqual(['mana_potion', 'clarity_elixir', 'power_elixir']);
    expect(getUsedInventorySlots(sp.hero)).toBe(3);

    // Also test a corrupted sparse inventory array (length 5, but only 4 valid items!)
    const { row, col } = sp.hero.position;
    const adj = { row, col: col + 1 };
    sp = {
      ...sp,
      hero: {
        ...sp.hero,
        inventory: ['mana_potion', 'clarity_elixir', 'power_elixir', null as never, 'radar_scroll'],
      },
    };
    expect(getUsedInventorySlots(sp.hero)).toBe(4);
    sp.grid[adj.row][adj.col].category = 'POWERUP';
    sp.grid[adj.row][adj.col].dangerSubtype = undefined;
    sp.grid[adj.row][adj.col].monster = undefined;
    sp.grid[adj.row][adj.col].powerup = { kind: 'consumable', itemId: 'health_potion' };
    sp.grid[adj.row][adj.col].collected = false;
    sp.grid[adj.row][adj.col].visibility = 'revealed';

    sp = moveHeroByDelta(sp, 0, 1);
    expect(sp.events.some((e) => e.type === 'inventory_full')).toBe(false);
    expect(sp.events.some((e) => e.type === 'consumable_collected' && e.itemId === 'health_potion')).toBe(true);
    expect(sp.hero.inventory).toEqual([
      'mana_potion',
      'clarity_elixir',
      'power_elixir',
      'radar_scroll',
      'health_potion',
    ]);
    expect(getUsedInventorySlots(sp.hero)).toBe(5);
  });

  it('Parche 9A.5: Magic Pouch at 8/8 max cap is excluded from rewards/generation, left on floor for MP allies, and converts to +1 Lockpick + +1 MP in SP or full 8/8 party', () => {
    expect(MAX_INVENTORY_SLOTS).toBe(8);

    // 1. Floor generation with excludeMagicPouch NEVER spawns magic_pouch across 25 seeds
    for (let s = 9820; s < 9845; s += 1) {
      const f = createFloor({ floor: 4, seed: s, job: 'ROGUE', excludeMagicPouch: true });
      const hasPouch = f.grid
        .flat()
        .some(
          (t) =>
            t.category === 'POWERUP' &&
            t.powerup?.kind === 'passive' &&
            t.powerup.itemId === 'magic_pouch',
        );
      expect(hasPouch).toBe(false);
    }

    // 2. Single Player at 8/8 stepping on Magic Pouch -> converts into +1 Lockpick and +1 MP (capped at maxMana)
    let sp = createFloor({ floor: 2, seed: 9850, job: 'MAGE' });
    sp = {
      ...sp,
      hero: {
        ...sp.hero,
        inventorySlots: MAX_INVENTORY_SLOTS,
        lockpicks: 2,
        mana: 2,
        maxMana: 4,
      },
    };
    const { row, col } = sp.hero.position;
    const pouchPos = { row, col: col + 1 };
    sp.grid[pouchPos.row][pouchPos.col].category = 'POWERUP';
    sp.grid[pouchPos.row][pouchPos.col].dangerSubtype = undefined;
    sp.grid[pouchPos.row][pouchPos.col].monster = undefined;
    sp.grid[pouchPos.row][pouchPos.col].powerup = { kind: 'passive', itemId: 'magic_pouch' };
    sp.grid[pouchPos.row][pouchPos.col].collected = false;
    sp.grid[pouchPos.row][pouchPos.col].visibility = 'revealed';

    sp = moveHeroByDelta(sp, 0, 1);
    expect(sp.hero.inventorySlots).toBe(8);
    expect(sp.hero.lockpicks).toBe(4);
    expect(sp.hero.mana).toBe(3);
    expect(sp.grid[pouchPos.row][pouchPos.col].collected).toBe(true);
    expect(
      sp.events.some(
        (e) => e.type === 'magic_pouch_converted' && e.lockpicksGained === 2 && e.manaGained === 1,
      ),
    ).toBe(true);

    // 3. Multiplayer: Hero A (8/8) steps on Magic Pouch while Ally B has 5/8 -> left INTACT on floor for Ally B!
    let coop = createCoopFloor(
      2,
      [
        { id: 'p1', name: 'A', job: 'WARRIOR' },
        { id: 'p2', name: 'B', job: 'CLERIC' },
      ],
      9851,
    );
    coop = {
      ...coop,
      party: coop.party.map((m) =>
        m.id === 'p1'
          ? { ...m, inventorySlots: 8, lockpicks: 2, mana: 1, maxMana: 3 }
          : { ...m, inventorySlots: 5 },
      ),
    };
    const p1Pos = coop.party[0].position;
    const mpPouchPos = { row: p1Pos.row, col: p1Pos.col + 1 };
    coop.grid[mpPouchPos.row][mpPouchPos.col].category = 'POWERUP';
    coop.grid[mpPouchPos.row][mpPouchPos.col].dangerSubtype = undefined;
    coop.grid[mpPouchPos.row][mpPouchPos.col].monster = undefined;
    coop.grid[mpPouchPos.row][mpPouchPos.col].powerup = { kind: 'passive', itemId: 'magic_pouch' };
    coop.grid[mpPouchPos.row][mpPouchPos.col].collected = false;
    coop.grid[mpPouchPos.row][mpPouchPos.col].visibility = 'revealed';

    coop = coopMovePlayer(coop, 'p1', 0, 1);
    expect(coop.grid[mpPouchPos.row][mpPouchPos.col].collected).toBe(false);
    expect(coop.party[0].lockpicks).toBe(2);
    expect(coop.events.some((e) => e.type === 'magic_pouch_left_for_party')).toBe(true);

    // 4. Now if Ally B ALSO reaches 8/8 and Hero A steps onto the Magic Pouch -> converts to +1 Lockpick + +1 MP!
    coop = {
      ...coop,
      party: coop.party.map((m) => ({
        ...m,
        position: m.id === 'p1' ? p1Pos : m.position,
        inventorySlots: 8,
      })),
    };
    coop = coopMovePlayer(coop, 'p1', 0, 1);
    expect(coop.grid[mpPouchPos.row][mpPouchPos.col].collected).toBe(true);
    expect(coop.party[0].lockpicks).toBe(4);
    expect(coop.party[0].mana).toBe(2);
    expect(coop.events.some((e) => e.type === 'magic_pouch_converted')).toBe(true);
  });

  it('Parche 9A.5: Weighted item rarity forbids Cleanse Elixir on Floor 1, keeps Permanent Scrolls secret-only, and makes Common items far more frequent than Rare/Epic', () => {
    // 1. Starting supplies NEVER include give_cleanse_elixir
    expect(STARTING_SUPPLY_POOL).not.toContain('give_cleanse_elixir');
    expect(SUPPLY_RARITY_WEIGHTS.give_cleanse_elixir.minFloor).toBe(2);
    expect(ITEM_LOOT_WEIGHTS.find((e) => e.id === 'cleanse_elixir')?.minFloor).toBe(2);

    // 2. Floor 1 yellow loot across 35 seeds NEVER spawns cleanse_elixir or secret stat scrolls
    const f1Counts = new Map<string, number>();
    for (let s = 9860; s < 9895; s += 1) {
      const f1 = createFloor({ floor: 1, seed: s, job: 'WARRIOR' });
      for (const t of f1.grid.flat()) {
        if (t.category === 'POWERUP' && t.powerup && !t.secretAnnex) {
          const key =
            t.powerup.kind === 'lockpicks'
              ? 'lockpicks'
              : t.powerup.kind === 'gold'
                ? 'gold_pouch'
                : t.powerup.itemId;
          f1Counts.set(key, (f1Counts.get(key) ?? 0) + 1);
        }
      }
    }
    expect(f1Counts.get('cleanse_elixir') ?? 0).toBe(0);
    expect(f1Counts.get('gem_power') ?? 0).toBe(0);
    expect(f1Counts.get('gem_perception') ?? 0).toBe(0);
    expect(f1Counts.get('gem_vitality') ?? 0).toBe(0);
    expect(f1Counts.get('gem_mana') ?? 0).toBe(0);

    // 3. Floor 4 yellow loot across 40 seeds DOES spawn cleanse_elixir, and Common > Uncommon > Rare > Epic
    const f4Counts = new Map<string, number>();
    for (let s = 9900; s < 9940; s += 1) {
      const f4 = createFloor({ floor: 4, seed: s, job: 'CLERIC' });
      for (const t of f4.grid.flat()) {
        if (t.category === 'POWERUP' && t.powerup && !t.secretAnnex) {
          const key =
            t.powerup.kind === 'lockpicks'
              ? 'lockpicks'
              : t.powerup.kind === 'gold'
                ? 'gold_pouch'
                : t.powerup.itemId;
          f4Counts.set(key, (f4Counts.get(key) ?? 0) + 1);
        }
      }
    }
    const commonTotal =
      (f4Counts.get('health_potion') ?? 0) +
      (f4Counts.get('mana_potion') ?? 0) +
      (f4Counts.get('lockpicks') ?? 0);
    const rareTotal =
      (f4Counts.get('power_elixir') ?? 0) +
      (f4Counts.get('cleanse_elixir') ?? 0) +
      (f4Counts.get('magic_pouch') ?? 0);
    const epicTotal = f4Counts.get('phoenix_feather') ?? 0;

    expect(f4Counts.get('cleanse_elixir') ?? 0).toBeGreaterThan(0);
    expect(commonTotal).toBeGreaterThan(rareTotal * 2);
    expect(rareTotal).toBeGreaterThan(epicTotal);
  });

  it('Parche 9A.5: BLINDING monsters & traps apply Blinded (-2 PER, min 0), respect Arcane Shield immunity, and are cleansed by Magic Well, Dispel, Cleanse Elixir, and floor descent', () => {
    let sp = createFloor({
      floor: 3,
      seed: 9960,
      job: 'ROGUE',
      floorConfig: {
        modifiers: {
          magicWell: true,
          magicWellHeal: { hp: 2, mana: 2 },
          sealedPortal: false,
          hiddenPortal: false,
          secretSwitch: false,
        },
      },
    });
    const { row, col } = sp.hero.position;
    const adj = { row, col: col + 1 };
    const monDef = MONSTERS_BY_TIER[2][0];

    // 1. Victory vs BLINDING monster applies Blinded (-2 PER, min 0)
    sp = {
      ...sp,
      hero: { ...sp.hero, power: 8, perception: 3, hp: 3, maxHp: 3, mana: 3, maxMana: 3, shield: 0 },
    };
    sp.grid[adj.row][adj.col].category = 'DANGER';
    sp.grid[adj.row][adj.col].dangerSubtype = 'MONSTER';
    sp.grid[adj.row][adj.col].monster = {
      ...createMonsterInstance(monDef, ['BLINDING']),
      power: 3,
      revealLevel: 'full',
    };
    sp.grid[adj.row][adj.col].visibility = 'revealed';

    sp = moveHeroByDelta(sp, 0, 1);
    expect(sp.hero.isBlinded).toBe(true);
    expect(getEffectivePerception(sp.hero)).toBe(1); // 3 - 2 = 1
    expect(getEffectivePerception({ ...sp.hero, perception: 1, isBlinded: true })).toBe(0); // clamped at 0
    expect(sp.events.some((e) => e.type === 'combat_victory' && e.blindedApplied)).toBe(true);

    // 2. Drink from Magic Well at FULL HP & MP -> allowed and CLEANSES Blinded!
    const wellTile = sp.grid.flat().find((t) => t.category === 'MAGIC_WELL' && t.magicWell && !t.magicWell.used)!;
    expect(wellTile).toBeDefined();
    sp = { ...sp, hero: { ...sp.hero, position: { row: wellTile.row, col: wellTile.col } } };
    sp = drinkMagicWell(sp, { row: wellTile.row, col: wellTile.col });
    expect(sp.hero.isBlinded).toBe(false);
    expect(getEffectivePerception(sp.hero)).toBe(3);
    expect(sp.events.some((e) => e.type === 'magic_well_drunk' && e.blindCleansed)).toBe(true);

    // 3. Arcane Shield blocks BLINDING on victory (spends 1 shield only when NOT already blinded)
    const adj2 = { row: wellTile.row, col: wellTile.col + 1 };
    sp = { ...sp, hero: { ...sp.hero, shield: 1, isBlinded: false } };
    sp.grid[adj2.row][adj2.col].category = 'DANGER';
    sp.grid[adj2.row][adj2.col].dangerSubtype = 'MONSTER';
    sp.grid[adj2.row][adj2.col].monster = {
      ...createMonsterInstance(monDef, ['BLINDING']),
      power: 3,
      revealLevel: 'full',
    };
    sp.grid[adj2.row][adj2.col].visibility = 'revealed';
    sp = moveHeroByDelta(sp, 0, 1);
    expect(sp.hero.shield).toBe(0);
    expect(sp.hero.isBlinded).toBe(false);
    expect(sp.events.some((e) => e.type === 'combat_victory' && e.shieldBlockedBlind && e.shieldAbsorbed === 1)).toBe(true);

    // 4. Bounce vs stronger BLINDING monster applies Blinded without shield; with Shield=1 it blocks damage AND Blinded
    sp = { ...sp, hero: { ...sp.hero, power: 2, hp: 3, shield: 1, isBlinded: false } };
    sp.grid[adj2.row][adj2.col].category = 'DANGER';
    sp.grid[adj2.row][adj2.col].dangerSubtype = 'MONSTER';
    sp.grid[adj2.row][adj2.col].monster = {
      ...createMonsterInstance(monDef, ['BLINDING']),
      power: 6,
      revealLevel: 'full',
    };
    sp.grid[adj2.row][adj2.col].visibility = 'revealed';
    sp = moveHeroByDelta(sp, 0, 1);
    expect(sp.hero.shield).toBe(0);
    expect(sp.hero.hp).toBe(3);
    expect(sp.hero.isBlinded).toBe(false);
    expect(sp.events.some((e) => e.type === 'combat_bounce' && e.shieldBlockedBlind)).toBe(true);

    // 5. Stepping on BLINDING trap deals 1 HP + applies Blinded; Cleanse Elixir cleanses Blinded hero & purifies BLINDING trap
    sp = { ...sp, hero: { ...sp.hero, hp: 3, shield: 0, isBlinded: false, inventory: ['cleanse_elixir', 'cleanse_elixir'] } };
    sp.grid[adj2.row][adj2.col].category = 'DANGER';
    sp.grid[adj2.row][adj2.col].dangerSubtype = 'TRAP';
    sp.grid[adj2.row][adj2.col].trapVariant = 'BLINDING';
    sp.grid[adj2.row][adj2.col].monster = undefined;
    sp.grid[adj2.row][adj2.col].disarmed = false;
    sp.grid[adj2.row][adj2.col].destroyed = false;
    sp.grid[adj2.row][adj2.col].visibility = 'hidden';
    sp.grid[adj2.row][adj2.col].sealed = false;

    sp = moveHeroByDelta(sp, 0, 1);
    expect(sp.hero.hp).toBe(2);
    expect(sp.hero.isBlinded).toBe(true);
    expect(sp.events.some((e) => e.type === 'trap_triggered' && e.trapVariant === 'BLINDING' && e.blindedApplied)).toBe(true);

    // Cleanse Elixir (self-only) cures blinded hero immediately
    sp = useInventorySlot(sp, 0);
    expect(sp.hero.isBlinded).toBe(false);

    // Mage Dispel (exclusive role) purifies revealed BLINDING trap into NORMAL
    const trapPos2 = { row: sp.hero.position.row, col: sp.hero.position.col - 1 };
    sp.grid[trapPos2.row][trapPos2.col].category = 'DANGER';
    sp.grid[trapPos2.row][trapPos2.col].dangerSubtype = 'TRAP';
    sp.grid[trapPos2.row][trapPos2.col].trapVariant = 'BLINDING';
    sp.grid[trapPos2.row][trapPos2.col].radarScanned = true;
    sp.grid[trapPos2.row][trapPos2.col].disarmed = false;
    sp.grid[trapPos2.row][trapPos2.col].destroyed = false;
    sp.grid[trapPos2.row][trapPos2.col].visibility = 'hidden';
    const mageView = { ...sp, hero: { ...sp.hero, job: 'MAGE' as const, level: 3, mana: 3 } };
    expect(getDispelTargets(mageView).has(coordKey(trapPos2))).toBe(true);
    const afterDispel = activateJobAbility(mageView, 'mage_dispel', trapPos2);
    expect(afterDispel.grid[trapPos2.row][trapPos2.col].trapVariant).toBe('NORMAL');

    // 6. Disarming BLINDING trap with Lockpick neutralizes cleanly without applying Blinded
    sp.grid[trapPos2.row][trapPos2.col].trapVariant = 'BLINDING';
    sp = { ...sp, hero: { ...sp.hero, lockpicks: 2, isBlinded: false } };
    sp = disableDevice(sp, trapPos2);
    expect(sp.hero.isBlinded).toBe(false);
    expect(sp.grid[trapPos2.row][trapPos2.col].disarmed).toBe(true);

    // 7. Descending to next floor automatically clears Blinded
    sp = { ...sp, hero: { ...sp.hero, isBlinded: true } };
    const nextFloor = advanceToNextFloor(sp);
    expect(nextFloor.hero.isBlinded).toBe(false);
  });

  it('Parche Balance+Ítems+UX: Monster floor/trait XP bonus, Special Trap +2 XP, Venom Vial (-2 POD), Arcane Blessing Scroll (inventory), and Phoenix Feather rename', () => {
    // 1. Phoenix Feather rename preserved with phoenix_scroll ID
    expect(getItemDefinition('phoenix_feather').name).toBe('Pluma de Fénix');

    // 2. Monster XP = tier*3 + floor + activeTraits*3
    const t2Def = MONSTERS_BY_TIER[2][0];
    const plainMon = createMonsterInstance(t2Def, []);
    const doubleTraitMon = createMonsterInstance(t2Def, ['CURSED', 'BLINDING']);
    expect(getMonsterKillXp(plainMon, 1)).toBe(6 + 1); // 7
    expect(getMonsterKillXp(plainMon, 4)).toBe(6 + 4); // 10
    expect(getMonsterKillXp(doubleTraitMon, 4)).toBe(6 + 4 + 6); // 16

    // Actual combat grants exact bonus XP
    let sp = createFloor({ floor: 4, seed: 9971, job: 'ROGUE' });
    const { row, col } = sp.hero.position;
    const monPos = { row, col: col + 1 };
    const trapPos = { row: row + 1, col };
    sp = {
      ...sp,
      hero: {
        ...sp.hero,
        level: 5, // Rogue Lv 5 passive = +3 XP on trap disarm!
        power: 10,
        xp: 0,
        lockpicks: 4,
        shield: 0,
        inventory: ['venom_vial', 'shield_scroll'],
      },
    };
    sp.grid[monPos.row][monPos.col].category = 'DANGER';
    sp.grid[monPos.row][monPos.col].dangerSubtype = 'MONSTER';
    sp.grid[monPos.row][monPos.col].monster = {
      ...createMonsterInstance(t2Def, ['ARMORED']),
      power: 4,
      revealLevel: 'full',
    };
    sp.grid[monPos.row][monPos.col].visibility = 'revealed';

    // 3. Venom Vial reduces revealed monster power permanently by -2 (min 1)
    expect(getVenomVialTargets(sp).has(coordKey(monPos))).toBe(true);
    sp = useInventorySlot(sp, 0, monPos);
    expect(sp.grid[monPos.row][monPos.col].monster?.power).toBe(2); // 4 - 2 = 2
    expect(sp.hero.inventory).toEqual(['shield_scroll']);
    expect(
      sp.events.some(
        (e) =>
          e.type === 'consumable_used' &&
          e.itemId === 'venom_vial' &&
          e.venomPowerLost === 2 &&
          e.venomNewPower === 2,
      ),
    ).toBe(true);

    // Victory against weakened ARMORED monster on floor 4 -> tier*3 (6) + floor (4) + 1 trait (3) = 13 XP
    sp = moveHeroByDelta(sp, 0, 1);
    expect(sp.hero.xp).toBe(13);
    expect(sp.events.some((e) => e.type === 'combat_victory' && e.xpGained === 13)).toBe(true);

    // 4. Special trap disarm grants +2 bonus XP: (2 + floor 4) + 2 special = 8 XP
    sp.grid[trapPos.row][trapPos.col].category = 'DANGER';
    sp.grid[trapPos.row][trapPos.col].dangerSubtype = 'TRAP';
    sp.grid[trapPos.row][trapPos.col].trapVariant = 'DEADLY';
    sp.grid[trapPos.row][trapPos.col].monster = undefined;
    sp.grid[trapPos.row][trapPos.col].disarmed = false;
    sp.grid[trapPos.row][trapPos.col].destroyed = false;
    sp.grid[trapPos.row][trapPos.col].visibility = 'hidden';

    sp = disableDevice(sp, trapPos);
    expect(sp.hero.xp).toBe(13 + 8);
    expect(sp.events.some((e) => e.type === 'trap_disarmed' && e.xpGained === 8)).toBe(true);

    // 5. Scroll of Arcane Blessing grants +1 Shield from inventory and blocks at max_shield (3)
    sp = useInventorySlot(sp, 0);
    expect(sp.hero.shield).toBe(1);
    expect(sp.hero.inventory).toEqual([]);

    const cappedSp = {
      ...sp,
      hero: {
        ...sp.hero,
        shield: JOB_BALANCE.MAX_SHIELD,
        inventory: ['shield_scroll' as const],
      },
    };
    const blockedShield = useInventorySlot(cappedSp, 0);
    expect(blockedShield.hero.shield).toBe(JOB_BALANCE.MAX_SHIELD);
    expect(blockedShield.hero.inventory).toEqual(['shield_scroll']);
    expect(blockedShield.events[0]).toMatchObject({
      type: 'consumable_blocked',
      reason: 'max_shield',
    });

    // 6. Cooperative MP: Venom Vial weakens shadow monster & Scroll of Arcane Blessing is droppable for ally
    let coop = createCoopFloor(
      3,
      [
        { id: 'p1', name: 'A', job: 'WARRIOR' },
        { id: 'p2', name: 'B', job: 'MAGE' },
      ],
      9972,
    );
    const p1Pos = coop.party[0].position;
    const shadowMonPos = { row: p1Pos.row + 2, col: p1Pos.col };
    coop = {
      ...coop,
      party: coop.party.map((m) =>
        m.id === 'p1'
          ? { ...m, inventory: ['venom_vial', 'shield_scroll'] }
          : m,
      ),
    };
    coop.grid[shadowMonPos.row][shadowMonPos.col].category = 'DANGER';
    coop.grid[shadowMonPos.row][shadowMonPos.col].dangerSubtype = 'MONSTER';
    coop.grid[shadowMonPos.row][shadowMonPos.col].monster = {
      ...createMonsterInstance(t2Def, []),
      power: 2,
      revealLevel: 'shadow',
    };
    coop.grid[shadowMonPos.row][shadowMonPos.col].visibility = 'revealed';

    coop = coopUseInventorySlot(coop, 'p1', 0, undefined, shadowMonPos);
    expect(coop.grid[shadowMonPos.row][shadowMonPos.col].monster?.power).toBe(1); // clamped to min 1
    coop = coopDropInventorySlot(coop, 'p1', 0);
    expect(coop.grid[p1Pos.row][p1Pos.col].droppedItem).toBe('shield_scroll');
  });

  it('Hito 9B: Milestone Bosses (Floors 5, 10, 15 & Endless 20), Ritual Altars (Blue Channel), Stun immunity, Portal lock, and BFS Altar reachability', () => {
    expect(EXPEDITION_LENGTH_CONFIG.SHORT.totalFloors).toBe(5);
    expect(EXPEDITION_LENGTH_CONFIG.MEDIUM.totalFloors).toBe(10);
    expect(EXPEDITION_LENGTH_CONFIG.LONG.totalFloors).toBe(15);
    expect(BOSS_BALANCE.isBossFloor(5)).toBe(true);
    expect(BOSS_BALANCE.isBossFloor(10)).toBe(true);
    expect(BOSS_BALANCE.isBossFloor(15)).toBe(true);
    expect(BOSS_BALANCE.isBossFloor(20)).toBe(true);
    expect(BOSS_BALANCE.isBossFloor(6)).toBe(false);

    // 1. Floor 5 — Señor del Ritual: SP base 7 + 2 Strength Altars (+3 each) = 13 -> 10 -> 7
    let f5 = createFloor({ floor: 5, seed: 5501, job: 'WARRIOR', expeditionLength: 'SHORT' });
    expect(f5.floorMechanics.isBossFloor).toBe(true);
    expect(f5.floorMechanics.bossDefeated).toBe(false);
    expect(f5.floorMechanics.portalSealed).toBe(true);
    expect(f5.floorMechanics.ritualAltarsTotal).toBe(2);
    expect(f5.floorMechanics.ritualAltarsRemaining).toBe(2);

    const boss5 = f5.multiTileBosses!.find((b) => b.kind === 'BOSS')!;
    const altars5 = f5.grid
      .flat()
      .filter((t) => t.category === 'SPECIAL' && t.specialFeature?.kind === 'ritual_altar');
    expect(boss5).toBeDefined();
    expect(boss5.size).toBe(3);
    expect(boss5.flanks.length).toBe(4);
    expect(altars5.length).toBe(2);
    expect(boss5.coreMonster.definitionId).toBe('boss_ritual_lord');
    expect(boss5.coreMonster.bossBasePower).toBe(7);
    expect(boss5.coreMonster.bossAltarPowerBonus).toBe(6);
    expect(boss5.coreMonster.power).toBe(13);

    // BFS solvability ensures ALL Ritual Altars are reachable without crossing Boss footprint
    const report5 = validateFloorSolvability(
      f5.grid,
      f5.hero.position,
      f5.exitCoord,
      DUNGEON_BALANCE.maxCriticalPathMonsterPower(5),
    );
    expect(report5.solvable).toBe(true);

    // Warrior Stun can select a revealed Boss limb, but it is immune and costs no Mana.
    const boss5Tile = f5.grid[boss5.flanks[0].row][boss5.flanks[0].col];
    f5 = {
      ...f5,
      hero: {
        ...f5.hero,
        level: 7,
        mana: 5,
        power: 20,
        position: { row: boss5Tile.row, col: Math.max(0, boss5Tile.col - 1) },
      },
    };
    boss5Tile.visibility = 'revealed';
    boss5Tile.monster!.revealLevel = 'full';
    expect(getWarriorStunTargets(f5).has(boss5Tile.id)).toBe(true);
    const stunMana = f5.hero.mana;
    f5 = activateJobAbility(f5, 'warrior_stun', { row: boss5Tile.row, col: boss5Tile.col });
    expect(f5.hero.mana).toBe(stunMana);
    expect(f5.events.some((e) => e.type === 'ability_blocked' && e.reason === 'boss_immune')).toBe(true);

    // Stepping on both Strength Altars drops Boss Core & Flank POWER (-6 total) and stops Blue signal
    for (const altar of altars5) {
      const adjRow = altar.row;
      const adjCol = altar.col > 0 && f5.grid[altar.row][altar.col - 1].category !== 'VOID'
        ? altar.col - 1
        : altar.col + 1;
      const dCol = altar.col - adjCol;
      f5 = { ...f5, hero: { ...f5.hero, position: { row: adjRow, col: adjCol } } };
      f5 = moveHeroByDelta(f5, 0, dCol);
    }
    const boss5AfterAltars = f5.multiTileBosses!.find((b) => b.id === boss5.id)!;
    expect(boss5AfterAltars.coreMonster.power).toBe(7);
    expect(boss5AfterAltars.coreMonster.bossAltarPowerBonus).toBe(0);
    expect(f5.floorMechanics.ritualAltarsRemaining).toBe(0);

    // Portal stays sealed until Boss is defeated
    expect(f5.floorMechanics.portalSealed).toBe(true);

    // Defeat all 4 limbs -> Phase 2 -> defeat Core -> unlocks EXIT portal & SHORT victory!
    for (const flank of boss5AfterAltars.flanks) {
      const fAdjCol = flank.col > 0 && f5.grid[flank.row][flank.col - 1].category !== 'VOID' && !f5.grid[flank.row][flank.col - 1].multiTileRef
        ? flank.col - 1
        : flank.col + 1;
      f5 = {
        ...f5,
        hero: { ...f5.hero, power: 20, position: { row: flank.row, col: fAdjCol } },
      };
      f5 = moveHeroByDelta(f5, 0, flank.col - fAdjCol);
    }
    expect(f5.multiTileBosses!.find((b) => b.id === boss5.id)!.phase).toBe(2);

    const coreAdj = { row: boss5.originRow - 1, col: boss5.originCol + 1 };
    f5 = {
      ...f5,
      hero: { ...f5.hero, power: 20, position: coreAdj },
    };
    f5 = moveHeroByDelta(f5, 1, 0);
    expect(f5.floorMechanics.bossDefeated).toBe(true);
    expect(f5.floorMechanics.portalSealed).toBe(false);
    expect(f5.events.some((e) => e.type === 'boss_defeated' && e.portalUnlocked)).toBe(true);

    // Step onto EXIT and confirm -> SHORT expedition finishes with `expedition_victory`!
    f5.grid[f5.exitCoord.row][f5.exitCoord.col].visibility = 'revealed';
    f5 = { ...f5, hero: { ...f5.hero, position: { ...f5.exitCoord } } };
    f5 = confirmExitPortal(f5);
    expect(f5.status).toBe('expedition_victory');
    expect(f5.infiniteMode).toBe(false);
    expect(f5.events.some((e) => e.type === 'expedition_completed' && e.expeditionLength === 'SHORT')).toBe(true);

    // Choosing Endless Mode sets `infiniteMode = true` and opens normal `floor_cleared` supply choice!
    const endless = continueEndlessMode(f5);
    expect(endless.infiniteMode).toBe(true);
    expect(endless.status).toBe('floor_cleared');

    // 2. Floor 10 — Acechador de las Sombras: 3 Veil Altars (+3 Stealth each: 13 -> 10 -> 7 -> 4)
    let f10 = createFloor({ floor: 10, seed: 5510, job: 'ROGUE', expeditionLength: 'MEDIUM' });
    const boss10 = f10.multiTileBosses!.find((b) => b.kind === 'BOSS')!;
    const altars10 = f10.grid
      .flat()
      .filter((t) => t.category === 'SPECIAL' && t.specialFeature?.kind === 'ritual_altar');
    expect(boss10.coreMonster.definitionId).toBe('boss_shadow_stalker');
    expect(altars10.length).toBe(3);
    expect(boss10.coreMonster.stealth).toBe(13);
    expect(boss10.coreMonster.bossAltarStealthBonus).toBe(9);

    for (const altar of altars10) {
      const adjCol = altar.col > 0 && f10.grid[altar.row][altar.col - 1].category !== 'VOID'
        ? altar.col - 1
        : altar.col + 1;
      f10 = { ...f10, hero: { ...f10.hero, position: { row: altar.row, col: adjCol } } };
      f10 = moveHeroByDelta(f10, 0, altar.col - adjCol);
    }
    const boss10After = f10.multiTileBosses!.find((b) => b.id === boss10.id)!;
    expect(boss10After.coreMonster.stealth).toBe(4);
    expect(boss10After.coreMonster.bossAltarStealthBonus).toBe(0);

    // 3. Floor 15 — Soberano del Abismo: 1 Strength Altar (+3 PWR) + 2 Trait Altars (ARMORED, CURSED)
    let f15 = createFloor({ floor: 15, seed: 5515, job: 'MAGE', expeditionLength: 'LONG' });
    const boss15 = f15.multiTileBosses!.find((b) => b.kind === 'BOSS')!;
    const altars15 = f15.grid
      .flat()
      .filter((t) => t.category === 'SPECIAL' && t.specialFeature?.kind === 'ritual_altar');
    expect(boss15.coreMonster.definitionId).toBe('boss_abyss_sovereign');
    expect(altars15.length).toBe(3);
    expect(boss15.coreMonster.abilities).toContain('ARMORED');
    expect(boss15.coreMonster.abilities).toContain('CURSED');
    expect(boss15.coreMonster.bossAltarPowerBonus).toBe(3);

    for (const altar of altars15) {
      const adjCol = altar.col > 0 && f15.grid[altar.row][altar.col - 1].category !== 'VOID'
        ? altar.col - 1
        : altar.col + 1;
      f15 = { ...f15, hero: { ...f15.hero, position: { row: altar.row, col: adjCol } } };
      f15 = moveHeroByDelta(f15, 0, altar.col - adjCol);
    }
    const weakened15 = f15.multiTileBosses!.find((b) => b.id === boss15.id)!.coreMonster;
    expect(weakened15.abilities).toEqual([]);
    expect(weakened15.bossAltarPowerBonus).toBe(0);

    // 4. Endless Floor 20 Boss rotates to Colossal Dragon (3x3) with +4 base power scaling!
    const f20 = createFloor({ floor: 20, seed: 5520, job: 'WARRIOR', infiniteMode: true });
    const boss20 = f20.multiTileBosses!.find((b) => b.kind === 'BOSS')!;
    expect(['red_dragon', 'crystal_dragon', 'abyssal_dragon']).toContain(boss20.definitionId);
    const base20 = BOSS_CATALOG[boss20.definitionId as keyof typeof BOSS_CATALOG].power;
    expect(boss20.coreMonster.bossBasePower).toBe(
      base20 + BOSS_BALANCE.endlessCyclePowerStep + BOSS_BALANCE.BOSS_SP_POWER_OFFSET,
    );
    const mpBoss = createFloor({
      floor: 5,
      seed: 5521,
      job: 'WARRIOR',
      playerCount: 2,
      expeditionLength: 'SHORT',
    }).multiTileBosses!.find((b) => b.kind === 'BOSS')!.coreMonster;
    expect(mpBoss.bossBasePower).toBe(8);
  });

  it('Hito 9B: Reworked Lv 5 Personal Passives for all 4 Jobs (Warrior heal, Rogue alchemy, Mage 7x7 full reveal, Cleric personal Fortuna)', () => {
    // 1. Mage Lv 5 Runa Arcana (7x7): reveals hidden monster COMPLETELY in 1 single cast (skipping Shadow)
    let mageSp = createFloor({ floor: 3, seed: 5601, job: 'MAGE' });
    mageSp = {
      ...mageSp,
      hero: { ...mageSp.hero, level: 5, mana: 4, maxMana: 4, perception: 1 },
    };
    const mTarget = { row: mageSp.hero.position.row, col: mageSp.hero.position.col + 2 };
    const tDef = MONSTERS_BY_TIER[3][0];
    mageSp.grid[mTarget.row][mTarget.col].category = 'DANGER';
    mageSp.grid[mTarget.row][mTarget.col].dangerSubtype = 'MONSTER';
    mageSp.grid[mTarget.row][mTarget.col].monster = {
      ...createMonsterInstance(tDef, []),
      stealth: 9, // Way above perception 1
      revealLevel: 'hidden',
    };
    mageSp.grid[mTarget.row][mTarget.col].visibility = 'hidden';
    mageSp.grid[mTarget.row][mTarget.col].sealed = false;

    expect(getRuneSealRange(mageSp.hero)).toBe(3);
    mageSp = castRuneSeal(mageSp, mTarget);
    expect(mageSp.grid[mTarget.row][mTarget.col].visibility).toBe('revealed');
    expect(mageSp.grid[mTarget.row][mTarget.col].monster?.revealLevel).toBe('full');
    expect(
      mageSp.events.some(
        (e) => e.type === 'rune_seal_cast' && e.mode === 'inspect_hidden' && e.outcome === 'full',
      ),
    ).toBe(true);

    // 2. Coop MP: Warrior Lv 5 (+1 HP), Mage Lv 5 full-reveals, and Cleric Lv 5 Fortuna triggers personally on any teammate's loot.
    //    while Mage Lv 5 full-reveals in MP too, and Cleric Lv 5 Fortuna triggers personally on ANY teammate's loot!
    let coop = createCoopFloor(
      5,
      [
        { id: 'w1', name: 'Kaelen', job: 'WARRIOR' },
        { id: 'r1', name: 'Nyx', job: 'ROGUE' },
        { id: 'm1', name: 'Lyra', job: 'MAGE' },
        { id: 'c1', name: 'Aurelia', job: 'CLERIC' },
      ],
      5602,
      undefined,
      undefined,
      'SHORT',
      false,
    );

    // Elevate all 4 heroes to Lv 5; hurt Warrior to 2/4 HP; fill Cleric inventory to test floor drop
    coop = {
      ...coop,
      party: coop.party.map((h) => {
        if (h.id === 'w1') return { ...h, level: 5, hp: 2, maxHp: 4, power: 20 };
        if (h.id === 'r1') return { ...h, level: 5, lockpicks: 1 };
        if (h.id === 'm1') return { ...h, level: 5, mana: 4, maxMana: 4 };
        return {
          ...h,
          level: 5,
          inventorySlots: 4,
          inventory: ['health_potion', 'health_potion', 'health_potion', 'health_potion'],
        };
      }),
    };

    // Destroy 1 Ritual Altar -> Warrior heals 2 -> 3 HP; Rogue has no obsolete lockpick passive.
    const altar = coop.grid
      .flat()
      .find((t) => t.category === 'SPECIAL' && t.specialFeature?.kind === 'ritual_altar')!;
    const adjCol = altar.col > 0 && coop.grid[altar.row][altar.col - 1].category !== 'VOID'
      ? altar.col - 1
      : altar.col + 1;
    coop = {
      ...coop,
      party: coop.party.map((h) =>
        h.id === 'w1' ? { ...h, position: { row: altar.row, col: adjCol } } : h,
      ),
    };
    coop = coopMovePlayer(coop, 'w1', 0, altar.col - adjCol);
    expect(coop.party.find((h) => h.id === 'w1')!.hp).toBe(3);
    expect(coop.party.find((h) => h.id === 'r1')!.lockpicks).toBe(1);

    // Mage Lv 5 in MP reveals hidden monster completely in 1 cast
    const mHero = coop.party.find((h) => h.id === 'm1')!;
    const mpTarget = { row: mHero.position.row, col: mHero.position.col + 2 };
    coop.grid[mpTarget.row][mpTarget.col].category = 'DANGER';
    coop.grid[mpTarget.row][mpTarget.col].dangerSubtype = 'MONSTER';
    coop.grid[mpTarget.row][mpTarget.col].monster = {
      ...createMonsterInstance(tDef, []),
      stealth: 10,
      revealLevel: 'hidden',
    };
    coop.grid[mpTarget.row][mpTarget.col].visibility = 'hidden';
    coop.grid[mpTarget.row][mpTarget.col].sealed = false;
    coop = coopCastRuneSeal(coop, 'm1', mpTarget);
    expect(coop.grid[mpTarget.row][mpTarget.col].monster?.revealLevel).toBe('full');

    // Cleric Lv 5 Fortuna: when Cleric inventory is full, bonus drops onto Cleric's tile!
    const clericHero = coop.party.find((h) => h.id === 'c1')!;
    let droppedViaFortuna = false;
    for (let s = 1; s <= 40; s += 1) {
      const testGrid = coop.grid.map((row) => row.map((t) => ({ ...t })));
      testGrid[clericHero.position.row][clericHero.position.col].category = 'EMPTY';
      testGrid[clericHero.position.row][clericHero.position.col].visibility = 'revealed';
      testGrid[clericHero.position.row][clericHero.position.col].droppedItem = undefined;
      const res = rollClericBlessingOfLuck(clericHero, createSeededRNG(s * 97), 5, testGrid);
      if (res.triggered && res.droppedAt) {
        expect(testGrid[res.droppedAt.row][res.droppedAt.col].droppedItem).toBeDefined();
        droppedViaFortuna = true;
        break;
      }
    }
    expect(droppedViaFortuna).toBe(true);

    // Defeat 3x3 Boss (4 limbs -> Phase 2 -> Core) & all 4 confirm EXIT on SHORT -> `expedition_victory`!
    const mpBoss = coop.multiTileBosses!.find((b) => b.kind === 'BOSS')!;
    coop = {
      ...coop,
      floorMechanics: { ...coop.floorMechanics, ritualAltarsRemaining: 0 },
    };
    for (const flank of mpBoss.flanks) {
      const fAdjCol = flank.col > 0 && coop.grid[flank.row][flank.col - 1].category !== 'VOID' && !coop.grid[flank.row][flank.col - 1].multiTileRef
        ? flank.col - 1
        : flank.col + 1;
      coop = {
        ...coop,
        party: coop.party.map((h) =>
          h.id === 'w1' ? { ...h, power: 25, position: { row: flank.row, col: fAdjCol } } : h,
        ),
      };
      coop = coopMovePlayer(coop, 'w1', 0, flank.col - fAdjCol);
    }
    const coreAdj = { row: mpBoss.originRow - 1, col: mpBoss.originCol + 1 };
    coop = {
      ...coop,
      party: coop.party.map((h) =>
        h.id === 'w1' ? { ...h, power: 25, position: coreAdj } : h,
      ),
    };
    coop = coopMovePlayer(coop, 'w1', 1, 0);
    expect(coop.floorMechanics.bossDefeated).toBe(true);
    expect(coop.floorMechanics.portalSealed).toBe(false);

    coop.grid[coop.exitCoord.row][coop.exitCoord.col].visibility = 'revealed';
    coop = {
      ...coop,
      party: coop.party.map((h) => ({ ...h, position: { ...coop.exitCoord } })),
    };
    for (const id of ['w1', 'r1', 'm1', 'c1']) {
      coop = coopConfirmExitPortal(coop, id);
    }
    expect(coop.status).toBe('expedition_victory');
    expect(coop.party.find((h) => h.id === 'r1')!.lockpicks).toBe(1);

    const mpEndless = coopContinueEndlessMode(coop);
    expect(mpEndless.infiniteMode).toBe(true);
    expect(mpEndless.status).toBe('floor_cleared');
  });

  it('Parche Ultimates & Escudo: MAX_SHIELD = 1 binary cap, Mage Lv 7 Antimagic Shield (SP & MP anti-waste), and Rogue Lv 7 Cloak of Shadows', () => {
    // 1. Global MAX_SHIELD = 1 & supplies use give_arcane_blessing_scroll instead of immediate add_1_shield
    expect(JOB_BALANCE.MAX_SHIELD).toBe(1);
    expect(JOB_BALANCE.ROGUE_SHADOW_CHARGES).toBe(4);
    expect(CAMPFIRE_SUPPLY_POOL.some((s) => s.id === 'give_shield_scroll')).toBe(true);
    expect(STARTING_SUPPLY_POOL.some((s) => s.id === 'give_shield_scroll')).toBe(true);
    expect(CAMPFIRE_SUPPLY_POOL.some((s) => (s.id as string) === 'add_1_shield')).toBe(false);
    expect(STARTING_SUPPLY_POOL.some((s) => (s.id as string) === 'add_1_shield')).toBe(false);

    // Arcane Blessing Scroll grants shield=1 when shield=0 and BLOCKS (without consuming) when shield=1
    let sp = createFloor({ floor: 2, seed: 8801, job: 'WARRIOR' });
    sp = {
      ...sp,
      hero: {
        ...sp.hero,
        shield: 0,
        inventory: ['shield_scroll', 'shield_scroll'],
      },
    };
    sp = useInventorySlot(sp, 0);
    expect(sp.hero.shield).toBe(1);
    expect(sp.hero.inventory).toEqual(['shield_scroll']);

    const blockedScroll = useInventorySlot(sp, 0);
    expect(blockedScroll.hero.shield).toBe(1);
    expect(blockedScroll.hero.inventory).toEqual(['shield_scroll']);
    expect(blockedScroll.events[0]).toMatchObject({
      type: 'consumable_blocked',
      reason: 'max_shield',
    });

    // 2. Mage Lv 7 Ultimate: Escudo Antimágico (2 MP) shields ALL living allies (skipping ghosts) & blocks when all living already shielded
    let coop = createCoopFloor(
      4,
      [
        { id: 'm1', name: 'Lyra', job: 'MAGE' },
        { id: 'w1', name: 'Kaelen', job: 'WARRIOR' },
        { id: 'r1', name: 'Nyx', job: 'ROGUE' },
      ],
      8802,
    );
    coop = {
      ...coop,
      party: coop.party.map((h) => {
        if (h.id === 'm1') return { ...h, level: 7, mana: 5, maxMana: 5, shield: 1 };
        if (h.id === 'w1') return { ...h, shield: 0 };
        return { ...h, isGhost: true, hp: 0, shield: 0 };
      }),
    };

    // Even though Mage already has shield=1, Warrior has shield=0 -> allowed!
    coop = coopActivateAbility(coop, 'm1', 'mage_antimagic_shield');
    expect(coop.party.find((h) => h.id === 'm1')!.mana).toBe(3); // spent 2 MP
    expect(coop.party.find((h) => h.id === 'm1')!.shield).toBe(1);
    expect(coop.party.find((h) => h.id === 'w1')!.shield).toBe(1);
    expect(coop.party.find((h) => h.id === 'r1')!.shield).toBe(0); // ghost unchanged
    expect(
      coop.events.some(
        (e) => e.type === 'ability_used' && e.abilityId === 'mage_antimagic_shield',
      ),
    ).toBe(true);

    // Now ALL living members have shield=1 -> blocked without spending Mana!
    const blockedCast = coopActivateAbility(coop, 'm1', 'mage_antimagic_shield');
    expect(blockedCast.party.find((h) => h.id === 'm1')!.mana).toBe(3);
    expect(
      blockedCast.events.some(
        (e) =>
          e.type === 'ability_blocked' &&
          e.abilityId === 'mage_antimagic_shield' &&
          e.reason === 'max_shield',
      ),
    ).toBe(true);

    let rogue = createFloor({ floor: 4, seed: 8803, job: 'ROGUE' });
    const origin = { ...rogue.hero.position };
    const danger = { row: origin.row, col: origin.col + 1 };
    const safe = { row: origin.row, col: origin.col - 1 };
    const t3Def = MONSTERS_BY_TIER[3][0];
    rogue.grid[danger.row][danger.col].category = 'DANGER';
    rogue.grid[danger.row][danger.col].dangerSubtype = 'MONSTER';
    rogue.grid[danger.row][danger.col].monster = {
      ...createMonsterInstance(t3Def, ['CURSED', 'MANA_DRAIN']),
      revealLevel: 'hidden',
    };
    rogue.grid[danger.row][danger.col].visibility = 'hidden';
    rogue.grid[safe.row][safe.col].category = 'EMPTY';
    rogue.grid[safe.row][safe.col].visibility = 'revealed';
    rogue = {
      ...rogue,
      hero: { ...rogue.hero, level: 7, mana: 4, maxMana: 4, position: origin },
    };

    rogue = activateJobAbility(rogue, 'rogue_shadow_cloak');
    expect(rogue.hero.mana).toBe(2);
    expect(rogue.hero.shadowCloakActive).toBe(true);
    expect(rogue.hero.shadowCloakCharges).toBe(4);

    // Cross the hidden monster; it is revealed without combat or its on-hit effects.
    rogue.hero = { ...rogue.hero, mana: 2 };
    rogue = moveHeroByDelta(rogue, 0, 1);
    expect(rogue.hero.position).toEqual(danger);
    expect(rogue.hero.shadowCloakCharges).toBe(3);
    expect(rogue.hero.mana).toBe(2);
    expect(rogue.hero.isCursed).not.toBe(true);
    expect(rogue.grid[danger.row][danger.col].monster?.revealLevel).toBe('full');
    expect(rogue.grid[danger.row][danger.col].monster?.defeated).not.toBe(true);

    // Safe movement consumes no charge; pressing E again cancels without a Mana refund.
    rogue = moveHeroByDelta(rogue, 0, -1);
    rogue = moveHeroByDelta(rogue, 0, -1);
    expect(rogue.hero.shadowCloakCharges).toBe(3);
    rogue = activateJobAbility(rogue, 'rogue_shadow_cloak');
    expect(rogue.hero.shadowCloakActive).toBe(false);
    expect(rogue.hero.shadowCloakCharges).toBe(0);
    expect(rogue.hero.mana).toBe(2);
  });

  it('Master Alchemist: both potions poison for -2 POWER (minimum 1), only for level 5+ Rogues', () => {
    const target = { row: 4, col: 5 };
    const poisonState = (job: 'ROGUE' | 'WARRIOR', level: number, potion: 'health_potion' | 'mana_potion', power: number) => {
      const state = createFloor({ floor: 3, seed: 8710 + level + power, job });
      state.grid[target.row][target.col].category = 'DANGER';
      state.grid[target.row][target.col].dangerSubtype = 'MONSTER';
      state.grid[target.row][target.col].visibility = 'revealed';
      state.grid[target.row][target.col].sealed = false;
      state.grid[target.row][target.col].monster = {
        ...createMonsterInstance(MONSTERS_BY_TIER[3][0]),
        power,
        revealLevel: 'full',
      };
      return {
        ...state,
        hero: {
          ...state.hero,
          level,
          position: { row: target.row, col: target.col - 1 },
          inventory: [potion],
        },
      };
    };

    for (const potion of ['health_potion', 'mana_potion'] as const) {
      const state = poisonState('ROGUE', 5, potion, 4);
      const poisoned = useInventorySlot(state, 0, target);
      expect(poisoned.grid[target.row][target.col].monster?.power).toBe(2);
      expect(poisoned.hero.inventory).toEqual([]);
    }

    const minimum = useInventorySlot(poisonState('ROGUE', 5, 'health_potion', 2), 0, target);
    expect(minimum.grid[target.row][target.col].monster?.power).toBe(1);
    expect(minimum.hero.inventory).toEqual([]);

    for (const [job, level] of [['ROGUE', 4], ['WARRIOR', 5]] as const) {
      const blocked = useInventorySlot(poisonState(job, level, 'health_potion', 4), 0, target);
      expect(blocked.grid[target.row][target.col].monster?.power).toBe(4);
      expect(blocked.hero.inventory).toEqual(['health_potion']);
      expect(blocked.events.some((event) => event.type === 'consumable_blocked')).toBe(true);
    }

    let normalUse = createFloor({ floor: 3, seed: 8719, job: 'ROGUE' });
    normalUse = {
      ...normalUse,
      hero: {
        ...normalUse.hero,
        level: 5,
        hp: 1,
        mana: 1,
        maxHp: 4,
        maxMana: 4,
        inventory: ['health_potion', 'mana_potion'],
      },
    };
    normalUse = useInventorySlot(normalUse, 0);
    normalUse = useInventorySlot(normalUse, 0);
    expect(normalUse.hero.hp).toBe(3);
    expect(normalUse.hero.mana).toBe(3);
  });

  it('Cloak of Shadows protects against hidden traps, preserves the final-charge landing, and costs no charges on safe tiles or altars', () => {
    let state = createFloor({ floor: 4, seed: 8720, job: 'ROGUE' });
    const origin = { ...state.hero.position };
    const trapCoord = { row: origin.row, col: origin.col + 1 };
    state.grid[trapCoord.row][trapCoord.col].category = 'DANGER';
    state.grid[trapCoord.row][trapCoord.col].dangerSubtype = 'TRAP';
    state.grid[trapCoord.row][trapCoord.col].trapVariant = 'DEADLY';
    state.grid[trapCoord.row][trapCoord.col].visibility = 'hidden';
    state.grid[trapCoord.row][trapCoord.col].disarmed = false;
    state.grid[trapCoord.row][trapCoord.col].destroyed = false;
    state = {
      ...state,
      hero: {
        ...state.hero,
        level: 7,
        mana: 4,
        maxMana: 4,
        hp: 3,
        maxHp: 3,
      },
    };
    state = activateJobAbility(state, 'rogue_shadow_cloak');
    state.hero = { ...state.hero, shadowCloakCharges: 1 };

    state = moveHeroByDelta(state, 0, 1);
    expect(state.hero.position).toEqual(trapCoord);
    expect(state.hero.hp).toBe(3);
    expect(state.hero.shadowCloakActive).toBe(true);
    expect(state.hero.shadowCloakCharges).toBe(0);
    expect(state.grid[trapCoord.row][trapCoord.col].visibility).toBe('revealed');
    expect(state.grid[trapCoord.row][trapCoord.col].destroyed).toBe(false);
    expect(state.grid[trapCoord.row][trapCoord.col].disarmed).toBe(false);

    state = moveHeroByDelta(state, 0, -1);
    expect(state.hero.shadowCloakActive).toBe(false);
    expect(state.hero.shadowCloakCharges).toBe(0);

    let altarState = createFloor({ floor: 5, seed: 8721, job: 'ROGUE' });
    const altar = altarState.grid.flat().find(
      (tile) => tile.category === 'SPECIAL' && tile.specialFeature?.kind === 'ritual_altar',
    )!;
    const adjacentCol = altar.col > 0 && altarState.grid[altar.row][altar.col - 1].category !== 'VOID'
      ? altar.col - 1
      : altar.col + 1;
    altarState.grid[altar.row][adjacentCol].category = 'EMPTY';
    altarState.grid[altar.row][adjacentCol].visibility = 'revealed';
    altarState = {
      ...altarState,
      hero: {
        ...altarState.hero,
        level: 7,
        mana: 4,
        maxMana: 4,
        position: { row: altar.row, col: adjacentCol },
      },
    };
    altarState = activateJobAbility(altarState, 'rogue_shadow_cloak');
    altarState = moveHeroByDelta(altarState, 0, altar.col - adjacentCol);
    expect(altarState.hero.shadowCloakActive).toBe(true);
    expect(altarState.hero.shadowCloakCharges).toBe(4);
    expect(altarState.floorMechanics.ritualAltarsRemaining).toBe(1);
  });

  it('Boss floors always place a Magic Well reachable without crossing the Boss; Multiplayer keeps original Boss POWER', () => {
    for (const floor of [5, 10, 15]) {
      const state = createFloor({ floor, seed: 8730 + floor, job: 'WARRIOR' });
      const boss = state.grid.flat().find((tile) => tile.monster?.isBoss)!;
      const bossKey = coordKey({ row: boss.row, col: boss.col });
      const reachable = new Set<string>([coordKey(state.hero.position)]);
      const queue = [state.hero.position];
      for (let index = 0; index < queue.length; index += 1) {
        const current = queue[index];
        for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
          const next = { row: current.row + dr, col: current.col + dc };
          const key = coordKey(next);
          if (
            next.row < 0 ||
            next.row >= state.grid.length ||
            next.col < 0 ||
            next.col >= state.grid[0].length ||
            key === bossKey ||
            reachable.has(key) ||
            state.grid[next.row][next.col].category === 'VOID'
          ) continue;
          reachable.add(key);
          queue.push(next);
        }
      }
      expect(
        state.grid.flat().some(
          (tile) =>
            tile.category === 'MAGIC_WELL' &&
            reachable.has(coordKey({ row: tile.row, col: tile.col })),
        ),
      ).toBe(true);
    }
  });

  it('never places top-tier non-boss monsters on 1-tile corridors or articulation points across multiple seeds and floors', () => {
    const floors = [1, 2, 3, 5, 7, 9];
    const seeds = [101, 202, 303, 404, 505, 606, 707, 808];

    for (const floor of floors) {
      for (const seed of seeds) {
        const state = createFloor({ floor, seed: seed + floor * 31, job: 'WARRIOR' });
        const articulationKeys = computeArticulationPointKeys(state.grid);

        for (const row of state.grid) {
          for (const tile of row) {
            if (!tile.monster || tile.monster.defeated || tile.monster.isBoss) continue;
            if (!isTopTierMonsterForFloor(tile.monster, floor)) continue;

            const coord = { row: tile.row, col: tile.col };
            expect(
              isNarrowCorridorTile(state.grid, coord),
              `Floor ${floor} seed ${seed}: top-tier ${tile.monster.name} spawned in narrow corridor at (${tile.row},${tile.col})`,
            ).toBe(false);
            expect(
              articulationKeys.has(coordKey(coord)),
              `Floor ${floor} seed ${seed}: top-tier ${tile.monster.name} spawned on articulation point at (${tile.row},${tile.col})`,
            ).toBe(false);
          }
        }
      }
    }
  });

  it('allows Rogue to disarm traps revealed by Cloak of Shadows via Disable Device and Shadow Hands (SP & MP)', () => {
    // --- Single Player: Disable Device (lockpick) ---
    let spLock = createFloor({ floor: 4, seed: 9101, job: 'ROGUE' });
    const origin = { ...spLock.hero.position };
    const trapCoord = { row: origin.row, col: origin.col + 1 };
    spLock.grid[trapCoord.row][trapCoord.col].category = 'DANGER';
    spLock.grid[trapCoord.row][trapCoord.col].dangerSubtype = 'TRAP';
    spLock.grid[trapCoord.row][trapCoord.col].trapVariant = 'DEADLY';
    spLock.grid[trapCoord.row][trapCoord.col].visibility = 'hidden';
    spLock.grid[trapCoord.row][trapCoord.col].radarScanned = false;
    spLock.grid[trapCoord.row][trapCoord.col].disarmed = false;
    spLock.grid[trapCoord.row][trapCoord.col].destroyed = false;
    spLock = {
      ...spLock,
      hero: {
        ...spLock.hero,
        level: 7,
        hp: 4,
        maxHp: 4,
        mana: 5,
        maxMana: 5,
        lockpicks: 3,
      },
    };

    spLock = activateJobAbility(spLock, 'rogue_shadow_cloak');
    spLock = moveHeroByDelta(spLock, 0, 1);
    expect(spLock.hero.hp).toBe(4);
    expect(spLock.grid[trapCoord.row][trapCoord.col].visibility).toBe('revealed');
    expect(spLock.grid[trapCoord.row][trapCoord.col].radarScanned).toBe(true);
    expect(spLock.grid[trapCoord.row][trapCoord.col].disarmed).toBe(false);
    expect(spLock.grid[trapCoord.row][trapCoord.col].destroyed).toBe(false);
    // Standing on the revealed active trap should expose it as disarmable
    expect(getDisarmableTileIds(spLock).has(spLock.grid[trapCoord.row][trapCoord.col].id)).toBe(true);

    // Step back adjacent and disarm with Lockpick
    spLock = moveHeroByDelta(spLock, 0, -1);
    expect(getDisarmableTileIds(spLock).has(spLock.grid[trapCoord.row][trapCoord.col].id)).toBe(true);
    const xpBeforeLock = spLock.hero.xp;
    spLock = disableDevice(spLock, trapCoord);
    expect(spLock.grid[trapCoord.row][trapCoord.col].disarmed).toBe(true);
    expect(spLock.hero.lockpicks).toBe(2);
    expect(spLock.hero.xp).toBeGreaterThan(xpBeforeLock);
    expect(spLock.runStats.trapsDisarmed).toBe(1);

    // --- Single Player: Shadow Hands (free disarm, 1 MP, 0 lockpicks) ---
    let spHands = createFloor({ floor: 4, seed: 9102, job: 'ROGUE' });
    const handsOrigin = { ...spHands.hero.position };
    const handsTrap = { row: handsOrigin.row, col: handsOrigin.col + 1 };
    spHands.grid[handsTrap.row][handsTrap.col].category = 'DANGER';
    spHands.grid[handsTrap.row][handsTrap.col].dangerSubtype = 'TRAP';
    spHands.grid[handsTrap.row][handsTrap.col].trapVariant = 'NORMAL';
    spHands.grid[handsTrap.row][handsTrap.col].visibility = 'hidden';
    spHands.grid[handsTrap.row][handsTrap.col].disarmed = false;
    spHands.grid[handsTrap.row][handsTrap.col].destroyed = false;
    spHands = {
      ...spHands,
      hero: {
        ...spHands.hero,
        level: 7,
        hp: 4,
        maxHp: 4,
        mana: 5,
        maxMana: 5,
        lockpicks: 0,
      },
    };
    spHands = activateJobAbility(spHands, 'rogue_shadow_cloak');
    spHands = moveHeroByDelta(spHands, 0, 1);
    spHands = moveHeroByDelta(spHands, 0, -1);
    const manaBeforeHands = spHands.hero.mana;
    spHands = activateJobAbility(spHands, 'shadow_hands', handsTrap);
    expect(spHands.grid[handsTrap.row][handsTrap.col].disarmed).toBe(true);
    expect(spHands.hero.lockpicks).toBe(0);
    expect(spHands.hero.mana).toBe(manaBeforeHands - 1);
    expect(spHands.runStats.trapsDisarmed).toBe(1);

    // --- Multiplayer: Cloak of Shadows -> revealed trap -> coopDisableDevice & coop shadow_hands ---
    let mp = createCoopFloor(
      4,
      [
        { id: 'r1', name: 'Rogue', job: 'ROGUE' },
        { id: 'w1', name: 'Warrior', job: 'WARRIOR' },
      ],
      9103,
    );
    const rPos = { ...mp.party[0].position };
    const mpTrap1 = { row: rPos.row, col: rPos.col + 1 };
    const mpTrap2 = { row: rPos.row + 1, col: rPos.col };
    for (const c of [mpTrap1, mpTrap2]) {
      mp.grid[c.row][c.col].category = 'DANGER';
      mp.grid[c.row][c.col].dangerSubtype = 'TRAP';
      mp.grid[c.row][c.col].trapVariant = 'NORMAL';
      mp.grid[c.row][c.col].visibility = 'hidden';
      mp.grid[c.row][c.col].disarmed = false;
      mp.grid[c.row][c.col].destroyed = false;
    }
    mp = {
      ...mp,
      party: mp.party.map((m) =>
        m.id === 'r1'
          ? { ...m, level: 7, mana: 6, maxMana: 6, hp: 4, maxHp: 4, lockpicks: 2 }
          : m,
      ),
    };
    mp = coopActivateAbility(mp, 'r1', 'rogue_shadow_cloak');
    mp = coopMovePlayer(mp, 'r1', 0, 1); // step onto mpTrap1 with Cloak
    expect(mp.grid[mpTrap1.row][mpTrap1.col].visibility).toBe('revealed');
    expect(mp.grid[mpTrap1.row][mpTrap1.col].radarScanned).toBe(true);
    expect(mp.grid[mpTrap1.row][mpTrap1.col].disarmed).toBe(false);
    expect(mp.grid[mpTrap1.row][mpTrap1.col].destroyed).toBe(false);
    mp = coopMovePlayer(mp, 'r1', 0, -1); // back to rPos
    mp = coopDisableDevice(mp, 'r1', mpTrap1);
    expect(mp.grid[mpTrap1.row][mpTrap1.col].disarmed).toBe(true);
    expect(mp.party.find((m) => m.id === 'r1')!.lockpicks).toBe(1);

    mp = coopMovePlayer(mp, 'r1', 1, 0); // step onto mpTrap2 with Cloak
    expect(mp.grid[mpTrap2.row][mpTrap2.col].visibility).toBe('revealed');
    expect(mp.grid[mpTrap2.row][mpTrap2.col].disarmed).toBe(false);
    mp = coopActivateAbility(mp, 'r1', 'shadow_hands', mpTrap2);
    expect(mp.grid[mpTrap2.row][mpTrap2.col].disarmed).toBe(true);
    expect(mp.party.find((m) => m.id === 'r1')!.lockpicks).toBe(1);
  });

  it('Hito 9D Floor 0 Tutorial: exact radar clues, dynamic color transitions, optional Golem bypass, and anti-softlock safeguards', () => {
    let state = createTutorialFloor('Recluta');
    expect(state.floor).toBe(0);
    expect(state.hero.job).toBe('WARRIOR');
    expect(state.hero.hp).toBe(3);
    expect(state.hero.mana).toBe(3);
    expect(state.hero.power).toBe(2);
    expect(state.hero.perception).toBe(2);
    expect(state.hero.lockpicks).toBe(3);

    // Zone 1: Pure Red `1` surrounding Trap #1 (3,4)
    for (const r of [2, 3, 4]) {
      expect(state.grid[r][3].signals).toEqual({
        danger: 1,
        exit: 0,
        powerup: 0,
        total: 1,
        color: 'red',
      });
    }
    expect(getTutorialFloorStep(state).stepId).toBe('zone1_disarm');

    // Move right to (3,3); stepping onto Trap #1 is blocked with 'trap'
    state = moveHeroByDelta(state, 0, 1); // (3,2)
    state = moveHeroByDelta(state, 0, 1); // (3,3)
    expect(isTutorialHazardBlockedMove(state, 0, 1)).toBe('trap');

    // Disarm Trap #1 -> all Red 1 clues disappear
    state = disableDevice(state, TUTORIAL_FLOOR_COORDS.trap1);
    for (const r of [2, 3, 4]) {
      expect(state.grid[r][3].signals.total).toBe(0);
      expect(state.grid[r][3].signals.color).toBe('none');
    }
    expect(getTutorialFloorStep(state).stepId).toBe('zone2_reach_orange');

    // Zone 2: Advance to (3,6) showing Orange `2` (Trap #2 + Health Potion)
    state = moveHeroByDelta(state, 0, 1); // (3,4)
    state = moveHeroByDelta(state, 0, 1); // (3,5)
    state = moveHeroByDelta(state, 0, 1); // (3,6)
    expect(state.grid[3][6].signals).toEqual({
      danger: 1,
      exit: 0,
      powerup: 1,
      total: 2,
      color: 'orange',
    });
    expect(getTutorialFloorStep(state).stepId).toBe('zone2_cast_rune');

    // Cast Rune on Trap #2 (2,7) -> reveals & seals it
    state = castRuneSeal(state, TUTORIAL_FLOOR_COORDS.trap2);
    expect(state.grid[2][7].radarScanned).toBe(true);
    expect(getTutorialFloorStep(state).stepId).toBe('zone2_disarm_trap2');

    // Disarm Trap #2 -> Orange `2` transforms into Yellow `1`!
    state = disableDevice(state, TUTORIAL_FLOOR_COORDS.trap2);
    expect(state.grid[3][6].signals).toEqual({
      danger: 0,
      exit: 0,
      powerup: 1,
      total: 1,
      color: 'yellow',
    });
    expect(getTutorialFloorStep(state).stepId).toBe('zone2_collect_loot');

    // Collect Mana Potion (4,7) -> Yellow `1` clears
    state = moveHeroByDelta(state, 0, 1); // (3,7)
    state = moveHeroByDelta(state, 1, 0); // (4,7)
    expect(state.grid[4][7].collected).toBe(true);
    expect(state.hero.inventory).toContain('mana_potion');
    expect(state.grid[3][6].signals.total).toBe(0);
    expect(getTutorialFloorStep(state).stepId).toBe('golem_approach_shadow');

    // Return to main corridor & approach optional Golem (POD 5, SIG 3, BRUTAL + CURSED)
    state = moveHeroByDelta(state, -1, 0); // (3,7)
    state = moveHeroByDelta(state, 0, 1); // (3,8)
    state = moveHeroByDelta(state, 0, 1); // (3,9) -> passive perception detects Shadow '?' (3 - 2 = 1)
    expect(state.grid[2][10].monster?.power).toBe(5);
    expect(state.grid[2][10].monster?.stealth).toBe(3);
    expect(state.grid[2][10].monster?.abilities).toEqual(['BRUTAL', 'CURSED']);
    expect(state.grid[2][10].monster?.revealLevel).toBe('shadow');
    expect(getTutorialFloorStep(state).stepId).toBe('golem_cast_rune');

    // Safeguard replenishes Mana during 'golem_cast_rune' if player is at 0 MP
    const zeroMpAtGolem = {
      ...state,
      hero: { ...state.hero, mana: 0 },
    };
    const mpRecovered = enforceTutorialFloorSafeguards(zeroMpAtGolem);
    expect(mpRecovered.replenishedMana).toBe(true);
    expect(mpRecovered.state.hero.mana).toBe(2);

    // Cast Rune on Shadow Golem -> reveals full sprite, POD 5, BRUTAL + CURSED
    state = castRuneSeal(state, TUTORIAL_FLOOR_COORDS.golem);
    expect(state.grid[2][10].monster?.revealLevel).toBe('full');
    expect(getTutorialFloorStep(state, false).stepId).toBe('golem_inspect_tooltip');

    // After inspecting monster tooltip -> step advances to 'golem_bypass'
    expect(getTutorialFloorStep(state, true).stepId).toBe('golem_bypass');
    state = moveHeroByDelta(state, 0, 1); // (3,10)
    expect(isTutorialHazardBlockedMove(state, -1, 0)).toBe('golem');

    // Bypass Golem without fighting -> reach Zone 3 anchor (3,12) showing Purple `2` (Slime + Portal)
    state = moveHeroByDelta(state, 0, 1); // (3,11)
    state = moveHeroByDelta(state, 0, 1); // (3,12)
    expect(state.grid[3][12].signals).toEqual({
      danger: 1,
      exit: 1,
      powerup: 0,
      total: 2,
      color: 'purple',
    });
    expect(state.grid[3][13].monster?.revealLevel).toBe('full');
    expect(getTutorialFloorStep(state, true).stepId).toBe('zone3_defeat_slime');

    // Defeat Slime (POD 1 <= POD 2) -> Purple `2` transforms into Blue `1`!
    state = moveHeroByDelta(state, 0, 1); // attack slime (stays on (3,12))
    expect(state.grid[3][13].monster?.defeated).toBe(true);
    expect(state.hero.hp).toBe(3);
    expect(state.grid[3][12].signals).toEqual({
      danger: 0,
      exit: 1,
      powerup: 0,
      total: 1,
      color: 'blue',
    });
    expect(getTutorialFloorStep(state, true).stepId).toBe('zone3_enter_portal');

    // Enter Portal (4,13) cleanly without triggering Level-Up modal
    state = moveHeroByDelta(state, 0, 1); // (3,13)
    state = moveHeroByDelta(state, 1, 0); // (4,13) EXIT
    expect(state.hero.position).toEqual(TUTORIAL_FLOOR_COORDS.exit);
    const safeguarded = enforceTutorialFloorSafeguards(state);
    expect(safeguarded.state.hero.pendingLevelUps).toBe(0);

    // Safeguard replenishment check: depleted lockpicks/mana/HP auto-recover on Floor 0
    let depleted = createTutorialFloor('Recluta');
    depleted = {
      ...depleted,
      hero: { ...depleted.hero, hp: 0, lockpicks: 0, mana: 0, isGhost: true },
      status: 'lost',
    };
    const recovered = enforceTutorialFloorSafeguards(depleted);
    expect(recovered.state.status).toBe('playing');
    expect(recovered.state.hero.isGhost).toBe(false);
    expect(recovered.state.hero.hp).toBe(3);
    expect(recovered.state.hero.lockpicks).toBe(2);
    expect(recovered.replenishedLockpicks).toBe(true);
  });

  it('Hito 10A: Gold economy (monsters, traps, treasures, floor clear incl. Ghosts) & Lockpick buff (5 start, 2-3 drops, +3 kit)', () => {
    expect(STARTING_LOCKPICKS).toBe(5);
    expect(GOLD_BALANCE.STARTING_GOLD).toBe(10);
    expect(DUNGEON_BALANCE.lockpickBundleMin).toBe(2);
    expect(DUNGEON_BALANCE.lockpickBundleMax).toBe(3);

    let state = createFloor({ floor: 2, seed: 10101, job: 'WARRIOR' });
    expect(state.hero.lockpicks).toBe(5);
    expect(state.hero.gold).toBe(10);

    // +3 lockpicks supply kit
    const supplied = chooseStartingSupply(
      { ...state, status: 'starting_supply' },
      'add_2_lockpicks',
    );
    expect(supplied.hero.lockpicks).toBe(8);

    // Monster kill gold scales by Tier
    const { row, col } = state.hero.position;
    const monPos = { row, col: col + 1 };
    const slime = MONSTER_CATALOG.find((m) => m.tier === 1)!;
    state.grid[monPos.row][monPos.col].category = 'DANGER';
    state.grid[monPos.row][monPos.col].dangerSubtype = 'MONSTER';
    state.grid[monPos.row][monPos.col].monster = {
      definitionId: slime.id,
      name: slime.name,
      tier: 1,
      power: 1,
      stealth: 0,
      damage: 1,
      xpReward: 3,
      visualId: slime.visualId,
      idleAnimation: slime.idleAnimation,
      animationType: slime.animationType,
      abilities: [],
      revealLevel: 'full',
      defeated: false,
    };
    state.grid[monPos.row][monPos.col].visibility = 'revealed';
    state = moveHeroByDelta(state, 0, 1);
    expect(state.hero.gold).toBe(10 + GOLD_BALANCE.monsterKillGoldByTier[1]);

    // Disarming a special trap grants base + bonus gold
    const trapPos = { row: row + 1, col };
    state.grid[trapPos.row][trapPos.col].category = 'DANGER';
    state.grid[trapPos.row][trapPos.col].dangerSubtype = 'TRAP';
    state.grid[trapPos.row][trapPos.col].trapVariant = 'DEADLY';
    state.grid[trapPos.row][trapPos.col].disarmed = false;
    state.grid[trapPos.row][trapPos.col].destroyed = false;
    state.grid[trapPos.row][trapPos.col].visibility = 'hidden';
    const beforeTrapGold = state.hero.gold;
    state = disableDevice(state, trapPos);
    expect(state.hero.gold).toBe(
      beforeTrapGold + GOLD_BALANCE.trapDisarmGoldBase + GOLD_BALANCE.specialTrapDisarmGoldBonus,
    );

    // Gold pouch pickup grants full pouch amount
    const goldPos = { row, col: col - 1 };
    state.grid[goldPos.row][goldPos.col].category = 'POWERUP';
    state.grid[goldPos.row][goldPos.col].dangerSubtype = undefined;
    state.grid[goldPos.row][goldPos.col].monster = undefined;
    state.grid[goldPos.row][goldPos.col].collected = false;
    state.grid[goldPos.row][goldPos.col].powerup = { kind: 'gold', amount: 18 };
    state.grid[goldPos.row][goldPos.col].visibility = 'revealed';
    const beforePouch = state.hero.gold;
    state = moveHeroByDelta(state, 0, -1);
    expect(state.hero.gold).toBe(beforePouch + 18);

    // Floor clear bonus in MP grants floorClearGold to BOTH living hero and Ghost ally
    let coop = createCoopFloor(
      2,
      [
        { id: 'p1', name: 'Alive', job: 'WARRIOR' },
        { id: 'p2', name: 'Fallen', job: 'MAGE' },
      ],
      10102,
    );
    coop = {
      ...coop,
      floorMechanics: {
        ...coop.floorMechanics,
        portalSealed: false,
        portalHidden: false,
        portalKeyCollected: true,
      },
      party: coop.party.map((h) =>
        h.id === 'p1'
          ? { ...h, position: { ...coop.exitCoord }, gold: 10, atExitPortal: false }
          : { ...h, isGhost: true, hp: 0, gold: 15, inventory: ['power_elixir'] },
      ),
    };
    coop.grid[coop.exitCoord.row][coop.exitCoord.col].visibility = 'revealed';
    coop.grid[coop.exitCoord.row][coop.exitCoord.col].portalHidden = false;
    coop = coopConfirmExitPortal(coop, 'p1');
    expect(coop.status).toBe('floor_cleared');
    const expectedFloorGold = GOLD_BALANCE.getFloorClearGold(2);
    expect(coop.party.find((h) => h.id === 'p1')!.gold).toBe(10 + expectedFloorGold);
    const ghost = coop.party.find((h) => h.id === 'p2')!;
    expect(ghost.gold).toBe(15 + expectedFloorGold);
    expect(ghost.shopInventory.some((o) => o.itemId === 'phoenix_feather' && o.isGhostPhoenixGuarantee)).toBe(true);
  });

  it('Hito 10A: Between-floor Shop buy/sell flow unlocks unaffordable items & Ghost auto-revives with Phoenix Feather', () => {
    let sp = createFloor({ floor: 2, seed: 10110, job: 'WARRIOR' });
    sp = {
      ...sp,
      status: 'floor_cleared',
      hero: {
        ...sp.hero,
        gold: 5,
        inventory: ['power_elixir'],
        shopInventory: [
          {
            offerId: 'o1',
            kind: 'consumable',
            itemId: 'health_potion',
            price: 14,
            sold: false,
          },
        ],
      },
      shopOffers: [
        {
          offerId: 'o1',
          kind: 'consumable',
          itemId: 'health_potion',
          price: 14,
          sold: false,
        },
      ],
    };

    // Too expensive before selling
    const blocked = buyShopOffer(sp, 'o1');
    expect(blocked.events.some((e) => e.type === 'shop_blocked' && e.reason === 'insufficient_gold')).toBe(true);
    expect(blocked.hero.shopInventory[0].sold).toBe(false);

    // Selling power_elixir (price 24 -> 50% = 12 gold) raises gold to 17 and enables buying live!
    const afterSell = sellInventoryItemInShop(sp, 0);
    expect(afterSell.hero.gold).toBe(5 + getItemSellPrice('power_elixir'));
    expect(afterSell.hero.inventory).toHaveLength(0);

    const afterBuy = buyShopOffer(afterSell, 'o1');
    expect(afterBuy.hero.gold).toBe(5 + getItemSellPrice('power_elixir') - 14);
    expect(afterBuy.hero.inventory).toContain('health_potion');
    expect(afterBuy.hero.shopInventory[0].sold).toBe(true);

    const descended = finishShopAndDescend(afterBuy, 10111);
    expect(descended.floor).toBe(3);
    expect(descended.status).toBe('playing');

    // Ghost in MP buys guaranteed Phoenix Feather and auto-revives with 3 HP / 3 MP next floor!
    let mp = createCoopFloor(
      3,
      [
        { id: 'alive', name: 'Tank', job: 'WARRIOR' },
        { id: 'ghost', name: 'Wiz', job: 'MAGE' },
      ],
      10112,
    );
    mp = {
      ...mp,
      status: 'floor_cleared',
      party: mp.party.map((h) =>
        h.id === 'ghost'
          ? {
              ...h,
              isGhost: true,
              hp: 0,
              mana: 0,
              maxHp: 3,
              maxMana: 4,
              gold: SHOP_BALANCE.ITEM_PRICES.phoenix_feather,
              shopInventory: [
                {
                  offerId: 'ghost-phx',
                  kind: 'consumable',
                  itemId: 'phoenix_feather',
                  price: SHOP_BALANCE.ITEM_PRICES.phoenix_feather,
                  sold: false,
                  isGhostPhoenixGuarantee: true,
                },
              ],
            }
          : { ...h, shopInventory: [] },
      ),
    };
    mp = coopBuyShopOffer(mp, 'ghost', 'ghost-phx');
    expect(mp.party.find((h) => h.id === 'ghost')!.pendingPhoenixShopRevive).toBe(true);
    mp = coopFinishShop(mp, 'alive', ['alive', 'ghost'], 10113);
    expect(mp.status).toBe('floor_cleared');
    mp = coopFinishShop(mp, 'ghost', ['alive', 'ghost'], 10113);
    expect(mp.floor).toBe(4);
    const revived = mp.party.find((h) => h.id === 'ghost')!;
    expect(revived.isGhost).toBe(false);
    expect(revived.hp).toBe(3);
    expect(revived.mana).toBe(3);
  });

  it('Hito 10A: King Gem stat selection, Runic Equipment Tiers I->II->III cap raises, and Shop filtering at Tier III', () => {
    let state = createFloor({ floor: 4, seed: 10120, job: 'WARRIOR' });
    const baseCapPwr = getPermanentStatCap('WARRIOR', 1, 'power', state.hero.equipment);
    state = {
      ...state,
      hero: {
        ...state.hero,
        inventorySlots: 8,
        inventory: [
          'runic_sword',
          'runic_sword',
          'runic_sword',
          'runic_sword',
          'arcane_lenses',
          'runic_armor',
          'magic_crown',
          'kings_gem',
        ],
      },
    };

    // Upgrade Runic Sword I -> II -> III
    state = useInventorySlot(state, 0);
    expect(state.hero.equipment.sword).toBe(1);
    expect(getPermanentStatCap('WARRIOR', 1, 'power', state.hero.equipment)).toBe(baseCapPwr + 1);
    state = useInventorySlot(state, 0);
    expect(state.hero.equipment.sword).toBe(2);
    state = useInventorySlot(state, 0);
    expect(state.hero.equipment.sword).toBe(3);
    expect(getPermanentStatCap('WARRIOR', 1, 'power', state.hero.equipment)).toBe(baseCapPwr + 3);

    // 4th sword blocked with equipment_max_tier
    state = useInventorySlot(state, 0);
    expect(state.events.some((e) => e.type === 'consumable_blocked' && e.reason === 'equipment_max_tier')).toBe(true);
    expect(state.hero.equipment.sword).toBe(3);

    // Upgrade lenses, armor, crown
    state = useInventorySlot(state, 1); // lenses
    expect(state.hero.equipment.lenses).toBe(1);
    state = useInventorySlot(state, 1); // armor
    expect(state.hero.equipment.armor).toBe(1);
    state = useInventorySlot(state, 1); // crown
    expect(state.hero.equipment.crown).toBe(1);

    // King's Gem boosts chosen permanent stat (+1 power)
    const powerBefore = state.hero.power;
    state = useInventorySlot(state, 1, undefined, 'power');
    expect(state.hero.power).toBe(powerBefore + 1);

    // Shop filters out maxed Tier III Runic Sword
    for (let s = 1; s <= 40; s += 1) {
      const offers = rollShopOffers(createSeededRNG(s), 5, state.hero);
      expect(offers.some((o) => o.itemId === 'runic_sword')).toBe(false);
    }
  });

  it('Hito 10A: Recovery Potion, Scroll of Banish (0 XP, radar update, Boss immune), Scroll of Dispel & Mage DISPEL strip strictly 1 random trait', () => {
    let state = createFloor({ floor: 3, seed: 10130, job: 'MAGE' });
    state = {
      ...state,
      hero: {
        ...state.hero,
        level: 3,
        hp: 1,
        maxHp: 4,
        mana: 1,
        maxMana: 4,
        inventorySlots: 6,
        inventory: ['recovery_potion', 'banish_scroll', 'dispel_scroll'],
      },
    };

    // Recovery Potion restores +2 HP / +2 MP
    state = useInventorySlot(state, 0);
    expect(state.hero.hp).toBe(3);
    expect(state.hero.mana).toBe(3);

    // Place a 2-trait revealed monster at (row, col + 1)
    const { row, col } = state.hero.position;
    const monPos = { row, col: col + 1 };
    const monDef = MONSTER_CATALOG.find((m) => m.tier === 2)!;
    state.grid[monPos.row][monPos.col].category = 'DANGER';
    state.grid[monPos.row][monPos.col].dangerSubtype = 'MONSTER';
    state.grid[monPos.row][monPos.col].monster = {
      definitionId: monDef.id,
      name: monDef.name,
      tier: 2,
      power: 5,
      stealth: 1,
      damage: 1,
      xpReward: 6,
      visualId: monDef.visualId,
      idleAnimation: monDef.idleAnimation,
      animationType: monDef.animationType,
      abilities: ['CURSED', 'MANA_DRAIN'],
      revealLevel: 'full',
      defeated: false,
    };
    state.grid[monPos.row][monPos.col].visibility = 'revealed';

    // Mage DISPEL strips strictly 1 random trait (2 -> 1)
    state = activateJobAbility(state, 'mage_dispel', monPos);
    expect(state.grid[monPos.row][monPos.col].monster!.abilities).toHaveLength(1);
    const firstRemoved = state.events.find((e) => e.type === 'ability_used')?.dispelledTrait;
    expect(firstRemoved === 'CURSED' || firstRemoved === 'MANA_DRAIN').toBe(true);

    // Scroll of Dispel strips the remaining 1 trait (1 -> 0) without spending Mana
    const manaBeforeScroll = state.hero.mana;
    state = useInventorySlot(state, 1, monPos);
    expect(state.hero.mana).toBe(manaBeforeScroll);
    expect(state.grid[monPos.row][monPos.col].monster!.abilities).toHaveLength(0);

    // Scroll of Banish expels the monster with 0 XP and recalculates radar
    const xpBefore = state.hero.xp;
    state = useInventorySlot(state, 0, monPos);
    expect(state.grid[monPos.row][monPos.col].monster!.defeated).toBe(true);
    expect(state.hero.xp).toBe(xpBefore);
    expect(state.grid[row][col].signals.danger).toBe(0);
  });

  it('Hito 10B: spacious formal Room architecture (roomId, MINIBOSS >= 5x5, BOSS >= 7x7 with >= 2 distinct-side entrances, 100% BFS solvability)', () => {
    // Multi-seed regular & miniboss floors
    for (const seed of [101, 202, 303, 404]) {
      const f1 = createFloor({ floor: 1, seed });
      expect(f1.rooms.length).toBeGreaterThanOrEqual(DUNGEON_BALANCE.minRooms);
      for (const room of f1.rooms) {
        expect(room.roomId).toBe(`room-${room.id}`);
        expect(room.bounds).toEqual({
          x: room.col,
          y: room.row,
          width: room.width,
          height: room.height,
        });
        expect(Array.isArray(room.connectedRoomIds)).toBe(true);
        expect(Array.isArray(room.entrances)).toBe(true);
        for (let r = room.row; r < room.row + room.height; r += 1) {
          for (let c = room.col; c < room.col + room.width; c += 1) {
            if (room.role !== 'SECRET') {
              expect(f1.grid[r][c].roomId).toBe(room.roomId);
            }
          }
        }
      }
      // At least one corridor tile has roomId === null
      const corridorTiles = f1.grid.flat().filter((t) => t.category !== 'VOID' && t.roomId === null);
      expect(corridorTiles.length).toBeGreaterThan(0);

      // Floor 3 (MINIBOSS): guaranteed >= 5x5
      const f3 = createFloor({ floor: 3, seed });
      const mbRoom = f3.rooms.find((r) => r.role === 'MINIBOSS');
      expect(mbRoom).toBeDefined();
      expect(mbRoom!.width).toBeGreaterThanOrEqual(ROOM_BALANCE.minibossMinSize);
      expect(mbRoom!.height).toBeGreaterThanOrEqual(ROOM_BALANCE.minibossMinSize);

      // BFS solvability on floor 1 & floor 3
      expect(
        validateFloorSolvability(
          f1.grid,
          f1.hero.position,
          f1.exitCoord,
          DUNGEON_BALANCE.maxCriticalPathMonsterPower(1),
        ).solvable,
      ).toBe(true);
      expect(
        validateFloorSolvability(
          f3.grid,
          f3.hero.position,
          f3.exitCoord,
          DUNGEON_BALANCE.maxCriticalPathMonsterPower(3),
        ).solvable,
      ).toBe(true);
    }

    // Boss floors 5, 10, 15: guaranteed BOSS arena >= 7x7 with >= 2 distinct-side corridor entrances
    for (const floor of [5, 10, 15]) {
      const f = createFloor({ floor, seed: 5000 + floor });
      const bossRoom = f.rooms.find((r) => r.role === 'BOSS');
      expect(bossRoom).toBeDefined();
      expect(bossRoom!.width).toBeGreaterThanOrEqual(ROOM_BALANCE.bossMinSize);
      expect(bossRoom!.height).toBeGreaterThanOrEqual(ROOM_BALANCE.bossMinSize);

      const sides = new Set<string>();
      for (const e of bossRoom!.entrances) {
        if (e.row < bossRoom!.row) sides.add('top');
        else if (e.row >= bossRoom!.row + bossRoom!.height) sides.add('bottom');
        else if (e.col < bossRoom!.col) sides.add('left');
        else if (e.col >= bossRoom!.col + bossRoom!.width) sides.add('right');
      }
      expect(sides.size).toBeGreaterThanOrEqual(ROOM_BALANCE.bossMinDistinctSideEntrances);
    }
  });

  it('Hito 10B: all 6 new affixes (ELITE, CHAMPION, COMMANDER, AMBUSHER, TRAPMASTER, AVATAR) recalculate live on kill & DISPEL', () => {
    const base = createFloor({ floor: 4, seed: 8801, job: 'MAGE' });
    const roomId = 'room-test-affix';
    const size = 7;
    const grid: Tile[][] = Array.from({ length: size }, (_, r) =>
      Array.from({ length: size }, (_, c) => {
        const inside = r >= 1 && r <= 5 && c >= 1 && c <= 5;
        return {
          id: `${r}-${c}`,
          row: r,
          col: c,
          category: (inside ? 'EMPTY' : 'VOID') as Tile['category'],
          roomId: inside ? roomId : undefined,
          visibility: (inside ? 'revealed' : 'hidden') as Tile['visibility'],
          sealed: false,
          disarmed: false,
          destroyed: false,
          collected: false,
          radarScanned: false,
          runeVariant: (r + c) % 8,
          crackVariant: 0,
          signals: { danger: 0, exit: 0, powerup: 0, total: 0, color: 'none' as const },
        };
      }),
    );

    const t1Def = MONSTER_CATALOG.find((m) => m.id === 'slime_indigo')!;
    const t2Def = MONSTER_CATALOG.find((m) => m.id === 'goblin_stalker')!;

    // Place ELITE, CHAMPION, COMMANDER, AMBUSHER, TRAPMASTER, AVATAR + 1 NORMAL trap
    const eliteMon = createMonsterInstance(t1Def, ['ELITE']);
    eliteMon.revealLevel = 'full';
    grid[1][1] = { ...grid[1][1], category: 'DANGER', dangerSubtype: 'MONSTER', monster: eliteMon };

    const champMon = createMonsterInstance(t1Def, ['CHAMPION']);
    champMon.revealLevel = 'full';
    grid[1][3] = { ...grid[1][3], category: 'DANGER', dangerSubtype: 'MONSTER', monster: champMon };

    const cmdMon = createMonsterInstance(t1Def, ['COMMANDER']);
    cmdMon.revealLevel = 'full';
    grid[1][5] = { ...grid[1][5], category: 'DANGER', dangerSubtype: 'MONSTER', monster: cmdMon };

    const ambMon = createMonsterInstance(t1Def, ['AMBUSHER']);
    ambMon.revealLevel = 'full';
    grid[5][1] = { ...grid[5][1], category: 'DANGER', dangerSubtype: 'MONSTER', monster: ambMon };

    const tmMon = createMonsterInstance(t1Def, ['TRAPMASTER']);
    tmMon.revealLevel = 'full';
    grid[5][3] = { ...grid[5][3], category: 'DANGER', dangerSubtype: 'MONSTER', monster: tmMon };

    const avMon = createMonsterInstance(t2Def, ['AVATAR']);
    avMon.revealLevel = 'full';
    grid[5][5] = { ...grid[5][5], category: 'DANGER', dangerSubtype: 'MONSTER', monster: avMon };

    // Trap starts NORMAL; TRAPMASTER upgrades it!
    grid[3][3] = {
      ...grid[3][3],
      category: 'DANGER',
      dangerSubtype: 'TRAP',
      trapVariant: 'NORMAL',
      radarScanned: true,
    };

    recalculateRoomAffixAuras(grid, roomId);

    // ELITE = base(1) + 1(ELITE) + 1(COMMANDER) = 3; CHAMPION = base(1) + 2(CHAMPION) + 1(COMMANDER) = 4
    expect(eliteMon.power).toBe(t1Def.power + 1 + 1);
    expect(champMon.power).toBe(t1Def.power + 2 + 1);
    // AVATAR = base + 1(COMMANDER) + 5(other living allies)
    expect(avMon.power).toBe(t2Def.power + 1 + 5);
    expect(getEffectiveMonsterPower(grid, { row: 5, col: 5 }, avMon)).toBe(t2Def.power + 6);
    // AMBUSHER grants +1 STEALTH to siblings (not self)
    expect(eliteMon.stealth).toBe(t1Def.stealth + 1);
    expect(ambMon.stealth).toBe(t1Def.stealth);
    expect(getEffectiveMonsterStealth(grid, { row: 1, col: 1 }, eliteMon)).toBe(t1Def.stealth + 1);
    // TRAPMASTER upgraded the NORMAL trap
    expect(grid[3][3].trapVariant).not.toBe('NORMAL');
    expect(grid[3][3].trapmasterUpgraded).toBe(true);
    // XP & Gold bonuses for ELITE vs CHAMPION
    expect(getMonsterKillXp(champMon, 4)).toBeGreaterThan(getMonsterKillXp(eliteMon, 4));
    expect(getMonsterKillGold(champMon)).toBeGreaterThan(getMonsterKillGold(eliteMon));

    // DISPEL COMMANDER -> removes COMMANDER aura immediately across the room!
    let state: GameState = {
      ...base,
      grid,
      rooms: [
        {
          id: 0,
          roomId,
          row: 1,
          col: 1,
          height: 5,
          width: 5,
          center: { row: 3, col: 3 },
          bounds: { x: 1, y: 1, width: 5, height: 5 },
          role: 'MINIBOSS',
          connectedRoomIds: [],
          entrances: [],
          biomeEffect: null,
          effectActive: false,
        },
      ],
      hero: {
        ...base.hero,
        job: 'MAGE',
        level: 5,
        position: { row: 3, col: 4 },
        power: 10,
        perception: t1Def.stealth,
        mana: 6,
        maxMana: 6,
      },
      party: [],
    };
    state.party = [state.hero];

    // Dispel COMMANDER at (1, 5)
    state = activateJobAbility(state, 'mage_dispel', { row: 1, col: 5 });
    expect(state.grid[1][5].monster!.abilities).not.toContain('COMMANDER');
    expect(state.grid[1][1].monster!.power).toBe(t1Def.power + 1); // lost +1 COMMANDER bonus
    expect(state.grid[5][5].monster!.power).toBe(t2Def.power + 5); // still has 5 living allies

    // Dispel TRAPMASTER at (5, 3) -> trap reverts to NORMAL immediately!
    state = activateJobAbility(state, 'mage_dispel', { row: 5, col: 3 });
    expect(state.grid[5][3].monster!.abilities).not.toContain('TRAPMASTER');
    expect(state.grid[3][3].trapVariant).toBe('NORMAL');
    expect(state.grid[3][3].trapmasterUpgraded).toBe(false);

    // Put a hidden monster adjacent to hero at (2, 4) with stealth = hero.perception (normally revealed, hidden while AMBUSHER lives!)
    const adjHidden = createMonsterInstance(t1Def, []);
    adjHidden.baseStealth = t1Def.stealth;
    adjHidden.stealth = t1Def.stealth;
    adjHidden.revealLevel = 'hidden';
    state.grid[2][4] = {
      ...state.grid[2][4],
      category: 'DANGER',
      dangerSubtype: 'MONSTER',
      visibility: 'hidden',
      monster: adjHidden,
    };
    recalculateRoomAffixAuras(state.grid, roomId);
    expect(state.grid[2][4].monster!.stealth).toBe(t1Def.stealth + 1);

    // Dispel AMBUSHER at (5, 1) (with Scroll of Dispel so out of Mage Q range is fine)
    state = {
      ...state,
      hero: { ...state.hero, position: { row: 3, col: 2 }, inventory: ['dispel_scroll'] },
    };
    state.party = [state.hero];
    // Move hero near (5, 1) for 5x5 range
    state = {
      ...state,
      hero: { ...state.hero, position: { row: 3, col: 3 } },
    };
    state.party = [state.hero];
    state = useInventorySlot(state, 0, { row: 5, col: 1 });
    expect(state.grid[5][1].monster!.abilities).not.toContain('AMBUSHER');
    expect(state.grid[2][4].monster!.stealth).toBe(t1Def.stealth);
    // Passive perception immediately revealed the adjacent monster whose stealth dropped!
    expect(state.grid[2][4].monster!.revealLevel).toBe('full');

    // Kill ELITE at (1, 1) -> AVATAR loses -1 POWER (ally count drops 6 -> 5)
    state = {
      ...state,
      hero: { ...state.hero, position: { row: 1, col: 2 }, power: 20 },
    };
    state.party = [state.hero];
    state = moveHeroByDelta(state, 0, -1);
    expect(state.grid[1][1].monster!.defeated).toBe(true);
    expect(state.grid[5][5].monster!.power).toBe(t2Def.power + 5); // 6->5 other living allies (including adjHidden)
  });

  it('Hito 10C: Floor 1 has 0 affected biome rooms & 0% Tier-1 penalty; Tiers 1–6 and MAX_AFFECTED_ROOMS_BY_FLOOR hold across floors', () => {
    expect(getTier1DensityCompensation(1, 1)).toBe(0);
    expect(getTier1DensityCompensation(2, 1)).toBeGreaterThan(0);
    expect(getTier1DensityCompensation(4, 2)).toBe(0);

    for (const seed of [11, 22, 33, 44]) {
      const f1 = createFloor({ floor: 1, seed });
      expect(f1.rooms.filter((r) => r.effectActive).length).toBe(0);
      expect(f1.floorMechanics.activeBiomeEffects).toHaveLength(0);
      expect(f1.floorMechanics.biomeTier).toBeGreaterThanOrEqual(1);
      expect(f1.floorMechanics.biomeTier).toBeLessThanOrEqual(2);

      for (const floor of [3, 4, 7, 9, 12, 14]) {
        const f = createFloor({ floor, seed: seed * 100 + floor });
        const [minT, maxT] = getBiomeTierRangeForFloor(floor);
        expect(f.floorMechanics.biomeTier).toBeGreaterThanOrEqual(minT);
        expect(f.floorMechanics.biomeTier).toBeLessThanOrEqual(maxT);
        const affected = f.rooms.filter((r) => r.effectActive).length;
        const range = getAffectedRoomCountRange(floor);
        if (f.floorMechanics.biomeTier > 1) {
          expect(affected).toBeGreaterThanOrEqual(range.min);
          expect(affected).toBeLessThanOrEqual(range.max);
        } else {
          expect(affected).toBe(0);
        }
      }
    }
  });

  it('Hito 10C: biome_altar disables DARKNESS, OVERGROWTH (+1 STL), SILENCE_ZONE (+1 MP), SPORE_FOG, and CRYSTAL_MIRROR live', () => {
    const base = createFloor({ floor: 4, seed: 12001, job: 'MAGE' });
    const roomId = 'room-bio-test';
    const size = 6;
    const grid: Tile[][] = Array.from({ length: size }, (_, r) =>
      Array.from({ length: size }, (_, c) => ({
        id: `${r}-${c}`,
        row: r,
        col: c,
        category: (r >= 1 && r <= 4 && c >= 1 && c <= 4 ? 'EMPTY' : 'VOID') as Tile['category'],
        roomId: r >= 1 && r <= 4 && c >= 1 && c <= 4 ? roomId : undefined,
        visibility: 'revealed' as const,
        sealed: false,
        disarmed: false,
        destroyed: false,
        collected: false,
        radarScanned: false,
        runeVariant: 0,
        crackVariant: 0,
        signals: { danger: 0, exit: 0, powerup: 0, total: 0, color: 'none' as const },
      })),
    );

    const t1Def = MONSTER_CATALOG.find((m) => m.id === 'slime_indigo')!;
    const mon = createMonsterInstance(t1Def, []);
    mon.revealLevel = 'hidden';
    grid[1][1] = { ...grid[1][1], category: 'DANGER', dangerSubtype: 'MONSTER', visibility: 'hidden', monster: mon };

    // Put a mirror tile at (2, 2) reflecting (1, 2) (which is adjacent to the monster at (1, 1) -> danger=1)
    grid[2][2] = { ...grid[2][2], isMirrorTile: true, mirrorSource: { row: 1, col: 2 } };
    // Put a hidden tile at (4, 4) for Rune cost testing
    grid[4][4].visibility = 'hidden';
    // Put biome_altar at (2, 3) disabling OVERGROWTH
    grid[2][3] = {
      ...grid[2][3],
      category: 'SPECIAL',
      specialFeature: {
        kind: 'biome_altar',
        name: 'Tótem de Prueba',
        targetRoomId: roomId,
        effect: 'OVERGROWTH',
        activated: false,
      },
    };

    const rooms: GameState['rooms'] = [
      {
        id: 0,
        roomId,
        row: 1,
        col: 1,
        height: 4,
        width: 4,
        center: { row: 2, col: 2 },
        bounds: { x: 1, y: 1, width: 4, height: 4 },
        role: 'NORMAL',
        connectedRoomIds: [],
        entrances: [],
        biomeEffect: 'OVERGROWTH',
        biomeEffects: ['DARKNESS', 'OVERGROWTH', 'SILENCE_ZONE', 'SPORE_FOG', 'CRYSTAL_MIRROR'],
        effectActive: true,
      },
    ];

    recalculateRoomAffixAuras(grid, roomId, rooms);
    computeRadarSignals(grid, rooms);

    // OVERGROWTH adds +1 STL
    expect(grid[1][1].monster!.stealth).toBe(t1Def.stealth + 1);
    expect(getEffectiveMonsterStealth(grid, { row: 1, col: 1 }, grid[1][1].monster!, rooms)).toBe(t1Def.stealth + 1);
    // CRYSTAL_MIRROR reflects (1, 2)'s signal (danger >= 1) onto (2, 2)
    expect(grid[2][2].signals.danger).toBeGreaterThanOrEqual(1);
    // SILENCE_ZONE adds +1 MP surcharge
    expect(getHeroManaCostSurcharge(grid, rooms, { row: 2, col: 2 })).toBe(1);

    let state: GameState = {
      ...base,
      grid,
      rooms,
      hero: {
        ...base.hero,
        job: 'MAGE',
        level: 3,
        position: { row: 3, col: 3 },
        perception: t1Def.stealth,
        mana: 4,
        maxMana: 4,
      },
      party: [],
    };
    state.party = [state.hero];

    // Casting Rune inside SILENCE_ZONE costs 1 + 1 = 2 MP
    state = castRuneSeal(state, { row: 4, col: 4 });
    expect(state.hero.mana).toBe(2);

    // Walk onto biome_altar at (2, 3) -> disables room effectActive, clears +1 STL & +1 MP, restores mirror signal
    state = moveHeroByDelta(state, -1, 0);
    expect(state.rooms[0].effectActive).toBe(false);
    expect(state.grid[1][1].monster!.stealth).toBe(t1Def.stealth);
    expect(getHeroManaCostSurcharge(state.grid, state.rooms, state.hero.position)).toBe(0);
    expect(state.events.some((e) => e.type === 'biome_altar_activated')).toBe(true);
  });

  it('Hito 10C: FRAGILE_ICE cracks 3->2->1->brokenIce (blocking movement) and LAVA rejects disarm & damages every step with 100% BFS solvability', () => {
    // 1. Multi-seed FROZEN_PEAK T4 & VOLCANIC_ABYSS T4 BFS anti-softlock checks
    for (const seed of [121, 232, 343]) {
      const iceFloor = createFloor({
        floor: 8,
        seed,
        floorConfig: { biomeId: 'FROZEN_PEAK', biomeTier: 4 },
      });
      expect(iceFloor.floorMechanics.biomeId).toBe('FROZEN_PEAK');
      for (const t of iceFloor.grid.flat()) {
        if (t.iceDurability) {
          expect(isNarrowCorridorTile(iceFloor.grid, { row: t.row, col: t.col })).toBe(false);
        }
      }
      expect(
        validateFloorSolvability(
          iceFloor.grid,
          iceFloor.hero.position,
          iceFloor.exitCoord,
          DUNGEON_BALANCE.maxCriticalPathMonsterPower(8),
        ).solvable,
      ).toBe(true);

      const lavaFloor = createFloor({
        floor: 8,
        seed,
        floorConfig: { biomeId: 'VOLCANIC_ABYSS', biomeTier: 4 },
      });
      expect(lavaFloor.floorMechanics.biomeId).toBe('VOLCANIC_ABYSS');
      for (const t of lavaFloor.grid.flat()) {
        if (t.dangerSubtype === 'LAVA') {
          expect(isNarrowCorridorTile(lavaFloor.grid, { row: t.row, col: t.col })).toBe(false);
        }
      }
      expect(
        validateFloorSolvability(
          lavaFloor.grid,
          lavaFloor.hero.position,
          lavaFloor.exitCoord,
          DUNGEON_BALANCE.maxCriticalPathMonsterPower(8),
        ).solvable,
      ).toBe(true);
    }

    // 2. Deterministic FRAGILE_ICE 3 -> 2 -> 1 -> brokenIce & LAVA repeated damage + cannot_disarm_lava
    const base = createFloor({ floor: 4, seed: 13001, job: 'WARRIOR' });
    const size = 4;
    const grid: Tile[][] = Array.from({ length: size }, (_, r) =>
      Array.from({ length: size }, (_, c) => ({
        id: `${r}-${c}`,
        row: r,
        col: c,
        category: 'EMPTY' as Tile['category'],
        visibility: 'revealed' as const,
        sealed: false,
        disarmed: false,
        destroyed: false,
        collected: false,
        radarScanned: false,
        runeVariant: 0,
        crackVariant: 0,
        signals: { danger: 0, exit: 0, powerup: 0, total: 0, color: 'none' as const },
      })),
    );
    grid[1][1].iceDurability = 3;
    grid[1][2] = {
      ...grid[1][2],
      category: 'DANGER',
      dangerSubtype: 'LAVA',
      lavaStealth: 2,
      visibility: 'hidden',
    };

    let state: GameState = {
      ...base,
      grid,
      rooms: [],
      hero: {
        ...base.hero,
        position: { row: 1, col: 0 },
        hp: 5,
        maxHp: 5,
        shield: 0,
        perception: 1,
        lockpicks: 3,
      },
      party: [],
    };
    state.party = [state.hero];

    // Step onto fragile ice (1,1), then depart -> durability 3->2, step back & off -> 2->1, step back & off -> 1->0 (broken!)
    state = moveHeroByDelta(state, 0, 1); // on ice (1,1)
    state = moveHeroByDelta(state, 0, -1); // off ice -> 2
    expect(state.grid[1][1].iceDurability).toBe(2);
    expect(state.grid[1][1].brokenIce).toBeFalsy();

    state = moveHeroByDelta(state, 0, 1);
    state = moveHeroByDelta(state, 0, -1); // off ice -> 1
    expect(state.grid[1][1].iceDurability).toBe(1);

    state = moveHeroByDelta(state, 0, 1);
    state = moveHeroByDelta(state, 0, -1); // off ice -> 0 (broken!)
    expect(state.grid[1][1].iceDurability).toBe(0);
    expect(state.grid[1][1].brokenIce).toBe(true);

    // Stepping back onto broken ice is blocked!
    state = moveHeroByDelta(state, 0, 1);
    expect(state.hero.position).toEqual({ row: 1, col: 0 });
    expect(state.events.some((e) => e.type === 'move_blocked' && e.reason === 'broken_ice')).toBe(true);

    // Move to (0, 2) above LAVA (1, 2), try disarm -> rejected without spending lockpick!
    state = { ...state, hero: { ...state.hero, position: { row: 0, col: 2 } } };
    state.party = [state.hero];
    state = disableDevice(state, { row: 1, col: 2 });
    expect(state.hero.lockpicks).toBe(3);
    expect(state.grid[1][2].visibility).toBe('revealed');
    expect(state.events.some((e) => e.type === 'disarm_blocked' && e.reason === 'cannot_disarm_lava')).toBe(true);

    // Step onto LAVA twice -> takes 1 HP each time (5 -> 4 -> 3) and LAVA stays active
    state = moveHeroByDelta(state, 1, 0); // onto lava
    expect(state.hero.hp).toBe(4);
    expect(state.grid[1][2].dangerSubtype).toBe('LAVA');
    state = moveHeroByDelta(state, -1, 0);
    state = moveHeroByDelta(state, 1, 0); // onto lava again
    expect(state.hero.hp).toBe(3);
  });

  it('Hito 11A: all 19 new 1x1 monsters exist with sprites, ES/EN names, biome affinities, thematic spawning & safe ELITE/CHAMPION promotion', () => {
    const newIds = [
      'zombie',
      'bandit',
      'dark_fairy',
      'orc',
      'giant_toad',
      'giant_spider',
      'shadow_wolf',
      'mummy',
      'gargoyle',
      'earth_elemental',
      'water_elemental',
      'winter_wolf',
      'swamp_witch',
      'lesser_demon',
      'ice_elemental',
      'fire_elemental',
      'fallen_knight',
      'vampire',
      'void_knight',
    ];

    expect(MONSTER_CATALOG.length).toBe(31); // Fase B1: removed magma_colossus, crystal_hydra, eclipse_titan (now 2x2-only); replaced crystal_wyrm with frost_stalker & added eclipse_acolyte
    for (const id of newIds) {
      const def = MONSTER_CATALOG.find((m) => m.id === id);
      expect(def, `missing monster ${id}`).toBeDefined();
      expect(def!.abilities).toEqual([]);
      expect(def!.biomes && def!.biomes.length > 0).toBe(true);
      expect(TRANSLATIONS.es.inGame.monsterCard.names[id], `missing ES name ${id}`).toBeTruthy();
      expect(TRANSLATIONS.en.inGame.monsterCard.names[id], `missing EN name ${id}`).toBeTruthy();
      const spritePath = MONSTER_SPRITE_MANIFEST[def!.visualId];
      expect(spritePath, `missing manifest path for ${id}`).toBeTruthy();
      const diskPath = resolve(process.cwd(), 'public', spritePath.replace(/^\//, ''));
      expect(existsSync(diskPath), `missing SVG file ${diskPath}`).toBe(true);
    }

    // All classic monsters also carry coherent biome affinities
    for (const def of MONSTER_CATALOG) {
      expect(def.biomes && def.biomes.length > 0, `orphan monster ${def.id}`).toBe(true);
    }

    // Thematic spawning across all 5 biomes: Floor 1 has 0% CHAMPION, no ELITE+CHAMPION coexistence, 100% BFS solvable
    for (const biomeId of ALL_BIOME_IDS) {
      const f1 = createFloor({
        floor: 1,
        seed: 14100 + biomeId.length,
        floorConfig: { biomeId, biomeTier: 1 },
      });
      for (const t of f1.grid.flat()) {
        if (t.monster) {
          expect(t.monster.abilities.includes('CHAMPION')).toBe(false);
        }
      }
      expect(
        validateFloorSolvability(
          f1.grid,
          f1.hero.position,
          f1.exitCoord,
          DUNGEON_BALANCE.maxCriticalPathMonsterPower(1),
        ).solvable,
      ).toBe(true);

      const f8 = createFloor({
        floor: 8,
        seed: 14800 + biomeId.length,
        floorConfig: { biomeId, biomeTier: 4 },
      });
      let biomeMatches = 0;
      let totalMonsters = 0;
      for (const t of f8.grid.flat()) {
        if (t.monster && !t.monster.isBoss) {
          totalMonsters += 1;
          expect(
            t.monster.abilities.includes('ELITE') && t.monster.abilities.includes('CHAMPION'),
          ).toBe(false);
          const def = MONSTER_CATALOG.find((m) => m.id === t.monster!.definitionId);
          if (def?.biomes?.includes(biomeId)) biomeMatches += 1;
        }
      }
      expect(totalMonsters).toBeGreaterThan(0);
      expect(biomeMatches / totalMonsters).toBeGreaterThanOrEqual(0.75);
      expect(
        validateFloorSolvability(
          f8.grid,
          f8.hero.position,
          f8.exitCoord,
          DUNGEON_BALANCE.maxCriticalPathMonsterPower(8),
        ).solvable,
      ).toBe(true);
    }
  });

  it('Hito 11B: 2x2 Mini-Bosses (perimeter, flanks, Core invulnerability, immunities, Shadow Cloak block & guaranteed rare drop)', () => {
    expect(MINIBOSS_CATALOG.length).toBeGreaterThanOrEqual(7);
    const requiredIds = [
      'giant_turtle',
      'guardian_tree',
      'giant',
      'yeti',
      'fire_giant',
      'magma_colossus',
      'crystal_hydra',
    ];
    for (const id of requiredIds) {
      const def = MINIBOSS_CATALOG.find((m) => m.id === id);
      expect(def, `missing miniboss ${id}`).toBeDefined();
      expect(existsSync(resolve(process.cwd(), 'public', MONSTER_SPRITE_MANIFEST[def!.visualId].slice(1)))).toBe(true);
      expect(TRANSLATIONS.es.inGame.monsterCard.names[id]).toBeTruthy();
      expect(TRANSLATIONS.en.inGame.monsterCard.names[id]).toBeTruthy();
    }

    // Generate Floor 3 with explicit 2x2 Giant Turtle Mini-Boss
    let state = createFloor({
      floor: 3,
      seed: 31122,
      job: 'WARRIOR',
      floorConfig: {
        biomeId: 'SPORE_SWAMP',
        biomeTier: 2,
        miniBossOverride: 'giant_turtle',
      },
    });
    const mb = state.multiTileBosses!.find((b) => b.kind === 'MINIBOSS')!;
    expect(mb).toBeDefined();
    expect(mb.size).toBe(2);
    expect(mb.flanks.length).toBe(2);

    // Guaranteed free walkable perimeter around all 4 sides of the 2x2 footprint
    const perimeter = getMultiTilePerimeterCoords(mb, state.grid.length, state.grid[0].length);
    expect(perimeter.length).toBe(8);
    for (const p of perimeter) {
      expect(state.grid[p.row][p.col].category).not.toBe('VOID');
      expect(state.grid[p.row][p.col].multiTileRef).toBeUndefined();
    }

    // Footprint tiles do NOT spam red clues into radar
    computeRadarSignals(state.grid, state.rooms);
    const adjTile = state.grid[mb.originRow - 1][mb.originCol];
    expect(adjTile.signals.danger).toBe(0);

    // Silhouette reveals on entering room & Core stays invulnerable while flanks remain
    const room = state.rooms.find((r) => r.roomId === mb.roomId)!;
    state = {
      ...state,
      hero: {
        ...state.hero,
        level: 7,
        power: 12,
        mana: 5,
        position: { row: room.row, col: room.col },
      },
    };
    state = moveHeroByDelta(state, 0, 1);
    const revealedMb = state.multiTileBosses!.find((b) => b.id === mb.id)!;
    expect(revealedMb.silhouetteRevealed).toBe(true);
    expect(isMultiTileCoreVulnerable(revealedMb, state.grid, state.floorMechanics)).toBe(false);

    // Trying to hit the Core cell while flanks remain emits `multitile_core_invulnerable` (0 damage)
    const hpBefore = state.hero.hp;
    state = {
      ...state,
      hero: {
        ...state.hero,
        position: { row: revealedMb.coreRow - 1, col: revealedMb.coreCol },
      },
    };
    state = moveHeroByDelta(state, 1, 0);
    expect(state.hero.hp).toBe(hpBefore);
    expect(state.events.some((e) => e.type === 'multitile_core_invulnerable')).toBe(true);

    // Flanks are immune to Warrior Stun & Scroll of Banish (0 MP / item preserved)
    const f0 = revealedMb.flanks[0];
    state.grid[f0.row][f0.col].visibility = 'revealed';
    state.grid[f0.row][f0.col].monster!.revealLevel = 'full';
    state = {
      ...state,
      hero: {
        ...state.hero,
        position: { row: f0.row, col: f0.col - 1 },
        inventory: ['banish_scroll', 'venom_vial'],
      },
    };
    const manaBefore = state.hero.mana;
    state = activateJobAbility(state, 'warrior_stun', { row: f0.row, col: f0.col });
    expect(state.hero.mana).toBe(manaBefore);
    expect(state.events.some((e) => e.type === 'ability_blocked' && e.reason === 'boss_immune')).toBe(true);
    state = useInventorySlot(state, 0, { row: f0.row, col: f0.col });
    expect(state.hero.inventory).toContain('banish_scroll');
    expect(state.events.some((e) => e.type === 'consumable_blocked' && e.reason === 'boss_immune')).toBe(true);

    // Venom Vial works on an active flank (permanent -2 POD, min 1)
    const f0PwrBefore = state.grid[f0.row][f0.col].monster!.power;
    state = useInventorySlot(state, 1, { row: f0.row, col: f0.col });
    expect(state.grid[f0.row][f0.col].monster!.power).toBe(Math.max(1, f0PwrBefore - 2));

    // Shadow Cloak CANNOT stop on an occupied body tile
    const cloakedState = {
      ...state,
      hero: {
        ...state.hero,
        shadowCloakActive: true,
        shadowCloakCharges: 2,
        position: { row: revealedMb.coreRow - 1, col: revealedMb.coreCol },
      },
    };
    const cloakBlocked = moveHeroByDelta(cloakedState, 1, 0);
    expect(cloakBlocked.events.some((e) => e.type === 'move_blocked')).toBe(true);
    expect(cloakBlocked.hero.position).toEqual({ row: revealedMb.coreRow - 1, col: revealedMb.coreCol });

    // Defeat both flanks -> Core becomes vulnerable -> defeat Core -> 2x2 cleared + rare item dropped!
    for (const flank of revealedMb.flanks) {
      const fAdjCol = flank.col > 0 && !state.grid[flank.row][flank.col - 1].multiTileRef ? flank.col - 1 : flank.col + 1;
      state = {
        ...state,
        hero: { ...state.hero, power: 15, position: { row: flank.row, col: fAdjCol } },
      };
      state = moveHeroByDelta(state, 0, flank.col - fAdjCol);
    }
    expect(getRemainingFlanksCount(state.multiTileBosses!.find((b) => b.id === mb.id)!, state.grid)).toBe(0);
    expect(isMultiTileCoreVulnerable(state.multiTileBosses!.find((b) => b.id === mb.id)!, state.grid, state.floorMechanics)).toBe(true);

    const goldBefore = state.hero.gold;
    const xpBefore = state.hero.xp;
    state = {
      ...state,
      hero: { ...state.hero, power: 20, position: { row: revealedMb.coreRow - 1, col: revealedMb.coreCol } },
    };
    state = moveHeroByDelta(state, 1, 0);
    const defeatedEv = state.events.find((e) => e.type === 'miniboss_defeated');
    expect(defeatedEv).toBeDefined();
    expect(state.hero.gold).toBeGreaterThan(goldBefore);
    expect(state.hero.xp >= xpBefore || state.hero.pendingLevelUps > 0).toBe(true);
    expect(state.grid[mb.coreRow][mb.coreCol].droppedItem).toBeDefined();
    expect(MULTITILE_BALANCE.minibossRareDropPool).toContain(state.grid[mb.coreRow][mb.coreCol].droppedItem!);
    expect(state.grid[mb.originRow][mb.originCol].multiTileRef).toBeUndefined();
  });

  it('Hito 11B: 3x3 Colossal Dragons + Phase 2 transition (4P collision-free push-back, re-fog, LAVA/FRAGILE_ICE, TRAPMASTER & EXIT unlock)', () => {
    for (const id of ['red_dragon', 'abyssal_dragon', 'crystal_dragon'] as const) {
      const def = BOSS_CATALOG[id];
      expect(def).toBeDefined();
      expect(existsSync(resolve(process.cwd(), 'public', MONSTER_SPRITE_MANIFEST[def.visualId].slice(1)))).toBe(true);
      expect(TRANSLATIONS.es.inGame.monsterCard.names[id]).toBeTruthy();
      expect(TRANSLATIONS.en.inGame.monsterCard.names[id]).toBeTruthy();
    }

    // 1. Red Dragon (VOLCANIC_ABYSS) in 4P Coop: test Phase 2 push-back with 0 overlaps + LAVA + TRAPMASTER!
    let coop = createCoopFloor(
      5,
      [
        { id: 'p1', name: 'A', job: 'WARRIOR' },
        { id: 'p2', name: 'B', job: 'ROGUE' },
        { id: 'p3', name: 'C', job: 'MAGE' },
        { id: 'p4', name: 'D', job: 'CLERIC' },
      ],
      55119,
      undefined,
      { biomeId: 'VOLCANIC_ABYSS', biomeTier: 4, bossOverride: 'red_dragon' },
      'SHORT',
    );
    const dragon = coop.multiTileBosses!.find((b) => b.kind === 'BOSS')!;
    const arena = coop.rooms.find((r) => r.roomId === dragon.roomId)!;
    expect(dragon.definitionId).toBe('red_dragon');
    expect(dragon.size).toBe(3);
    expect(arena.width).toBeGreaterThanOrEqual(7);
    expect(arena.height).toBeGreaterThanOrEqual(7);

    // Clear ritual altars count & put ALL 4 players inside the Arena (revealed)
    for (let r = arena.row; r < arena.row + arena.height; r += 1) {
      for (let c = arena.col; c < arena.col + arena.width; c += 1) {
        coop.grid[r][c].visibility = 'revealed';
      }
    }
    coop = {
      ...coop,
      floorMechanics: { ...coop.floorMechanics, ritualAltarsRemaining: 0 },
      party: coop.party.map((h, i) => ({
        ...h,
        power: 30,
        position: { row: arena.row, col: arena.col + i },
      })),
    };

    // Kill all 4 limbs -> 4th limb triggers Phase 2!
    for (const flank of dragon.flanks) {
      const fAdjCol = flank.col > 0 && !coop.grid[flank.row][flank.col - 1].multiTileRef ? flank.col - 1 : flank.col + 1;
      coop = {
        ...coop,
        party: coop.party.map((h) =>
          h.id === 'p1' ? { ...h, position: { row: flank.row, col: fAdjCol } } : h,
        ),
      };
      coop = coopMovePlayer(coop, 'p1', 0, flank.col - fAdjCol);
    }

    const p2Event = coop.events.find((e) => e.type === 'boss_phase2_triggered');
    expect(p2Event).toBeDefined();
    const dragonP2 = coop.multiTileBosses!.find((b) => b.id === dragon.id)!;
    expect(dragonP2.phase).toBe(2);
    expect(dragonP2.coreMonster.abilities).toContain('TRAPMASTER');
    expect(dragonP2.coreMonster.revealLevel).toBe('full');

    // All 4 players pushed outside Arena onto DISTINCT tiles (0 overlap, 0 push damage!)
    const posSet = new Set<string>();
    for (const member of coop.party) {
      expect(member.hp).toBeGreaterThan(0);
      const inside =
        member.position.row >= arena.row &&
        member.position.row < arena.row + arena.height &&
        member.position.col >= arena.col &&
        member.position.col < arena.col + arena.width;
      expect(inside).toBe(false);
      posSet.add(coordKey(member.position));
    }
    expect(posSet.size).toBe(4);

    // Arena re-fogged and regenerated with LAVA + TRAPMASTER traps!
    const arenaTiles = coop.grid
      .flat()
      .filter((t) => t.roomId === arena.roomId && !t.multiTileRef && t.category !== 'EXIT' && t.category !== 'SPECIAL' && t.category !== 'MAGIC_WELL');
    expect(arenaTiles.some((t) => t.visibility === 'hidden')).toBe(true);
    expect(arenaTiles.some((t) => t.category === 'DANGER' && t.dangerSubtype === 'LAVA')).toBe(true);
    expect(arenaTiles.some((t) => t.category === 'DANGER' && t.dangerSubtype === 'TRAP' && t.trapmasterUpgraded)).toBe(true);

    // Defeat Phase 2 Core -> clears all 9 tiles & unlocks EXIT portal!
    coop = {
      ...coop,
      party: coop.party.map((h) =>
        h.id === 'p1' ? { ...h, position: { row: dragon.originRow - 1, col: dragon.originCol + 1 } } : h,
      ),
    };
    coop = coopMovePlayer(coop, 'p1', 1, 0);
    expect(coop.floorMechanics.bossDefeated).toBe(true);
    expect(coop.floorMechanics.portalSealed).toBe(false);
    expect(coop.grid[dragon.coreRow][dragon.coreCol].multiTileRef).toBeUndefined();

    // 2. Crystal Dragon (FROZEN_PEAK) Phase 2 generates FRAGILE_ICE hazards
    let frost = createFloor({
      floor: 5,
      seed: 55120,
      job: 'WARRIOR',
      floorConfig: { biomeId: 'FROZEN_PEAK', biomeTier: 4, bossOverride: 'crystal_dragon' },
    });
    const cd = frost.multiTileBosses!.find((b) => b.kind === 'BOSS')!;
    frost = { ...frost, floorMechanics: { ...frost.floorMechanics, ritualAltarsRemaining: 0 } };
    for (const flank of cd.flanks) {
      const fAdjCol = flank.col > 0 && !frost.grid[flank.row][flank.col - 1].multiTileRef ? flank.col - 1 : flank.col + 1;
      frost = { ...frost, hero: { ...frost.hero, power: 30, position: { row: flank.row, col: fAdjCol } } };
      frost = moveHeroByDelta(frost, 0, flank.col - fAdjCol);
    }
    expect(
      frost.grid.flat().some((t) => t.roomId === cd.roomId && (t.iceDurability ?? 0) > 0),
    ).toBe(true);
  });

  it('v0.14.1: Rebalanced gold economy prevents clearing the Shop on Floors 1–2 while keeping MP Ghost Phoenix rescue achievable', () => {
    expect(GOLD_BALANCE.STARTING_GOLD).toBe(10);
    expect(GOLD_BALANCE.monsterKillGoldByTier[1]).toBe(3);
    expect(GOLD_BALANCE.getFloorClearGold(1)).toBe(8);
    expect(GOLD_BALANCE.getFloorClearGold(2)).toBe(10);
    expect(SHOP_BALANCE.ITEM_PRICES.phoenix_feather).toBe(90);

    // Typical SP Floor 1 income: 10 start + 4 T1 kills + 2 normal traps + 2 treasures + floor clear
    const floor1SpIncome =
      GOLD_BALANCE.STARTING_GOLD +
      4 * GOLD_BALANCE.monsterKillGoldByTier[1] +
      2 * GOLD_BALANCE.trapDisarmGoldBase +
      2 * GOLD_BALANCE.yellowTreasureBonusGold(1) +
      GOLD_BALANCE.getFloorClearGold(1);
    expect(floor1SpIncome).toBe(36);

    // Can buy 1-2 basic consumables (15g each), CANNOT buy out a 6-offer shop!
    const dummyHero = createFloor({ floor: 1, seed: 14101, job: 'WARRIOR' }).hero;
    const offers = rollShopOffers(createSeededRNG(14101), 2, dummyHero);
    const totalShopCost = offers.reduce((sum, o) => sum + o.price, 0);
    expect(floor1SpIncome).toBeGreaterThanOrEqual(SHOP_BALANCE.ITEM_PRICES.health_potion * 2);
    expect(floor1SpIncome).toBeLessThan(totalShopCost);

    // Fallen MP Ghost starting with 10g + saving across clears + selling rare/uncommon items moves toward 90g Phoenix Feather
    const ghostSavedGold =
      GOLD_BALANCE.STARTING_GOLD +
      GOLD_BALANCE.getFloorClearGold(1) +
      GOLD_BALANCE.getFloorClearGold(2) +
      GOLD_BALANCE.getFloorClearGold(3) +
      GOLD_BALANCE.getFloorClearGold(4) +
      getItemSellPrice('power_elixir') +
      getItemSellPrice('recovery_potion');
    expect(ghostSavedGold).toBeGreaterThanOrEqual(SHOP_BALANCE.ITEM_PRICES.phoenix_feather);
  });

  it('v0.14.2: Strict Epic/Legendary loot exclusion, max 1 Epic/Legendary shop offer (0% F1->2), and MP Ghost Phoenix guarantee', () => {
    // 1. Common yellow floor loot pool MUST exclude all Stat Gems, King's Gem, and Runic Equipment
    const forbiddenInYellowPool = new Set([
      'gem_power',
      'gem_perception',
      'gem_vitality',
      'gem_mana',
      'kings_gem',
      'runic_sword',
      'arcane_lenses',
      'runic_armor',
      'magic_crown',
    ]);
    for (const entry of ITEM_LOOT_WEIGHTS) {
      expect(forbiddenInYellowPool.has(entry.id)).toBe(false);
    }
    const phoenixLoot = ITEM_LOOT_WEIGHTS.find((e) => e.id === 'phoenix_feather')!;
    const banishLoot = ITEM_LOOT_WEIGHTS.find((e) => e.id === 'banish_scroll')!;
    expect(phoenixLoot.weight).toBe(1);
    expect(phoenixLoot.minFloor).toBe(2);
    expect(banishLoot.weight).toBe(1);
    expect(banishLoot.minFloor).toBe(2);

    // Verify 200 generated floor powerup tiles never drop forbidden epics
    for (let s = 1; s <= 40; s += 1) {
      const f = createFloor({ floor: 6, seed: 14200 + s, job: 'WARRIOR' });
      for (const t of f.grid.flat()) {
        if (t.category === 'POWERUP' && t.powerup?.kind === 'consumable') {
          expect(forbiddenInYellowPool.has(t.powerup.itemId)).toBe(false);
        }
      }
    }

    // 2. Shop assortment limits: 0% on F1->2 (nextFloor=2), <= 1 on F2–4 & F5+, kings_gem only from F4+
    const epicIds = new Set(
      SHOP_BALANCE.CATALOG.filter((e) => e.tierBucket === 'epic_legendary').map((e) => e.itemId),
    );
    const livingHero = createFloor({ floor: 1, seed: 14299, job: 'MAGE' }).hero;

    for (let s = 1; s <= 60; s += 1) {
      const shopF1 = rollShopOffers(createSeededRNG(15000 + s), 2, livingHero);
      expect(shopF1.filter((o) => o.itemId && epicIds.has(o.itemId)).length).toBe(0);

      const shopF3 = rollShopOffers(createSeededRNG(16000 + s), 3, livingHero);
      const epicsF3 = shopF3.filter((o) => o.itemId && epicIds.has(o.itemId));
      expect(epicsF3.length).toBeLessThanOrEqual(1);
      expect(shopF3.some((o) => o.itemId === 'kings_gem')).toBe(false);

      const shopF6 = rollShopOffers(createSeededRNG(17000 + s), 6, livingHero);
      const epicsF6 = shopF6.filter((o) => o.itemId && epicIds.has(o.itemId));
      expect(epicsF6.length).toBeLessThanOrEqual(1);
    }

    // 3. MP Ghost exception: guaranteed Phoenix Feather even on Floor 1->2
    const ghostHero = { ...livingHero, isGhost: true, hp: 0 };
    const ghostShop = rollShopOffers(createSeededRNG(18001), 2, ghostHero);
    expect(
      ghostShop.some((o) => o.itemId === 'phoenix_feather' && o.isGhostPhoenixGuarantee),
    ).toBe(true);
    expect(ghostShop.filter((o) => o.itemId && epicIds.has(o.itemId)).length).toBe(1);
  });

  it('v0.14.3: CRYSTAL_MIRROR uses strict orthogonal distance=1, prevents hidden-neighbor leaks, allows harmless walk onto reflected monsters, and reverts when disabled', () => {
    // 1. All generated mirrors on FROZEN_PEAK tier 4 have mirrorDir + Manhattan distance === 1
    for (let seed = 14301; seed <= 14315; seed += 1) {
      const floor = createFloor({
        floor: 8,
        seed,
        job: 'MAGE',
        floorConfig: { biomeId: 'FROZEN_PEAK', biomeTier: 4 },
      });
      const mirrors = floor.grid.flat().filter((t) => t.isMirrorTile);
      for (const m of mirrors) {
        expect(m.mirrorDir).toBeDefined();
        expect(['N', 'S', 'E', 'W']).toContain(m.mirrorDir);
        if (m.mirrorSource) {
          const dist = Math.abs(m.mirrorSource.row - m.row) + Math.abs(m.mirrorSource.col - m.col);
          expect(dist).toBe(1);
        }
      }
    }

    // 2. Deterministic Anti-MapHack, harmless monster-reflection walk & Crystal disable revert
    const base = createFloor({ floor: 8, seed: 14399, job: 'MAGE' });
    const roomId = 'room-mirror-143';
    const grid: Tile[][] = Array.from({ length: 5 }, (_, r) =>
      Array.from({ length: 5 }, (_, c) => ({
        id: `${r}-${c}`,
        row: r,
        col: c,
        category: (r >= 1 && r <= 3 && c >= 1 && c <= 3 ? 'EMPTY' : 'VOID') as Tile['category'],
        roomId: r >= 1 && r <= 3 && c >= 1 && c <= 3 ? roomId : undefined,
        visibility: 'revealed' as const,
        sealed: false,
        disarmed: false,
        destroyed: false,
        collected: false,
        radarScanned: false,
        runeVariant: 0,
        crackVariant: 0,
        signals: { danger: 0, exit: 0, powerup: 0, total: 0, color: 'none' as const },
      })),
    );
    // Trap at (1, 3) -> creates red danger clue on (1, 2)
    grid[1][3] = { ...grid[1][3], category: 'DANGER', dangerSubtype: 'TRAP', visibility: 'hidden' };
    // Mirror at (2, 2) pointing North ('N') to (1, 2) which starts HIDDEN
    grid[1][2].visibility = 'hidden';
    grid[2][2] = { ...grid[2][2], isMirrorTile: true, mirrorDir: 'N', mirrorSource: { row: 1, col: 2 } };
    // Altar at (3, 2) disables CRYSTAL_MIRROR
    grid[3][2] = {
      ...grid[3][2],
      category: 'SPECIAL',
      specialFeature: {
        kind: 'biome_altar',
        name: 'Cristal Espejo',
        targetRoomId: roomId,
        effect: 'CRYSTAL_MIRROR',
        activated: false,
      },
    };
    const rooms: GameState['rooms'] = [
      {
        id: 0,
        roomId,
        row: 1,
        col: 1,
        height: 3,
        width: 3,
        center: { row: 2, col: 2 },
        bounds: { x: 1, y: 1, width: 3, height: 3 },
        role: 'NORMAL',
        connectedRoomIds: [],
        entrances: [],
        biomeEffect: 'CRYSTAL_MIRROR',
        biomeEffects: ['CRYSTAL_MIRROR'],
        effectActive: true,
      },
    ];

    // Hidden neighbor (1, 2) MUST NOT leak its signal through mirror (2, 2)!
    computeRadarSignals(grid, rooms);
    expect(grid[2][2].signals.total).toBe(0);

    // Reveal (1, 2) -> mirror (2, 2) now reflects danger=1 from (1, 2)
    grid[1][2].visibility = 'revealed';
    computeRadarSignals(grid, rooms);
    expect(grid[1][2].signals.danger).toBe(1);
    expect(grid[2][2].signals.danger).toBe(1);

    // Place a living monster at (1, 2) -> mirror clears radar signal (0) and walking onto mirror is harmless (no combat/damage)
    const toughMon = createMonsterInstance(MONSTER_CATALOG.find((m) => m.id === 'orc')!, []);
    toughMon.power = 20;
    toughMon.revealLevel = 'full';
    grid[1][2] = { ...grid[1][2], category: 'DANGER', dangerSubtype: 'MONSTER', monster: toughMon, visibility: 'revealed' };
    computeRadarSignals(grid, rooms);
    expect(grid[2][2].signals.total).toBe(0);

    const state: GameState = {
      ...base,
      grid,
      rooms,
      hero: { ...base.hero, position: { row: 2, col: 1 }, hp: 5, maxHp: 5, power: 2 },
    };
    const stepped = moveHeroByDelta(state, 0, 1); // steps onto mirror (2, 2)
    expect(stepped.hero.position).toEqual({ row: 2, col: 2 });
    expect(stepped.hero.hp).toBe(5);
    expect(stepped.events.some((e) => e.type === 'combat_bounce' || e.type === 'combat_victory')).toBe(false);

    // Stepping onto Crystal Altar (3, 2) disables CRYSTAL_MIRROR -> mirror (2, 2) restores its true Pass-1 clue (monster at (1,2) + trap at (1,3) = danger 2)
    const disabled = moveHeroByDelta(stepped, 1, 0);
    expect(disabled.rooms[0].effectActive).toBe(false);
    expect(disabled.grid[2][2].signals.danger).toBe(2);
  });

  it('v0.14.4 Fase B1: removes 1x1 Mini-Boss/Dragon duplicates, adds frost_stalker & eclipse_acolyte, promotes eclipse_titan to 2x2, and ships filter-free dragon SVGs', () => {
    const oneByOneIds = new Set(MONSTER_CATALOG.map((m) => m.id));
    const miniBossIds = new Set(MINIBOSS_CATALOG.map((m) => m.id));

    // Zero 1x1 <-> 2x2 overlap
    for (const mbId of miniBossIds) {
      expect(oneByOneIds.has(mbId), `${mbId} should not be duplicated in 1x1`).toBe(false);
    }
    expect(miniBossIds.has('magma_colossus')).toBe(true);
    expect(miniBossIds.has('crystal_hydra')).toBe(true);
    expect(miniBossIds.has('eclipse_titan')).toBe(true);
    expect(oneByOneIds.has('crystal_wyrm')).toBe(false);

    // New 1x1 replacements with sprites & ES/EN names
    const frost = MONSTER_CATALOG.find((m) => m.id === 'frost_stalker');
    const acolyte = MONSTER_CATALOG.find((m) => m.id === 'eclipse_acolyte');
    expect(frost?.tier).toBe(4);
    expect(frost?.power).toBe(7);
    expect(frost?.stealth).toBe(7);
    expect(frost?.animationType).toBe('breathe');
    expect(acolyte?.tier).toBe(5);
    expect(acolyte?.power).toBe(9);
    expect(acolyte?.stealth).toBe(9);
    expect(acolyte?.animationType).toBe('float');

    for (const id of ['frost_stalker', 'eclipse_acolyte'] as const) {
      expect(TRANSLATIONS.es.inGame.monsterCard.names[id]).toBeTruthy();
      expect(TRANSLATIONS.en.inGame.monsterCard.names[id]).toBeTruthy();
      const svgPath = resolve(process.cwd(), 'public', MONSTER_SPRITE_MANIFEST[id].replace(/^\//, ''));
      expect(existsSync(svgPath), `missing SVG ${svgPath}`).toBe(true);
      const raw = readFileSync(svgPath, 'utf8');
      expect(raw).not.toMatch(/feGaussianBlur|drop-shadow|backdrop-filter/i);
    }

    // Colossal 3x3 dragon visual IDs & filter-free SVGs
    expect(BOSS_CATALOG.crystal_dragon.visualId).toBe('crystal_dragon');
    for (const id of ['red_dragon', 'crystal_dragon', 'abyssal_dragon'] as const) {
      const svgPath = resolve(process.cwd(), 'public', MONSTER_SPRITE_MANIFEST[id].replace(/^\//, ''));
      expect(existsSync(svgPath), `missing dragon SVG ${svgPath}`).toBe(true);
      const raw = readFileSync(svgPath, 'utf8');
      expect(raw).not.toMatch(/feGaussianBlur|drop-shadow|backdrop-filter/i);
    }
  });

  it('v0.14.5 Fase B2: all 3 milestone colossal 3x3 boss SVGs exist at 180x180 without forbidden filters', () => {
    for (const id of ['boss_ritual_lord', 'boss_shadow_stalker', 'boss_abyss_sovereign'] as const) {
      const svgPath = resolve(process.cwd(), 'public', MONSTER_SPRITE_MANIFEST[id].replace(/^\//, ''));
      expect(existsSync(svgPath), `missing boss SVG ${svgPath}`).toBe(true);
      const raw = readFileSync(svgPath, 'utf8');
      expect(raw).toContain('viewBox="0 0 180 180"');
      expect(raw).not.toMatch(/feGaussianBlur|drop-shadow|backdrop-filter/i);
    }
  });

  it('v0.14.6 Fase B3-A: all 6 reworked 1x1 monster SVGs exist at 60x60 with uniform #1E1B2E outline and zero forbidden filters', () => {
    for (const id of [
      'golem',
      'earth_elemental',
      'water_elemental',
      'ice_elemental',
      'fire_elemental',
      'wraith',
    ] as const) {
      const svgPath = resolve(process.cwd(), 'public', MONSTER_SPRITE_MANIFEST[id].replace(/^\//, ''));
      expect(existsSync(svgPath), `missing reworked SVG ${svgPath}`).toBe(true);
      const raw = readFileSync(svgPath, 'utf8');
      expect(raw).toContain('viewBox="0 0 60 60"');
      expect(raw).toContain('#1E1B2E');
      expect(raw).not.toMatch(/feGaussianBlur|drop-shadow|backdrop-filter/i);
    }
  });

  it('v0.14.7: all 8 hero board and portrait SVGs exist with uniform #1E1B2E outline and zero forbidden filters', () => {
    for (const jobId of ['WARRIOR', 'ROGUE', 'MAGE', 'CLERIC'] as const) {
      for (const manifest of [HERO_SPRITE_MANIFEST, HERO_PORTRAIT_MANIFEST] as const) {
        const svgPath = resolve(process.cwd(), 'public', manifest[jobId].replace(/^\//, ''));
        expect(existsSync(svgPath), `missing hero SVG ${svgPath}`).toBe(true);
        const raw = readFileSync(svgPath, 'utf8');
        expect(raw).toContain('viewBox="0 0 64 64"');
        expect(raw).toContain('#1E1B2E');
        expect(raw).not.toMatch(/feGaussianBlur|drop-shadow|backdrop-filter/i);
      }
    }
  });

  it('v0.14.8 Fase B3-B: all 5 reworked 1x1 monster SVGs exist at 60x60 with uniform #1E1B2E outline and zero forbidden filters', () => {
    for (const id of ['shadow_wolf', 'winter_wolf', 'lich', 'archlich', 'void_overlord'] as const) {
      const svgPath = resolve(process.cwd(), 'public', MONSTER_SPRITE_MANIFEST[id].replace(/^\//, ''));
      expect(existsSync(svgPath), `missing reworked SVG ${svgPath}`).toBe(true);
      const raw = readFileSync(svgPath, 'utf8');
      expect(raw).toContain('viewBox="0 0 60 60"');
      expect(raw).toContain('#1E1B2E');
      expect(raw).not.toMatch(/feGaussianBlur|drop-shadow|backdrop-filter/i);
    }
  });

  it('v0.14.9 Fase B4: all 5 reworked 2x2 Mini-Boss SVGs exist at 120x120 with uniform #1E1B2E outline and zero forbidden filters', () => {
    for (const id of ['giant_turtle', 'guardian_tree', 'giant', 'crystal_hydra', 'titan'] as const) {
      const svgPath = resolve(process.cwd(), 'public', MONSTER_SPRITE_MANIFEST[id].replace(/^\//, ''));
      expect(existsSync(svgPath), `missing miniboss SVG ${svgPath}`).toBe(true);
      const raw = readFileSync(svgPath, 'utf8');
      expect(raw).toContain('viewBox="0 0 120 120"');
      expect(raw).toContain('#1E1B2E');
      expect(raw).not.toMatch(/feGaussianBlur|drop-shadow|backdrop-filter/i);
    }
  });

  it('v0.14.10 Fase B5: all 6 reworked Tier 1-2 monster SVGs exist at 60x60 with uniform #1E1B2E outline and zero forbidden filters', () => {
    for (const id of ['zombie', 'bandit', 'dark_fairy', 'goblin', 'skeleton', 'orc'] as const) {
      const svgPath = resolve(process.cwd(), 'public', MONSTER_SPRITE_MANIFEST[id].replace(/^\//, ''));
      expect(existsSync(svgPath), `missing Tier 1-2 SVG ${svgPath}`).toBe(true);
      const raw = readFileSync(svgPath, 'utf8');
      expect(raw).toContain('viewBox="0 0 60 60"');
      expect(raw).toContain('#1E1B2E');
      expect(raw).not.toMatch(/feGaussianBlur|drop-shadow|backdrop-filter/i);
    }
  });

  it('v0.14.11: all 4 remaining reworked 2x2 Mini-Boss SVGs exist at 120x120 with uniform #1E1B2E outline and zero forbidden filters', () => {
    for (const id of ['guardian_tree', 'yeti', 'fire_giant', 'magma_colossus'] as const) {
      const svgPath = resolve(process.cwd(), 'public', MONSTER_SPRITE_MANIFEST[id].replace(/^\//, ''));
      expect(existsSync(svgPath), `missing miniboss SVG ${svgPath}`).toBe(true);
      const raw = readFileSync(svgPath, 'utf8');
      expect(raw).toContain('viewBox="0 0 120 120"');
      expect(raw).toContain('#1E1B2E');
      expect(raw).not.toMatch(/feGaussianBlur|drop-shadow|backdrop-filter/i);
    }
  });

  it('v0.14.12 Fase B8: clean item IDs & names, and polished slime/bat SVGs without forbidden filters', () => {
    for (const id of [
      'gem_power',
      'gem_perception',
      'gem_vitality',
      'gem_mana',
      'phoenix_feather',
      'shield_scroll',
    ] as const) {
      expect(CONSUMABLE_ITEM_IDS).toContain(id);
      expect(getItemDefinition(id).id).toBe(id);
      expect(SHOP_BALANCE.ITEM_PRICES[id]).toBeGreaterThan(0);
    }
    expect(getItemDefinition('shield_scroll').name).toBe('Pergamino de Escudo');
    expect(getItemDefinition('phoenix_feather').name).toBe('Pluma de Fénix');

    for (const id of ['slime', 'bat'] as const) {
      const svgPath = resolve(process.cwd(), 'public', MONSTER_SPRITE_MANIFEST[id].replace(/^\//, ''));
      expect(existsSync(svgPath), `missing polished SVG ${svgPath}`).toBe(true);
      const raw = readFileSync(svgPath, 'utf8');
      expect(raw).toContain('viewBox="0 0 60 60"');
      expect(raw).toContain('#1E1B2E');
      expect(raw).not.toMatch(/feGaussianBlur|drop-shadow|backdrop-filter/i);
    }
  });

  it('v0.14.13 Fase B6: all 5 reworked Tier 2-3 monster SVGs exist at 60x60 with uniform #1E1B2E outline and zero forbidden filters', () => {
    for (const id of ['giant_toad', 'giant_spider', 'mimic', 'mummy', 'gargoyle'] as const) {
      const svgPath = resolve(process.cwd(), 'public', MONSTER_SPRITE_MANIFEST[id].replace(/^\//, ''));
      expect(existsSync(svgPath), `missing Tier 2-3 SVG ${svgPath}`).toBe(true);
      const raw = readFileSync(svgPath, 'utf8');
      expect(raw).toContain('viewBox="0 0 60 60"');
      expect(raw).toContain('#1E1B2E');
      expect(raw).not.toMatch(/feGaussianBlur|drop-shadow|backdrop-filter/i);
    }
  });

  it('v0.14.14 Fase B7: all 5 final reworked Tier 4-6 monster SVGs exist at 60x60 with uniform #1E1B2E outline and zero forbidden filters', () => {
    for (const id of ['swamp_witch', 'lesser_demon', 'fallen_knight', 'vampire', 'void_knight'] as const) {
      const svgPath = resolve(process.cwd(), 'public', MONSTER_SPRITE_MANIFEST[id].replace(/^\//, ''));
      expect(existsSync(svgPath), `missing Tier 4-6 SVG ${svgPath}`).toBe(true);
      const raw = readFileSync(svgPath, 'utf8');
      expect(raw).toContain('viewBox="0 0 60 60"');
      expect(raw).toContain('#1E1B2E');
      expect(raw).not.toMatch(/feGaussianBlur|drop-shadow|backdrop-filter/i);
    }
  });

  it('v0.14.15: coin_gain.wav exists on disk with valid RIFF/WAVE header and manifest entry', () => {
    expect(AUDIO_MANIFEST.coin_gain).toBe('/assets/audio/sfx/coin_gain.wav');
    const wavPath = resolve(process.cwd(), 'public', AUDIO_MANIFEST.coin_gain.replace(/^\//, ''));
    expect(existsSync(wavPath), `missing audio file ${wavPath}`).toBe(true);
    const bytes = readFileSync(wavPath);
    expect(bytes.subarray(0, 4).toString('ascii')).toBe('RIFF');
    expect(bytes.subarray(8, 12).toString('ascii')).toBe('WAVE');
    expect(bytes.length).toBeGreaterThan(2000);
  });

  it('cache-busting: build ID timestamp appends ?v=<buildId>, zero hardcoded sprite/audio paths in UI, vercel.json revalidates, and sw.js never ignores search', () => {
    const pkg = JSON.parse(
      readFileSync(resolve(process.cwd(), 'package.json'), 'utf8'),
    ) as { version: string };
    expect(ASSET_BUILD_ID).toMatch(/^\d+$/);
    expect(ASSET_VERSION).toBe(ASSET_BUILD_ID);
    const expectedQuery = `?v=${encodeURIComponent(ASSET_BUILD_ID)}`;
    expect(getHeroSpritePath('WARRIOR')).toBe(`${HERO_SPRITE_MANIFEST.WARRIOR}${expectedQuery}`);
    expect(getHeroPortraitPath('MAGE')).toBe(`${HERO_PORTRAIT_MANIFEST.MAGE}${expectedQuery}`);
    expect(getMonsterSpritePath('slime')).toBe(`${MONSTER_SPRITE_MANIFEST.slime}${expectedQuery}`);
    expect(getAudioPath('coin_gain')).toBe(`${AUDIO_MANIFEST.coin_gain}${expectedQuery}`);

    for (const dirRel of ['src/components', 'src/dev']) {
      const dirAbs = resolve(process.cwd(), dirRel);
      for (const entry of readdirSync(dirAbs)) {
        if (!entry.endsWith('.ts') && !entry.endsWith('.tsx')) continue;
        const text = readFileSync(resolve(dirAbs, entry), 'utf8');
        expect(text, `hardcoded /assets/sprites/ in ${dirRel}/${entry}`).not.toContain(
          '/assets/sprites/',
        );
        expect(text, `hardcoded /assets/audio/ in ${dirRel}/${entry}`).not.toContain(
          '/assets/audio/',
        );
      }
    }

    const vercelRaw = readFileSync(resolve(process.cwd(), 'vercel.json'), 'utf8');
    expect(vercelRaw).not.toContain('(?!');
    const vercelConfig = JSON.parse(vercelRaw) as {
      headers: Array<{ source: string; headers: Array<{ key: string; value: string }> }>;
      rewrites: Array<{ source: string; destination: string }>;
    };
    const bundleIdx = vercelConfig.headers.findIndex((h) => h.source === '/assets/:path*');
    const spritesIdx = vercelConfig.headers.findIndex((h) => h.source === '/assets/sprites/:path*');
    const audioIdx = vercelConfig.headers.findIndex((h) => h.source === '/assets/audio/:path*');
    expect(bundleIdx).toBeGreaterThanOrEqual(0);
    expect(spritesIdx).toBeGreaterThan(bundleIdx);
    expect(audioIdx).toBeGreaterThan(bundleIdx);
    expect(vercelConfig.headers[bundleIdx].headers[0]).toEqual({
      key: 'Cache-Control',
      value: 'public, max-age=31536000, immutable',
    });
    expect(vercelConfig.headers[spritesIdx].headers[0]).toEqual({
      key: 'Cache-Control',
      value: 'public, max-age=0, must-revalidate',
    });
    expect(vercelConfig.headers[audioIdx].headers[0]).toEqual({
      key: 'Cache-Control',
      value: 'public, max-age=0, must-revalidate',
    });
    expect(vercelConfig.rewrites).toEqual([{ source: '/(.*)', destination: '/index.html' }]);

    const swSource = readFileSync(resolve(process.cwd(), 'public/sw.js'), 'utf8');
    expect(swSource).toContain(`dungeon-sweeper-v${pkg.version}-b4`);
    expect(swSource).toContain("url.pathname.startsWith('/assets/sprites/')");
    expect(swSource).toContain("url.pathname.startsWith('/assets/audio/')");
    expect(swSource).toContain("url.pathname.startsWith('/assets/biomes/')");
    expect(swSource).toContain("url.pathname.startsWith('/socket.io')");
    expect(swSource).not.toMatch(/ignoreSearch\s*:\s*true/);
    expect(swSource).toContain('self.skipWaiting()');
    expect(swSource).toContain('self.clients.claim()');
    expect(swSource).toContain('caches.delete');

    const mainSource = readFileSync(resolve(process.cwd(), 'src/main.tsx'), 'utf8');
    expect(mainSource).toContain("updateViaCache: 'none'");
  });
});
