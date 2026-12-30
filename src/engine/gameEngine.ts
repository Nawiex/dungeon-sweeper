import {
  COMBAT_BALANCE,
  DEFAULT_EXPEDITION_LENGTH,
  DUNGEON_BALANCE,
  EQUIPMENT_BALANCE,
  EXPEDITION_LENGTH_CONFIG,
  GOLD_BALANCE,
  INITIAL_PLAYER_STATS,
  INVENTORY_BALANCE,
  JOB_BALANCE,
  MANA_BALANCE,
  MAX_INVENTORY_SLOTS,
  MULTIPLAYER_SCALING,
  computeScaledDungeonParams,
} from './config/balance';
import { getItemDefinition } from './data/items';
import { getJobAbility, getJobDefinition, isAbilityUnlocked } from './data/jobs';
import {
  cloneGrid,
  floodFillReveal,
  getNeighbors,
  isInBounds,
  isOctagonallyAdjacent,
  isTileActiveLava,
  isTileActiveTrap,
  isTileLivingMonster,
} from './grid';
import { createSeededRNG } from './rng';
import {
  applyCampfireSupply,
  canRogueAlchemyPoison,
  applyMajorObjectivePassives,
  applyWarriorVigorOnFloorClear,
  deltaToFacing,
  executeBanishScroll,
  executeClericHeal,
  executeCrushingBlow,
  executeDispelScroll,
  executeMageAntimagicShield,
  executeMageDispel,
  executePowerInfusion,
  executeVenomVial,
  executeWarriorStun,
  getClericHealTargetTileIds,
  getCrushingBlowTargetIds,
  getDispelTargetIds,
  getRuneSealRange,
  getRuneSealTargetTileIds,
  getTrapDisarmXp,
  getVenomVialTargetIds,
  hasMageArcaneRune,
  rollCampfireChoices,
  rollClericBlessingOfLuck,
  rollStartingSupplyChoices,
} from './systems/abilitySystem';
import {
  applyDamageToHero,
  getEffectivePerception,
  getMonsterKillGold,
  resolveMonsterCombat,
} from './systems/combatSystem';
import { BIOME_BALANCE } from './config/biomeBalance';
import {
  crackFragileIceOnDeparture,
  deactivateBiomeAltarRoom,
  getHeroManaCostSurcharge,
  roomHasActiveBiomeEffect,
} from './systems/biomeSystem';
import { recalculateRoomAffixAuras } from './systems/roomAffixSystem';
import { generateOrganicDungeon } from './systems/dungeonGenerator';
import {
  destroyRitualAltarInGrid,
  drinkFromMagicWell,
  openSecretGroupInGrid,
} from './systems/floorMechanicsSystem';
import {
  cloneMultiTileBosses,
  findMultiTileBossById,
  getRemainingFlanksCount,
  isMultiTileCoreVulnerable,
  resolveMultiTileBossKill,
  revealMultiTileSilhouettesOnRoomEntry,
  triggerBossPhase2,
} from './systems/multiTileBossSystem';
import {
  addConsumableToInventory,
  applyPassiveItem,
  dropConsumableFromSlot,
  flushPendingFloorDropsForHero,
  sanitizeInventory,
  tryConsumePhoenixAutoRevive,
  useConsumableFromSlot,
} from './systems/inventorySystem';
import { appendEventsToLog } from './systems/logSystem';
import {
  inspectHiddenTileWithRuneSeal,
  inspectShadowMonsterWithRuneSeal,
  runLavaPerceptionDetection,
  runPerceptionDetection,
} from './systems/perceptionSystem';
import {
  applyLevelUpChoiceDetailed,
  createEmptyEquipment,
  getFloorClearXp,
  getXpForNextLevel,
  grantXp,
} from './systems/progressionSystem';
import {
  applyPendingShopPhoenixRevive,
  buyShopOfferForHero,
  rollShopOffers,
  sellInventorySlotInShopForHero,
} from './systems/shopSystem';
import { computeRadarSignals } from './systems/radarSystem';
import type {
  AbilityId,
  CampfireSupplyId,
  Coord,
  DungeonConfig,
  GameEvent,
  GameState,
  HeroFacing,
  HeroState,
  JobId,
  LevelUpChoice,
  ResolvedDungeonConfig,
  RunLogEntry,
  RunStats,
  Tile,
} from './types';

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function normalizeHeroName(raw?: string): string {
  const trimmed = raw?.trim();
  return trimmed && trimmed.length > 0
    ? trimmed.slice(0, 20)
    : INITIAL_PLAYER_STATS.defaultName;
}

function resolveDungeonConfig(partial?: Partial<DungeonConfig>): ResolvedDungeonConfig {
  const floor = Math.max(1, Math.floor(partial?.floor ?? 1));
  const playerCount = clamp(Math.floor(partial?.playerCount ?? 1), 1, 4);
  const roomCap =
    playerCount > 1 ? MULTIPLAYER_SCALING.maxCoopRooms : DUNGEON_BALANCE.maxRooms;
  const powerupCap =
    playerCount > 1 ? MULTIPLAYER_SCALING.maxCoopPowerups : DUNGEON_BALANCE.maxPowerupCount;

  const scaled = computeScaledDungeonParams(floor, playerCount);
  const rng = createSeededRNG(partial?.seed);

  return {
    floor,
    playerCount,
    gridSize: clamp(
      Math.floor(partial?.gridSize ?? scaled.gridSize),
      12,
      MULTIPLAYER_SCALING.maxCoopGridSize,
    ),
    roomCount: clamp(
      Math.floor(partial?.roomCount ?? scaled.roomCount),
      DUNGEON_BALANCE.minRooms,
      roomCap,
    ),
    dangerDensity: clamp(partial?.dangerDensity ?? scaled.dangerDensity, 0.08, 0.45),
    monsterRatio: clamp(
      partial?.monsterRatio ?? DUNGEON_BALANCE.monsterRatioOfDangers,
      0.1,
      0.9,
    ),
    powerupCount: clamp(Math.floor(partial?.powerupCount ?? scaled.powerupCount), 1, powerupCap),
    heroName: normalizeHeroName(partial?.heroName),
    job: partial?.job ?? INITIAL_PLAYER_STATS.defaultJob,
    seed: rng.seed,
    expeditionLength:
      partial?.expeditionLength ??
      partial?.floorConfig?.expeditionLength ??
      DEFAULT_EXPEDITION_LENGTH,
    infiniteMode: Boolean(partial?.infiniteMode),
    floorConfig: partial?.floorConfig,
    excludeMagicPouch: partial?.excludeMagicPouch,
  };
}

export function createHeroForRun(
  startPosition: Coord,
  name: string,
  job: JobId,
  id: string = INITIAL_PLAYER_STATS.defaultId,
  playerCount = 1,
): HeroState {
  const bonus = getJobDefinition(job).startingBonus;
  const maxHp = INITIAL_PLAYER_STATS.maxHp + (bonus.maxHp ?? 0);
  const hp = INITIAL_PLAYER_STATS.hp + (bonus.hp ?? 0);
  const maxMana = INITIAL_PLAYER_STATS.maxMana + (bonus.maxMana ?? 0);
  const mana = INITIAL_PLAYER_STATS.mana + (bonus.mana ?? 0);

  return {
    id,
    name: normalizeHeroName(name),
    job,
    position: { ...startPosition },
    facing: 'RIGHT',
    hp,
    maxHp,
    shield: INITIAL_PLAYER_STATS.shield,
    mana,
    maxMana,
    power: INITIAL_PLAYER_STATS.power + (bonus.power ?? 0),
    tempPowerBonus: 0,
    powerInfusionActive: false,
    itemTempPowerBonus: 0,
    powerElixirActive: false,
    perception: INITIAL_PLAYER_STATS.perception + (bonus.perception ?? 0),
    itemTempPerceptionBonus: 0,
    clarityElixirActive: false,
    lockpicks: INITIAL_PLAYER_STATS.lockpicks,
    gold: GOLD_BALANCE.STARTING_GOLD,
    equipment: createEmptyEquipment(),
    shopInventory: [],
    shopReady: false,
    level: INITIAL_PLAYER_STATS.level,
    xp: INITIAL_PLAYER_STATS.xp,
    xpToNextLevel: getXpForNextLevel(INITIAL_PLAYER_STATS.level, playerCount),
    pendingLevelUps: 0,
    pendingLevelUpLevels: [],
    inventorySlots: INITIAL_PLAYER_STATS.inventorySlots,
    inventory: [],
    pendingFloorDrops: [],
    steps: 0,
    isGhost: false,
    isCursed: false,
    isBlinded: false,
    shadowCloakActive: false,
    shadowCloakCharges: 0,
    atExitPortal: false,
    campfireChoices: [],
    campfirePicked: false,
  };
}

function createInitialHero(startPosition: Coord, name: string, job: JobId, playerCount = 1): HeroState {
  return createHeroForRun(startPosition, name, job, INITIAL_PLAYER_STATS.defaultId, playerCount);
}

function revealAllPoisOnPermadeath(grid: Tile[][]): void {
  for (const row of grid) {
    for (const tile of row) {
      if (
        tile.category === 'DANGER' ||
        tile.category === 'EXIT' ||
        tile.category === 'POWERUP' ||
        tile.category === 'MAGIC_WELL' ||
        tile.category === 'SPECIAL'
      ) {
        tile.visibility = 'revealed';
        if (tile.category === 'EXIT') {
          tile.portalHidden = false;
        }
        if (tile.monster) {
          tile.monster.revealLevel = 'full';
        }
      }
    }
  }
}

function withLoggedEvents(
  baseState: GameState,
  updates: Partial<GameState>,
  events: GameEvent[],
): GameState {
  const nextFloor = updates.floor ?? baseState.floor;
  const nextTurn = updates.turn ?? baseState.turn;
  const nextHero = updates.hero ?? baseState.hero;

  const { logs, nextLogId } = appendEventsToLog(
    baseState.logs,
    baseState.nextLogId,
    events,
    {
      floor: nextFloor,
      turn: nextTurn,
      step: nextHero.steps,
      heroName: nextHero.name,
      job: nextHero.job,
    },
  );

  const nextParty =
    updates.party ?? (updates.hero ? [updates.hero] : baseState.party);

  return {
    ...baseState,
    ...updates,
    party: nextParty,
    events,
    logs,
    nextLogId,
  };
}

export interface CarryOverRunData {
  hero: HeroState;
  runStats: RunStats;
  logs: RunLogEntry[];
  nextLogId: number;
  turn: number;
}

/**
 * Creates a fresh organic procedural dungeon floor.
 * On descent, resets floor-scoped buffs (`tempPowerBonus`, `powerInfusionActive`)
 * and does NOT automatically refill Mana (strict Mana economy).
 */
export function createFloor(
  partialConfig?: Partial<DungeonConfig>,
  carryOver?: CarryOverRunData,
): GameState {
  const config = resolveDungeonConfig(partialConfig);
  const rng = createSeededRNG(config.seed);

  const { grid, rooms, startCoord, exitCoord, floorMechanics, multiTileBosses } = generateOrganicDungeon(
    config,
    rng,
  );
  const revealedCoords = floodFillReveal(grid, startCoord);

  if (grid[startCoord.row][startCoord.col].visibility === 'hidden') {
    grid[startCoord.row][startCoord.col].visibility = 'revealed';
    revealedCoords.push(startCoord);
  }

  let hero: HeroState = carryOver
    ? {
        ...carryOver.hero,
        position: { ...startCoord },
        tempPowerBonus: 0,
        powerInfusionActive: false,
        itemTempPowerBonus: 0,
        powerElixirActive: false,
        itemTempPerceptionBonus: 0,
        clarityElixirActive: false,
        isCursed: false,
        isBlinded: false,
        shadowCloakActive: false,
        shadowCloakCharges: 0,
        atExitPortal: false,
        equipment: carryOver.hero.equipment ?? createEmptyEquipment(),
        shopInventory: [],
        shopReady: false,
        pendingPhoenixShopRevive: false,
        campfireChoices: [],
        campfirePicked: false,
        pendingLevelUpLevels: [...carryOver.hero.pendingLevelUpLevels],
        inventory: sanitizeInventory(carryOver.hero.inventory),
        pendingFloorDrops: [...(carryOver.hero.pendingFloorDrops ?? [])],
      }
    : createInitialHero(startCoord, config.heroName, config.job, config.playerCount);

  // Hito 6.1: Flush any full-inventory campfire rewards onto spawn tile (no immediate re-pickup!)
  const flushedDrops = flushPendingFloorDropsForHero(hero, grid);
  hero = flushedDrops.hero;

  const detected = runPerceptionDetection(grid, hero.position, getEffectivePerception(hero));
  const events: GameEvent[] = [
    { type: 'floor_started', floor: config.floor, start: startCoord, revealedCoords },
    ...flushedDrops.spawned.map((d) => ({
      type: 'pending_drop_spawned' as const,
      at: d.at,
      heroName: hero.name,
      itemId: d.itemId,
      itemName: d.itemName,
    })),
    ...detected.map((d) => ({
      type: 'monster_detected' as const,
      at: d.at,
      level: d.level,
      monsterName: d.monsterName,
      power: d.power,
    })),
  ];

  const turn = carryOver?.turn ?? 0;
  const runStats: RunStats = carryOver?.runStats ?? {
    monstersDefeated: 0,
    trapsDisarmed: 0,
    deathCause: null,
  };

  const { logs, nextLogId } = appendEventsToLog(
    carryOver?.logs ?? [],
    carryOver?.nextLogId ?? 1,
    events,
    {
      floor: config.floor,
      turn,
      step: hero.steps,
      heroName: hero.name,
      job: hero.job,
    },
  );

  const enableStartingSupply =
    !carryOver && config.floor === 1 && Boolean(partialConfig?.withStartingSupply);
  const startingChoices = enableStartingSupply ? rollStartingSupplyChoices(rng) : [];

  const silReveal = revealMultiTileSilhouettesOnRoomEntry(
    grid,
    multiTileBosses,
    [hero],
    getEffectivePerception,
  );
  for (const r of silReveal.revealedBosses) {
    events.push({ type: 'multitile_silhouette_revealed', ...r });
  }
  for (const d of silReveal.detectedFlanks) {
    events.push({
      type: 'monster_detected',
      heroId: d.heroId,
      source: 'passive',
      at: d.at,
      level: d.level,
      monsterName: d.monsterName,
      power: d.power,
    });
  }

  return {
    config,
    floor: config.floor,
    expeditionLength: config.expeditionLength,
    infiniteMode: config.infiniteMode,
    grid,
    rooms,
    exitCoord,
    floorMechanics,
    multiTileBosses,
    hero,
    party: [hero],
    playerCount: config.playerCount,
    status: enableStartingSupply ? 'starting_supply' : 'playing',
    campfireChoices: startingChoices,
    shopOffers: [],
    lastFloorClearXp: 0,
    lastFloorClearGold: 0,
    runStats,
    turn,
    events,
    logs,
    nextLogId,
  };
}

/**
 * Applies the Starting Supply choice at the start of Floor 01 (excluding heal/rest)
 * and transitions the run from `'starting_supply'` to `'playing'`.
 */
export function chooseStartingSupply(
  state: GameState,
  supplyId: CampfireSupplyId,
): GameState {
  if (state.status !== 'starting_supply') return state;
  if (supplyId === 'heal_2_hp') return state;

  const { hero: suppliedHero, supplyName, detail } = applyCampfireSupply(
    state.hero,
    supplyId,
  );
  const nextGrid = cloneGrid(state.grid);
  const flushed = flushPendingFloorDropsForHero(suppliedHero, nextGrid);
  const startEvents: GameEvent[] = [
    { type: 'starting_supply_chosen', supplyId, supplyName, detail },
    ...flushed.spawned.map((d) => ({
      type: 'pending_drop_spawned' as const,
      at: d.at,
      heroName: flushed.hero.name,
      itemId: d.itemId,
      itemName: d.itemName,
    })),
  ];

  return withLoggedEvents(
    state,
    {
      grid: nextGrid,
      hero: flushed.hero,
      status: 'playing',
      campfireChoices: [],
    },
    startEvents,
  );
}

export function advanceToNextFloor(state: GameState, seed?: number): GameState {
  const revivedHero = applyPendingShopPhoenixRevive(state.hero).hero;
  const equip = revivedHero.equipment ?? createEmptyEquipment();
  const maxedEquipmentSlots = (
    ['sword', 'lenses', 'armor', 'crown'] as const
  ).filter((slot) => (equip[slot] ?? 0) >= EQUIPMENT_BALANCE.MAX_TIER);

  return createFloor(
    {
      floor: state.floor + 1,
      heroName: revivedHero.name,
      job: revivedHero.job,
      seed,
      expeditionLength: state.expeditionLength,
      infiniteMode: state.infiniteMode,
      excludeMagicPouch: revivedHero.inventorySlots >= MAX_INVENTORY_SLOTS,
      maxedEquipmentSlots,
    },
    {
      hero: revivedHero,
      runStats: state.runStats,
      logs: state.logs,
      nextLogId: state.nextLogId,
      turn: state.turn,
    },
  );
}

/**
 * Transitions a completed expedition (`expedition_victory`) into Endless Mode (`infiniteMode = true`),
 * opening the between-floor supply selection to descend into Floor N+1 with recurring bosses every 5 floors.
 */
export function continueEndlessMode(state: GameState): GameState {
  if (state.status !== 'expedition_victory') return state;
  return {
    ...state,
    infiniteMode: true,
    config: { ...state.config, infiniteMode: true },
    status: 'floor_cleared',
    events: [],
  };
}

export function buyShopOffer(state: GameState, offerId: string): GameState {
  if (state.status !== 'floor_cleared') return state;
  const res = buyShopOfferForHero(state.hero, offerId);
  if (!res.ok) {
    return {
      ...state,
      events: [{ type: 'shop_blocked', heroId: state.hero.id, reason: res.reason }],
    };
  }
  return withLoggedEvents(
    state,
    {
      hero: res.hero,
      party: [res.hero],
      shopOffers: res.hero.shopInventory,
    },
    [
      {
        type: 'shop_bought',
        heroId: res.hero.id,
        offerId: res.offer.offerId,
        label: res.label,
        price: res.price,
        remainingGold: res.hero.gold,
        ghostPhoenixQueued: res.ghostPhoenixQueued ? true : undefined,
      },
    ],
  );
}

export function sellInventoryItemInShop(state: GameState, slotIndex: number): GameState {
  if (state.status !== 'floor_cleared') return state;
  const res = sellInventorySlotInShopForHero(state.hero, slotIndex);
  if (!res.ok) {
    return {
      ...state,
      events: [
        {
          type: 'shop_blocked',
          heroId: state.hero.id,
          reason: res.reason === 'shop_ready_locked' ? 'shop_ready_locked' : 'not_in_shop',
        },
      ],
    };
  }
  return withLoggedEvents(
    state,
    {
      hero: res.hero,
      party: [res.hero],
    },
    [
      {
        type: 'shop_sold',
        heroId: res.hero.id,
        itemId: res.itemId,
        itemName: res.itemName,
        goldEarned: res.goldEarned,
        totalGold: res.hero.gold,
      },
    ],
  );
}

export function finishShopAndDescend(state: GameState, nextFloorSeed?: number): GameState {
  if (state.status !== 'floor_cleared') return state;
  return advanceToNextFloor(state, nextFloorSeed);
}

export function chooseCampfireSupply(
  state: GameState,
  supplyId: CampfireSupplyId,
  nextFloorSeed?: number,
): GameState {
  // Hito 6.2: Decoupled from `pendingLevelUps` so Floor Reward can ALWAYS complete without locking!
  if (state.status !== 'floor_cleared') return state;

  const { hero: suppliedHero, supplyName, detail } = applyCampfireSupply(
    state.hero,
    supplyId,
  );
  const loggedBeforeDescend = withLoggedEvents(
    state,
    { hero: suppliedHero },
    [{ type: 'campfire_supply_chosen', supplyId, supplyName, detail }],
  );

  return advanceToNextFloor(loggedBeforeDescend, nextFloorSeed);
}

export function turnHeroFacing(state: GameState, facing: HeroFacing): GameState {
  if (state.status !== 'playing') return state;
  if (state.hero.facing === facing) return state;
  return {
    ...state,
    hero: { ...state.hero, facing },
    events: [],
  };
}

function resolveStepOntoTile(
  state: GameState,
  nextGrid: Tile[][],
  baseHero: HeroState,
  target: Coord,
  nextFacing: HeroFacing,
  preEvents: GameEvent[],
): GameState {
  const tile = nextGrid[target.row][target.col];
  const from = { ...baseHero.position };
  const events: GameEvent[] = [...preEvents];
  const nextRunStats: RunStats = { ...state.runStats };
  const nextMultiTileBosses = cloneMultiTileBosses(state.multiTileBosses);

  // Hito 11B: Prevent Shadow Cloak from stopping inside any occupied multi-tile boss body/footprint tile
  if (baseHero.shadowCloakActive && baseHero.shadowCloakCharges > 0 && tile.multiTileRef) {
    return {
      ...state,
      hero: { ...baseHero, facing: nextFacing },
      events: [{ type: 'move_blocked', heroId: baseHero.id, at: target, reason: 'void' }],
    };
  }

  if (
    baseHero.shadowCloakActive &&
    baseHero.shadowCloakCharges > 0 &&
    (isTileLivingMonster(tile) || isTileActiveTrap(tile) || isTileActiveLava(tile))
  ) {
    tile.visibility = 'revealed';
    tile.sealed = false;
    if (isTileLivingMonster(tile) && tile.monster) {
      tile.monster.revealLevel = 'full';
    } else if (isTileActiveTrap(tile) || isTileActiveLava(tile)) {
      tile.radarScanned = true;
      tile.disarmed = false;
      tile.destroyed = false;
    }
    const iceEv = crackFragileIceOnDeparture(nextGrid, from, target, baseHero.id);
    if (iceEv) events.push(iceEv);
    computeRadarSignals(nextGrid, state.rooms);
    return {
      ...state,
      grid: nextGrid,
      hero: {
        ...baseHero,
        position: { ...target },
        facing: nextFacing,
        steps: baseHero.steps + 1,
        shadowCloakCharges: baseHero.shadowCloakCharges - 1,
      },
      turn: state.turn + 1,
      events,
    };
  }

  // 0. Hito 11B: Multi-Tile Core / Body / Defeated-Flank collision
  if (tile.multiTileRef && !isTileLivingMonster(tile)) {
    const mtBoss = findMultiTileBossById(nextMultiTileBosses, tile.multiTileRef.bossId);
    if (mtBoss && !mtBoss.defeated) {
      if (!isMultiTileCoreVulnerable(mtBoss, nextGrid, state.floorMechanics)) {
        const remainingFlanks = getRemainingFlanksCount(mtBoss, nextGrid);
        const remainingAltars =
          mtBoss.kind === 'BOSS' ? state.floorMechanics.ritualAltarsRemaining : 0;
        events.push({
          type: 'multitile_core_invulnerable',
          heroId: baseHero.id,
          at: target,
          bossName: mtBoss.name,
          remainingFlanks,
          remainingAltars,
        });
        return withLoggedEvents(
          state,
          { hero: { ...baseHero, facing: nextFacing } },
          events,
        );
      }

      // Vulnerable Core Combat!
      const coreMon = mtBoss.coreMonster;
      const combat = resolveMonsterCombat(baseHero, coreMon, state.floor);
      if (combat.victory) {
        const equip = baseHero.equipment ?? createEmptyEquipment();
        const maxedSlots = (['sword', 'lenses', 'armor', 'crown'] as const).filter(
          (slot) => (equip[slot] ?? 0) >= EQUIPMENT_BALANCE.MAX_TIER,
        );
        const killRng = createSeededRNG(state.config.seed ^ (state.turn + 1) * 7919);
        const killRes = resolveMultiTileBossKill(
          nextGrid,
          mtBoss,
          state.rooms,
          killRng,
          maxedSlots,
        );
        nextRunStats.monstersDefeated += 1;

        let nextMechanics = state.floorMechanics;
        if (mtBoss.kind === 'BOSS') {
          nextMechanics = {
            ...state.floorMechanics,
            bossDefeated: true,
            portalSealed: false,
            portalKeyCollected: true,
          };
          events.push({
            type: 'boss_defeated',
            at: { row: mtBoss.coreRow, col: mtBoss.coreCol },
            heroId: baseHero.id,
            heroName: baseHero.name,
            bossName: mtBoss.name,
            bossDefinitionId: mtBoss.definitionId,
            portalUnlocked: true,
          });
        } else {
          events.push({
            type: 'miniboss_defeated',
            heroId: baseHero.id,
            at: { row: mtBoss.coreRow, col: mtBoss.coreCol },
            bossId: mtBoss.id,
            bossName: mtBoss.name,
            xpBonus: killRes.xpBonus,
            goldBonus: killRes.goldBonus,
            droppedItemId: killRes.droppedItemId,
            droppedItemName: killRes.droppedItemName,
          });
        }

        const totalXp = combat.xpGained + killRes.xpBonus;
        const totalGold = getMonsterKillGold(coreMon) + killRes.goldBonus;
        let nextHero: HeroState = {
          ...baseHero,
          position: { ...from },
          facing: nextFacing,
          steps: baseHero.steps + 1,
          gold: baseHero.gold + totalGold,
          shield: Math.max(0, baseHero.shield - combat.shieldAbsorbed),
          mana: Math.max(0, baseHero.mana - combat.manaDrained),
          isCursed: baseHero.isCursed || combat.cursedApplied,
          isBlinded: baseHero.isBlinded || combat.blindedApplied,
        };
        const xpResult = grantXp(nextHero, totalXp);
        nextHero = xpResult.hero;

        if (mtBoss.kind === 'BOSS') {
          const passiveRes = applyMajorObjectivePassives([nextHero], 'boss');
          nextHero = passiveRes.party[0];
          for (const proc of passiveRes.procs) {
            events.push({ type: 'passive_objective_proc', ...proc });
          }
        }

        events.push({
          type: 'combat_victory',
          heroId: nextHero.id,
          from,
          at: target,
          monsterName: mtBoss.name,
          visualId: mtBoss.visualId,
          tier: mtBoss.tier,
          xpGained: totalXp,
          goldGained: totalGold,
          manaDrained: combat.manaDrained > 0 ? combat.manaDrained : undefined,
          cursedApplied: combat.cursedApplied ? true : undefined,
          blindedApplied: combat.blindedApplied ? true : undefined,
          shieldAbsorbed: combat.shieldAbsorbed > 0 ? combat.shieldAbsorbed : undefined,
          shieldBlockedCurse: combat.shieldBlockedCurse ? true : undefined,
          shieldBlockedBlind: combat.shieldBlockedBlind ? true : undefined,
          shieldBlockedDrain: combat.shieldBlockedDrain ? true : undefined,
        });

        for (const unlocked of xpResult.unlockedAbilities) {
          events.push({
            type: 'ability_unlocked',
            abilityId: unlocked.id,
            abilityName: unlocked.name,
            unlockLevel: unlocked.unlockLevel,
          });
        }
        if (xpResult.leveledUp) {
          events.push({
            type: 'level_up_ready',
            newLevel: nextHero.level,
            pendingCount: nextHero.pendingLevelUps,
            manaRefilled: xpResult.manaRefilled,
          });
        }

        return withLoggedEvents(
          state,
          {
            grid: nextGrid,
            hero: nextHero,
            floorMechanics: nextMechanics,
            multiTileBosses: nextMultiTileBosses,
            runStats: nextRunStats,
            turn: state.turn + 1,
          },
          events,
        );
      }

      // Core Combat Bounce
      coreMon.power = combat.newMonsterPower;
      if (coreMon.bossBasePower !== undefined && combat.powerLost > 0) {
        coreMon.bossBasePower = Math.max(
          COMBAT_BALANCE.minMonsterPower,
          coreMon.bossBasePower - combat.powerLost,
        );
      }
      coreMon.abilities = combat.remainingTraits;

      let damagedHero: HeroState = { ...combat.damage.hero, facing: nextFacing };
      events.push({
        type: 'combat_bounce',
        heroId: damagedHero.id,
        from,
        at: target,
        monsterName: mtBoss.name,
        visualId: mtBoss.visualId,
        previousMonsterPower: combat.previousMonsterPower,
        newMonsterPower: combat.newMonsterPower,
        powerLost: combat.powerLost,
        armorBroken: combat.armorBroken,
        manaDrained: combat.manaDrained,
        damageTaken: combat.damage.damageTaken,
        shieldAbsorbed: combat.damage.shieldAbsorbed,
        hpLost: combat.damage.hpLost,
        blindedApplied: combat.blindedApplied ? true : undefined,
        shieldBlockedDrain: combat.shieldBlockedDrain ? true : undefined,
        shieldBlockedBlind: combat.shieldBlockedBlind ? true : undefined,
      });

      let died = combat.damage.isDead;
      if (died) {
        const phoenix = tryConsumePhoenixAutoRevive(damagedHero);
        if (phoenix.revived) {
          damagedHero = phoenix.hero;
          died = false;
          events.push({
            type: 'phoenix_auto_revive',
            at: damagedHero.position,
            heroId: damagedHero.id,
            heroName: damagedHero.name,
            hp: phoenix.hp,
            mana: phoenix.mana,
          });
        } else {
          damagedHero = { ...damagedHero, isGhost: true };
          const deathCause = `Derrotado por ${mtBoss.name} (PWR ${combat.previousMonsterPower}) en el Piso ${String(state.floor).padStart(2, '0')}.`;
          nextRunStats.deathCause = deathCause;
          revealAllPoisOnPermadeath(nextGrid);
          events.push({ type: 'game_lost', deathCause });
        }
      }

      return withLoggedEvents(
        state,
        {
          grid: nextGrid,
          hero: damagedHero,
          multiTileBosses: nextMultiTileBosses,
          runStats: nextRunStats,
          status: died ? 'lost' : 'playing',
          turn: state.turn + 1,
        },
        events,
      );
    }
  }

  // 1. Living Monster: deterministic combat + traits + attrition
  if (isTileLivingMonster(tile) && tile.monster) {
    const monster = tile.monster;
    const combat = resolveMonsterCombat(baseHero, monster, state.floor);

    if (combat.victory) {
      const heldSeal = Boolean(monster.holdsSeal);
      const isFlankPart = Boolean(monster.isMultiTilePart && monster.multiTileBossId);
      const wasBoss = Boolean(monster.isBoss && !isFlankPart);
      monster.defeated = true;
      monster.holdsSeal = false;
      monster.revealLevel = 'full';
      tile.visibility = 'revealed';
      tile.sealed = false;
      tile.justUnlocked = false;
      recalculateRoomAffixAuras(nextGrid, tile.roomId, state.rooms);
      computeRadarSignals(nextGrid, state.rooms);
      nextRunStats.monstersDefeated += 1;

      let nextMechanics = state.floorMechanics;
      let phase2TriggeredHeroPos: Coord | null = null;
      if (isFlankPart) {
        const mtBoss = findMultiTileBossById(nextMultiTileBosses, monster.multiTileBossId);
        if (mtBoss) {
          const remainingFlanks = getRemainingFlanksCount(mtBoss, nextGrid);
          const coreNowVulnerable =
            remainingFlanks === 0 &&
            (mtBoss.kind !== 'BOSS' || state.floorMechanics.ritualAltarsRemaining === 0);
          events.push({
            type: 'flank_defeated',
            heroId: baseHero.id,
            at: target,
            bossId: mtBoss.id,
            bossName: mtBoss.name,
            flankId: monster.multiTileFlankId ?? '',
            flankLabelEs: monster.flankLabelEs ?? 'Flanco',
            flankLabelEn: monster.flankLabelEn ?? 'Flank',
            remainingFlanks,
            coreNowVulnerable,
          });
          if (mtBoss.kind === 'BOSS' && remainingFlanks === 0 && mtBoss.phase === 1) {
            const p2Rng = createSeededRNG(state.config.seed ^ 0xfa5e2);
            const p2Res = triggerBossPhase2(
              nextGrid,
              mtBoss,
              state.rooms,
              [baseHero],
              state.floorMechanics.biomeId,
              p2Rng,
            );
            const pushed = p2Res.pushedPlayers.find((p) => p.heroId === baseHero.id);
            if (pushed) phase2TriggeredHeroPos = pushed.to;
            events.push({
              type: 'boss_phase2_triggered',
              bossId: mtBoss.id,
              bossName: mtBoss.name,
              visualId: mtBoss.visualId,
              roomId: mtBoss.roomId,
              pushedPlayers: p2Res.pushedPlayers,
              hazardsSpawned: p2Res.hazardsSpawned,
              biomeId: state.floorMechanics.biomeId,
            });
          }
        }
      } else if (wasBoss) {
        nextMechanics = {
          ...state.floorMechanics,
          bossDefeated: true,
          portalSealed: false,
          portalKeyCollected: true,
        };
        events.push({
          type: 'boss_defeated',
          at: target,
          heroId: baseHero.id,
          heroName: baseHero.name,
          bossName: monster.name,
          bossDefinitionId: monster.definitionId,
          portalUnlocked: true,
        });
      } else if (heldSeal) {
        const nextBroken = Math.min(
          state.floorMechanics.portalSealsTotal,
          state.floorMechanics.portalSealsBroken + 1,
        );
        const unlocked =
          state.floorMechanics.portalSealsTotal > 0 &&
          nextBroken >= state.floorMechanics.portalSealsTotal;
        nextMechanics = {
          ...state.floorMechanics,
          portalSealsBroken: nextBroken,
          portalSealed: !unlocked,
          portalKeyCollected: unlocked,
        };
        events.push({
          type: 'portal_seal_broken',
          at: target,
          heroId: baseHero.id,
          heroName: baseHero.name,
          source: 'guardian',
          sourceName: monster.name,
          sealsBroken: nextBroken,
          sealsTotal: state.floorMechanics.portalSealsTotal,
          portalUnlocked: unlocked,
        });
      }

      let nextHero: HeroState = {
        ...baseHero,
        // Hito 5.2: Hero remains on its original tile upon victory (or pushed back on Boss Phase 2!)
        position: phase2TriggeredHeroPos
          ? { ...phase2TriggeredHeroPos }
          : combat.advanceIntoTile
            ? { ...target }
            : { ...from },
        facing: nextFacing,
        steps: baseHero.steps + 1,
        shield: Math.max(0, baseHero.shield - combat.shieldAbsorbed),
        mana: Math.max(0, baseHero.mana - combat.manaDrained),
        isCursed: baseHero.isCursed || combat.cursedApplied,
        isBlinded: baseHero.isBlinded || combat.blindedApplied,
      };

      const goldGained = getMonsterKillGold(monster);
      const xpResult = grantXp({ ...nextHero, gold: nextHero.gold + goldGained }, combat.xpGained);
      nextHero = xpResult.hero;

      if (wasBoss || heldSeal) {
        const passiveRes = applyMajorObjectivePassives([nextHero], wasBoss ? 'boss' : 'guardian');
        nextHero = passiveRes.party[0];
        for (const proc of passiveRes.procs) {
          events.push({ type: 'passive_objective_proc', ...proc });
        }
      }

      events.push({
        type: 'combat_victory',
        heroId: nextHero.id,
        from,
        at: target,
        monsterName: monster.name,
        visualId: monster.visualId,
        tier: monster.tier,
        xpGained: combat.xpGained,
        goldGained,
        manaDrained: combat.manaDrained > 0 ? combat.manaDrained : undefined,
        cursedApplied: combat.cursedApplied ? true : undefined,
        blindedApplied: combat.blindedApplied ? true : undefined,
        shieldAbsorbed: combat.shieldAbsorbed > 0 ? combat.shieldAbsorbed : undefined,
        shieldBlockedCurse: combat.shieldBlockedCurse ? true : undefined,
        shieldBlockedBlind: combat.shieldBlockedBlind ? true : undefined,
        shieldBlockedDrain: combat.shieldBlockedDrain ? true : undefined,
      });

      for (const unlocked of xpResult.unlockedAbilities) {
        events.push({
          type: 'ability_unlocked',
          abilityId: unlocked.id,
          abilityName: unlocked.name,
          unlockLevel: unlocked.unlockLevel,
        });
      }

      if (xpResult.leveledUp) {
        events.push({
          type: 'level_up_ready',
          newLevel: nextHero.level,
          pendingCount: nextHero.pendingLevelUps,
          manaRefilled: xpResult.manaRefilled,
        });
      }

      const detected = runPerceptionDetection(nextGrid, nextHero.position, getEffectivePerception(nextHero));
      for (const d of detected) {
        events.push({
          type: 'monster_detected',
          heroId: nextHero.id,
          source: 'passive',
          at: d.at,
          level: d.level,
          monsterName: d.monsterName,
          power: d.power,
        });
      }

      return withLoggedEvents(
        state,
        {
          grid: nextGrid,
          hero: nextHero,
          floorMechanics: nextMechanics,
          multiTileBosses: nextMultiTileBosses,
          runStats: nextRunStats,
          turn: state.turn + 1,
        },
        events,
      );
    }

    tile.visibility = 'revealed';
    tile.sealed = false;
    monster.revealLevel = 'full';
    monster.power = combat.newMonsterPower;
    if (monster.isBoss && monster.bossBasePower !== undefined && combat.powerLost > 0) {
      monster.bossBasePower = Math.max(
        COMBAT_BALANCE.minMonsterPower,
        monster.bossBasePower - combat.powerLost,
      );
    } else if (combat.powerLost > 0) {
      monster.permanentWeakening = (monster.permanentWeakening ?? 0) + combat.powerLost;
    }
    monster.abilities = combat.remainingTraits;
    recalculateRoomAffixAuras(nextGrid, tile.roomId, state.rooms);

    let damagedHero: HeroState = {
      ...combat.damage.hero,
      facing: nextFacing,
    };

    events.push({
      type: 'combat_bounce',
      heroId: damagedHero.id,
      from,
      at: target,
      monsterName: monster.name,
      visualId: monster.visualId,
      previousMonsterPower: combat.previousMonsterPower,
      newMonsterPower: combat.newMonsterPower,
      powerLost: combat.powerLost,
      armorBroken: combat.armorBroken,
      manaDrained: combat.manaDrained,
      damageTaken: combat.damage.damageTaken,
      shieldAbsorbed: combat.damage.shieldAbsorbed,
      hpLost: combat.damage.hpLost,
      blindedApplied: combat.blindedApplied ? true : undefined,
      shieldBlockedDrain: combat.shieldBlockedDrain ? true : undefined,
      shieldBlockedBlind: combat.shieldBlockedBlind ? true : undefined,
    });

    let died = combat.damage.isDead;
    if (died) {
      const phoenix = tryConsumePhoenixAutoRevive(damagedHero);
      if (phoenix.revived) {
        damagedHero = phoenix.hero;
        died = false;
        events.push({
          type: 'phoenix_auto_revive',
          at: damagedHero.position,
          heroId: damagedHero.id,
          heroName: damagedHero.name,
          hp: phoenix.hp,
          mana: phoenix.mana,
        });
      } else {
        damagedHero = { ...damagedHero, isGhost: true };
        const deathCause = `Derrotado por ${monster.name} (PWR ${combat.previousMonsterPower}) en el Piso ${String(state.floor).padStart(2, '0')}.`;
        nextRunStats.deathCause = deathCause;
        revealAllPoisOnPermadeath(nextGrid);
        events.push({ type: 'game_lost', deathCause });
      }
    }

    return withLoggedEvents(
      state,
      {
        grid: nextGrid,
        hero: damagedHero,
        runStats: nextRunStats,
        status: died ? 'lost' : 'playing',
        turn: state.turn + 1,
      },
      events,
    );
  }

  // 2a. Active LAVA tile (Hito 10C): deals damage EVERY time stepped on; never destroyed/cleared
  if (isTileActiveLava(tile)) {
    tile.visibility = 'revealed';
    tile.radarScanned = true;
    tile.sealed = false;
    const iceEv = crackFragileIceOnDeparture(nextGrid, from, target, baseHero.id);
    if (iceEv) events.push(iceEv);

    const damage = applyDamageToHero(baseHero, BIOME_BALANCE.lava.damage);
    let nextHero: HeroState = {
      ...damage.hero,
      position: { ...target },
      facing: nextFacing,
      steps: baseHero.steps + 1,
    };

    events.push({
      type: 'lava_triggered',
      heroId: nextHero.id,
      at: target,
      damageTaken: damage.damageTaken,
      shieldAbsorbed: damage.shieldAbsorbed,
      hpLost: damage.hpLost,
    });

    let died = damage.isDead;
    if (died) {
      const phoenix = tryConsumePhoenixAutoRevive(nextHero);
      if (phoenix.revived) {
        nextHero = phoenix.hero;
        died = false;
        events.push({
          type: 'phoenix_auto_revive',
          at: nextHero.position,
          heroId: nextHero.id,
          heroName: nextHero.name,
          hp: phoenix.hp,
          mana: phoenix.mana,
        });
      } else {
        nextHero = { ...nextHero, isGhost: true };
        const deathCause = `Calcinado en Lava en el Piso ${String(state.floor).padStart(2, '0')}.`;
        nextRunStats.deathCause = deathCause;
        revealAllPoisOnPermadeath(nextGrid);
        events.push({ type: 'game_lost', deathCause });
      }
    }

    if (!died) {
      const effPer = getEffectivePerception(nextHero);
      const detected = runPerceptionDetection(nextGrid, nextHero.position, effPer);
      for (const d of detected) {
        events.push({
          type: 'monster_detected',
          heroId: nextHero.id,
          source: 'passive',
          at: d.at,
          level: d.level,
          monsterName: d.monsterName,
          power: d.power,
        });
      }
      for (const lc of runLavaPerceptionDetection(nextGrid, nextHero.position, effPer)) {
        events.push({ type: 'lava_detected', heroId: nextHero.id, at: lc, source: 'passive' });
      }
    }

    return withLoggedEvents(
      state,
      {
        grid: nextGrid,
        hero: nextHero,
        runStats: nextRunStats,
        status: died ? 'lost' : 'playing',
        turn: state.turn + 1,
      },
      events,
    );
  }

  // 2. Active Trap: detonates (shield first), destroyed & walkable (Phoenix Scroll auto-revives on lethal hit!)
  if (isTileActiveTrap(tile)) {
    const trapVariant = tile.trapVariant ?? 'NORMAL';
    tile.visibility = 'revealed';
    tile.destroyed = true;
    tile.sealed = false;
    const iceEv = crackFragileIceOnDeparture(nextGrid, from, target, baseHero.id);
    if (iceEv) events.push(iceEv);
    computeRadarSignals(nextGrid, state.rooms);

    const rawDamage =
      trapVariant === 'DEADLY'
        ? COMBAT_BALANCE.deadlyTrapDamage
        : COMBAT_BALANCE.trapDetonationDamage;
    const damage = applyDamageToHero(baseHero, rawDamage);
    // Arcane Shield absorbing trap damage ALSO blocks secondary effects (DRAIN / CURSED / BLINDING) from the same hit!
    const shieldBlockedDrain =
      trapVariant === 'DRAIN' &&
      !damage.isDead &&
      damage.shieldAbsorbed > 0 &&
      damage.hero.mana > 0;
    const shieldBlockedCurse =
      trapVariant === 'CURSED' &&
      !damage.isDead &&
      damage.shieldAbsorbed > 0 &&
      !damage.hero.isCursed;
    const shieldBlockedBlind =
      trapVariant === 'BLINDING' &&
      !damage.isDead &&
      damage.shieldAbsorbed > 0 &&
      !damage.hero.isBlinded;
    const manaDrained =
      trapVariant === 'DRAIN' && !damage.isDead && damage.shieldAbsorbed === 0
        ? Math.min(damage.hero.mana, COMBAT_BALANCE.drainTrapManaLoss)
        : 0;
    const applyCurse =
      trapVariant === 'CURSED' && !damage.isDead && damage.shieldAbsorbed === 0;
    const applyBlind =
      trapVariant === 'BLINDING' && !damage.isDead && damage.shieldAbsorbed === 0;
    let nextHero: HeroState = {
      ...damage.hero,
      mana: damage.hero.mana - manaDrained,
      position: { ...target },
      facing: nextFacing,
      steps: baseHero.steps + 1,
      isCursed: damage.hero.isCursed || applyCurse,
      isBlinded: damage.hero.isBlinded || applyBlind,
    };

    events.push({
      type: 'trap_triggered',
      heroId: nextHero.id,
      at: target,
      trapVariant,
      damageTaken: damage.damageTaken,
      shieldAbsorbed: damage.shieldAbsorbed,
      hpLost: damage.hpLost,
      manaDrained: manaDrained > 0 ? manaDrained : undefined,
      cursedApplied: applyCurse ? true : undefined,
      blindedApplied: applyBlind ? true : undefined,
      shieldBlockedDrain: shieldBlockedDrain ? true : undefined,
      shieldBlockedCurse: shieldBlockedCurse ? true : undefined,
      shieldBlockedBlind: shieldBlockedBlind ? true : undefined,
    });

    let died = damage.isDead;
    if (died) {
      const phoenix = tryConsumePhoenixAutoRevive(nextHero);
      if (phoenix.revived) {
        nextHero = phoenix.hero;
        died = false;
        events.push({
          type: 'phoenix_auto_revive',
          at: nextHero.position,
          heroId: nextHero.id,
          heroName: nextHero.name,
          hp: phoenix.hp,
          mana: phoenix.mana,
        });
      } else {
        nextHero = { ...nextHero, isGhost: true };
        const deathCause = `Detonación de trampa en el Piso ${String(state.floor).padStart(2, '0')}.`;
        nextRunStats.deathCause = deathCause;
        revealAllPoisOnPermadeath(nextGrid);
        events.push({ type: 'game_lost', deathCause });
      }
    }

    if (!died) {
      const detected = runPerceptionDetection(
        nextGrid,
        nextHero.position,
        getEffectivePerception(nextHero),
      );
      for (const d of detected) {
        events.push({
          type: 'monster_detected',
          heroId: nextHero.id,
          source: 'passive',
          at: d.at,
          level: d.level,
          monsterName: d.monsterName,
          power: d.power,
        });
      }
    }

    return withLoggedEvents(
      state,
      {
        grid: nextGrid,
        hero: nextHero,
        runStats: nextRunStats,
        status: died ? 'lost' : 'playing',
        turn: state.turn + 1,
      },
      events,
    );
  }

  // 3. EXIT Portal (Hito 8F / 9A):
  //    - If portalHidden is active, treat as plain floor (falls through to safe reveal).
  //    - If portalSealed is active, emit `portal_sealed_blocked` (modal warns without Descender CTA).
  //    - Otherwise prompt confirmation modal before descending!
  if (tile.category === 'EXIT' && !tile.portalHidden) {
    const newlyRevealed = tile.visibility === 'hidden' ? [target] : [];
    tile.visibility = 'revealed';
    tile.sealed = false;
    tile.justUnlocked = false;

    const steppedHero: HeroState = {
      ...baseHero,
      position: { ...target },
      facing: nextFacing,
      steps: baseHero.steps + 1,
    };

    events.push({ type: 'hero_moved', from, to: target, revealedCoords: newlyRevealed });
    if (state.floorMechanics.portalSealed) {
      events.push({
        type: 'portal_sealed_blocked',
        at: target,
        heroId: steppedHero.id,
        sealsBroken: state.floorMechanics.portalSealsBroken,
        sealsTotal: state.floorMechanics.portalSealsTotal,
      });
    } else {
      events.push({ type: 'hero_arrived_exit', at: target, heroId: steppedHero.id });
    }

    const detected = runPerceptionDetection(
      nextGrid,
      steppedHero.position,
      getEffectivePerception(steppedHero),
    );
    for (const d of detected) {
      events.push({
        type: 'monster_detected',
        heroId: steppedHero.id,
        source: 'passive',
        at: d.at,
        level: d.level,
        monsterName: d.monsterName,
        power: d.power,
      });
    }

    return withLoggedEvents(
      state,
      {
        grid: nextGrid,
        hero: steppedHero,
        turn: state.turn + 1,
      },
      events,
    );
  }

  // 3b. Hito 9A: Rare Magic Well (Yellow channel) -> reveal and prompt Drink / Leave confirmation!
  if (tile.category === 'MAGIC_WELL' && tile.magicWell && !tile.magicWell.used) {
    const newlyRevealed = tile.visibility === 'hidden' ? [target] : [];
    tile.visibility = 'revealed';
    tile.sealed = false;

    const steppedHero: HeroState = {
      ...baseHero,
      position: { ...target },
      facing: nextFacing,
      steps: baseHero.steps + 1,
    };

    events.push({ type: 'hero_moved', from, to: target, revealedCoords: newlyRevealed });
    events.push({
      type: 'magic_well_arrived',
      at: target,
      heroId: steppedHero.id,
      hp: tile.magicWell.hp,
      mana: tile.magicWell.mana,
    });

    const detected = runPerceptionDetection(
      nextGrid,
      steppedHero.position,
      getEffectivePerception(steppedHero),
    );
    for (const d of detected) {
      events.push({
        type: 'monster_detected',
        heroId: steppedHero.id,
        source: 'passive',
        at: d.at,
        level: d.level,
        monsterName: d.monsterName,
        power: d.power,
      });
    }

    return withLoggedEvents(
      state,
      {
        grid: nextGrid,
        hero: steppedHero,
        turn: state.turn + 1,
      },
      events,
    );
  }

  // 3c. Parche 9A.1: Blue-channel Floor Mechanisms (Seal Altar, Vision Obelisk, Secret Switch)
  if (tile.category === 'SPECIAL' && tile.specialFeature) {
    const newlyRevealed = tile.visibility === 'hidden' ? [target] : [];
    tile.visibility = 'revealed';
    tile.sealed = false;
    tile.justUnlocked = false;

    const steppedHero: HeroState = {
      ...baseHero,
      position: { ...target },
      facing: nextFacing,
      steps: baseHero.steps + 1,
    };

    let nextMechanics = state.floorMechanics;
    events.push({ type: 'hero_moved', from, to: target, revealedCoords: newlyRevealed });

    if (tile.specialFeature.kind === 'portal_seal_altar' && !tile.specialFeature.activated) {
      tile.specialFeature = { ...tile.specialFeature, activated: true };
      tile.collected = true;
      const nextBroken = Math.min(
        state.floorMechanics.portalSealsTotal,
        state.floorMechanics.portalSealsBroken + 1,
      );
      const unlocked =
        state.floorMechanics.portalSealsTotal > 0 &&
        nextBroken >= state.floorMechanics.portalSealsTotal;
      nextMechanics = {
        ...state.floorMechanics,
        portalSealsBroken: nextBroken,
        portalSealed: !unlocked,
        portalKeyCollected: unlocked,
      };
      computeRadarSignals(nextGrid, state.rooms);
      events.push({
        type: 'portal_seal_broken',
        at: target,
        heroId: steppedHero.id,
        heroName: steppedHero.name,
        source: 'altar',
        sourceName: tile.specialFeature.name,
        sealsBroken: nextBroken,
        sealsTotal: state.floorMechanics.portalSealsTotal,
        portalUnlocked: unlocked,
      });
    } else if (tile.specialFeature.kind === 'portal_obelisk' && !tile.specialFeature.activated) {
      tile.specialFeature = { ...tile.specialFeature, activated: true };
      tile.collected = true;
      const exitTile = nextGrid[state.exitCoord.row]?.[state.exitCoord.col];
      if (exitTile && exitTile.category === 'EXIT') {
        exitTile.portalHidden = false;
        exitTile.visibility = 'revealed';
        exitTile.sealed = false;
        exitTile.justUnlocked = true;
      }
      nextMechanics = {
        ...state.floorMechanics,
        portalHidden: false,
        portalRevealed: true,
      };
      computeRadarSignals(nextGrid, state.rooms);
      events.push({
        type: 'portal_revealed',
        at: target,
        exitAt: { ...state.exitCoord },
        heroId: steppedHero.id,
        heroName: steppedHero.name,
        obeliskName: tile.specialFeature.name,
      });
    } else if (tile.specialFeature.kind === 'secret_switch' && !tile.specialFeature.activated) {
      const groupId = tile.specialFeature.groupId;
      tile.specialFeature = { ...tile.specialFeature, activated: true };
      tile.collected = true;
      const opened = openSecretGroupInGrid(nextGrid, groupId);
      recalculateRoomAffixAuras(nextGrid);
      nextMechanics = {
        ...state.floorMechanics,
        secretPassageOpened: true,
        secretPassagesOpened: state.floorMechanics.secretPassagesOpened + (opened.opened ? 1 : 0),
      };
      computeRadarSignals(nextGrid, state.rooms);
      if (opened.opened && opened.doorAt) {
        events.push({
          type: 'secret_passage_opened',
          at: target,
          doorAt: opened.doorAt,
          doorCoords: opened.doorCoords,
          heroId: steppedHero.id,
          heroName: steppedHero.name,
          isFullRoom: opened.isFullRoom,
          revealedCoords: opened.revealedCoords,
        });
      }
      const swPassive = applyMajorObjectivePassives([steppedHero], 'secret_switch');
      if (swPassive.procs.length > 0) {
        Object.assign(steppedHero, swPassive.party[0]);
        for (const proc of swPassive.procs) {
          events.push({ type: 'passive_objective_proc', ...proc });
        }
      }
    } else if (tile.specialFeature.kind === 'biome_altar' && !tile.specialFeature.activated) {
      const deactivated = deactivateBiomeAltarRoom(state.rooms, tile);
      if (deactivated) {
        const nextRooms = deactivated.nextRooms;
        const altarAuraRes = recalculateRoomAffixAuras(nextGrid, deactivated.targetRoomId, nextRooms);
        computeRadarSignals(nextGrid, nextRooms);
        events.push({
          type: 'biome_altar_activated',
          at: target,
          heroId: steppedHero.id,
          heroName: steppedHero.name,
          targetRoomId: deactivated.targetRoomId,
          effect: deactivated.effect,
          altarName: deactivated.altarName,
        });
        if (altarAuraRes.stealthDropped) {
          const detectedAfter = runPerceptionDetection(
            nextGrid,
            steppedHero.position,
            getEffectivePerception(steppedHero),
          );
          for (const d of detectedAfter) {
            events.push({
              type: 'monster_detected',
              heroId: steppedHero.id,
              source: 'passive',
              at: d.at,
              level: d.level,
              monsterName: d.monsterName,
              power: d.power,
            });
          }
        }
        const iceEv = crackFragileIceOnDeparture(nextGrid, from, target, steppedHero.id);
        if (iceEv) events.push(iceEv);
        return withLoggedEvents(
          state,
          { grid: nextGrid, rooms: nextRooms, hero: steppedHero, turn: state.turn + 1 },
          events,
        );
      }
    } else if (tile.specialFeature.kind === 'ritual_altar' && !tile.specialFeature.activated) {
      const res = destroyRitualAltarInGrid(nextGrid, tile, nextMechanics, nextMultiTileBosses);
      if (res.destroyed) {
        tile.collected = true;
        nextMechanics = res.nextFloorMechanics;
        computeRadarSignals(nextGrid, state.rooms);
        events.push({
          type: 'ritual_altar_destroyed',
          at: target,
          heroId: steppedHero.id,
          heroName: steppedHero.name,
          altarKind: res.altarKind,
          altarName: res.altarName,
          isMinor: res.isMinor,
          altarsRemaining: nextMechanics.ritualAltarsRemaining,
          altarsTotal: nextMechanics.ritualAltarsTotal,
          bossWeakenedDetail: res.bossWeakenedDetail,
        });
        const altarPassive = applyMajorObjectivePassives([steppedHero], 'ritual_altar');
        if (altarPassive.procs.length > 0) {
          Object.assign(steppedHero, altarPassive.party[0]);
          for (const proc of altarPassive.procs) {
            events.push({ type: 'passive_objective_proc', ...proc });
          }
        }
      }
    }

    const detected = runPerceptionDetection(
      nextGrid,
      steppedHero.position,
      getEffectivePerception(steppedHero),
    );
    for (const d of detected) {
      events.push({
        type: 'monster_detected',
        heroId: steppedHero.id,
        source: 'passive',
        at: d.at,
        level: d.level,
        monsterName: d.monsterName,
        power: d.power,
      });
    }

    return withLoggedEvents(
      state,
      {
        grid: nextGrid,
        hero: steppedHero,
        floorMechanics: nextMechanics,
        multiTileBosses: nextMultiTileBosses,
        turn: state.turn + 1,
      },
      events,
    );
  }

  // 4. Uncollected Yellow POWERUP (+ Cleric Lv 7 Blessing of Luck 25% bonus roll)
  if (tile.category === 'POWERUP' && !tile.collected && tile.powerup) {
    const newlyRevealed = tile.visibility === 'hidden' ? [target] : [];
    tile.visibility = 'revealed';
    tile.sealed = false;
    tile.justUnlocked = false;

    let nextHero: HeroState = {
      ...baseHero,
      position: { ...target },
      facing: nextFacing,
      steps: baseHero.steps + 1,
    };

    events.push({ type: 'hero_moved', from, to: target, revealedCoords: newlyRevealed });

    let pickedUp = false;

    const treasureGold = GOLD_BALANCE.yellowTreasureBonusGold(state.floor);

    if (tile.powerup.kind === 'gold') {
      const amount = tile.powerup.amount;
      nextHero = { ...nextHero, gold: nextHero.gold + amount };
      tile.collected = true;
      pickedUp = true;
      computeRadarSignals(nextGrid, state.rooms);
      events.push({
        type: 'gold_collected',
        heroId: nextHero.id,
        at: target,
        amount,
        totalGold: nextHero.gold,
      });
    } else if (tile.powerup.kind === 'lockpicks') {
      const amount = tile.powerup.amount;
      nextHero = {
        ...nextHero,
        lockpicks: nextHero.lockpicks + amount,
        gold: nextHero.gold + treasureGold,
      };
      tile.collected = true;
      pickedUp = true;
      computeRadarSignals(nextGrid, state.rooms);
      events.push({
        type: 'lockpicks_collected',
        at: target,
        amount,
        totalLockpicks: nextHero.lockpicks,
        goldGained: treasureGold,
      });
    } else if (tile.powerup.kind === 'passive') {
      const def = getItemDefinition(tile.powerup.itemId);
      // Magic Pouch at 8/8 max slots in SP converts into +2 Lockpicks and +1 MP (+ treasure gold)!
      if (
        tile.powerup.itemId === 'magic_pouch' &&
        nextHero.inventorySlots >= MAX_INVENTORY_SLOTS
      ) {
        const lockpicksGained = INVENTORY_BALANCE.magicPouchMaxedBonusLockpicks;
        const nextMana = Math.min(
          nextHero.maxMana,
          nextHero.mana + INVENTORY_BALANCE.magicPouchMaxedBonusMana,
        );
        const manaGained = Math.max(0, nextMana - nextHero.mana);
        nextHero = {
          ...nextHero,
          lockpicks: nextHero.lockpicks + lockpicksGained,
          mana: nextMana,
          gold: nextHero.gold + treasureGold,
        };
        tile.collected = true;
        pickedUp = true;
        computeRadarSignals(nextGrid, state.rooms);
        events.push({
          type: 'magic_pouch_converted',
          heroId: nextHero.id,
          at: target,
          lockpicksGained,
          manaGained,
        });
      } else {
        nextHero = { ...applyPassiveItem(nextHero, tile.powerup.itemId), gold: nextHero.gold + treasureGold };
        tile.collected = true;
        pickedUp = true;
        computeRadarSignals(nextGrid, state.rooms);
        events.push({
          type: 'passive_collected',
          at: target,
          itemId: tile.powerup.itemId,
          itemName: def.name,
          shortTag: def.shortTag,
          goldGained: treasureGold,
        });
      }
    } else if (tile.powerup.kind === 'consumable') {
      const def = getItemDefinition(tile.powerup.itemId);
      const res = addConsumableToInventory(nextHero, tile.powerup.itemId);
      if (res.added) {
        nextHero = { ...res.hero, gold: res.hero.gold + treasureGold };
        tile.collected = true;
        pickedUp = true;
        computeRadarSignals(nextGrid, state.rooms);
        events.push({
          type: 'consumable_collected',
          at: target,
          itemId: tile.powerup.itemId,
          itemName: def.name,
          goldGained: treasureGold,
        });
      } else {
        events.push({
          type: 'inventory_full',
          at: target,
          itemName: def.name,
        });
      }
    }

    if (pickedUp) {
      const luckRng = createSeededRNG(
        state.config.seed ^ ((state.turn + 1) * 2246822519) ^ (target.row * 31 + target.col),
      );
      const luck = rollClericBlessingOfLuck(nextHero, luckRng, state.floor, nextGrid);
      if (luck.triggered) {
        nextHero = luck.hero;
        events.push({
          type: 'cleric_luck_triggered',
          heroId: nextHero.id,
          heroName: nextHero.name,
          at: luck.droppedAt ?? target,
          bonusDetail: luck.bonusDetail,
        });
      }
    }

    const detected = runPerceptionDetection(nextGrid, nextHero.position, getEffectivePerception(nextHero));
    for (const d of detected) {
      events.push({
        type: 'monster_detected',
        heroId: nextHero.id,
        source: 'passive',
        at: d.at,
        level: d.level,
        monsterName: d.monsterName,
        power: d.power,
      });
    }

    return withLoggedEvents(
      state,
      { grid: nextGrid, hero: nextHero, turn: state.turn + 1 },
      events,
    );
  }

  // 5. Safe walkable tile (pick up any player-dropped item ONLY when entering from another tile)
  tile.justUnlocked = false;
  const revealedCoords = tile.visibility === 'hidden' ? floodFillReveal(nextGrid, target) : [];
  let nextHero: HeroState = {
    ...baseHero,
    position: { ...target },
    facing: nextFacing,
    steps: baseHero.steps + 1,
  };

  events.push({ type: 'hero_moved', from, to: target, revealedCoords });
  const iceEv = crackFragileIceOnDeparture(nextGrid, from, target, nextHero.id);
  if (iceEv) events.push(iceEv);

  if (tile.droppedItem && (from.row !== target.row || from.col !== target.col)) {
    const def = getItemDefinition(tile.droppedItem);
    const added = addConsumableToInventory(nextHero, tile.droppedItem);
    if (added.added) {
      nextHero = added.hero;
      const pickedId = tile.droppedItem;
      tile.droppedItem = undefined;
      events.push({
        type: 'consumable_collected',
        at: target,
        itemId: pickedId,
        itemName: def.name,
      });
    } else {
      events.push({ type: 'inventory_full', at: target, itemName: def.name });
    }
  }

  const detected = runPerceptionDetection(nextGrid, nextHero.position, getEffectivePerception(nextHero));
  for (const d of detected) {
    events.push({
      type: 'monster_detected',
      heroId: nextHero.id,
      source: 'passive',
      at: d.at,
      level: d.level,
      monsterName: d.monsterName,
      power: d.power,
    });
  }
  if (
    (revealedCoords.length > 0 || detected.length > 0) &&
    state.rooms.some((r) => roomHasActiveBiomeEffect(r, 'CRYSTAL_MIRROR'))
  ) {
    computeRadarSignals(nextGrid, state.rooms);
  }
  for (const lc of runLavaPerceptionDetection(nextGrid, nextHero.position, getEffectivePerception(nextHero))) {
    events.push({ type: 'lava_detected', heroId: nextHero.id, at: lc, source: 'passive' });
  }

  const silReveal = revealMultiTileSilhouettesOnRoomEntry(
    nextGrid,
    nextMultiTileBosses,
    [nextHero],
    getEffectivePerception,
  );
  for (const r of silReveal.revealedBosses) {
    events.push({ type: 'multitile_silhouette_revealed', ...r });
  }
  for (const d of silReveal.detectedFlanks) {
    events.push({
      type: 'monster_detected',
      heroId: d.heroId,
      source: 'passive',
      at: d.at,
      level: d.level,
      monsterName: d.monsterName,
      power: d.power,
    });
  }

  return withLoggedEvents(
    state,
    {
      grid: nextGrid,
      hero: nextHero,
      multiTileBosses: nextMultiTileBosses,
      turn: state.turn + 1,
    },
    events,
  );
}

/**
 * Moves the hero one orthogonal step in 2D top-down space (WASD / Arrow keys).
 */
export function moveHeroByDelta(
  state: GameState,
  dRow: number,
  dCol: number,
): GameState {
  const target: Coord = {
    row: state.hero.position.row + dRow,
    col: state.hero.position.col + dCol,
  };

  if (state.status !== 'playing') {
    return {
      ...state,
      events: [{ type: 'move_blocked', at: target, reason: 'game_over' }],
    };
  }

  if (Math.abs(dRow) + Math.abs(dCol) !== 1) {
    return {
      ...state,
      events: [{ type: 'move_blocked', at: target, reason: 'not_adjacent' }],
    };
  }

  const nextFacing = deltaToFacing(dRow, dCol, state.hero.facing);
  const rows = state.grid.length;
  const cols = state.grid[0]?.length ?? 0;

  if (!isInBounds(target, rows, cols)) {
    return {
      ...state,
      hero: { ...state.hero, facing: nextFacing },
      events: [{ type: 'move_blocked', at: target, reason: 'out_of_bounds' }],
    };
  }

  const currentTarget = state.grid[target.row][target.col];
  if (currentTarget.category === 'VOID') {
    return {
      ...state,
      hero: { ...state.hero, facing: nextFacing },
      events: [{ type: 'move_blocked', at: target, reason: 'void' }],
    };
  }

  if (currentTarget.brokenIce) {
    return {
      ...state,
      hero: { ...state.hero, facing: nextFacing },
      events: [{ type: 'move_blocked', at: target, reason: 'broken_ice' }],
    };
  }

  if (currentTarget.visibility === 'hidden' && currentTarget.sealed) {
    return {
      ...state,
      hero: { ...state.hero, facing: nextFacing },
      events: [{ type: 'move_blocked', at: target, reason: 'sealed' }],
    };
  }

  const nextGrid = cloneGrid(state.grid);
  const isDanger = isTileLivingMonster(currentTarget) || isTileActiveTrap(currentTarget);
  const steppingHero =
    state.hero.shadowCloakActive &&
    state.hero.shadowCloakCharges === 0 &&
    !isDanger
      ? { ...state.hero, shadowCloakActive: false }
      : state.hero;
  return resolveStepOntoTile(state, nextGrid, steppingHero, target, nextFacing, []);
}

function executeDisableDeviceInternal(
  state: GameState,
  target: Coord,
  viaShadowHands: boolean,
): GameState {
  const nextGrid = cloneGrid(state.grid);
  const tile = nextGrid[target.row][target.col];
  tile.sealed = false;

  const baseHero: HeroState = viaShadowHands
    ? { ...state.hero, mana: state.hero.mana - JOB_BALANCE.activeAbilityManaCost }
    : state.hero;

  const preEvents: GameEvent[] = viaShadowHands
    ? [
        {
          type: 'ability_used',
          abilityId: 'shadow_hands',
          abilityName: 'Manos de Sombra',
          at: target,
          detail: 'Disable Device ejecutado sin consumir ganzúa',
        },
      ]
    : [];

  // Case L: Lava cannot be disarmed with Lockpicks (reveals tile safely without spending lockpick)
  if (isTileActiveLava(tile)) {
    tile.visibility = 'revealed';
    tile.radarScanned = true;
    return withLoggedEvents(state, { grid: nextGrid }, [
      { type: 'lava_detected', heroId: baseHero.id, at: target, source: 'passive' },
      { type: 'disarm_blocked', heroId: baseHero.id, at: target, reason: 'cannot_disarm_lava' },
    ]);
  }

  // Case A: Active TRAP -> ALWAYS consumes 1 lockpick (unless viaShadowHands), awards XP (no Mana!)
  if (isTileActiveTrap(tile)) {
    tile.disarmed = true;
    tile.visibility = 'revealed';
    computeRadarSignals(nextGrid, state.rooms);

    const remainingLockpicks = viaShadowHands
      ? baseHero.lockpicks
      : Math.max(0, baseHero.lockpicks - 1);

    const xpGained = getTrapDisarmXp(baseHero, state.floor, tile.trapVariant);
    const trapGoldGained =
      GOLD_BALANCE.trapDisarmGoldBase +
      (tile.trapVariant && tile.trapVariant !== 'NORMAL'
        ? GOLD_BALANCE.specialTrapDisarmGoldBonus
        : 0);
    const xpResult = grantXp(
      { ...baseHero, lockpicks: remainingLockpicks, gold: baseHero.gold + trapGoldGained },
      xpGained,
    );

    const events: GameEvent[] = [
      ...preEvents,
      {
        type: 'trap_disarmed',
        at: target,
        xpGained,
        goldGained: trapGoldGained,
        remainingLockpicks,
        viaShadowHands,
      },
    ];

    for (const unlocked of xpResult.unlockedAbilities) {
      events.push({
        type: 'ability_unlocked',
        abilityId: unlocked.id,
        abilityName: unlocked.name,
        unlockLevel: unlocked.unlockLevel,
      });
    }

    if (xpResult.leveledUp) {
      events.push({
        type: 'level_up_ready',
        newLevel: xpResult.hero.level,
        pendingCount: xpResult.hero.pendingLevelUps,
        manaRefilled: xpResult.manaRefilled,
      });
    }

    return withLoggedEvents(
      state,
      {
        grid: nextGrid,
        hero: xpResult.hero,
        runStats: {
          ...state.runStats,
          trapsDisarmed: state.runStats.trapsDisarmed + 1,
        },
        turn: state.turn + 1,
      },
      events,
    );
  }

  // Case B: Hidden MONSTER -> Consumes 1 lockpick (unless viaShadowHands) & reveals with 0 HP damage
  if (isTileLivingMonster(tile) && tile.monster) {
    tile.visibility = 'revealed';
    tile.monster.revealLevel = 'full';
    const remainingLockpicks = viaShadowHands
      ? baseHero.lockpicks
      : Math.max(0, baseHero.lockpicks - 1);

    return withLoggedEvents(
      state,
      {
        grid: nextGrid,
        hero: { ...baseHero, lockpicks: remainingLockpicks },
        turn: state.turn + 1,
      },
      [
        ...preEvents,
        {
          type: 'disarm_hit_monster',
          heroId: baseHero.id,
          at: target,
          monsterName: tile.monster.name,
          power: tile.monster.power,
          remainingLockpicks,
          viaShadowHands,
        },
      ],
    );
  }

  // Case C: Non-danger tile -> Consumes 1 lockpick (unless viaShadowHands) & reveals normally
  const remainingLockpicks = viaShadowHands
    ? baseHero.lockpicks
    : Math.max(0, baseHero.lockpicks - 1);
  let revealedCoords: Coord[] = [];

  if (tile.category === 'EMPTY') {
    revealedCoords = floodFillReveal(nextGrid, target);
  } else {
    tile.visibility = 'revealed';
    revealedCoords = [target];
  }

  const events: GameEvent[] = [
    ...preEvents,
    {
      type: 'lockpick_broken',
      heroId: baseHero.id,
      at: target,
      remainingLockpicks,
      revealedCoords,
      viaShadowHands,
    },
  ];

  return withLoggedEvents(
    state,
    {
      grid: nextGrid,
      hero: { ...baseHero, lockpicks: remainingLockpicks },
      turn: state.turn + 1,
    },
    events,
  );
}

function canDisarmTargetTile(tile: Tile): boolean {
  return tile.category !== 'VOID' && (tile.visibility === 'hidden' || isTileActiveTrap(tile));
}

function isInDisarmRange(heroPos: Coord, target: Coord, tile: Tile): boolean {
  return (
    isOctagonallyAdjacent(heroPos, target) ||
    (heroPos.row === target.row && heroPos.col === target.col && isTileActiveTrap(tile))
  );
}

/**
 * `Disable Device` (Left-Click on any hidden tile or revealed active trap within 3x3 around hero,
 * including diagonals and the hero's current tile if standing on an un-triggered revealed trap).
 * Always consumes 1 lockpick (even on successful trap disarm).
 */
export function disableDevice(state: GameState, target: Coord): GameState {
  if (state.status !== 'playing') {
    return {
      ...state,
      events: [{ type: 'disarm_blocked', at: target, reason: 'game_over' }],
    };
  }

  const rows = state.grid.length;
  const cols = state.grid[0]?.length ?? 0;
  if (!isInBounds(target, rows, cols)) {
    return {
      ...state,
      events: [{ type: 'disarm_blocked', at: target, reason: 'out_of_bounds' }],
    };
  }

  const currentTile = state.grid[target.row][target.col];
  if (currentTile.category === 'VOID') {
    return {
      ...state,
      events: [{ type: 'disarm_blocked', at: target, reason: 'void' }],
    };
  }

  if (!canDisarmTargetTile(currentTile)) {
    return {
      ...state,
      events: [{ type: 'disarm_blocked', at: target, reason: 'not_hidden' }],
    };
  }

  if (!isInDisarmRange(state.hero.position, target, currentTile)) {
    return {
      ...state,
      events: [{ type: 'disarm_blocked', at: target, reason: 'not_adjacent' }],
    };
  }

  if (state.hero.lockpicks <= 0) {
    return withLoggedEvents(state, {}, [
      { type: 'disarm_blocked', at: target, reason: 'no_lockpicks' },
    ]);
  }

  return executeDisableDeviceInternal(state, target, false);
}

/**
 * Activates an active Job power (cost 1 Maná, unlocked at Lv 3 / 10).
 */
function applySilenceSurcharge(state: GameState, manaSurcharge: number): GameState {
  if (manaSurcharge <= 0) return state;
  const didUseAbility = state.events.some(
    (e) => e.type === 'ability_used' && e.abilityId !== 'rogue_shadow_cloak',
  ) || state.events.some((e) => e.type === 'ability_used' && state.hero.mana > 0);
  if (!didUseAbility) return state;
  const nextMana = Math.max(0, state.hero.mana - manaSurcharge);
  const nextHero = { ...state.hero, mana: nextMana };
  const nextParty = state.party.map((m) => (m.id === nextHero.id ? nextHero : m));
  return { ...state, hero: nextHero, party: nextParty };
}

export function activateJobAbility(
  state: GameState,
  abilityId: AbilityId,
  target?: Coord,
): GameState {
  const ability = getJobAbility(state.hero.job, abilityId);
  const manaSurcharge =
    ability && ability.kind === 'active' && ability.manaCost > 0 && !(abilityId === 'rogue_shadow_cloak' && state.hero.shadowCloakActive)
      ? getHeroManaCostSurcharge(state.grid, state.rooms, state.hero.position)
      : 0;
  const next = activateJobAbilityInner(state, abilityId, target);
  if (next.hero.mana < state.hero.mana) {
    return applySilenceSurcharge(next, manaSurcharge);
  }
  return next;
}

function activateJobAbilityInner(
  state: GameState,
  abilityId: AbilityId,
  target?: Coord,
): GameState {
  const at = target ?? state.hero.position;

  if (state.status !== 'playing') {
    return {
      ...state,
      events: [
        { type: 'ability_blocked', abilityId, at, reason: 'game_over', detail: 'Partida finalizada.' },
      ],
    };
  }

  const ability = getJobAbility(state.hero.job, abilityId);
  if (!ability) {
    return {
      ...state,
      events: [
        {
          type: 'ability_blocked',
          abilityId,
          at,
          reason: 'wrong_job',
          detail: 'Ese poder pertenece a otra clase.',
        },
      ],
    };
  }

  if (ability.kind === 'passive') {
    return {
      ...state,
      events: [
        {
          type: 'ability_blocked',
          abilityId,
          at,
          reason: 'passive',
          detail: 'Este poder es pasivo y se aplica automáticamente.',
        },
      ],
    };
  }

  if (!isAbilityUnlocked(state.hero.job, abilityId, state.hero.level)) {
    return {
      ...state,
      events: [
        {
          type: 'ability_blocked',
          abilityId,
          at,
          reason: 'locked',
          detail: `Se desbloquea en Nivel ${ability.unlockLevel}.`,
        },
      ],
    };
  }

  if (abilityId === 'rogue_shadow_cloak' && state.hero.shadowCloakActive) {
    return withLoggedEvents(
      state,
      {
        hero: {
          ...state.hero,
          shadowCloakActive: false,
          shadowCloakCharges: 0,
        },
        turn: state.turn + 1,
      },
      [
        {
          type: 'ability_used',
          heroId: state.hero.id,
          abilityId,
          abilityName: ability.name,
          at: state.hero.position,
          detail: 'Capa de Sombras cancelada',
        },
      ],
    );
  }

  const manaSurcharge =
    ability.manaCost > 0
      ? getHeroManaCostSurcharge(state.grid, state.rooms, state.hero.position)
      : 0;
  const totalAbilityManaCost = ability.manaCost + manaSurcharge;
  if (state.hero.mana < totalAbilityManaCost) {
    return withLoggedEvents(state, {}, [
      {
        type: 'mana_insufficient',
        at,
        required: totalAbilityManaCost,
        current: state.hero.mana,
      },
    ]);
  }

  // 1. Warrior Lv 3: Golpe Demoledor (-1 PWR in 3x3)
  if (abilityId === 'crushing_blow') {
    if (!target) {
      return {
        ...state,
        events: [
          {
            type: 'ability_blocked',
            abilityId,
            at,
            reason: 'invalid_target',
            detail: 'Selecciona un monstruo revelado dentro del 3×3.',
          },
        ],
      };
    }
    const nextGrid = cloneGrid(state.grid);
    const res = executeCrushingBlow(state.hero, nextGrid, target);
    if (!res.ok) {
      return withLoggedEvents(state, {}, [
        {
          type: 'ability_blocked',
          abilityId,
          at: target,
          reason: 'invalid_target',
          detail: res.detail,
        },
      ]);
    }
    return withLoggedEvents(
      state,
      { grid: nextGrid, hero: res.hero, turn: state.turn + 1 },
      [
        {
          type: 'ability_used',
          abilityId,
          abilityName: ability.name,
          at: target,
          detail: `${res.monsterName} reducido de PWR ${res.previousPower} a ${res.newPower}`,
        },
      ],
    );
  }

  // 2. Warrior Lv 10 Ultimate (2 Maná): Stun — expels revealed/shadow monster in 3x3 (0 XP, recalculates radar)
  if (abilityId === 'warrior_stun') {
    if (!target) {
      return {
        ...state,
        events: [
          {
            type: 'ability_blocked',
            abilityId,
            at,
            reason: 'invalid_target',
            detail: 'Selecciona un monstruo revelado o sombrío dentro del 3×3.',
          },
        ],
      };
    }
    const nextGrid = cloneGrid(state.grid);
    const res = executeWarriorStun(state.hero, nextGrid, target);
    if (!res.ok) {
      return withLoggedEvents(state, {}, [
        {
          type: 'ability_blocked',
          abilityId,
          at: target,
          reason: res.reason ?? 'invalid_target',
          detail: res.detail,
        },
      ]);
    }
    // If expelled monster was a Seal Guardian, break its portal seal so Stun can NEVER softlock the floor!
    const expelledTile = nextGrid[target.row]?.[target.col];
    const expelledHeldSeal = Boolean(expelledTile?.monster?.holdsSeal);
    if (expelledTile?.monster) {
      expelledTile.monster.holdsSeal = false;
    }
    let nextMechanics = state.floorMechanics;
    const stunEvents: GameEvent[] = [
      {
        type: 'ability_used',
        abilityId,
        abilityName: ability.name,
        at: target,
        detail: `Stun expulsó a ${res.monsterName} del campo de batalla (0 XP)`,
        expelledVisualId: res.monsterVisualId,
      },
    ];
    if (expelledHeldSeal) {
      const nextBroken = Math.min(
        state.floorMechanics.portalSealsTotal,
        state.floorMechanics.portalSealsBroken + 1,
      );
      const unlocked =
        state.floorMechanics.portalSealsTotal > 0 &&
        nextBroken >= state.floorMechanics.portalSealsTotal;
      nextMechanics = {
        ...state.floorMechanics,
        portalSealsBroken: nextBroken,
        portalSealed: !unlocked,
        portalKeyCollected: unlocked,
      };
      stunEvents.push({
        type: 'portal_seal_broken',
        at: target,
        heroId: res.hero.id,
        heroName: res.hero.name,
        source: 'guardian',
        sourceName: res.monsterName,
        sealsBroken: nextBroken,
        sealsTotal: state.floorMechanics.portalSealsTotal,
        portalUnlocked: unlocked,
      });
    }
    // Recalculate room aura bonuses & radar signals immediately since the monster left the battlefield
    const stunAuraRes = recalculateRoomAffixAuras(nextGrid, expelledTile?.roomId, state.rooms);
    computeRadarSignals(nextGrid, state.rooms);
    if (stunAuraRes.stealthDropped) {
      const detected = runPerceptionDetection(
        nextGrid,
        res.hero.position,
        getEffectivePerception(res.hero),
      );
      for (const d of detected) {
        stunEvents.push({
          type: 'monster_detected',
          heroId: res.hero.id,
          source: 'passive',
          at: d.at,
          level: d.level,
          monsterName: d.monsterName,
          power: d.power,
        });
      }
    }
    return withLoggedEvents(
      state,
      { grid: nextGrid, hero: res.hero, floorMechanics: nextMechanics, turn: state.turn + 1 },
      stunEvents,
    );
  }

  // 3. Rogue Lv 3: Manos de Sombra (free Disable Device in 3x3, including revealed active traps)
  if (abilityId === 'shadow_hands') {
    const rows = state.grid.length;
    const cols = state.grid[0]?.length ?? 0;
    const targetTile =
      target && isInBounds(target, rows, cols)
        ? state.grid[target.row][target.col]
        : null;
    if (
      !target ||
      !targetTile ||
      !canDisarmTargetTile(targetTile) ||
      !isInDisarmRange(state.hero.position, target, targetTile)
    ) {
      return withLoggedEvents(state, {}, [
        {
          type: 'ability_blocked',
          abilityId,
          at,
          reason: 'invalid_target',
          detail: 'Selecciona una casilla oculta o trampa activa dentro del 3×3.',
        },
      ]);
    }
    return executeDisableDeviceInternal(state, target, true);
  }

  // Rogue Lv 7 Ultimate: activate a non-stackable four-charge Cloak of Shadows.
  if (abilityId === 'rogue_shadow_cloak') {
    const hero: HeroState = {
      ...state.hero,
      mana: state.hero.mana - ability.manaCost,
      shadowCloakActive: true,
      shadowCloakCharges: JOB_BALANCE.ROGUE_SHADOW_CHARGES,
    };
    return withLoggedEvents(state, { hero, turn: state.turn + 1 }, [
      {
        type: 'ability_used',
        heroId: hero.id,
        abilityId,
        abilityName: ability.name,
        at: hero.position,
        detail: `${JOB_BALANCE.ROGUE_SHADOW_CHARGES} cargas de Capa de Sombras`,
      },
    ]);
  }

  // 5. Mage Lv 2: Disipar (5x5 strip monster traits / purify cursed trap / cleanse hero Curse)
  if (abilityId === 'mage_dispel') {
    if (!target) {
      return withLoggedEvents(state, {}, [
        {
          type: 'ability_blocked',
          heroId: state.hero.id,
          abilityId,
          at: state.hero.position,
          reason: 'invalid_target',
          detail: 'Selecciona un objetivo válido dentro de la grilla 5×5.',
        },
      ]);
    }
    const nextGrid = cloneGrid(state.grid);
    const dispelRng = createSeededRNG(
      state.config.seed ^ ((state.turn + 1) * 2654435761) ^ (target.row * 31 + target.col),
    );
    const res = executeMageDispel(state.hero, state.party, nextGrid, target, dispelRng);
    if (!res.ok) {
      return withLoggedEvents(state, {}, [
        {
          type: 'ability_blocked',
          heroId: state.hero.id,
          abilityId,
          at: target,
          reason: 'invalid_target',
          detail: res.detail,
        },
      ]);
    }
    const events: GameEvent[] = [
      {
        type: 'ability_used',
        heroId: state.hero.id,
        abilityId,
        abilityName: ability.name,
        at: target,
        detail: res.detail,
        dispelTarget: res.targetKind,
        dispelledTrait: res.dispelledTrait,
        roomAuraWeakened: res.roomAuraWeakened,
        revertedTraps: res.revertedTraps,
        targetHeroId: res.targetHeroId,
        targetHeroName: res.targetHeroName,
      },
    ];
    if (res.stealthDropped) {
      const detected = runPerceptionDetection(
        nextGrid,
        res.hero.position,
        getEffectivePerception(res.hero),
      );
      for (const d of detected) {
        events.push({
          type: 'monster_detected',
          heroId: res.hero.id,
          source: 'passive',
          at: d.at,
          level: d.level,
          monsterName: d.monsterName,
          power: d.power,
        });
      }
    }
    return withLoggedEvents(
      state,
      { grid: nextGrid, hero: res.hero, party: res.party, turn: state.turn + 1 },
      events,
    );
  }

  // 6. Mage Lv 7 Ultimate: Escudo Antimágico (2 MP — shields all living party members to MAX_SHIELD = 1)
  if (abilityId === 'mage_antimagic_shield') {
    const res = executeMageAntimagicShield(state.hero, state.party);
    if (!res.ok) {
      return withLoggedEvents(state, {}, [
        {
          type: 'ability_blocked',
          heroId: state.hero.id,
          abilityId,
          at: state.hero.position,
          reason: res.reason,
          detail: res.detail,
        },
      ]);
    }
    const events: GameEvent[] = [
      {
        type: 'ability_used',
        heroId: state.hero.id,
        abilityId,
        abilityName: ability.name,
        at: state.hero.position,
        detail: `Escudo Arcano otorgado (${res.shieldedCount} protegido${res.shieldedCount === 1 ? '' : 's'})`,
      },
    ];
    return withLoggedEvents(
      state,
      { hero: res.hero, party: res.party, turn: state.turn + 1 },
      events,
    );
  }

  // 7. Cleric Lv 3: Heal (+2 HP to ally or self within 3x3; multiplayer-ready `targetEntityId`)
  if (abilityId === 'cleric_heal') {
    const party = [state.hero];
    // Currently solo: clicking the hero's tile (or calling with no target) targets `state.hero.id`
    const targetHero =
      target &&
      (target.row !== state.hero.position.row || target.col !== state.hero.position.col)
        ? party.find(
            (m) => m.position.row === target.row && m.position.col === target.col,
          )
        : state.hero;

    if (!targetHero) {
      return withLoggedEvents(state, {}, [
        {
          type: 'ability_blocked',
          abilityId,
          at,
          reason: 'invalid_target',
          detail: 'Haz clic sobre tu héroe (o un aliado en 3×3) para curar.',
        },
      ]);
    }

    const res = executeClericHeal(state.hero, party, targetHero.id);
    if (!res.ok) {
      return withLoggedEvents(state, {}, [
        {
          type: 'ability_blocked',
          abilityId,
          at: targetHero.position,
          reason: res.reason,
          detail: res.detail,
        },
      ]);
    }

    const updatedHero = res.party[0];
    return withLoggedEvents(
      state,
      { hero: updatedHero, turn: state.turn + 1 },
      [
        {
          type: 'ability_used',
          abilityId,
          abilityName: ability.name,
          at: targetHero.position,
          detail: `+${res.healedAmount} HP restaurado a ${res.targetName}`,
        },
      ],
    );
  }

  // 8. Cleric Lv 10: Power Infusion (+1 temporary POWER to all party[] for current floor)
  if (abilityId === 'power_infusion') {
    const party = [state.hero];
    const res = executePowerInfusion(state.hero, party);
    if (!res.ok) {
      return withLoggedEvents(state, {}, [
        {
          type: 'ability_blocked',
          abilityId,
          at: state.hero.position,
          reason: res.reason,
          detail: res.detail,
        },
      ]);
    }

    const updatedHero = res.party[0];
    return withLoggedEvents(
      state,
      { hero: updatedHero, turn: state.turn + 1 },
      [
        {
          type: 'ability_used',
          abilityId,
          abilityName: ability.name,
          at: state.hero.position,
          detail: `+${res.bonus} POWER temporal durante todo el piso`,
        },
      ],
    );
  }

  return state;
}

/**
 * Sello Rúnico (Right-Click, costs 1 Maná) — restricted to 3x3 around hero (including diagonals):
 * - Removes existing seal on hidden tile (no Mana refund).
 * - On unsealed hidden tile in 3x3: reveals TRAP, evaluates +2 PER on MONSTER, or confirms no danger.
 * - On Shadow Monster ('?') in 3x3: deep inspection with +4 PER.
 */
export function castRuneSeal(state: GameState, target: Coord): GameState {
  if (state.status !== 'playing') return state;

  const rows = state.grid.length;
  const cols = state.grid[0]?.length ?? 0;
  if (!isInBounds(target, rows, cols)) return state;

  const currentTile = state.grid[target.row][target.col];
  if (currentTile.category === 'VOID') return state;

  // Removing an existing seal is allowed cleanly without Mana refund
  if (currentTile.visibility === 'hidden' && currentTile.sealed) {
    const nextGrid = cloneGrid(state.grid);
    nextGrid[target.row][target.col].sealed = false;
    return withLoggedEvents(
      state,
      { grid: nextGrid },
      [{ type: 'seal_removed', at: target }],
    );
  }

  const isUnsealedHidden = currentTile.visibility === 'hidden' && !currentTile.sealed;
  const isShadowMonster =
    currentTile.visibility === 'revealed' &&
    isTileLivingMonster(currentTile) &&
    currentTile.monster?.revealLevel === 'shadow';

  if (!isUnsealedHidden && !isShadowMonster) {
    return state;
  }

  // Enforce 3x3 reach (or 7x7 for Mage Lv 4+ Runa a Distancia / Far Sight)
  const runeRange = getRuneSealRange(state.hero);
  const chebyshevDist = Math.max(
    Math.abs(target.row - state.hero.position.row),
    Math.abs(target.col - state.hero.position.col),
  );
  if (chebyshevDist === 0 || chebyshevDist > runeRange) {
    return withLoggedEvents(state, {}, [
      { type: 'rune_seal_blocked', heroId: state.hero.id, at: target, reason: 'out_of_range' },
    ]);
  }

  const manaSurcharge = getHeroManaCostSurcharge(state.grid, state.rooms, state.hero.position);
  const manaCost = MANA_BALANCE.runeSealCost + manaSurcharge;
  if (state.hero.mana < manaCost) {
    return withLoggedEvents(state, {}, [
      {
        type: 'mana_insufficient',
        at: target,
        required: manaCost,
        current: state.hero.mana,
      },
    ]);
  }

  const nextGrid = cloneGrid(state.grid);
  const tile = nextGrid[target.row][target.col];
  const nextHero: HeroState = {
    ...state.hero,
    mana: state.hero.mana - manaCost,
  };

  if (isUnsealedHidden) {
    const result = inspectHiddenTileWithRuneSeal(nextGrid, target, hasMageArcaneRune(state.hero));
    const runeEvents: GameEvent[] = [
      {
        type: 'rune_seal_cast',
        heroId: nextHero.id,
        at: target,
        mode: 'inspect_hidden',
        manaSpent: manaCost,
        outcome: result.outcome,
        revealedCategory: result.revealedCategory,
        revealedCoords: result.revealedCoords,
        monsterName: result.monsterName,
        power: result.power,
      },
    ];
    if (result.isLava) {
      runeEvents.push({ type: 'lava_detected', heroId: nextHero.id, at: target, source: 'rune' });
    }
    return withLoggedEvents(
      state,
      { grid: nextGrid, hero: nextHero, turn: state.turn + 1 },
      runeEvents,
    );
  }

  const shadowResult = inspectShadowMonsterWithRuneSeal(tile);
  return withLoggedEvents(
    state,
    { grid: nextGrid, hero: nextHero, turn: state.turn + 1 },
    [
      {
        type: 'rune_seal_cast',
        at: target,
        mode: 'inspect_shadow',
        manaSpent: manaCost,
        outcome: shadowResult.outcome,
        monsterName: shadowResult.monsterName,
        power: shadowResult.power,
      },
    ],
  );
}

export const toggleRuneSeal = castRuneSeal;

/**
 * Hito 8F: Confirms entering the EXIT portal once the hero is standing on it.
 * Awards floor-clear XP, Warrior Vigor, Mage Sifón Arcano, and rolls 3 Campfire supplies.
 */
export function confirmExitPortal(state: GameState): GameState {
  if (state.status !== 'playing' || state.hero.isGhost) return state;
  if (state.floorMechanics.portalSealed || state.floorMechanics.portalHidden) return state;
  const pos = state.hero.position;
  const tile = state.grid[pos.row]?.[pos.col];
  if (!tile || tile.category !== 'EXIT' || tile.portalHidden) return state;

  const events: GameEvent[] = [];
  const xpGained = getFloorClearXp(state.floor);
  const goldGained = GOLD_BALANCE.getFloorClearGold(state.floor);
  const xpResult = grantXp({ ...state.hero, gold: state.hero.gold + goldGained }, xpGained);
  const vigor = applyWarriorVigorOnFloorClear(xpResult.hero);
  const campfireRng = createSeededRNG(state.config.seed ^ (state.turn * 2654435761));
  const campfireChoices = rollCampfireChoices(campfireRng, false, state.floor + 1);
  const shopOffers = rollShopOffers(campfireRng, state.floor + 1, vigor.hero);
  const finalHero: HeroState = {
    ...vigor.hero,
    shopInventory: shopOffers,
    shopReady: false,
  };

  events.push({
    type: 'floor_completed',
    floor: state.floor,
    at: pos,
    xpGained,
    goldGained,
    warriorVigorHealed: vigor.healed,
    mageSiphonMana: 0,
  });

  const targetFinalFloor = EXPEDITION_LENGTH_CONFIG[state.expeditionLength].totalFloors;
  const reachedExpeditionVictory = !state.infiniteMode && state.floor === targetFinalFloor;
  if (reachedExpeditionVictory) {
    events.push({
      type: 'expedition_completed',
      floor: state.floor,
      expeditionLength: state.expeditionLength,
      xpGained,
    });
  }

  for (const unlocked of xpResult.unlockedAbilities) {
    events.push({
      type: 'ability_unlocked',
      heroId: finalHero.id,
      abilityId: unlocked.id,
      abilityName: unlocked.name,
      unlockLevel: unlocked.unlockLevel,
    });
  }

  if (xpResult.leveledUp) {
    events.push({
      type: 'level_up_ready',
      newLevel: finalHero.level,
      pendingCount: finalHero.pendingLevelUps,
      manaRefilled: xpResult.manaRefilled,
    });
  }

  return withLoggedEvents(
    state,
    {
      hero: finalHero,
      party: [finalHero],
      campfireChoices,
      shopOffers,
      lastFloorClearXp: xpGained,
      lastFloorClearGold: goldGained,
      status: reachedExpeditionVictory ? 'expedition_victory' : 'floor_cleared',
      turn: state.turn + 1,
    },
    events,
  );
}

/**
 * Hito 9A: Drinks from the active Magic Well the hero is currently standing on.
 * Restores HP/MP up to max, dries the well, and recalculates radar signals (removes Yellow signal).
 */
export function drinkMagicWell(state: GameState, targetCoord?: Coord): GameState {
  if (state.status !== 'playing' || state.hero.isGhost) return state;
  const coord = targetCoord ?? state.hero.position;
  if (coord.row !== state.hero.position.row || coord.col !== state.hero.position.col) {
    return state;
  }

  const nextGrid = cloneGrid(state.grid);
  const tile = nextGrid[coord.row]?.[coord.col];
  if (!tile || tile.category !== 'MAGIC_WELL' || !tile.magicWell || tile.magicWell.used) {
    return state;
  }

  const result = drinkFromMagicWell(state.hero, tile);
  if (!result.ok) return state;

  computeRadarSignals(nextGrid, state.rooms);

  return withLoggedEvents(
    state,
    {
      grid: nextGrid,
      hero: result.hero,
      turn: state.turn + 1,
    },
    [
      {
        type: 'magic_well_drunk',
        at: coord,
        heroId: result.hero.id,
        heroName: result.hero.name,
        hpRestored: result.hpRestored,
        manaRestored: result.manaRestored,
        wellHp: result.wellHp,
        wellMana: result.wellMana,
        curseCleansed: result.curseCleansed ? true : undefined,
        blindCleansed: result.blindCleansed ? true : undefined,
      },
    ],
  );
}

export function useInventorySlot(
  state: GameState,
  slotIndex: number,
  targetCoord?: Coord,
  statChoice?: LevelUpChoice,
): GameState {
  if (state.status !== 'playing') {
    return {
      ...state,
      events: [
        { type: 'consumable_blocked', at: state.hero.position, reason: 'game_over' },
      ],
    };
  }

  const itemId = state.hero.inventory[slotIndex];
  const isImprovisedPoison = itemId !== undefined && canRogueAlchemyPoison(state.hero, itemId);
  if (itemId === 'dispel_scroll') {
    const def = getItemDefinition('dispel_scroll');
    if (!targetCoord) {
      return {
        ...state,
        events: [
          {
            type: 'consumable_blocked',
            heroId: state.hero.id,
            at: state.hero.position,
            reason: 'no_dispel_targets',
            itemName: def.name,
          },
        ],
      };
    }
    const nextGrid = cloneGrid(state.grid);
    const dispelRng = createSeededRNG(
      state.config.seed ^ ((state.turn + 1) * 2654435761) ^ (targetCoord.row * 31 + targetCoord.col),
    );
    const res = executeDispelScroll(state.hero, state.party, nextGrid, targetCoord, dispelRng);
    if (!res.ok) {
      return {
        ...state,
        events: [
          {
            type: 'consumable_blocked',
            heroId: state.hero.id,
            at: targetCoord,
            reason: 'invalid_target',
            itemName: def.name,
          },
        ],
      };
    }
    const nextInventory = sanitizeInventory(
      res.hero.inventory.filter((_, idx) => idx !== slotIndex),
    );
    const updatedHero: HeroState = { ...res.hero, inventory: nextInventory };
    const updatedParty = res.party.map((m) => (m.id === updatedHero.id ? updatedHero : m));
    const scrollEvents: GameEvent[] = [
      {
        type: 'consumable_used',
        heroId: updatedHero.id,
        at: targetCoord,
        itemId: 'dispel_scroll',
        itemName: def.name,
        detail: res.detail,
        cleanseTarget: res.targetKind,
        dispelledTrait: res.dispelledTrait,
        roomAuraWeakened: res.roomAuraWeakened,
        revertedTraps: res.revertedTraps,
        targetHeroId: res.targetHeroId,
        targetHeroName: res.targetHeroName,
      },
    ];
    if (res.stealthDropped) {
      const detected = runPerceptionDetection(
        nextGrid,
        updatedHero.position,
        getEffectivePerception(updatedHero),
      );
      for (const d of detected) {
        scrollEvents.push({
          type: 'monster_detected',
          heroId: updatedHero.id,
          source: 'passive',
          at: d.at,
          level: d.level,
          monsterName: d.monsterName,
          power: d.power,
        });
      }
    }
    return withLoggedEvents(
      state,
      { grid: nextGrid, hero: updatedHero, party: updatedParty, turn: state.turn + 1 },
      scrollEvents,
    );
  }
  if (itemId === 'banish_scroll') {
    const def = getItemDefinition('banish_scroll');
    if (!targetCoord) {
      return {
        ...state,
        events: [
          {
            type: 'consumable_blocked',
            heroId: state.hero.id,
            at: state.hero.position,
            reason: 'no_banish_targets',
            itemName: def.name,
          },
        ],
      };
    }
    const nextGrid = cloneGrid(state.grid);
    const res = executeBanishScroll(state.hero, nextGrid, targetCoord);
    if (!res.ok) {
      return {
        ...state,
        events: [
          {
            type: 'consumable_blocked',
            heroId: state.hero.id,
            at: targetCoord,
            reason: res.reason === 'boss_immune' ? 'boss_immune' : 'no_banish_targets',
            itemName: def.name,
          },
        ],
      };
    }
    const banishAuraRes = recalculateRoomAffixAuras(
      nextGrid,
      nextGrid[targetCoord.row]?.[targetCoord.col]?.roomId,
      state.rooms,
    );
    computeRadarSignals(nextGrid, state.rooms);
    const nextInventory = sanitizeInventory(
      state.hero.inventory.filter((_, idx) => idx !== slotIndex),
    );
    const updatedHero: HeroState = { ...state.hero, inventory: nextInventory };
    const banishEvents: GameEvent[] = [
      {
        type: 'consumable_used',
        heroId: updatedHero.id,
        at: targetCoord,
        itemId: 'banish_scroll',
        itemName: def.name,
        detail: `${res.monsterName} desterrado (0 XP)`,
        expelledVisualId: res.monsterVisualId,
        banishedMonsterName: res.monsterName,
      },
    ];
    if (banishAuraRes.stealthDropped) {
      const detected = runPerceptionDetection(
        nextGrid,
        updatedHero.position,
        getEffectivePerception(updatedHero),
      );
      for (const d of detected) {
        banishEvents.push({
          type: 'monster_detected',
          heroId: updatedHero.id,
          source: 'passive',
          at: d.at,
          level: d.level,
          monsterName: d.monsterName,
          power: d.power,
        });
      }
    }
    return withLoggedEvents(
      state,
      { grid: nextGrid, hero: updatedHero, party: [updatedHero], turn: state.turn + 1 },
      banishEvents,
    );
  }
  if (
    targetCoord &&
    (itemId === 'health_potion' || itemId === 'mana_potion') &&
    !isImprovisedPoison
  ) {
    return {
      ...state,
      events: [
        {
          type: 'consumable_blocked',
          heroId: state.hero.id,
          at: targetCoord,
          reason: 'invalid_target',
          itemName: getItemDefinition(itemId).name,
        },
      ],
    };
  }
  if (itemId && (itemId === 'venom_vial' || (isImprovisedPoison && targetCoord !== undefined))) {
    const itemName = itemId === 'venom_vial' ? 'Vial de Veneno' : 'Veneno improvisado';
    if (!targetCoord) {
      return {
        ...state,
        events: [
          {
            type: 'consumable_blocked',
            heroId: state.hero.id,
            at: state.hero.position,
            reason: 'no_venom_targets',
            itemName,
          },
        ],
      };
    }

    const nextGrid = cloneGrid(state.grid);
    const venom = executeVenomVial(state.hero, nextGrid, targetCoord);
    if (!venom.ok) {
      return {
        ...state,
        events: [
          {
            type: 'consumable_blocked',
            heroId: state.hero.id,
            at: targetCoord,
            reason: 'no_venom_targets',
            itemName,
          },
        ],
      };
    }

    const nextInventory = sanitizeInventory(
      state.hero.inventory.filter((_, idx) => idx !== slotIndex),
    );
    const updatedHero: HeroState = { ...state.hero, inventory: nextInventory };

    return withLoggedEvents(
      state,
      { grid: nextGrid, hero: updatedHero, turn: state.turn + 1 },
      [
        {
          type: 'consumable_used',
          heroId: updatedHero.id,
          at: targetCoord,
          itemId,
          itemName,
          detail: venom.detail,
          venomPowerLost: venom.powerLost,
          venomNewPower: venom.newPower,
          venomMonsterName: venom.monsterName,
          improvisedPoison: isImprovisedPoison,
        },
      ],
    );
  }

  const nextGrid = cloneGrid(state.grid);
  const result = useConsumableFromSlot(state.hero, nextGrid, slotIndex, statChoice);

  if (!result.used) {
    return {
      ...state,
      events: [
        {
          type: 'consumable_blocked',
          heroId: state.hero.id,
          at: state.hero.position,
          reason: result.reason,
          itemName: result.itemName,
          stat: result.stat,
          capLevel: result.capLevel,
        },
      ],
    };
  }

  const events: GameEvent[] = [
    {
      type: 'consumable_used',
      heroId: state.hero.id,
      at: state.hero.position,
      itemId: result.itemId,
      itemName: result.itemName,
      detail: result.detail,
    },
    ...(result.upgradedEquipment
      ? [
          {
            type: 'equipment_upgraded' as const,
            heroId: state.hero.id,
            at: state.hero.position,
            slot: result.upgradedEquipment.slot,
            itemId: result.itemId,
            itemName: result.itemName,
            newTier: result.upgradedEquipment.newTier,
          },
        ]
      : []),
    ...(result.detected ?? []).map((d) => ({
      type: 'monster_detected' as const,
      at: d.at,
      level: d.level,
      monsterName: d.monsterName,
      power: d.power,
    })),
  ];

  return withLoggedEvents(
    state,
    { grid: nextGrid, hero: result.hero, turn: state.turn + 1 },
    events,
  );
}

/**
 * Drops a consumable from the hero's inventory onto their current revealed safe tile (`tile.droppedItem`).
 * Never affects yellow radar signals and is NOT re-picked immediately.
 */
export function dropInventorySlot(state: GameState, slotIndex: number): GameState {
  if (state.status !== 'playing') {
    return {
      ...state,
      events: [{ type: 'item_drop_blocked', at: state.hero.position, reason: 'game_over' }],
    };
  }

  const nextGrid = cloneGrid(state.grid);
  const res = dropConsumableFromSlot(state.hero, nextGrid, slotIndex);
  if (!res.dropped) {
    return {
      ...state,
      events: [{ type: 'item_drop_blocked', at: state.hero.position, reason: res.reason }],
    };
  }

  return withLoggedEvents(
    state,
    { grid: nextGrid, hero: res.hero, turn: state.turn + 1 },
    [
      {
        type: 'item_dropped',
        at: state.hero.position,
        itemId: res.itemId,
        itemName: res.itemName,
        heroName: state.hero.name,
      },
    ],
  );
}

export function chooseLevelUpUpgrade(
  state: GameState,
  choice: LevelUpChoice,
): GameState {
  if (
    (state.status !== 'playing' && state.status !== 'floor_cleared') ||
    state.hero.pendingLevelUps <= 0
  ) {
    return state;
  }

  const nextGrid = cloneGrid(state.grid);
  const appliedResult = applyLevelUpChoiceDetailed(state.hero, choice);
  if (!appliedResult.applied) {
    return state;
  }
  const { hero: nextHero, hpRecovered, manaRecovered } = appliedResult;
  const events: GameEvent[] = [
    {
      type: 'level_up_chosen',
      heroId: nextHero.id,
      choice,
      hpRecovered,
      manaRecovered,
      isGhost: nextHero.isGhost || nextHero.hp <= 0,
    },
  ];

  if (choice === 'perception' && state.status === 'playing') {
    const detected = runPerceptionDetection(nextGrid, nextHero.position, getEffectivePerception(nextHero));
    for (const d of detected) {
      events.push({
        type: 'monster_detected',
        at: d.at,
        level: d.level,
        monsterName: d.monsterName,
        power: d.power,
      });
    }
  }

  return withLoggedEvents(state, { grid: nextGrid, hero: nextHero }, events);
}

/**
 * Returns IDs of all 8 surrounding non-VOID tiles (3x3 including diagonals) for visual clarity.
 */
export function getHero3x3TileIds(state: GameState): Set<string> {
  const result = new Set<string>();
  const rows = state.grid.length;
  const cols = state.grid[0]?.length ?? 0;

  for (const coord of getNeighbors(state.hero.position, rows, cols, 'octagonal')) {
    const tile = state.grid[coord.row][coord.col];
    if (tile.category !== 'VOID') {
      result.add(tile.id);
    }
  }

  return result;
}

/**
 * Returns IDs of hidden non-VOID tiles and revealed active traps within 3x3 around hero
 * (Disable Device / Shadow Hands). Also includes the hero's own tile if standing on an active trap.
 */
export function getDisarmableTileIds(state: GameState): Set<string> {
  const result = new Set<string>();
  if (state.status !== 'playing') return result;

  const rows = state.grid.length;
  const cols = state.grid[0]?.length ?? 0;
  const neighbors = getNeighbors(state.hero.position, rows, cols, 'octagonal');

  const ownTile = state.grid[state.hero.position.row]?.[state.hero.position.col];
  if (ownTile && isTileActiveTrap(ownTile)) {
    result.add(ownTile.id);
  }

  for (const n of neighbors) {
    const tile = state.grid[n.row][n.col];
    if (canDisarmTargetTile(tile)) {
      result.add(tile.id);
    }
  }

  return result;
}

export function getCrushingBlowTargets(state: GameState): Set<string> {
  if (state.status !== 'playing') {
    return new Set<string>();
  }
  return getCrushingBlowTargetIds(state.grid, state.hero.position);
}

export function getWarriorStunTargets(state: GameState): Set<string> {
  if (state.status !== 'playing') {
    return new Set<string>();
  }
  return getCrushingBlowTargetIds(state.grid, state.hero.position);
}

export function getDispelTargets(state: GameState): Set<string> {
  if (state.status !== 'playing') {
    return new Set<string>();
  }
  return getDispelTargetIds(state.grid, state.hero.position, state.party);
}

export function getVenomVialTargets(state: GameState): Set<string> {
  if (state.status !== 'playing') {
    return new Set<string>();
  }
  return getVenomVialTargetIds(state.grid, state.hero.position);
}

export function getRuneSealTargets(state: GameState): Set<string> {
  if (state.status !== 'playing') {
    return new Set<string>();
  }
  return getRuneSealTargetTileIds(state.grid, state.hero);
}

export function getClericHealTargets(state: GameState): Set<string> {
  if (state.status !== 'playing') {
    return new Set<string>();
  }
  return getClericHealTargetTileIds(state.grid, state.hero.position);
}
