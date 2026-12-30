import {
  COMBAT_BALANCE,
  DEFAULT_EXPEDITION_LENGTH,
  DUNGEON_BALANCE,
  EQUIPMENT_BALANCE,
  EXPEDITION_LENGTH_CONFIG,
  GOLD_BALANCE,
  INVENTORY_BALANCE,
  JOB_BALANCE,
  MANA_BALANCE,
  MAX_INVENTORY_SLOTS,
  PHOENIX_BALANCE,
  computeScaledDungeonParams,
} from '../config/balance';
import { getItemDefinition } from '../data/items';
import { getJobAbility, isAbilityUnlocked } from '../data/jobs';
import { createHeroForRun } from '../gameEngine';
import {
  cloneGrid,
  coordKey,
  floodFillReveal,
  isInBounds,
  isOctagonallyAdjacent,
  isTileActiveLava,
  isTileActiveTrap,
  isTileLivingMonster,
} from '../grid';
import { createSeededRNG } from '../rng';
import type {
  AbilityId,
  CampfireSupplyId,
  Coord,
  ExpeditionLength,
  FloorConfig,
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
} from '../types';
import {
  applyCampfireSupply,
  applyMajorObjectivePassives,
  applyWarriorVigorOnFloorClear,
  canRogueAlchemyPoison,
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
  getRuneSealRange,
  getTrapDisarmXp,
  hasMageArcaneRune,
  rollCampfireChoices,
  rollClericBlessingOfLuck,
} from './abilitySystem';
import {
  applyDamageToHero,
  getEffectivePerception,
  getMonsterKillGold,
  resolveMonsterCombat,
} from './combatSystem';
import { BIOME_BALANCE } from '../config/biomeBalance';
import {
  crackFragileIceOnDeparture,
  deactivateBiomeAltarRoom,
  getHeroManaCostSurcharge,
  roomHasActiveBiomeEffect,
} from './biomeSystem';
import { recalculateRoomAffixAuras } from './roomAffixSystem';
import { generateOrganicDungeon } from './dungeonGenerator';
import {
  destroyRitualAltarInGrid,
  drinkFromMagicWell,
  openSecretGroupInGrid,
} from './floorMechanicsSystem';
import {
  cloneMultiTileBosses,
  findMultiTileBossById,
  getRemainingFlanksCount,
  isMultiTileCoreVulnerable,
  resolveMultiTileBossKill,
  revealMultiTileSilhouettesOnRoomEntry,
  triggerBossPhase2,
} from './multiTileBossSystem';
import {
  addConsumableToInventory,
  applyPassiveItem,
  dropConsumableFromSlot,
  findNearestSafeReviveTile,
  flushPendingFloorDropsForHero,
  sanitizeInventory,
  tryConsumePhoenixAutoRevive,
  useConsumableFromSlot,
} from './inventorySystem';
import { appendEventsToLog } from './logSystem';
import {
  inspectHiddenTileWithRuneSeal,
  inspectShadowMonsterWithRuneSeal,
  runLavaPerceptionDetection,
  runPerceptionDetection,
} from './perceptionSystem';
import {
  applyLevelUpChoiceDetailed,
  createEmptyEquipment,
  getFloorClearXp,
  grantXp,
} from './progressionSystem';
import {
  applyPendingShopPhoenixRevive,
  buyShopOfferForHero,
  rollShopOffers,
  sellInventorySlotInShopForHero,
} from './shopSystem';
import { computeRadarSignals } from './radarSystem';

export interface CoopPlayerInit {
  id: string;
  name: string;
  job: JobId;
  startingSupplyId?: CampfireSupplyId | null;
}

export interface CoopCarryOverData {
  party: HeroState[];
  runStats: RunStats;
  logs: RunLogEntry[];
  nextLogId: number;
  turn: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function resolveCoopConfig(
  floor: number,
  playerCount: number,
  primary: CoopPlayerInit,
  seed?: number,
  floorConfig?: FloorConfig,
  expeditionLength: ExpeditionLength = DEFAULT_EXPEDITION_LENGTH,
  infiniteMode = false,
): ResolvedDungeonConfig {
  const safeFloor = Math.max(1, Math.floor(floor));
  const safePlayers = clamp(Math.floor(playerCount), 1, 4);
  const scaled = computeScaledDungeonParams(safeFloor, safePlayers);
  const rng = createSeededRNG(seed);

  return {
    floor: safeFloor,
    playerCount: safePlayers,
    gridSize: scaled.gridSize,
    roomCount: scaled.roomCount,
    dangerDensity: scaled.dangerDensity,
    monsterRatio: DUNGEON_BALANCE.monsterRatioOfDangers,
    powerupCount: scaled.powerupCount,
    heroName: primary.name,
    job: primary.job,
    seed: rng.seed,
    floorConfig,
    expeditionLength,
    infiniteMode,
  };
}

function revealAllPoisOnPartyWipe(grid: Tile[][]): void {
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
        if (tile.category === 'EXIT') tile.portalHidden = false;
        if (tile.monster) tile.monster.revealLevel = 'full';
      }
    }
  }
}

function commitCoopState(
  base: GameState,
  actor: HeroState,
  updates: Partial<GameState>,
  events: GameEvent[],
): GameState {
  const nextParty = updates.party ?? base.party;
  const nextHero = nextParty[0] ?? base.hero;
  const nextFloor = updates.floor ?? base.floor;
  const nextTurn = updates.turn ?? base.turn;

  const { logs, nextLogId } = appendEventsToLog(
    base.logs,
    base.nextLogId,
    events,
    {
      floor: nextFloor,
      turn: nextTurn,
      step: actor.steps,
      heroName: actor.name,
      job: actor.job,
    },
  );

  return {
    ...base,
    ...updates,
    party: nextParty,
    hero: nextHero,
    events,
    logs,
    nextLogId,
  };
}

function replaceHeroInParty(party: readonly HeroState[], updated: HeroState): HeroState[] {
  return party.map((m) => (m.id === updated.id ? updated : m));
}

function getLivingOccupiedKeys(
  party: readonly HeroState[],
  excludeHeroId?: string,
): Set<string> {
  const set = new Set<string>();
  for (const member of party) {
    if (member.isGhost) continue;
    if (excludeHeroId && member.id === excludeHeroId) continue;
    set.add(coordKey(member.position));
  }
  return set;
}

/**
 * Shared XP pool: grants XP to EVERY party member (including Ghosts!) scaled by `playerCount`.
 */
function grantSharedPartyXp(
  party: readonly HeroState[],
  amount: number,
  playerCount: number,
  events: GameEvent[],
): HeroState[] {
  if (amount <= 0) return [...party];

  return party.map((member) => {
    const res = grantXp(member, amount, playerCount);
    for (const unlocked of res.unlockedAbilities) {
      events.push({
        type: 'ability_unlocked',
        abilityId: unlocked.id,
        abilityName: `${member.name}: ${unlocked.name}`,
        unlockLevel: unlocked.unlockLevel,
      });
    }
    if (res.leveledUp) {
      events.push({
        type: 'level_up_ready',
        newLevel: res.hero.level,
        pendingCount: res.hero.pendingLevelUps,
        manaRefilled: res.manaRefilled,
      });
    }
    return res.hero;
  });
}

/**
 * Hito 6.1: Checks if ALL living party members have entered the EXIT portal (`atExitPortal === true`).
 * Once a living player enters EXIT they are locked inside (no return). Floor completes as soon as
 * every living player is inside the portal.
 */
function evaluateCoordinatedExit(
  state: GameState,
  grid: Tile[][],
  party: HeroState[],
  events: GameEvent[],
): {
  party: HeroState[];
  floorCleared: boolean;
  expeditionVictory: boolean;
  floorClearXp: number;
  floorClearGold: number;
} {
  const exitTile = grid[state.exitCoord.row]?.[state.exitCoord.col];
  const exitRevealed = Boolean(exitTile && exitTile.visibility === 'revealed');

  const syncedParty = party.map((m) => {
    if (m.isGhost || !exitRevealed) {
      return { ...m, atExitPortal: false };
    }
    // Hito 8F: Only players who explicitly confirmed entering EXIT are marked atExitPortal
    return m;
  });

  const livingSynced = syncedParty.filter((m) => !m.isGhost);
  const allLivingInsidePortal =
    exitRevealed &&
    livingSynced.length > 0 &&
    livingSynced.every((m) => m.atExitPortal);

  if (!allLivingInsidePortal) {
    return {
      party: syncedParty,
      floorCleared: false,
      expeditionVictory: false,
      floorClearXp: 0,
      floorClearGold: 0,
    };
  }

  // Floor completed cooperatively! ALL players (including Ghosts!) earn floorClearGold to save for Phoenix Feather.
  const floorClearXp = getFloorClearXp(state.floor);
  const floorClearGold = GOLD_BALANCE.getFloorClearGold(state.floor);
  let afterXp = grantSharedPartyXp(syncedParty, floorClearXp, state.playerCount, events);

  let totalVigor = 0;
  const hasDeadAlly = afterXp.some((m) => m.isGhost);
  const baseSeed = state.config.seed ^ ((state.turn + 1) * 2654435761);

  afterXp = afterXp.map((member, idx) => {
    let next: HeroState = { ...member, gold: member.gold + floorClearGold };
    if (!next.isGhost) {
      const vigor = applyWarriorVigorOnFloorClear(next);
      totalVigor += vigor.healed;
      next = vigor.hero;
    }

    const rng = createSeededRNG(baseSeed + idx * 7919);
    const choices = rollCampfireChoices(rng, hasDeadAlly, state.floor + 1);
    const shopInventory = rollShopOffers(rng, state.floor + 1, next);
    return {
      ...next,
      shopInventory,
      shopReady: false,
      campfireChoices: choices,
      campfirePicked: false,
    };
  });

  events.push({
    type: 'floor_completed',
    floor: state.floor,
    at: state.exitCoord,
    xpGained: floorClearXp,
    goldGained: floorClearGold,
    warriorVigorHealed: totalVigor,
    mageSiphonMana: 0,
  });

  const totalFloors = EXPEDITION_LENGTH_CONFIG[state.expeditionLength].totalFloors;
  const expeditionVictory = !state.infiniteMode && state.floor >= totalFloors;
  if (expeditionVictory) {
    events.push({
      type: 'expedition_completed',
      floor: state.floor,
      expeditionLength: state.expeditionLength,
      xpGained: floorClearXp,
    });
  }

  return { party: afterXp, floorCleared: true, expeditionVictory, floorClearXp, floorClearGold };
}

/**
 * Creates a cooperative dungeon floor scaled for `1..4` players, spawning all heroes
 * in nearby safe tiles inside Room 0 without overlapping.
 */
export function createCoopFloor(
  floor: number,
  players: readonly CoopPlayerInit[],
  seed?: number,
  carryOver?: CoopCarryOverData,
  floorConfig?: FloorConfig,
  expeditionLength: ExpeditionLength = DEFAULT_EXPEDITION_LENGTH,
  infiniteMode = false,
): GameState {
  const safePlayers: readonly CoopPlayerInit[] =
    players.length > 0
      ? players.slice(0, 4)
      : [{ id: 'player-1', name: 'Aventurero', job: 'WARRIOR' }];

  const baseConfig = resolveCoopConfig(
    floor,
    safePlayers.length,
    safePlayers[0],
    seed,
    floorConfig,
    expeditionLength,
    infiniteMode,
  );
  const livingCarryOver = carryOver ? carryOver.party.filter((m) => !m.isGhost) : [];
  const excludeMagicPouch =
    livingCarryOver.length > 0 &&
    livingCarryOver.every((m) => m.inventorySlots >= MAX_INVENTORY_SLOTS);
  const config = { ...baseConfig, excludeMagicPouch };
  const rng = createSeededRNG(config.seed);

  const { grid, rooms, startCoord, startSpawns, exitCoord, floorMechanics, multiTileBosses } = generateOrganicDungeon(
    config,
    rng,
  );

  const revealedCoords: Coord[] = [];
  for (const spawn of startSpawns.slice(0, safePlayers.length)) {
    const rev = floodFillReveal(grid, spawn);
    revealedCoords.push(...rev);
    if (grid[spawn.row][spawn.col].visibility === 'hidden') {
      grid[spawn.row][spawn.col].visibility = 'revealed';
      revealedCoords.push(spawn);
    }
  }

  const events: GameEvent[] = [
    { type: 'floor_started', floor: config.floor, start: startCoord, revealedCoords },
  ];

  const rawParty: HeroState[] = carryOver
    ? carryOver.party.map((prev, idx) => {
        const spawn = startSpawns[idx % startSpawns.length] ?? startCoord;
        return {
          ...prev,
          position: { ...spawn },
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
          equipment: prev.equipment ?? createEmptyEquipment(),
          shopInventory: [],
          shopReady: false,
          pendingPhoenixShopRevive: false,
          campfireChoices: [],
          campfirePicked: false,
          pendingLevelUpLevels: [...prev.pendingLevelUpLevels],
          inventory: sanitizeInventory(prev.inventory),
          pendingFloorDrops: [...(prev.pendingFloorDrops ?? [])],
        };
      })
    : safePlayers.map((p, idx) => {
        const spawn = startSpawns[idx % startSpawns.length] ?? startCoord;
        let hero = createHeroForRun(spawn, p.name, p.job, p.id, safePlayers.length);
        if (p.startingSupplyId && p.startingSupplyId !== 'heal_2_hp') {
          const applied = applyCampfireSupply(hero, p.startingSupplyId);
          hero = applied.hero;
          events.push({
            type: 'starting_supply_chosen',
            supplyId: p.startingSupplyId,
            supplyName: `${hero.name}: ${applied.supplyName}`,
            detail: applied.detail,
          });
        }
        return hero;
      });

  // Hito 6.1: Flush full-inventory queued rewards onto each hero's spawn tile (no immediate re-pickup!)
  const party: HeroState[] = rawParty.map((member) => {
    const flushed = flushPendingFloorDropsForHero(member, grid);
    for (const d of flushed.spawned) {
      events.push({
        type: 'pending_drop_spawned',
        at: d.at,
        heroName: flushed.hero.name,
        itemId: d.itemId,
        itemName: d.itemName,
      });
    }
    return flushed.hero;
  });

  // Initial passive perception for all living heroes
  for (const member of party) {
    if (member.isGhost) continue;
    const detected = runPerceptionDetection(
      grid,
      member.position,
      getEffectivePerception(member),
    );
    for (const d of detected) {
      events.push({
        type: 'monster_detected',
        heroId: member.id,
        at: d.at,
        level: d.level,
        monsterName: d.monsterName,
        power: d.power,
      });
    }
  }

  const turn = carryOver?.turn ?? 0;
  const runStats: RunStats = carryOver?.runStats ?? {
    monstersDefeated: 0,
    trapsDisarmed: 0,
    deathCause: null,
  };

  const primary = party[0];
  const { logs, nextLogId } = appendEventsToLog(
    carryOver?.logs ?? [],
    carryOver?.nextLogId ?? 1,
    events,
    {
      floor: config.floor,
      turn,
      step: primary.steps,
      heroName: primary.name,
      job: primary.job,
    },
  );

  const silReveal = revealMultiTileSilhouettesOnRoomEntry(
    grid,
    multiTileBosses,
    party,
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
    expeditionLength,
    infiniteMode,
    grid,
    rooms,
    exitCoord,
    floorMechanics,
    multiTileBosses,
    hero: primary,
    party,
    playerCount: party.length,
    status: 'playing',
    campfireChoices: [],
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
 * Projects a cooperative `GameState` so `state.hero` and `state.campfireChoices`
 * mirror the specific `playerId` (keeping all UI components seamlessly unified between SP and MP).
 */
export function projectGameStateForPlayer(state: GameState, playerId: string): GameState {
  const local = state.party.find((m) => m.id === playerId) ?? state.hero;
  return {
    ...state,
    hero: local,
    shopOffers: local.shopInventory ?? [],
    campfireChoices:
      local.campfireChoices.length > 0 ? local.campfireChoices : state.campfireChoices,
  };
}

function resolveCoopStepOntoTile(
  state: GameState,
  nextGrid: Tile[][],
  actor: HeroState,
  target: Coord,
  nextFacing: HeroFacing,
  preEvents: GameEvent[] = [],
): GameState {
  const from: Coord = { ...actor.position };
  const tile = nextGrid[target.row][target.col];
  const events: GameEvent[] = [...preEvents];
  const nextRunStats: RunStats = { ...state.runStats };
  let party = replaceHeroInParty(state.party, actor);

  // Anti-collision: two living players may NEVER occupy the same tile EXCEPT the visible EXIT portal!
  const occupiedKeys = getLivingOccupiedKeys(party, actor.id);
  const isVisibleExit = tile.category === 'EXIT' && !tile.portalHidden;
  if (!isVisibleExit && occupiedKeys.has(coordKey(target))) {
    return commitCoopState(state, actor, {}, [
      ...events,
      { type: 'move_blocked', heroId: actor.id, at: target, reason: 'not_adjacent' },
    ]);
  }

  const nextMultiTileBosses = cloneMultiTileBosses(state.multiTileBosses);

  // Hito 11B: Prevent Shadow Cloak from stopping inside any occupied multi-tile boss footprint tile
  if (actor.shadowCloakActive && actor.shadowCloakCharges > 0 && tile.multiTileRef) {
    return commitCoopState(state, actor, {}, [
      { type: 'move_blocked', heroId: actor.id, at: target, reason: 'void' },
    ]);
  }

  if (
    actor.shadowCloakActive &&
    actor.shadowCloakCharges > 0 &&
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
    const iceEv = crackFragileIceOnDeparture(nextGrid, from, target, actor.id);
    if (iceEv) events.push(iceEv);
    computeRadarSignals(nextGrid, state.rooms);
    const updatedActor: HeroState = {
      ...actor,
      position: { ...target },
      facing: nextFacing,
      steps: actor.steps + 1,
      shadowCloakCharges: actor.shadowCloakCharges - 1,
    };
    const nextParty = replaceHeroInParty(party, updatedActor);
    return commitCoopState(
      state,
      updatedActor,
      { grid: nextGrid, party: nextParty, turn: state.turn + 1 },
      [{ type: 'hero_moved', from, to: target, revealedCoords: [] }],
    );
  }

  // 0. Hito 11B: Multi-Tile Core / Body / Defeated-Flank collision
  if (tile.multiTileRef && !isTileLivingMonster(tile)) {
    const mtBoss = findMultiTileBossById(nextMultiTileBosses, tile.multiTileRef.bossId);
    if (mtBoss && !mtBoss.defeated) {
      if (!isMultiTileCoreVulnerable(mtBoss, nextGrid, state.floorMechanics)) {
        const remainingFlanks = getRemainingFlanksCount(mtBoss, nextGrid);
        const remainingAltars =
          mtBoss.kind === 'BOSS' ? state.floorMechanics.ritualAltarsRemaining : 0;
        const turnedActor: HeroState = { ...actor, facing: nextFacing };
        party = replaceHeroInParty(party, turnedActor);
        return commitCoopState(
          state,
          turnedActor,
          { party },
          [
            {
              type: 'multitile_core_invulnerable',
              heroId: actor.id,
              at: target,
              bossName: mtBoss.name,
              remainingFlanks,
              remainingAltars,
            },
          ],
        );
      }

      // Vulnerable Core combat
      const coreMon = mtBoss.coreMonster;
      const combat = resolveMonsterCombat(actor, coreMon, state.floor);
      if (combat.victory) {
        const maxedSlots = (['sword', 'lenses', 'armor', 'crown'] as const).filter((slot) =>
          party.every((m) => m.isGhost || (m.equipment?.[slot] ?? 0) >= EQUIPMENT_BALANCE.MAX_TIER),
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
            heroId: actor.id,
            heroName: actor.name,
            bossName: mtBoss.name,
            bossDefinitionId: mtBoss.definitionId,
            portalUnlocked: true,
          });
        } else {
          events.push({
            type: 'miniboss_defeated',
            heroId: actor.id,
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
        const updatedActor: HeroState = {
          ...actor,
          position: { ...from },
          facing: nextFacing,
          steps: actor.steps + 1,
          gold: actor.gold + totalGold,
          shield: Math.max(0, actor.shield - combat.shieldAbsorbed),
          mana: Math.max(0, actor.mana - combat.manaDrained),
          isCursed: actor.isCursed || combat.cursedApplied,
          isBlinded: actor.isBlinded || combat.blindedApplied,
        };
        party = replaceHeroInParty(party, updatedActor);

        events.push({
          type: 'combat_victory',
          heroId: updatedActor.id,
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

        party = grantSharedPartyXp(party, totalXp, state.playerCount, events);

        if (mtBoss.kind === 'BOSS') {
          const objRes = applyMajorObjectivePassives(party, 'boss');
          party = objRes.party;
          for (const proc of objRes.procs) {
            events.push({ type: 'passive_objective_proc', ...proc });
          }
        }

        const finalActor = party.find((m) => m.id === actor.id) ?? updatedActor;
        return commitCoopState(
          state,
          finalActor,
          {
            grid: nextGrid,
            party,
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
        coreMon.bossBasePower = Math.max(1, coreMon.bossBasePower - combat.powerLost);
      }
      coreMon.abilities = combat.remainingTraits;

      let damagedActor: HeroState = { ...combat.damage.hero, facing: nextFacing };
      events.push({
        type: 'combat_bounce',
        heroId: damagedActor.id,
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

      if (combat.damage.isDead) {
        const phoenix = tryConsumePhoenixAutoRevive(damagedActor);
        if (phoenix.revived) {
          damagedActor = phoenix.hero;
          events.push({
            type: 'phoenix_auto_revive',
            at: damagedActor.position,
            heroId: damagedActor.id,
            heroName: damagedActor.name,
            hp: phoenix.hp,
            mana: phoenix.mana,
          });
        } else {
          damagedActor = { ...damagedActor, hp: 0, isGhost: true, atExitPortal: false };
          events.push({
            type: 'player_became_ghost',
            at: damagedActor.position,
            heroId: damagedActor.id,
            heroName: damagedActor.name,
            cause: `Derrotado por ${mtBoss.name} (PWR ${combat.previousMonsterPower}) en el Piso ${String(state.floor).padStart(2, '0')}.`,
          });
        }
      }

      party = replaceHeroInParty(party, damagedActor);
      const allLost = party.every((m) => m.isGhost);
      if (allLost) {
        nextRunStats.deathCause = `Equipo derrotado por ${mtBoss.name} en el Piso ${String(state.floor).padStart(2, '0')}.`;
        revealAllPoisOnPartyWipe(nextGrid);
        events.push({ type: 'game_lost', deathCause: nextRunStats.deathCause });
      }
      const exitCheck = allLost
        ? { party, floorCleared: false, expeditionVictory: false, floorClearXp: 0, floorClearGold: 0 }
        : evaluateCoordinatedExit(state, nextGrid, party, events);
      return commitCoopState(
        state,
        damagedActor,
        {
          grid: nextGrid,
          party: exitCheck.party,
          multiTileBosses: nextMultiTileBosses,
          runStats: nextRunStats,
          status: allLost
            ? 'lost'
            : exitCheck.expeditionVictory
              ? 'expedition_victory'
              : exitCheck.floorCleared
                ? 'floor_cleared'
                : 'playing',
          turn: state.turn + 1,
        },
        events,
      );
    }
  }

  // 1. Living Monster: deterministic combat (no auto-advance on victory)
  if (isTileLivingMonster(tile) && tile.monster) {
    const monster = tile.monster;
    const combat = resolveMonsterCombat(actor, monster, state.floor);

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
      const combatAuraRes = recalculateRoomAffixAuras(nextGrid, tile.roomId, state.rooms);
      computeRadarSignals(nextGrid, state.rooms);
      nextRunStats.monstersDefeated += 1;

      let nextMechanics = state.floorMechanics;
      let phase2Triggered = false;
      let phase2Party: HeroState[] | null = null;
      if (isFlankPart) {
        const mtBoss = findMultiTileBossById(nextMultiTileBosses, monster.multiTileBossId);
        if (mtBoss) {
          const remainingFlanks = getRemainingFlanksCount(mtBoss, nextGrid);
          const coreNowVulnerable =
            remainingFlanks === 0 &&
            (mtBoss.kind !== 'BOSS' || state.floorMechanics.ritualAltarsRemaining === 0);
          events.push({
            type: 'flank_defeated',
            heroId: actor.id,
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
            phase2Triggered = true;
            const p2Rng = createSeededRNG(state.config.seed ^ 0xfa5e2);
            const p2PartyInput = replaceHeroInParty(party, {
              ...actor,
              position: { ...from },
              facing: nextFacing,
            });
            const p2Res = triggerBossPhase2(
              nextGrid,
              mtBoss,
              state.rooms,
              p2PartyInput,
              state.floorMechanics.biomeId,
              p2Rng,
            );
            phase2Party = p2Res.party;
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
          heroId: actor.id,
          heroName: actor.name,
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
          heroId: actor.id,
          heroName: actor.name,
          source: 'guardian',
          sourceName: monster.name,
          sealsBroken: nextBroken,
          sealsTotal: state.floorMechanics.portalSealsTotal,
          portalUnlocked: unlocked,
        });
      }

      const goldGained = getMonsterKillGold(monster);
      const basePartyAfterP2 = phase2Party ?? party;
      const actorBase =
        basePartyAfterP2.find((m) => m.id === actor.id) ?? actor;
      const updatedActor: HeroState = {
        ...actorBase,
        position: phase2Triggered
          ? { ...actorBase.position }
          : combat.advanceIntoTile
            ? { ...target }
            : { ...from },
        facing: nextFacing,
        steps: actor.steps + 1,
        gold: actor.gold + goldGained,
        shield: Math.max(0, actor.shield - combat.shieldAbsorbed),
        mana: Math.max(0, actor.mana - combat.manaDrained),
        isCursed: actor.isCursed || combat.cursedApplied,
        isBlinded: actor.isBlinded || combat.blindedApplied,
      };
      party = replaceHeroInParty(basePartyAfterP2, updatedActor);

      events.push({
        type: 'combat_victory',
        heroId: updatedActor.id,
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

      party = grantSharedPartyXp(party, combat.xpGained, state.playerCount, events);

      if (wasBoss) {
        const objRes = applyMajorObjectivePassives(party, 'boss');
        party = objRes.party;
        for (const proc of objRes.procs) {
          events.push({ type: 'passive_objective_proc', ...proc });
        }
      } else if (heldSeal) {
        const objRes = applyMajorObjectivePassives(party, 'guardian');
        party = objRes.party;
        for (const proc of objRes.procs) {
          events.push({ type: 'passive_objective_proc', ...proc });
        }
      }

      const finalActor = party.find((m) => m.id === actor.id) ?? updatedActor;
      const heroesToScan = combatAuraRes.stealthDropped
        ? party.filter((m) => !m.isGhost)
        : [finalActor];
      for (const h of heroesToScan) {
        const detected = runPerceptionDetection(
          nextGrid,
          h.position,
          getEffectivePerception(h),
        );
        for (const d of detected) {
          events.push({
            type: 'monster_detected',
            heroId: h.id,
            source: 'passive',
            at: d.at,
            level: d.level,
            monsterName: d.monsterName,
            power: d.power,
          });
        }
      }

      return commitCoopState(
        state,
        finalActor,
        {
          grid: nextGrid,
          party,
          floorMechanics: nextMechanics,
          multiTileBosses: nextMultiTileBosses,
          runStats: nextRunStats,
          turn: state.turn + 1,
        },
        events,
      );
    }

    // Combat Bounce
    tile.visibility = 'revealed';
    tile.sealed = false;
    monster.revealLevel = 'full';
    monster.power = combat.newMonsterPower;
    if (combat.powerLost > 0 && monster.bossBasePower !== undefined) {
      monster.bossBasePower = Math.max(1, monster.bossBasePower - combat.powerLost);
    } else if (combat.powerLost > 0) {
      monster.permanentWeakening = (monster.permanentWeakening ?? 0) + combat.powerLost;
    }
    monster.abilities = combat.remainingTraits;
    recalculateRoomAffixAuras(nextGrid, tile.roomId, state.rooms);

    let damagedActor: HeroState = {
      ...combat.damage.hero,
      facing: nextFacing,
    };

    events.push({
      type: 'combat_bounce',
      heroId: damagedActor.id,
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

    if (combat.damage.isDead) {
      const phoenix = tryConsumePhoenixAutoRevive(damagedActor);
      if (phoenix.revived) {
        damagedActor = phoenix.hero;
        events.push({
          type: 'phoenix_auto_revive',
          at: damagedActor.position,
          heroId: damagedActor.id,
          heroName: damagedActor.name,
          hp: phoenix.hp,
          mana: phoenix.mana,
        });
      } else {
        const cause = `Derrotado por ${monster.name} (PWR ${combat.previousMonsterPower})`;
        damagedActor = { ...damagedActor, isGhost: true, atExitPortal: false };
        events.push({
          type: 'player_became_ghost',
          at: damagedActor.position,
          heroId: damagedActor.id,
          heroName: damagedActor.name,
          cause,
        });
      }
    }

    party = replaceHeroInParty(party, damagedActor);
    const livingRemaining = party.filter((m) => !m.isGhost).length;
    let nextStatus = state.status;

    if (livingRemaining === 0) {
      const deathCause = `Todo el equipo cayó en el Piso ${String(state.floor).padStart(2, '0')} (${monster.name}).`;
      nextRunStats.deathCause = deathCause;
      revealAllPoisOnPartyWipe(nextGrid);
      events.push({ type: 'game_lost', deathCause });
      nextStatus = 'lost';
    }

    return commitCoopState(
      state,
      damagedActor,
      { grid: nextGrid, party, runStats: nextRunStats, status: nextStatus, turn: state.turn + 1 },
      events,
    );
  }

  // 2a. Active Lava tile (Hito 10C)
  if (isTileActiveLava(tile)) {
    tile.visibility = 'revealed';
    tile.radarScanned = true;
    tile.sealed = false;
    const iceEv = crackFragileIceOnDeparture(nextGrid, from, target, actor.id);
    if (iceEv) events.push(iceEv);
    const damage = applyDamageToHero(actor, BIOME_BALANCE.lava.damage);
    let nextActor: HeroState = {
      ...damage.hero,
      position: { ...target },
      facing: nextFacing,
      steps: actor.steps + 1,
    };
    events.push({
      type: 'lava_triggered',
      heroId: nextActor.id,
      at: target,
      damageTaken: damage.damageTaken,
      shieldAbsorbed: damage.shieldAbsorbed,
      hpLost: damage.hpLost,
    });
    if (damage.isDead) {
      const phoenix = tryConsumePhoenixAutoRevive(nextActor);
      if (phoenix.revived) {
        nextActor = phoenix.hero;
        events.push({
          type: 'phoenix_auto_revive',
          at: nextActor.position,
          heroId: nextActor.id,
          heroName: nextActor.name,
          hp: phoenix.hp,
          mana: phoenix.mana,
        });
      } else {
        nextActor = { ...nextActor, isGhost: true, atExitPortal: false };
        events.push({
          type: 'player_became_ghost',
          at: nextActor.position,
          heroId: nextActor.id,
          heroName: nextActor.name,
          cause: 'Calcinado en Lava',
        });
      }
    }
    party = replaceHeroInParty(party, nextActor);
    const livingRemaining = party.filter((m) => !m.isGhost).length;
    let nextStatus = state.status;
    if (livingRemaining === 0) {
      const deathCause = `Todo el equipo cayó en Lava en el Piso ${String(state.floor).padStart(2, '0')}.`;
      nextRunStats.deathCause = deathCause;
      revealAllPoisOnPartyWipe(nextGrid);
      events.push({ type: 'game_lost', deathCause });
      nextStatus = 'lost';
    } else if (!nextActor.isGhost) {
      const effPer = getEffectivePerception(nextActor);
      const detected = runPerceptionDetection(nextGrid, nextActor.position, effPer);
      for (const d of detected) {
        events.push({
          type: 'monster_detected',
          heroId: nextActor.id,
          source: 'passive',
          at: d.at,
          level: d.level,
          monsterName: d.monsterName,
          power: d.power,
        });
      }
      for (const lc of runLavaPerceptionDetection(nextGrid, nextActor.position, effPer)) {
        events.push({ type: 'lava_detected', heroId: nextActor.id, at: lc, source: 'passive' });
      }
    }
    return commitCoopState(
      state,
      nextActor,
      { grid: nextGrid, party, runStats: nextRunStats, status: nextStatus, turn: state.turn + 1 },
      events,
    );
  }

  // 2. Active Trap
  if (isTileActiveTrap(tile)) {
    const trapVariant = tile.trapVariant ?? 'NORMAL';
    tile.visibility = 'revealed';
    tile.destroyed = true;
    tile.sealed = false;
    const iceEv = crackFragileIceOnDeparture(nextGrid, from, target, actor.id);
    if (iceEv) events.push(iceEv);
    computeRadarSignals(nextGrid, state.rooms);

    const rawDamage =
      trapVariant === 'DEADLY'
        ? COMBAT_BALANCE.deadlyTrapDamage
        : COMBAT_BALANCE.trapDetonationDamage;
    const damage = applyDamageToHero(actor, rawDamage);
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
    let nextActor: HeroState = {
      ...damage.hero,
      mana: damage.hero.mana - manaDrained,
      position: { ...target },
      facing: nextFacing,
      steps: actor.steps + 1,
      isCursed: damage.hero.isCursed || applyCurse,
      isBlinded: damage.hero.isBlinded || applyBlind,
    };

    events.push({
      type: 'trap_triggered',
      heroId: nextActor.id,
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

    if (damage.isDead) {
      const phoenix = tryConsumePhoenixAutoRevive(nextActor);
      if (phoenix.revived) {
        nextActor = phoenix.hero;
        events.push({
          type: 'phoenix_auto_revive',
          at: nextActor.position,
          heroId: nextActor.id,
          heroName: nextActor.name,
          hp: phoenix.hp,
          mana: phoenix.mana,
        });
      } else {
        nextActor = { ...nextActor, isGhost: true, atExitPortal: false };
        events.push({
          type: 'player_became_ghost',
          at: nextActor.position,
          heroId: nextActor.id,
          heroName: nextActor.name,
          cause: 'Detonación de trampa',
        });
      }
    }

    party = replaceHeroInParty(party, nextActor);
    const livingRemaining = party.filter((m) => !m.isGhost).length;

    if (livingRemaining === 0) {
      const deathCause = `Todo el equipo cayó por una trampa en el Piso ${String(state.floor).padStart(2, '0')}.`;
      nextRunStats.deathCause = deathCause;
      revealAllPoisOnPartyWipe(nextGrid);
      events.push({ type: 'game_lost', deathCause });
      return commitCoopState(
        state,
        nextActor,
        { grid: nextGrid, party, runStats: nextRunStats, status: 'lost', turn: state.turn + 1 },
        events,
      );
    }

    if (!nextActor.isGhost) {
      const detected = runPerceptionDetection(
        nextGrid,
        nextActor.position,
        getEffectivePerception(nextActor),
      );
      for (const d of detected) {
        events.push({
          type: 'monster_detected',
          heroId: nextActor.id,
          source: 'passive',
          at: d.at,
          level: d.level,
          monsterName: d.monsterName,
          power: d.power,
        });
      }
    }

    const exitCheck = evaluateCoordinatedExit(state, nextGrid, party, events);
    return commitCoopState(
      state,
      nextActor,
      {
        grid: nextGrid,
        party: exitCheck.party,
        runStats: nextRunStats,
        lastFloorClearXp: exitCheck.floorCleared ? exitCheck.floorClearXp : state.lastFloorClearXp,
      lastFloorClearGold: exitCheck.floorCleared ? exitCheck.floorClearGold : state.lastFloorClearGold,
        status: exitCheck.expeditionVictory
          ? 'expedition_victory'
          : exitCheck.floorCleared
            ? 'floor_cleared'
            : 'playing',
        turn: state.turn + 1,
      },
      events,
    );
  }

  // 3. EXIT Portal (Hito 8F / 9A):
  //    - If portalHidden, falls through to plain floor reveal.
  //    - If portalSealed, emits `portal_sealed_blocked` (no Descender button until Key is collected).
  //    - Otherwise prompts confirmation before locking ready to descend.
  if (tile.category === 'EXIT' && !tile.portalHidden) {
    const newlyRevealed = tile.visibility === 'hidden' ? [target] : [];
    tile.visibility = 'revealed';
    tile.sealed = false;
    tile.justUnlocked = false;

    const steppedActor: HeroState = {
      ...actor,
      position: { ...target },
      facing: nextFacing,
      steps: actor.steps + 1,
      atExitPortal: false,
    };

    events.push({ type: 'hero_moved', from, to: target, revealedCoords: newlyRevealed });
    if (state.floorMechanics.portalSealed) {
      events.push({
        type: 'portal_sealed_blocked',
        at: target,
        heroId: steppedActor.id,
        sealsBroken: state.floorMechanics.portalSealsBroken,
        sealsTotal: state.floorMechanics.portalSealsTotal,
      });
    } else {
      events.push({ type: 'hero_arrived_exit', at: target, heroId: steppedActor.id });
    }
    party = replaceHeroInParty(party, steppedActor);

    const detected = runPerceptionDetection(
      nextGrid,
      steppedActor.position,
      getEffectivePerception(steppedActor),
    );
    for (const d of detected) {
      events.push({
        type: 'monster_detected',
        heroId: steppedActor.id,
        source: 'passive',
        at: d.at,
        level: d.level,
        monsterName: d.monsterName,
        power: d.power,
      });
    }

    return commitCoopState(
      state,
      steppedActor,
      {
        grid: nextGrid,
        party,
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

    const steppedActor: HeroState = {
      ...actor,
      position: { ...target },
      facing: nextFacing,
      steps: actor.steps + 1,
    };

    events.push({ type: 'hero_moved', from, to: target, revealedCoords: newlyRevealed });
    events.push({
      type: 'magic_well_arrived',
      at: target,
      heroId: steppedActor.id,
      hp: tile.magicWell.hp,
      mana: tile.magicWell.mana,
    });
    party = replaceHeroInParty(party, steppedActor);

    const detected = runPerceptionDetection(
      nextGrid,
      steppedActor.position,
      getEffectivePerception(steppedActor),
    );
    for (const d of detected) {
      events.push({
        type: 'monster_detected',
        heroId: steppedActor.id,
        source: 'passive',
        at: d.at,
        level: d.level,
        monsterName: d.monsterName,
        power: d.power,
      });
    }

    return commitCoopState(
      state,
      steppedActor,
      {
        grid: nextGrid,
        party,
        turn: state.turn + 1,
      },
      events,
    );
  }

  // 3c. Parche 9A.1: Blue-channel Floor Mechanisms (Seal Altar, Vision Obelisk, Secret Switch) — team-shared!
  if (tile.category === 'SPECIAL' && tile.specialFeature) {
    const newlyRevealed = tile.visibility === 'hidden' ? [target] : [];
    tile.visibility = 'revealed';
    tile.sealed = false;
    tile.justUnlocked = false;

    const steppedActor: HeroState = {
      ...actor,
      position: { ...target },
      facing: nextFacing,
      steps: actor.steps + 1,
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
        heroId: steppedActor.id,
        heroName: steppedActor.name,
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
        heroId: steppedActor.id,
        heroName: steppedActor.name,
        obeliskName: tile.specialFeature.name,
      });
    } else if (tile.specialFeature.kind === 'biome_altar' && !tile.specialFeature.activated) {
      const deactivated = deactivateBiomeAltarRoom(state.rooms, tile);
      if (deactivated) {
        const nextRooms = deactivated.nextRooms;
        const altarAuraRes = recalculateRoomAffixAuras(nextGrid, deactivated.targetRoomId, nextRooms);
        computeRadarSignals(nextGrid, nextRooms);
        events.push({
          type: 'biome_altar_activated',
          at: target,
          heroId: steppedActor.id,
          heroName: steppedActor.name,
          targetRoomId: deactivated.targetRoomId,
          effect: deactivated.effect,
          altarName: deactivated.altarName,
        });
        party = replaceHeroInParty(party, steppedActor);
        if (altarAuraRes.stealthDropped) {
          for (const member of party) {
            if (member.isGhost) continue;
            const detectedAfter = runPerceptionDetection(
              nextGrid,
              member.position,
              getEffectivePerception(member),
            );
            for (const d of detectedAfter) {
              events.push({
                type: 'monster_detected',
                heroId: member.id,
                source: 'passive',
                at: d.at,
                level: d.level,
                monsterName: d.monsterName,
                power: d.power,
              });
            }
          }
        }
        const iceEv = crackFragileIceOnDeparture(nextGrid, from, target, steppedActor.id);
        if (iceEv) events.push(iceEv);
        return commitCoopState(
          state,
          steppedActor,
          { grid: nextGrid, rooms: nextRooms, party, turn: state.turn + 1 },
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
          heroId: steppedActor.id,
          heroName: steppedActor.name,
          altarKind: res.altarKind,
          altarName: res.altarName,
          isMinor: res.isMinor,
          altarsRemaining: nextMechanics.ritualAltarsRemaining,
          altarsTotal: nextMechanics.ritualAltarsTotal,
          bossWeakenedDetail: res.bossWeakenedDetail,
        });
        party = replaceHeroInParty(party, steppedActor);
        const altarRes = applyMajorObjectivePassives(party, 'ritual_altar');
        party = altarRes.party;
        for (const proc of altarRes.procs) {
          events.push({ type: 'passive_objective_proc', ...proc });
        }
      }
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
          heroId: steppedActor.id,
          heroName: steppedActor.name,
          isFullRoom: opened.isFullRoom,
          revealedCoords: opened.revealedCoords,
        });
      }
      party = replaceHeroInParty(party, steppedActor);
      const swRes = applyMajorObjectivePassives(party, 'secret_switch');
      party = swRes.party;
      for (const proc of swRes.procs) {
        events.push({ type: 'passive_objective_proc', ...proc });
      }
    }

    const updatedSteppedActor = party.find((m) => m.id === steppedActor.id) ?? steppedActor;
    party = replaceHeroInParty(party, updatedSteppedActor);
    const detected = runPerceptionDetection(
      nextGrid,
      updatedSteppedActor.position,
      getEffectivePerception(updatedSteppedActor),
    );
    for (const d of detected) {
      events.push({
        type: 'monster_detected',
        heroId: updatedSteppedActor.id,
        source: 'passive',
        at: d.at,
        level: d.level,
        monsterName: d.monsterName,
        power: d.power,
      });
    }

    return commitCoopState(
      state,
      updatedSteppedActor,
      {
        grid: nextGrid,
        party,
        floorMechanics: nextMechanics,
        multiTileBosses: nextMultiTileBosses,
        turn: state.turn + 1,
      },
      events,
    );
  }

  // 4. Uncollected Yellow POWERUP (+ Global Cleric Lv 7 Blessing of Luck aura)
  if (tile.category === 'POWERUP' && !tile.collected && tile.powerup) {
    const newlyRevealed = tile.visibility === 'hidden' ? [target] : [];
    tile.visibility = 'revealed';
    tile.sealed = false;

    let nextActor: HeroState = {
      ...actor,
      position: { ...target },
      facing: nextFacing,
      steps: actor.steps + 1,
    };

    events.push({ type: 'hero_moved', from, to: target, revealedCoords: newlyRevealed });
    let pickedUp = false;

    const treasureGold = GOLD_BALANCE.yellowTreasureBonusGold(state.floor);

    if (tile.powerup.kind === 'gold') {
      const amount = tile.powerup.amount;
      nextActor = { ...nextActor, gold: nextActor.gold + amount };
      tile.collected = true;
      pickedUp = true;
      computeRadarSignals(nextGrid, state.rooms);
      events.push({
        type: 'gold_collected',
        heroId: nextActor.id,
        at: target,
        amount,
        totalGold: nextActor.gold,
      });
    } else if (tile.powerup.kind === 'lockpicks') {
      const amount = tile.powerup.amount;
      nextActor = {
        ...nextActor,
        lockpicks: nextActor.lockpicks + amount,
        gold: nextActor.gold + treasureGold,
      };
      tile.collected = true;
      pickedUp = true;
      computeRadarSignals(nextGrid, state.rooms);
      events.push({
        type: 'lockpicks_collected',
        heroId: nextActor.id,
        at: target,
        amount,
        totalLockpicks: nextActor.lockpicks,
        goldGained: treasureGold,
      });
    } else if (tile.powerup.kind === 'passive') {
      const def = getItemDefinition(tile.powerup.itemId);
      if (
        tile.powerup.itemId === 'magic_pouch' &&
        nextActor.inventorySlots >= MAX_INVENTORY_SLOTS
      ) {
        const allyNeedsBag = party.some(
          (m) => m.id !== nextActor.id && m.inventorySlots < MAX_INVENTORY_SLOTS,
        );
        if (allyNeedsBag) {
          // Leave Magic Pouch intact on the floor for allies who still have < 8 slots!
          events.push({
            type: 'magic_pouch_left_for_party',
            heroId: nextActor.id,
            at: target,
          });
        } else {
          // Entire party is already at 8/8 slots -> convert into +1 Lockpick + +1 MP!
          const lockpicksGained = INVENTORY_BALANCE.magicPouchMaxedBonusLockpicks;
          const nextMana = Math.min(
            nextActor.maxMana,
            nextActor.mana + INVENTORY_BALANCE.magicPouchMaxedBonusMana,
          );
          const manaGained = Math.max(0, nextMana - nextActor.mana);
          nextActor = {
            ...nextActor,
            lockpicks: nextActor.lockpicks + lockpicksGained,
            mana: nextMana,
          };
          tile.collected = true;
          pickedUp = true;
          computeRadarSignals(nextGrid, state.rooms);
          events.push({
            type: 'magic_pouch_converted',
            heroId: nextActor.id,
            at: target,
            lockpicksGained,
            manaGained,
          });
        }
      } else {
        nextActor = {
          ...applyPassiveItem(nextActor, tile.powerup.itemId),
          gold: nextActor.gold + treasureGold,
        };
        tile.collected = true;
        pickedUp = true;
        computeRadarSignals(nextGrid, state.rooms);
        events.push({
          type: 'passive_collected',
          heroId: nextActor.id,
          at: target,
          itemId: tile.powerup.itemId,
          itemName: def.name,
          shortTag: def.shortTag,
          goldGained: treasureGold,
        });
      }
    } else {
      const def = getItemDefinition(tile.powerup.itemId);
      const added = addConsumableToInventory(nextActor, tile.powerup.itemId);
      if (added.added) {
        nextActor = { ...added.hero, gold: added.hero.gold + treasureGold };
        tile.collected = true;
        pickedUp = true;
        computeRadarSignals(nextGrid, state.rooms);
        events.push({
          type: 'consumable_collected',
          heroId: nextActor.id,
          at: target,
          itemId: tile.powerup.itemId,
          itemName: def.name,
          goldGained: treasureGold,
        });
      } else {
        events.push({ type: 'inventory_full', heroId: nextActor.id, at: target, itemName: def.name });
      }
    }

    party = replaceHeroInParty(party, nextActor);

    // Cleric Lv 5 Personal Passive (Fortuna): whenever ANY party member collects yellow loot,
    // each living Lv 5+ Cleric rolls an independent 25% chance for a personal bonus item
    // (placed in that Cleric's own inventory or dropped on their tile if full).
    if (pickedUp) {
      party = party.map((member, idx) => {
        if (member.isGhost || !isAbilityUnlocked(member.job, 'blessing_of_luck', member.level)) {
          return member;
        }
        const luckRng = createSeededRNG(
          state.config.seed ^
            ((state.turn + 1) * 1103515245) ^
            (target.row * 31 + target.col) ^
            ((idx + 1) * 7919),
        );
        const luckResult = rollClericBlessingOfLuck(member, luckRng, state.floor, nextGrid);
        if (luckResult.triggered) {
          events.push({
            type: 'cleric_luck_triggered',
            at: luckResult.droppedAt ?? member.position,
            heroId: member.id,
            heroName: member.name,
            bonusDetail: `${member.name}: ${luckResult.bonusDetail}`,
          });
          return luckResult.hero;
        }
        return member;
      });
      nextActor = party.find((m) => m.id === nextActor.id) ?? nextActor;
    }

    const detected = runPerceptionDetection(
      nextGrid,
      nextActor.position,
      getEffectivePerception(nextActor),
    );
    for (const d of detected) {
      events.push({
        type: 'monster_detected',
        heroId: nextActor.id,
        source: 'passive',
        at: d.at,
        level: d.level,
        monsterName: d.monsterName,
        power: d.power,
      });
    }

    const exitCheck = evaluateCoordinatedExit(state, nextGrid, party, events);
    return commitCoopState(
      state,
      nextActor,
      {
        grid: nextGrid,
        party: exitCheck.party,
        lastFloorClearXp: exitCheck.floorCleared ? exitCheck.floorClearXp : state.lastFloorClearXp,
      lastFloorClearGold: exitCheck.floorCleared ? exitCheck.floorClearGold : state.lastFloorClearGold,
        status: exitCheck.expeditionVictory
          ? 'expedition_victory'
          : exitCheck.floorCleared
            ? 'floor_cleared'
            : 'playing',
        turn: state.turn + 1,
      },
      events,
    );
  }

  // 5. Safe walkable tile (+ pick up player-dropped item ONLY when entering from another tile)
  tile.justUnlocked = false;
  const revealedCoords = tile.visibility === 'hidden' ? floodFillReveal(nextGrid, target) : [];
  let nextActor: HeroState = {
    ...actor,
    position: { ...target },
    facing: nextFacing,
    steps: actor.steps + 1,
  };

  events.push({ type: 'hero_moved', from, to: target, revealedCoords });
  const iceEv = crackFragileIceOnDeparture(nextGrid, from, target, nextActor.id);
  if (iceEv) events.push(iceEv);

  if (tile.droppedItem && (from.row !== target.row || from.col !== target.col)) {
    const def = getItemDefinition(tile.droppedItem);
    const added = addConsumableToInventory(nextActor, tile.droppedItem);
    if (added.added) {
      nextActor = added.hero;
      const pickedId = tile.droppedItem;
      tile.droppedItem = undefined;
      events.push({
        type: 'consumable_collected',
        heroId: nextActor.id,
        at: target,
        itemId: pickedId,
        itemName: def.name,
      });
    } else {
      events.push({ type: 'inventory_full', heroId: nextActor.id, at: target, itemName: def.name });
    }
  }

  const detected = runPerceptionDetection(
    nextGrid,
    nextActor.position,
    getEffectivePerception(nextActor),
  );
  for (const d of detected) {
    events.push({
      type: 'monster_detected',
      heroId: nextActor.id,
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

  party = replaceHeroInParty(party, nextActor);
  const silReveal = revealMultiTileSilhouettesOnRoomEntry(
    nextGrid,
    nextMultiTileBosses,
    party,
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

  const exitCheck = evaluateCoordinatedExit(state, nextGrid, party, events);
  return commitCoopState(
    state,
    nextActor,
    {
      grid: nextGrid,
      party: exitCheck.party,
      multiTileBosses: nextMultiTileBosses,
      lastFloorClearXp: exitCheck.floorCleared ? exitCheck.floorClearXp : state.lastFloorClearXp,
      lastFloorClearGold: exitCheck.floorCleared ? exitCheck.floorClearGold : state.lastFloorClearGold,
      status: exitCheck.expeditionVictory
        ? 'expedition_victory'
        : exitCheck.floorCleared
          ? 'floor_cleared'
          : 'playing',
      turn: state.turn + 1,
    },
    events,
  );
}

export function coopMovePlayer(
  state: GameState,
  playerId: string,
  dRow: number,
  dCol: number,
): GameState {
  if (state.status !== 'playing') return state;
  const actor = state.party.find((m) => m.id === playerId);
  if (!actor || actor.atExitPortal) return state;
  if (Math.abs(dRow) + Math.abs(dCol) !== 1) return state;

  const target: Coord = {
    row: actor.position.row + dRow,
    col: actor.position.col + dCol,
  };
  const rows = state.grid.length;
  const cols = state.grid[0]?.length ?? 0;
  if (!isInBounds(target, rows, cols)) return state;
  const tile = state.grid[target.row][target.col];
  if (tile.category === 'VOID') return state;

  const nextFacing = deltaToFacing(dRow, dCol, actor.facing);

  // Ghost Mode: roam freely over non-VOID tiles without interacting, revealing, or blocking anyone
  if (actor.isGhost) {
    const movedGhost: HeroState = {
      ...actor,
      position: target,
      facing: nextFacing,
    };
    const party = replaceHeroInParty(state.party, movedGhost);
    return {
      ...state,
      party,
      hero: party[0],
      events: [],
    };
  }

  if (tile.visibility === 'hidden' && tile.sealed) {
    return {
      ...state,
      events: [{ type: 'move_blocked', heroId: actor.id, at: target, reason: 'sealed' }],
    };
  }

  const isDanger = isTileLivingMonster(tile) || isTileActiveTrap(tile);
  const movingActor =
    actor.shadowCloakActive &&
    actor.shadowCloakCharges === 0 &&
    !isDanger
      ? { ...actor, shadowCloakActive: false }
      : actor;

  if (tile.brokenIce && !actor.isGhost) {
    return {
      ...state,
      events: [{ type: 'move_blocked', heroId: actor.id, at: target, reason: 'broken_ice' }],
    };
  }

  // Hito 7.1 Fast-Path: moving onto an already-revealed empty tile with no dropped item,
  // no fragile ice departure, no living player occupying it, and no unrevealed monster/lava detectable in 3x3
  const fromTile = state.grid[actor.position.row]?.[actor.position.col];
  const hasUnrevealedBoss = Boolean(
    state.multiTileBosses?.some((b) => !b.defeated && !b.silhouetteRevealed),
  );
  const canTryFastStep =
    !hasUnrevealedBoss &&
    !tile.multiTileRef &&
    tile.visibility === 'revealed' &&
    tile.category === 'EMPTY' &&
    !tile.brokenIce &&
    !tile.justUnlocked &&
    !tile.droppedItem &&
    !(fromTile?.iceDurability && fromTile.iceDurability > 0);

  if (canTryFastStep) {
    const occupiedKeys = getLivingOccupiedKeys(state.party, actor.id);
    if (occupiedKeys.has(coordKey(target))) {
      return commitCoopState(state, actor, {}, [
        { type: 'move_blocked', heroId: actor.id, at: target, reason: 'not_adjacent' },
      ]);
    }

    // Check if perception would reveal any hidden monster around target (read-only pre-check)
    const effectivePer = getEffectivePerception(movingActor);
    let needsPerceptionMutation = false;
    for (let dr = -1; dr <= 1 && !needsPerceptionMutation; dr += 1) {
      for (let dc = -1; dc <= 1; dc += 1) {
        if (dr === 0 && dc === 0) continue;
        const nr = target.row + dr;
        const nc = target.col + dc;
        const nt = state.grid[nr]?.[nc];
        if (
          nt &&
          isTileLivingMonster(nt) &&
          nt.monster &&
          nt.monster.revealLevel !== 'full'
        ) {
          const diff = nt.monster.stealth - effectivePer;
          if (diff <= 0 || (diff <= 2 && nt.monster.revealLevel === 'hidden')) {
            needsPerceptionMutation = true;
            break;
          }
        }
      }
    }

    if (!needsPerceptionMutation) {
      const from = { ...actor.position };
      const nextActor: HeroState = {
        ...movingActor,
        position: target,
        facing: nextFacing,
        steps: actor.steps + 1,
      };
      const party = replaceHeroInParty(state.party, nextActor);
      return commitCoopState(
        state,
        nextActor,
        { party, turn: state.turn + 1 },
        [{ type: 'hero_moved', from, to: target, revealedCoords: [] }],
      );
    }
  }

  const nextGrid = cloneGrid(state.grid);
  return resolveCoopStepOntoTile(state, nextGrid, movingActor, target, nextFacing);
}

export function coopConfirmExitPortal(state: GameState, playerId: string): GameState {
  if (state.status !== 'playing') return state;
  if (state.floorMechanics.portalSealed || state.floorMechanics.portalHidden) return state;
  const actor = state.party.find((m) => m.id === playerId);
  if (!actor || actor.isGhost || actor.atExitPortal) return state;

  const pos = actor.position;
  const tile = state.grid[pos.row]?.[pos.col];
  if (!tile || tile.category !== 'EXIT' || tile.portalHidden) return state;

  const confirmedActor: HeroState = { ...actor, atExitPortal: true };
  const party = replaceHeroInParty(state.party, confirmedActor);
  const events: GameEvent[] = [];

  const livingNow = party.filter((m) => !m.isGhost);
  const inPortalNow = livingNow.filter((m) => m.atExitPortal).length;
  events.push({
    type: 'hero_entered_portal',
    at: pos,
    heroId: confirmedActor.id,
    heroName: confirmedActor.name,
    inPortalCount: inPortalNow,
    livingCount: livingNow.length,
  });

  const exitCheck = evaluateCoordinatedExit(state, state.grid, party, events);
  return commitCoopState(
    state,
    confirmedActor,
    {
      party: exitCheck.party,
      lastFloorClearXp: exitCheck.floorCleared ? exitCheck.floorClearXp : state.lastFloorClearXp,
      lastFloorClearGold: exitCheck.floorCleared ? exitCheck.floorClearGold : state.lastFloorClearGold,
      status: exitCheck.expeditionVictory
        ? 'expedition_victory'
        : exitCheck.floorCleared
          ? 'floor_cleared'
          : 'playing',
      turn: state.turn + 1,
    },
    events,
  );
}

/**
 * Hito 9A MP: Authoritatively drinks from an active Magic Well the player is standing on.
 * Synchronizes the dry well (`used = true`) and updated Yellow radar signals for all players.
 */
export function coopDrinkMagicWell(
  state: GameState,
  playerId: string,
  targetCoord?: Coord,
): GameState {
  if (state.status !== 'playing') return state;
  const actor = state.party.find((m) => m.id === playerId);
  if (!actor || actor.isGhost || actor.atExitPortal) return state;

  const coord = targetCoord ?? actor.position;
  if (coord.row !== actor.position.row || coord.col !== actor.position.col) {
    return state;
  }

  const nextGrid = cloneGrid(state.grid);
  const tile = nextGrid[coord.row]?.[coord.col];
  if (!tile || tile.category !== 'MAGIC_WELL' || !tile.magicWell || tile.magicWell.used) {
    return state;
  }

  const result = drinkFromMagicWell(actor, tile);
  if (!result.ok) return state;

  computeRadarSignals(nextGrid, state.rooms);
  const party = replaceHeroInParty(state.party, result.hero);

  return commitCoopState(
    state,
    result.hero,
    {
      grid: nextGrid,
      party,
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

export function coopTurnPlayer(
  state: GameState,
  playerId: string,
  facing: HeroFacing,
): GameState {
  if (state.status !== 'playing') return state;
  const actor = state.party.find((m) => m.id === playerId);
  if (!actor || actor.facing === facing) return state;
  const party = replaceHeroInParty(state.party, { ...actor, facing });
  return { ...state, party, hero: party[0], events: [] };
}

function executeCoopDisableDeviceInternal(
  state: GameState,
  actor: HeroState,
  target: Coord,
  viaShadowHands: boolean,
): GameState {
  const nextGrid = cloneGrid(state.grid);
  const tile = nextGrid[target.row][target.col];
  const nextRunStats: RunStats = { ...state.runStats };
  let updatedActor: HeroState = viaShadowHands
    ? { ...actor, mana: actor.mana - JOB_BALANCE.activeAbilityManaCost }
    : { ...actor };

  // Case L: Lava cannot be disarmed with Lockpicks
  if (isTileActiveLava(tile)) {
    tile.visibility = 'revealed';
    tile.radarScanned = true;
    return commitCoopState(state, actor, { grid: nextGrid }, [
      { type: 'lava_detected', heroId: actor.id, at: target, source: 'passive' },
      { type: 'disarm_blocked', heroId: actor.id, at: target, reason: 'cannot_disarm_lava' },
    ]);
  }

  if (isTileActiveTrap(tile)) {
    tile.disarmed = true;
    tile.visibility = 'revealed';
    tile.sealed = false;
    computeRadarSignals(nextGrid, state.rooms);
    nextRunStats.trapsDisarmed += 1;

    if (!viaShadowHands) {
      updatedActor = { ...updatedActor, lockpicks: Math.max(0, updatedActor.lockpicks - 1) };
    }

    const xpGained = getTrapDisarmXp(updatedActor, state.floor, tile.trapVariant);
    const trapGoldGained =
      GOLD_BALANCE.trapDisarmGoldBase +
      (tile.trapVariant && tile.trapVariant !== 'NORMAL'
        ? GOLD_BALANCE.specialTrapDisarmGoldBonus
        : 0);
    updatedActor = { ...updatedActor, gold: updatedActor.gold + trapGoldGained };
    let party = replaceHeroInParty(state.party, updatedActor);
    const events: GameEvent[] = [
      {
        type: 'trap_disarmed',
        heroId: updatedActor.id,
        at: target,
        xpGained,
        goldGained: trapGoldGained,
        remainingLockpicks: updatedActor.lockpicks,
        viaShadowHands,
      },
    ];

    party = grantSharedPartyXp(party, xpGained, state.playerCount, events);

    return commitCoopState(
      state,
      updatedActor,
      { grid: nextGrid, party, runStats: nextRunStats, turn: state.turn + 1 },
      events,
    );
  }

  if (isTileLivingMonster(tile) && tile.monster) {
    tile.visibility = 'revealed';
    tile.sealed = false;
    tile.monster.revealLevel = 'full';
    if (!viaShadowHands) {
      updatedActor = { ...updatedActor, lockpicks: Math.max(0, updatedActor.lockpicks - 1) };
    }
    const party = replaceHeroInParty(state.party, updatedActor);
    return commitCoopState(
      state,
      updatedActor,
      { grid: nextGrid, party, turn: state.turn + 1 },
      [
        {
          type: 'disarm_hit_monster',
          heroId: updatedActor.id,
          at: target,
          monsterName: tile.monster.name,
          power: tile.monster.power,
          remainingLockpicks: updatedActor.lockpicks,
          viaShadowHands,
        },
      ],
    );
  }

  // Empty / safe tile: lockpick breaks (unless Shadow Hands) and reveals tile
  const revealedCoords = floodFillReveal(nextGrid, target);
  if (!viaShadowHands) {
    updatedActor = { ...updatedActor, lockpicks: Math.max(0, updatedActor.lockpicks - 1) };
  }
  const party = replaceHeroInParty(state.party, updatedActor);
  return commitCoopState(
    state,
    updatedActor,
    { grid: nextGrid, party, turn: state.turn + 1 },
    [
      {
        type: 'lockpick_broken',
        heroId: updatedActor.id,
        at: target,
        remainingLockpicks: updatedActor.lockpicks,
        revealedCoords,
        viaShadowHands,
      },
    ],
  );
}

function canCoopDisarmTargetTile(tile: Tile): boolean {
  return tile.category !== 'VOID' && (tile.visibility === 'hidden' || isTileActiveTrap(tile));
}

function isInCoopDisarmRange(actorPos: Coord, target: Coord, tile: Tile): boolean {
  return (
    isOctagonallyAdjacent(actorPos, target) ||
    (actorPos.row === target.row && actorPos.col === target.col && isTileActiveTrap(tile))
  );
}

export function coopDisableDevice(
  state: GameState,
  playerId: string,
  target: Coord,
): GameState {
  if (state.status !== 'playing') return state;
  const actor = state.party.find((m) => m.id === playerId);
  if (!actor || actor.isGhost || actor.atExitPortal) return state;

  const rows = state.grid.length;
  const cols = state.grid[0]?.length ?? 0;
  if (!isInBounds(target, rows, cols)) return state;
  const tile = state.grid[target.row][target.col];
  if (!canCoopDisarmTargetTile(tile)) return state;
  if (!isInCoopDisarmRange(actor.position, target, tile)) return state;

  if (actor.lockpicks <= 0) {
    return commitCoopState(state, actor, {}, [
      { type: 'disarm_blocked', heroId: actor.id, at: target, reason: 'no_lockpicks' },
    ]);
  }

  return executeCoopDisableDeviceInternal(state, actor, target, false);
}

export function coopCastRuneSeal(
  state: GameState,
  playerId: string,
  target: Coord,
): GameState {
  if (state.status !== 'playing') return state;
  const actor = state.party.find((m) => m.id === playerId);
  if (!actor || actor.isGhost || actor.atExitPortal) return state;

  const rows = state.grid.length;
  const cols = state.grid[0]?.length ?? 0;
  if (!isInBounds(target, rows, cols)) return state;
  const currentTile = state.grid[target.row][target.col];
  if (currentTile.category === 'VOID') return state;

  if (currentTile.visibility === 'hidden' && currentTile.sealed) {
    const nextGrid = cloneGrid(state.grid);
    nextGrid[target.row][target.col].sealed = false;
    return commitCoopState(state, actor, { grid: nextGrid }, [
      { type: 'seal_removed', at: target },
    ]);
  }

  const isUnsealedHidden = currentTile.visibility === 'hidden' && !currentTile.sealed;
  const isShadowMonster =
    currentTile.visibility === 'revealed' &&
    isTileLivingMonster(currentTile) &&
    currentTile.monster?.revealLevel === 'shadow';

  if (!isUnsealedHidden && !isShadowMonster) return state;

  const runeRange = getRuneSealRange(actor);
  const chebyshevDist = Math.max(
    Math.abs(target.row - actor.position.row),
    Math.abs(target.col - actor.position.col),
  );
  if (chebyshevDist === 0 || chebyshevDist > runeRange) {
    return commitCoopState(state, actor, {}, [
      { type: 'rune_seal_blocked', heroId: actor.id, at: target, reason: 'out_of_range' },
    ]);
  }

  const manaSurcharge = getHeroManaCostSurcharge(state.grid, state.rooms, actor.position);
  const manaCost = MANA_BALANCE.runeSealCost + manaSurcharge;
  if (actor.mana < manaCost) {
    return commitCoopState(state, actor, {}, [
      {
        type: 'mana_insufficient',
        heroId: actor.id,
        at: target,
        required: manaCost,
        current: actor.mana,
      },
    ]);
  }

  const nextGrid = cloneGrid(state.grid);
  const tile = nextGrid[target.row][target.col];
  const updatedActor: HeroState = { ...actor, mana: actor.mana - manaCost };
  const party = replaceHeroInParty(state.party, updatedActor);

  if (isUnsealedHidden) {
    const result = inspectHiddenTileWithRuneSeal(
      nextGrid,
      target,
      hasMageArcaneRune(updatedActor),
    );
    const runeEvents: GameEvent[] = [
      {
        type: 'rune_seal_cast',
        heroId: updatedActor.id,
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
      runeEvents.push({ type: 'lava_detected', heroId: updatedActor.id, at: target, source: 'rune' });
    }
    return commitCoopState(
      state,
      updatedActor,
      { grid: nextGrid, party, turn: state.turn + 1 },
      runeEvents,
    );
  }

  const shadowResult = inspectShadowMonsterWithRuneSeal(tile);
  return commitCoopState(
    state,
    updatedActor,
    { grid: nextGrid, party, turn: state.turn + 1 },
    [
      {
        type: 'rune_seal_cast',
        heroId: updatedActor.id,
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

export function coopActivateAbility(
  state: GameState,
  playerId: string,
  abilityId: AbilityId,
  target?: Coord,
  targetHeroId?: string,
): GameState {
  const actor = state.party.find((m) => m.id === playerId);
  const ability = actor ? getJobAbility(actor.job, abilityId) : undefined;
  const manaSurcharge =
    actor &&
    ability &&
    ability.kind === 'active' &&
    ability.manaCost > 0 &&
    !(abilityId === 'rogue_shadow_cloak' && actor.shadowCloakActive)
      ? getHeroManaCostSurcharge(state.grid, state.rooms, actor.position)
      : 0;
  const next = coopActivateAbilityInner(state, playerId, abilityId, target, targetHeroId);
  if (actor && manaSurcharge > 0) {
    const afterActor = next.party.find((m) => m.id === playerId);
    if (afterActor && afterActor.mana < actor.mana) {
      const charged = { ...afterActor, mana: Math.max(0, afterActor.mana - manaSurcharge) };
      const nextParty = replaceHeroInParty(next.party, charged);
      return {
        ...next,
        party: nextParty,
        hero: next.hero.id === playerId ? charged : next.hero,
      };
    }
  }
  return next;
}

function coopActivateAbilityInner(
  state: GameState,
  playerId: string,
  abilityId: AbilityId,
  target?: Coord,
  targetHeroId?: string,
): GameState {
  if (state.status !== 'playing') return state;
  const actor = state.party.find((m) => m.id === playerId);
  if (!actor || actor.isGhost || actor.atExitPortal) return state;

  const at = target ?? actor.position;
  const ability = getJobAbility(actor.job, abilityId);
  if (!ability || ability.kind === 'passive') return state;
  if (!isAbilityUnlocked(actor.job, abilityId, actor.level)) return state;

  if (abilityId === 'rogue_shadow_cloak' && actor.shadowCloakActive) {
    const updatedActor: HeroState = {
      ...actor,
      shadowCloakActive: false,
      shadowCloakCharges: 0,
    };
    const party = replaceHeroInParty(state.party, updatedActor);
    return commitCoopState(state, updatedActor, { party, turn: state.turn + 1 }, [
      {
        type: 'ability_used',
        heroId: actor.id,
        abilityId,
        abilityName: ability.name,
        at: actor.position,
        detail: 'Capa de Sombras cancelada',
      },
    ]);
  }

  const manaSurcharge =
    ability.manaCost > 0
      ? getHeroManaCostSurcharge(state.grid, state.rooms, actor.position)
      : 0;
  const totalAbilityManaCost = ability.manaCost + manaSurcharge;
  if (actor.mana < totalAbilityManaCost) {
    return commitCoopState(state, actor, {}, [
      { type: 'mana_insufficient', heroId: actor.id, at, required: ability.manaCost, current: actor.mana },
    ]);
  }

  // Warrior Lv 3: Golpe Demoledor
  if (abilityId === 'crushing_blow' && target) {
    const nextGrid = cloneGrid(state.grid);
    const res = executeCrushingBlow(actor, nextGrid, target);
    if (!res.ok) {
      return commitCoopState(state, actor, {}, [
        { type: 'ability_blocked', heroId: actor.id, abilityId, at: target, reason: 'invalid_target', detail: res.detail },
      ]);
    }
    const party = replaceHeroInParty(state.party, res.hero);
    return commitCoopState(
      state,
      res.hero,
      { grid: nextGrid, party, turn: state.turn + 1 },
      [
        {
          type: 'ability_used',
          heroId: actor.id,
          abilityId,
          abilityName: ability.name,
          at: target,
          detail: `${res.monsterName} reducido de POD ${res.previousPower} a ${res.newPower}`,
        },
      ],
    );
  }

  // Warrior Lv 10 Ultimate: Stun (2 Maná)
  if (abilityId === 'warrior_stun' && target) {
    const nextGrid = cloneGrid(state.grid);
    const res = executeWarriorStun(actor, nextGrid, target);
    if (!res.ok) {
      return commitCoopState(state, actor, {}, [
        { type: 'ability_blocked', heroId: actor.id, abilityId, at: target, reason: res.reason ?? 'invalid_target', detail: res.detail },
      ]);
    }
    let party = replaceHeroInParty(state.party, res.hero);
    const expelledTile = nextGrid[target.row]?.[target.col];
      const expelledHeldSeal = Boolean(expelledTile?.monster?.holdsSeal);
      if (expelledTile?.monster) {
        expelledTile.monster.holdsSeal = false;
      }
      let nextMechanics = state.floorMechanics;
      const stunEvents: GameEvent[] = [
        {
          type: 'ability_used',
          heroId: actor.id,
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
        const stunPassive = applyMajorObjectivePassives(party, 'guardian');
        party = stunPassive.party;
        for (const proc of stunPassive.procs) {
          stunEvents.push({ type: 'passive_objective_proc', ...proc });
        }
      }
      const stunAuraRes = recalculateRoomAffixAuras(nextGrid, expelledTile?.roomId, state.rooms);
      computeRadarSignals(nextGrid, state.rooms);
      if (stunAuraRes.stealthDropped) {
        for (const member of party) {
          if (member.isGhost) continue;
          const detected = runPerceptionDetection(
            nextGrid,
            member.position,
            getEffectivePerception(member),
          );
          for (const d of detected) {
            stunEvents.push({
              type: 'monster_detected',
              heroId: member.id,
              source: 'passive',
              at: d.at,
              level: d.level,
              monsterName: d.monsterName,
              power: d.power,
            });
          }
        }
      }
      return commitCoopState(
        state,
        res.hero,
        { grid: nextGrid, party, floorMechanics: nextMechanics, turn: state.turn + 1 },
        stunEvents,
      );
  }

  // Rogue Lv 3: Manos de Sombra (hidden tiles & revealed active traps within 3x3)
  if (abilityId === 'shadow_hands' && target) {
    const rows = state.grid.length;
    const cols = state.grid[0]?.length ?? 0;
    const targetTile = isInBounds(target, rows, cols)
      ? state.grid[target.row][target.col]
      : null;
    if (
      !targetTile ||
      !canCoopDisarmTargetTile(targetTile) ||
      !isInCoopDisarmRange(actor.position, target, targetTile)
    ) {
      return commitCoopState(state, actor, {}, [
        {
          type: 'ability_blocked',
          heroId: actor.id,
          abilityId,
          at: target,
          reason: 'invalid_target',
          detail: 'Selecciona una casilla oculta o trampa activa dentro del 3×3.',
        },
      ]);
    }
    return executeCoopDisableDeviceInternal(state, actor, target, true);
  }

  if (abilityId === 'rogue_shadow_cloak') {
    const updatedActor: HeroState = {
      ...actor,
      mana: actor.mana - ability.manaCost,
      shadowCloakActive: true,
      shadowCloakCharges: JOB_BALANCE.ROGUE_SHADOW_CHARGES,
    };
    const party = replaceHeroInParty(state.party, updatedActor);
    return commitCoopState(state, updatedActor, { party, turn: state.turn + 1 }, [
      {
        type: 'ability_used',
        heroId: actor.id,
        abilityId,
        abilityName: ability.name,
        at: actor.position,
        detail: `${JOB_BALANCE.ROGUE_SHADOW_CHARGES} cargas de Capa de Sombras`,
      },
    ]);
  }

  // Mage Lv 2: Disipar 5x5 (strip monster traits / purify cursed trap / cleanse hero Curse)
  if (abilityId === 'mage_dispel' && target) {
    const nextGrid = cloneGrid(state.grid);
    const dispelRng = createSeededRNG(
      state.config.seed ^ ((state.turn + 1) * 2654435761) ^ (target.row * 31 + target.col),
    );
    const res = executeMageDispel(actor, state.party, nextGrid, target, dispelRng);
    if (!res.ok) {
      return commitCoopState(state, actor, {}, [
        {
          type: 'ability_blocked',
          heroId: actor.id,
          abilityId,
          at: target,
          reason: 'invalid_target',
          detail: res.detail,
        },
      ]);
    }
    const dispelEvents: GameEvent[] = [
      {
        type: 'ability_used',
        heroId: actor.id,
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
      for (const member of res.party) {
        if (member.isGhost) continue;
        const detected = runPerceptionDetection(
          nextGrid,
          member.position,
          getEffectivePerception(member),
        );
        for (const d of detected) {
          dispelEvents.push({
            type: 'monster_detected',
            heroId: member.id,
            source: 'passive',
            at: d.at,
            level: d.level,
            monsterName: d.monsterName,
            power: d.power,
          });
        }
      }
    }
    return commitCoopState(
      state,
      res.hero,
      { grid: nextGrid, party: res.party, turn: state.turn + 1 },
      dispelEvents,
    );
  }

  // Mage Lv 7 Ultimate: Escudo Antimágico (2 MP — shields ALL living party members to MAX_SHIELD = 1)
  if (abilityId === 'mage_antimagic_shield') {
    const res = executeMageAntimagicShield(actor, state.party);
    if (!res.ok) {
      return commitCoopState(state, actor, {}, [
        {
          type: 'ability_blocked',
          heroId: actor.id,
          abilityId,
          at: actor.position,
          reason: res.reason,
          detail: res.detail,
        },
      ]);
    }
    return commitCoopState(
      state,
      res.hero,
      { party: res.party, turn: state.turn + 1 },
      [
        {
          type: 'ability_used',
          heroId: actor.id,
          abilityId,
          abilityName: ability.name,
          at: actor.position,
          detail: `Escudo Arcano otorgado a todo el equipo (${res.shieldedCount} protegido${res.shieldedCount === 1 ? '' : 's'})`,
        },
      ],
    );
  }

  // Cleric Lv 3: Cooperative Heal (+2 HP to self or any living ally in 3x3!)
  if (abilityId === 'cleric_heal') {
    const livingParty = state.party.filter((m) => !m.isGhost);
    const targetHero =
      (targetHeroId ? livingParty.find((m) => m.id === targetHeroId) : undefined) ??
      (target
        ? livingParty.find(
            (m) => m.position.row === target.row && m.position.col === target.col,
          )
        : actor);

    if (!targetHero) {
      return commitCoopState(state, actor, {}, [
        {
          type: 'ability_blocked',
          heroId: actor.id,
          abilityId,
          at,
          reason: 'invalid_target',
          detail: 'Haz clic sobre un aliado vivo (o sobre ti) en 3×3 para curar.',
        },
      ]);
    }

    const res = executeClericHeal(actor, state.party, targetHero.id);
    if (!res.ok) {
      return commitCoopState(state, actor, {}, [
        { type: 'ability_blocked', heroId: actor.id, abilityId, at: targetHero.position, reason: res.reason, detail: res.detail },
      ]);
    }
    return commitCoopState(
      state,
      res.party.find((m) => m.id === actor.id) ?? actor,
      { party: res.party, turn: state.turn + 1 },
      [
        {
          type: 'ability_used',
          heroId: actor.id,
          abilityId,
          abilityName: ability.name,
          at: targetHero.position,
          targetHeroId: targetHero.id,
          targetHeroName: targetHero.name,
          detail: `+${res.healedAmount} HP restaurado a ${res.targetName}`,
        },
      ],
    );
  }

  // Cleric Lv 10 Ultimate: Power Infusion (2 Maná, +1 temp POWER to ALL living party members!)
  if (abilityId === 'power_infusion') {
    const livingIds = new Set(state.party.filter((m) => !m.isGhost).map((m) => m.id));
    const res = executePowerInfusion(actor, state.party);
    if (!res.ok) {
      return commitCoopState(state, actor, {}, [
        { type: 'ability_blocked', heroId: actor.id, abilityId, at: actor.position, reason: res.reason, detail: res.detail },
      ]);
    }
    // Keep ghosts unbuffed (only living party members receive Power Infusion)
    const nextParty = res.party.map((m) =>
      livingIds.has(m.id)
        ? m
        : state.party.find((orig) => orig.id === m.id) ?? m,
    );
    return commitCoopState(
      state,
      nextParty.find((m) => m.id === actor.id) ?? actor,
      { party: nextParty, turn: state.turn + 1 },
      [
        {
          type: 'ability_used',
          heroId: actor.id,
          abilityId,
          abilityName: ability.name,
          at: actor.position,
          detail: `+${res.bonus} POD temporal a todo el party vivo durante este piso`,
        },
      ],
    );
  }

  return state;
}

/**
 * Cooperative consumable use, including active Phoenix Scroll (`phoenix_scroll`)
 * reviving a chosen fallen ally in Ghost Mode with 3 HP & 3 Mana on the nearest safe free tile.
 */
export function coopUseInventorySlot(
  state: GameState,
  playerId: string,
  slotIndex: number,
  targetHeroId?: string,
  targetCoord?: Coord,
  statChoice?: LevelUpChoice,
): GameState {
  if (state.status !== 'playing') return state;
  const actor = state.party.find((m) => m.id === playerId);
  if (!actor || actor.isGhost || actor.atExitPortal) return state;

  const itemId = actor.inventory[slotIndex];
  if (!itemId) return state;

  if (itemId === 'dispel_scroll') {
    const def = getItemDefinition('dispel_scroll');
    if (!targetCoord) {
      return {
        ...state,
        events: [
          {
            type: 'consumable_blocked',
            heroId: actor.id,
            at: actor.position,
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
    const res = executeDispelScroll(actor, state.party, nextGrid, targetCoord, dispelRng);
    if (!res.ok) {
      return {
        ...state,
        events: [
          {
            type: 'consumable_blocked',
            heroId: actor.id,
            at: targetCoord,
            reason: 'invalid_target',
            itemName: def.name,
          },
        ],
      };
    }
    const updatedActor: HeroState = {
      ...res.hero,
      inventory: sanitizeInventory(res.hero.inventory.filter((_, idx) => idx !== slotIndex)),
    };
    const nextParty = res.party.map((m) => (m.id === updatedActor.id ? updatedActor : m));
    const scrollEvents: GameEvent[] = [
      {
        type: 'consumable_used',
        heroId: updatedActor.id,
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
      for (const member of nextParty) {
        if (member.isGhost) continue;
        const detected = runPerceptionDetection(
          nextGrid,
          member.position,
          getEffectivePerception(member),
        );
        for (const d of detected) {
          scrollEvents.push({
            type: 'monster_detected',
            heroId: member.id,
            source: 'passive',
            at: d.at,
            level: d.level,
            monsterName: d.monsterName,
            power: d.power,
          });
        }
      }
    }
    return commitCoopState(
      state,
      updatedActor,
      { grid: nextGrid, party: nextParty, turn: state.turn + 1 },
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
            heroId: actor.id,
            at: actor.position,
            reason: 'no_banish_targets',
            itemName: def.name,
          },
        ],
      };
    }
    const nextGrid = cloneGrid(state.grid);
    const res = executeBanishScroll(actor, nextGrid, targetCoord);
    if (!res.ok) {
      return {
        ...state,
        events: [
          {
            type: 'consumable_blocked',
            heroId: actor.id,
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
    const updatedActor: HeroState = {
      ...actor,
      inventory: sanitizeInventory(actor.inventory.filter((_, idx) => idx !== slotIndex)),
    };
    const nextParty = replaceHeroInParty(state.party, updatedActor);
    const banishEvents: GameEvent[] = [
      {
        type: 'consumable_used',
        heroId: updatedActor.id,
        at: targetCoord,
        itemId: 'banish_scroll',
        itemName: def.name,
        detail: `${res.monsterName} desterrado (0 XP)`,
        expelledVisualId: res.monsterVisualId,
        banishedMonsterName: res.monsterName,
      },
    ];
    if (banishAuraRes.stealthDropped) {
      for (const member of nextParty) {
        if (member.isGhost) continue;
        const detected = runPerceptionDetection(
          nextGrid,
          member.position,
          getEffectivePerception(member),
        );
        for (const d of detected) {
          banishEvents.push({
            type: 'monster_detected',
            heroId: member.id,
            source: 'passive',
            at: d.at,
            level: d.level,
            monsterName: d.monsterName,
            power: d.power,
          });
        }
      }
    }
    return commitCoopState(
      state,
      updatedActor,
      { grid: nextGrid, party: nextParty, turn: state.turn + 1 },
      banishEvents,
    );
  }

  if (
    targetCoord &&
    (itemId === 'health_potion' || itemId === 'mana_potion') &&
    !canRogueAlchemyPoison(actor, itemId)
  ) {
    return {
      ...state,
      events: [
        {
          type: 'consumable_blocked',
          heroId: actor.id,
          at: targetCoord,
          reason: 'invalid_target',
          itemName: getItemDefinition(itemId).name,
        },
      ],
    };
  }

  const isImprovisedPoison =
    targetCoord !== undefined && canRogueAlchemyPoison(actor, itemId);
  if (itemId === 'venom_vial' || isImprovisedPoison) {
    const itemName = itemId === 'venom_vial' ? 'Vial de Veneno' : 'Veneno improvisado';
    if (!targetCoord) {
      return {
        ...state,
        events: [
          {
            type: 'consumable_blocked',
            heroId: actor.id,
            at: actor.position,
            reason: 'no_venom_targets',
            itemName,
          },
        ],
      };
    }

    const nextGrid = cloneGrid(state.grid);
    const venom = executeVenomVial(actor, nextGrid, targetCoord);
    if (!venom.ok) {
      return {
        ...state,
        events: [
          {
            type: 'consumable_blocked',
            heroId: actor.id,
            at: targetCoord,
            reason: 'no_venom_targets',
            itemName,
          },
        ],
      };
    }

    const updatedCaster: HeroState = {
      ...actor,
      inventory: sanitizeInventory(actor.inventory.filter((_, idx) => idx !== slotIndex)),
    };
    const nextParty = replaceHeroInParty(state.party, updatedCaster);

    return commitCoopState(
      state,
      updatedCaster,
      { grid: nextGrid, party: nextParty, turn: state.turn + 1 },
      [
        {
          type: 'consumable_used',
          heroId: updatedCaster.id,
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

  // Active Phoenix Feather ally revival in Multiplayer
  if (itemId === 'phoenix_feather') {
    const fallenAllies = state.party.filter((m) => m.isGhost && m.id !== actor.id);
    if (fallenAllies.length === 0) {
      return {
        ...state,
        events: [
          {
            type: 'consumable_blocked',
            heroId: actor.id,
            at: actor.position,
            reason: 'no_fallen_allies',
            itemName: 'Pluma de Fénix',
          },
        ],
      };
    }

    const targetAlly =
      (targetHeroId ? fallenAllies.find((m) => m.id === targetHeroId) : undefined) ??
      (fallenAllies.length === 1 ? fallenAllies[0] : undefined);

    if (!targetAlly) {
      return {
        ...state,
        events: [
          {
            type: 'consumable_blocked',
            heroId: actor.id,
            at: actor.position,
            reason: 'invalid_target',
            itemName: 'Pluma de Fénix',
          },
        ],
      };
    }

    const nextGrid = cloneGrid(state.grid);
    const occupiedKeys = getLivingOccupiedKeys(state.party);
    const reviveCoord = findNearestSafeReviveTile(nextGrid, actor.position, occupiedKeys);
    if (!reviveCoord) {
      return {
        ...state,
        events: [
          {
            type: 'consumable_blocked',
            heroId: actor.id,
            at: actor.position,
            reason: 'invalid_target',
            itemName: 'Pluma de Fénix',
          },
        ],
      };
    }

    if (nextGrid[reviveCoord.row][reviveCoord.col].visibility === 'hidden') {
      floodFillReveal(nextGrid, reviveCoord);
    }

    const hp = Math.min(targetAlly.maxHp, PHOENIX_BALANCE.reviveHp);
    const mana = Math.min(targetAlly.maxMana, PHOENIX_BALANCE.reviveMana);

    const updatedCaster: HeroState = {
      ...actor,
      inventory: sanitizeInventory(actor.inventory.filter((_, idx) => idx !== slotIndex)),
    };
    const revivedAlly: HeroState = {
      ...targetAlly,
      isGhost: false,
      isCursed: false,
      isBlinded: false,
      hp,
      mana,
      position: reviveCoord,
      atExitPortal: false,
    };

    const nextParty = state.party.map((m) => {
      if (m.id === updatedCaster.id) return updatedCaster;
      if (m.id === revivedAlly.id) return revivedAlly;
      return m;
    });

    const events: GameEvent[] = [
      {
        type: 'phoenix_ally_revived',
        at: reviveCoord,
        casterName: updatedCaster.name,
        targetHeroId: revivedAlly.id,
        targetHeroName: revivedAlly.name,
        hp,
        mana,
      },
    ];

    const detected = runPerceptionDetection(
      nextGrid,
      revivedAlly.position,
      getEffectivePerception(revivedAlly),
    );
    for (const d of detected) {
      events.push({
        type: 'monster_detected',
        at: d.at,
        level: d.level,
        monsterName: d.monsterName,
        power: d.power,
      });
    }

    return commitCoopState(
      state,
      updatedCaster,
      { grid: nextGrid, party: nextParty, turn: state.turn + 1 },
      events,
    );
  }

  const nextGrid = cloneGrid(state.grid);
  const result = useConsumableFromSlot(actor, nextGrid, slotIndex, statChoice);
  if (!result.used) {
    return {
      ...state,
      events: [
        {
          type: 'consumable_blocked',
          heroId: actor.id,
          at: actor.position,
          reason: result.reason,
          itemName: result.itemName,
          stat: result.stat,
          capLevel: result.capLevel,
        },
      ],
    };
  }

  const party = replaceHeroInParty(state.party, result.hero);
  const events: GameEvent[] = [
    {
      type: 'consumable_used',
      heroId: actor.id,
      at: actor.position,
      itemId: result.itemId,
      itemName: result.itemName,
      detail: result.detail,
    },
    ...(result.upgradedEquipment
      ? [
          {
            type: 'equipment_upgraded' as const,
            heroId: actor.id,
            at: actor.position,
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

  return commitCoopState(
    state,
    result.hero,
    { grid: nextGrid, party, turn: state.turn + 1 },
    events,
  );
}

export function coopDropInventorySlot(
  state: GameState,
  playerId: string,
  slotIndex: number,
): GameState {
  if (state.status !== 'playing') return state;
  const actor = state.party.find((m) => m.id === playerId);
  if (!actor || actor.isGhost || actor.atExitPortal) return state;

  const nextGrid = cloneGrid(state.grid);
  const res = dropConsumableFromSlot(actor, nextGrid, slotIndex);
  if (!res.dropped) {
    return {
      ...state,
      events: [{ type: 'item_drop_blocked', heroId: actor.id, at: actor.position, reason: res.reason }],
    };
  }

  const party = replaceHeroInParty(state.party, res.hero);
  return commitCoopState(
    state,
    res.hero,
    { grid: nextGrid, party, turn: state.turn + 1 },
    [
      {
        type: 'item_dropped',
        heroId: actor.id,
        at: actor.position,
        itemId: res.itemId,
        itemName: res.itemName,
        heroName: actor.name,
      },
    ],
  );
}

/**
 * Non-blocking Level-Up choice in Multiplayer (works for both living players and Ghosts!).
 */
export function coopChooseLevelUp(
  state: GameState,
  playerId: string,
  choice: LevelUpChoice,
): GameState {
  if (state.status !== 'playing' && state.status !== 'floor_cleared') return state;
  const actor = state.party.find((m) => m.id === playerId);
  if (!actor || actor.pendingLevelUps <= 0) return state;

  const nextGrid = cloneGrid(state.grid);
  const appliedResult = applyLevelUpChoiceDetailed(actor, choice);
  if (!appliedResult.applied) {
    return state;
  }
  const { hero: nextActor, hpRecovered, manaRecovered } = appliedResult;
  const party = replaceHeroInParty(state.party, nextActor);
  const events: GameEvent[] = [
    {
      type: 'level_up_chosen',
      heroId: nextActor.id,
      choice,
      hpRecovered,
      manaRecovered,
      isGhost: nextActor.isGhost || nextActor.hp <= 0,
    },
  ];

  if (choice === 'perception' && !nextActor.isGhost && state.status === 'playing') {
    const detected = runPerceptionDetection(
      nextGrid,
      nextActor.position,
      getEffectivePerception(nextActor),
    );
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

  return commitCoopState(state, nextActor, { grid: nextGrid, party }, events);
}

function advanceCoopPartyFromShop(
  logged: GameState,
  nextFloorSeed?: number,
): GameState {
  const revivedParty = logged.party.map((m) => applyPendingShopPhoenixRevive(m).hero);
  return createCoopFloor(
    logged.floor + 1,
    revivedParty.map((m) => ({ id: m.id, name: m.name, job: m.job })),
    nextFloorSeed,
    {
      party: revivedParty,
      runStats: logged.runStats,
      logs: logged.logs,
      nextLogId: logged.nextLogId,
      turn: logged.turn,
    },
    undefined,
    logged.expeditionLength,
    logged.infiniteMode,
  );
}

/**
 * Hito 10A MP: Authoritatively buys a Shop offer for a specific player (works for Ghosts buying Phoenix Feather!).
 */
export function coopBuyShopOffer(
  state: GameState,
  playerId: string,
  offerId: string,
): GameState {
  if (state.status !== 'floor_cleared') return state;
  const actor = state.party.find((m) => m.id === playerId);
  if (!actor) return state;

  const res = buyShopOfferForHero(actor, offerId);
  if (!res.ok) {
    return {
      ...state,
      events: [{ type: 'shop_blocked', heroId: actor.id, reason: res.reason }],
    };
  }
  const nextParty = replaceHeroInParty(state.party, res.hero);
  return commitCoopState(
    state,
    res.hero,
    { party: nextParty },
    [
      {
        type: 'shop_bought',
        heroId: res.hero.id,
        offerId: res.offer.offerId,
        label: `${actor.name}: ${res.label}`,
        price: res.price,
        remainingGold: res.hero.gold,
        ghostPhoenixQueued: res.ghostPhoenixQueued ? true : undefined,
      },
    ],
  );
}

/**
 * Hito 10A MP: Authoritatively sells an inventory slot inside the Merchant Shop (Ghosts included!).
 */
export function coopSellInventoryItem(
  state: GameState,
  playerId: string,
  slotIndex: number,
): GameState {
  if (state.status !== 'floor_cleared') return state;
  const actor = state.party.find((m) => m.id === playerId);
  if (!actor) return state;

  const res = sellInventorySlotInShopForHero(actor, slotIndex);
  if (!res.ok) {
    return {
      ...state,
      events: [
        {
          type: 'shop_blocked',
          heroId: actor.id,
          reason: res.reason === 'shop_ready_locked' ? 'shop_ready_locked' : 'not_in_shop',
        },
      ],
    };
  }
  const nextParty = replaceHeroInParty(state.party, res.hero);
  return commitCoopState(
    state,
    res.hero,
    { party: nextParty },
    [
      {
        type: 'shop_sold',
        heroId: res.hero.id,
        itemId: res.itemId,
        itemName: `${actor.name}: ${res.itemName}`,
        goldEarned: res.goldEarned,
        totalGold: res.hero.gold,
      },
    ],
  );
}

/**
 * Hito 10A MP: Marks a player Ready in the Merchant Shop; once all connected players are ready,
 * revives any Ghost who purchased a Phoenix Feather and generates the next floor.
 */
export function coopFinishShop(
  state: GameState,
  playerId: string,
  requiredPlayerIds?: readonly string[],
  nextFloorSeed?: number,
): GameState {
  if (state.status !== 'floor_cleared') return state;
  const actor = state.party.find((m) => m.id === playerId);
  if (!actor || actor.shopReady) return state;

  const updatedActor: HeroState = { ...actor, shopReady: true, campfirePicked: true };
  const nextParty = replaceHeroInParty(state.party, updatedActor);
  const logged = commitCoopState(state, updatedActor, { party: nextParty }, []);

  const checkIds =
    requiredPlayerIds && requiredPlayerIds.length > 0
      ? new Set(requiredPlayerIds)
      : new Set(logged.party.map((m) => m.id));
  const allReady = logged.party
    .filter((m) => checkIds.has(m.id))
    .every((m) => m.shopReady || m.campfirePicked);

  if (!allReady) {
    return logged;
  }
  return advanceCoopPartyFromShop(logged, nextFloorSeed);
}

/**
 * Records a player's Campfire choice during `floor_cleared`.
 * Once all active players have picked, automatically generates the next cooperative floor!
 */
export function coopChooseCampfireSupply(
  state: GameState,
  playerId: string,
  supplyId: CampfireSupplyId,
  requiredPlayerIds?: readonly string[],
  nextFloorSeed?: number,
): GameState {
  if (state.status !== 'floor_cleared') return state;
  const actor = state.party.find((m) => m.id === playerId);
  if (!actor || actor.campfirePicked) return state;

  const applied = applyCampfireSupply(actor, supplyId);
  const updatedActor: HeroState = {
    ...applied.hero,
    campfirePicked: true,
  };
  const nextParty = replaceHeroInParty(state.party, updatedActor);

  const logged = commitCoopState(
    state,
    updatedActor,
    { party: nextParty },
    [
      {
        type: 'campfire_supply_chosen',
        supplyId,
        supplyName: `${actor.name}: ${applied.supplyName}`,
        detail: applied.detail,
      },
    ],
  );

  const checkIds =
    requiredPlayerIds && requiredPlayerIds.length > 0
      ? new Set(requiredPlayerIds)
      : new Set(logged.party.map((m) => m.id));

  const allPicked = logged.party
    .filter((m) => checkIds.has(m.id))
    .every((m) => m.campfirePicked);

  if (!allPicked) {
    return logged;
  }

  return createCoopFloor(
    logged.floor + 1,
    logged.party.map((m) => ({ id: m.id, name: m.name, job: m.job })),
    nextFloorSeed,
    {
      party: logged.party,
      runStats: logged.runStats,
      logs: logged.logs,
      nextLogId: logged.nextLogId,
      turn: logged.turn,
    },
    undefined,
    logged.expeditionLength,
    logged.infiniteMode,
  );
}

/**
 * Transitions a victorious cooperative expedition (`expedition_victory`) into Endless Mode,
 * opening the normal between-floor campfire supply choice for all players.
 */
export function coopContinueEndlessMode(state: GameState): GameState {
  if (state.status !== 'expedition_victory') return state;
  return {
    ...state,
    infiniteMode: true,
    status: 'floor_cleared',
    events: [],
  };
}

/**
 * Hito 6.1: Permanently removes a disconnected (60s timeout) or voluntarily-departed player
 * from the active cooperative match, freeing their tile/ghost and immediately re-evaluating
 * EXIT portal completion, Campfire progression, and 0-living party wipe conditions.
 */
export function coopRemovePlayer(
  state: GameState,
  playerId: string,
  reason: 'timeout' | 'left',
  nextFloorSeed?: number,
): GameState {
  const departing = state.party.find((m) => m.id === playerId);
  if (!departing) return state;

  const remainingParty = state.party.filter((m) => m.id !== playerId);
  const events: GameEvent[] = [
    {
      type: 'player_removed_from_match',
      heroId: departing.id,
      heroName: departing.name,
      reason,
    },
  ];

  // If no players left at all, mark run lost
  if (remainingParty.length === 0) {
    const deathCause = 'Todos los jugadores abandonaron la expedición.';
    events.push({ type: 'game_lost', deathCause });
    return commitCoopState(
      state,
      departing,
      {
        party: [],
        playerCount: 1,
        status: 'lost',
        runStats: { ...state.runStats, deathCause },
      },
      events,
    );
  }

  const nextGrid = cloneGrid(state.grid);
  const primaryHero = remainingParty[0];
  const nextPlayerCount = remainingParty.length;

  // Case 1: Active floor exploration -> re-evaluate 0 living & EXIT portal!
  if (state.status === 'playing') {
    const livingRemaining = remainingParty.filter((m) => !m.isGhost);
    if (livingRemaining.length === 0) {
      const deathCause =
        state.runStats.deathCause ??
        'No quedan aventureros vivos en la expedición.';
      events.push({ type: 'game_lost', deathCause });
      return commitCoopState(
        state,
        primaryHero,
        {
          grid: nextGrid,
          party: remainingParty,
          playerCount: nextPlayerCount,
          status: 'lost',
          runStats: { ...state.runStats, deathCause },
        },
        events,
      );
    }

    const exitCheck = evaluateCoordinatedExit(
      { ...state, playerCount: nextPlayerCount },
      nextGrid,
      remainingParty,
      events,
    );
    return commitCoopState(
      state,
      exitCheck.party[0],
      {
        grid: nextGrid,
        party: exitCheck.party,
        playerCount: nextPlayerCount,
        lastFloorClearXp: exitCheck.floorCleared
          ? exitCheck.floorClearXp
          : state.lastFloorClearXp,
        status: exitCheck.expeditionVictory
          ? 'expedition_victory'
          : exitCheck.floorCleared
            ? 'floor_cleared'
            : 'playing',
      },
      events,
    );
  }

  // Case 2: Between-floor Campfire -> if everyone remaining already picked, generate next floor!
  if (state.status === 'floor_cleared') {
    const logged = commitCoopState(
      state,
      primaryHero,
      {
        party: remainingParty,
        playerCount: nextPlayerCount,
      },
      events,
    );

    const allPicked = logged.party.every((m) => m.shopReady || m.campfirePicked);
    if (allPicked) {
      return advanceCoopPartyFromShop(logged, nextFloorSeed);
    }

    return logged;
  }

  // Case 3: Already lost
  return commitCoopState(
    state,
    primaryHero,
    { party: remainingParty, playerCount: nextPlayerCount },
    events,
  );
}
