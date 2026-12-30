import { DEFAULT_EXPEDITION_LENGTH, PROGRESSION_BALANCE } from '../config/balance';
import { MONSTER_CATALOG, createMonsterInstance } from '../data/monsters';
import {
  coordKey,
  floodFillReveal,
  isInBounds,
  isTileActiveTrap,
  isTileLivingMonster,
} from '../grid';
import type {
  Coord,
  FloorMechanicsState,
  GameEvent,
  GameState,
  HeroState,
  ResolvedDungeonConfig,
  Tile,
} from '../types';
import { getEffectivePower } from './combatSystem';
import { appendEventsToLog } from './logSystem';
import { runPerceptionDetection } from './perceptionSystem';
import { getXpForNextLevel } from './progressionSystem';
import { computeRadarSignals } from './radarSystem';

/** Fixed coordinates for the deterministic Floor 0 interactive tutorial map (6 × 15). */
export const TUTORIAL_FLOOR_COORDS = {
  start: { row: 3, col: 1 } as Coord,
  trap1: { row: 3, col: 4 } as Coord,
  orangeAnchor: { row: 3, col: 6 } as Coord,
  trap2: { row: 2, col: 7 } as Coord,
  loot: { row: 4, col: 7 } as Coord,
  golem: { row: 2, col: 10 } as Coord,
  golemBypass: { row: 3, col: 10 } as Coord,
  purpleAnchor: { row: 3, col: 12 } as Coord,
  slime: { row: 3, col: 13 } as Coord,
  exit: { row: 4, col: 13 } as Coord,
} as const;

export type TutorialStepId =
  | 'zone1_disarm'
  | 'zone2_reach_orange'
  | 'zone2_cast_rune'
  | 'zone2_disarm_trap2'
  | 'zone2_collect_loot'
  | 'golem_approach_shadow'
  | 'golem_cast_rune'
  | 'golem_inspect_tooltip'
  | 'golem_bypass'
  | 'zone3_defeat_slime'
  | 'zone3_enter_portal';

export interface TutorialStepSnapshot {
  stepId: TutorialStepId;
  stepIndex: number; // 1..8
  totalSteps: number; // 8
  highlightCoords: Coord[];
  highlightAction?: 'disable_device' | 'rune_seal';
}

function makeEmptyTile(row: number, col: number, category: Tile['category'] = 'VOID'): Tile {
  return {
    id: `${row}-${col}`,
    row,
    col,
    category,
    visibility: 'hidden',
    sealed: false,
    disarmed: false,
    destroyed: false,
    collected: false,
    radarScanned: false,
    runeVariant: (row * 5 + col * 3) % 8,
    crackVariant: (row * 7 + col * 2) % 6,
    signals: { danger: 0, exit: 0, powerup: 0, total: 0, color: 'none' },
  };
}

/**
 * Creates the deterministic fixed Floor 0 interactive tutorial map (6 × 15)
 * using real engine rules for radar signals, perception, lockpicks, rune, and combat.
 *
 * Layout (R = row, C = col):
 * - Zone 1 (Red 1):        Start (3,1) -> (3,2) -> (2,3)/(3,3)/(4,3) [1 Red] -> Trap #1 (3,4)
 * - Zone 2 (Orange 2->Y1): (3,5) -> (3,6) [2 Orange] adjacent to Trap #2 (2,7) & Potion (4,7)
 *                          (3,7),(3,8) -> bridge to Zone 2.5
 * - Side Chamber (POD 5):  Golem (2,10) [POD 5, SIG 1] + alcove (1,10); safe bypass (3,9)-(3,10)-(3,11)
 * - Zone 3 (Purple 2->B1): (3,12) [2 Purple] adjacent to Slime (3,13) [POD 1, SIG 1] & EXIT (4,13)
 */
export function createTutorialFloor(heroName = 'Recluta'): GameState {
  const rows = 6;
  const cols = 15;
  const grid: Tile[][] = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => makeEmptyTile(r, c, 'VOID')),
  );

  // Carve walkable floor corridors & chambers
  const emptyCoords: Coord[] = [
    // Zone 1
    { row: 3, col: 1 },
    { row: 3, col: 2 },
    { row: 2, col: 3 },
    { row: 3, col: 3 },
    { row: 4, col: 3 },
    // Zone 2
    { row: 3, col: 5 },
    { row: 3, col: 6 },
    { row: 3, col: 7 },
    { row: 3, col: 8 },
    // Optional Golem alcove + safe southern bypass
    { row: 1, col: 10 },
    { row: 3, col: 9 },
    { row: 3, col: 10 },
    { row: 3, col: 11 },
    // Zone 3
    { row: 3, col: 12 },
  ];

  for (const coord of emptyCoords) {
    grid[coord.row][coord.col].category = 'EMPTY';
  }

  // Zone 1: Trap #1 (pure Red 1 on (2,3), (3,3), (4,3))
  const t1 = grid[TUTORIAL_FLOOR_COORDS.trap1.row][TUTORIAL_FLOOR_COORDS.trap1.col];
  t1.category = 'DANGER';
  t1.dangerSubtype = 'TRAP';
  t1.trapVariant = 'NORMAL';
  t1.visibility = 'hidden';

  // Zone 2: Trap #2 (Red) + Health Potion (Yellow) -> (3,6) shows 2 Orange
  const t2 = grid[TUTORIAL_FLOOR_COORDS.trap2.row][TUTORIAL_FLOOR_COORDS.trap2.col];
  t2.category = 'DANGER';
  t2.dangerSubtype = 'TRAP';
  t2.trapVariant = 'NORMAL';
  t2.visibility = 'hidden';

  const lootTile = grid[TUTORIAL_FLOOR_COORDS.loot.row][TUTORIAL_FLOOR_COORDS.loot.col];
  lootTile.category = 'POWERUP';
  lootTile.powerup = { kind: 'consumable', itemId: 'mana_potion' };
  lootTile.visibility = 'hidden';

  // Optional side chamber: Strong Golem (POD 5, SIG 3, BRUTAL + CURSED) — Shadow '?' -> Rune -> Inspect -> Bypass
  const golemDef =
    MONSTER_CATALOG.find((m) => m.id === 'abyss_golem') ?? MONSTER_CATALOG[0];
  const golemInst = createMonsterInstance(golemDef, ['BRUTAL', 'CURSED']);
  golemInst.power = 5;
  golemInst.stealth = 3;
  golemInst.damage = 1;
  golemInst.xpReward = 0;
  const golemTile = grid[TUTORIAL_FLOOR_COORDS.golem.row][TUTORIAL_FLOOR_COORDS.golem.col];
  golemTile.category = 'DANGER';
  golemTile.dangerSubtype = 'MONSTER';
  golemTile.monster = golemInst;
  golemTile.visibility = 'hidden';

  // Zone 3: Slime (POD 1, SIG 1) + EXIT Portal -> (3,12) shows 2 Purple
  const slimeDef =
    MONSTER_CATALOG.find((m) => m.id === 'slime_indigo') ?? MONSTER_CATALOG[0];
  const slimeInst = createMonsterInstance(slimeDef, []);
  slimeInst.power = 1;
  slimeInst.stealth = 1;
  slimeInst.damage = 1;
  slimeInst.xpReward = PROGRESSION_BALANCE.monsterXpPerTier;
  const slimeTile = grid[TUTORIAL_FLOOR_COORDS.slime.row][TUTORIAL_FLOOR_COORDS.slime.col];
  slimeTile.category = 'DANGER';
  slimeTile.dangerSubtype = 'MONSTER';
  slimeTile.monster = slimeInst;
  slimeTile.visibility = 'hidden';

  const exitTile = grid[TUTORIAL_FLOOR_COORDS.exit.row][TUTORIAL_FLOOR_COORDS.exit.col];
  exitTile.category = 'EXIT';
  exitTile.portalHidden = false;
  exitTile.visibility = 'hidden';

  // Compute exact 3-color radar clues across the whole tutorial map
  computeRadarSignals(grid);

  // Reveal only the safe starting area up to the Red `1` clues around Trap #1
  const revealedCoords = floodFillReveal(grid, TUTORIAL_FLOOR_COORDS.start);

  const hero: HeroState = {
    id: 'tutorial-hero',
    name: heroName.trim() || 'Recluta',
    job: 'WARRIOR',
    position: { ...TUTORIAL_FLOOR_COORDS.start },
    facing: 'RIGHT',
    hp: 3,
    maxHp: 3,
    shield: 0,
    mana: 3,
    maxMana: 3,
    power: 2,
    tempPowerBonus: 0,
    powerInfusionActive: false,
    itemTempPowerBonus: 0,
    powerElixirActive: false,
    perception: 2,
    itemTempPerceptionBonus: 0,
    clarityElixirActive: false,
    isCursed: false,
    isBlinded: false,
    shadowCloakActive: false,
    shadowCloakCharges: 0,
    lockpicks: 3,
    level: 1,
    xp: 0,
    xpToNextLevel: getXpForNextLevel(1),
    pendingLevelUps: 0,
    pendingLevelUpLevels: [],
    inventorySlots: 4,
    inventory: [],
    pendingFloorDrops: [],
    isGhost: false,
    atExitPortal: false,
    gold: 20,
    equipment: { sword: 0, lenses: 0, armor: 0, crown: 0 },
    shopInventory: [],
    shopReady: false,
    campfireChoices: [],
    campfirePicked: false,
    steps: 0,
  };

  // Run initial passive perception (no monsters are adjacent to start)
  runPerceptionDetection(grid, hero.position, hero.perception);

  const config: ResolvedDungeonConfig = {
    floor: 0,
    gridSize: cols,
    roomCount: 3,
    dangerDensity: 0,
    monsterRatio: 0,
    powerupCount: 1,
    heroName: hero.name,
    job: hero.job,
    seed: 0,
    playerCount: 1,
    expeditionLength: DEFAULT_EXPEDITION_LENGTH,
    infiniteMode: false,
  };

  const floorMechanics: FloorMechanicsState = {
    biomeId: 'CATACOMBS',
    biomeTier: 1,
    activeBiomeEffects: [],
    portalSealed: false,
    portalSealsTotal: 0,
    portalSealsBroken: 0,
    portalKeyCollected: true,
    portalHidden: false,
    portalRevealed: false,
    hasSecretSwitch: false,
    secretPassageOpened: false,
    secretSwitchCount: 0,
    secretPassagesOpened: 0,
    isBossFloor: false,
    bossDefeated: true,
    ritualAltarsTotal: 0,
    ritualAltarsRemaining: 0,
    hasMinorRitualAltar: false,
    minorRitualAltarActive: false,
  };

  const events: GameEvent[] = [
    {
      type: 'floor_started',
      floor: 0,
      start: { ...TUTORIAL_FLOOR_COORDS.start },
      revealedCoords,
    },
  ];

  const { logs, nextLogId } = appendEventsToLog([], 1, events, {
    floor: 0,
    turn: 0,
    step: 0,
    heroName: hero.name,
    job: hero.job,
  });

  return {
    config,
    floor: 0,
    expeditionLength: DEFAULT_EXPEDITION_LENGTH,
    infiniteMode: false,
    grid,
    rooms: [],
    exitCoord: { ...TUTORIAL_FLOOR_COORDS.exit },
    floorMechanics,
    hero,
    party: [hero],
    playerCount: 1,
    status: 'playing',
    campfireChoices: [],
    shopOffers: [],
    lastFloorClearXp: 0,
    lastFloorClearGold: 0,
    runStats: {
      monstersDefeated: 0,
      trapsDisarmed: 0,
      deathCause: null,
    },
    turn: 0,
    events,
    logs,
    nextLogId,
  };
}

/**
 * Pure step tracker computing the active guided objective for Floor 0.
 */
export function getTutorialFloorStep(
  state: GameState,
  golemInspected = false,
): TutorialStepSnapshot {
  const g = state.grid;
  const trap1 = g[TUTORIAL_FLOOR_COORDS.trap1.row]?.[TUTORIAL_FLOOR_COORDS.trap1.col];
  const trap2 = g[TUTORIAL_FLOOR_COORDS.trap2.row]?.[TUTORIAL_FLOOR_COORDS.trap2.col];
  const orangeAnchor =
    g[TUTORIAL_FLOOR_COORDS.orangeAnchor.row]?.[TUTORIAL_FLOOR_COORDS.orangeAnchor.col];
  const loot = g[TUTORIAL_FLOOR_COORDS.loot.row]?.[TUTORIAL_FLOOR_COORDS.loot.col];
  const golem = g[TUTORIAL_FLOOR_COORDS.golem.row]?.[TUTORIAL_FLOOR_COORDS.golem.col];
  const purpleAnchor =
    g[TUTORIAL_FLOOR_COORDS.purpleAnchor.row]?.[TUTORIAL_FLOOR_COORDS.purpleAnchor.col];
  const slime = g[TUTORIAL_FLOOR_COORDS.slime.row]?.[TUTORIAL_FLOOR_COORDS.slime.col];

  const trap1Active = Boolean(trap1 && isTileActiveTrap(trap1));
  const trap2Active = Boolean(trap2 && isTileActiveTrap(trap2));
  const trap2Inspected = Boolean(
    trap2 && (trap2.radarScanned || trap2.visibility === 'revealed'),
  );
  const lootCollected = Boolean(loot && loot.collected);
  const lootRevealed = Boolean(loot && loot.visibility === 'revealed');
  const golemReveal = golem?.monster?.revealLevel ?? 'hidden';
  const slimeAlive = Boolean(slime && isTileLivingMonster(slime));
  const totalSteps = 11;

  if (trap1Active) {
    return {
      stepId: 'zone1_disarm',
      stepIndex: 1,
      totalSteps,
      highlightCoords: [{ ...TUTORIAL_FLOOR_COORDS.trap1 }],
      highlightAction: 'disable_device',
    };
  }

  if (orangeAnchor && orangeAnchor.visibility === 'hidden' && trap2Active) {
    return {
      stepId: 'zone2_reach_orange',
      stepIndex: 2,
      totalSteps,
      highlightCoords: [{ row: 3, col: 5 }, { ...TUTORIAL_FLOOR_COORDS.orangeAnchor }],
    };
  }

  if (trap2Active && !trap2Inspected && !lootRevealed) {
    return {
      stepId: 'zone2_cast_rune',
      stepIndex: 3,
      totalSteps,
      highlightCoords: [
        { ...TUTORIAL_FLOOR_COORDS.trap2 },
        { ...TUTORIAL_FLOOR_COORDS.loot },
      ],
      highlightAction: 'rune_seal',
    };
  }

  if (trap2Active) {
    return {
      stepId: 'zone2_disarm_trap2',
      stepIndex: 4,
      totalSteps,
      highlightCoords: [{ ...TUTORIAL_FLOOR_COORDS.trap2 }],
      highlightAction: 'disable_device',
    };
  }

  if (!lootCollected) {
    return {
      stepId: 'zone2_collect_loot',
      stepIndex: 5,
      totalSteps,
      highlightCoords: [{ ...TUTORIAL_FLOOR_COORDS.loot }],
    };
  }

  if (purpleAnchor && purpleAnchor.visibility === 'hidden') {
    if (golemReveal === 'hidden') {
      return {
        stepId: 'golem_approach_shadow',
        stepIndex: 6,
        totalSteps,
        highlightCoords: [{ row: 3, col: 9 }],
      };
    }
    if (golemReveal === 'shadow') {
      return {
        stepId: 'golem_cast_rune',
        stepIndex: 7,
        totalSteps,
        highlightCoords: [{ ...TUTORIAL_FLOOR_COORDS.golem }],
        highlightAction: 'rune_seal',
      };
    }
    if (!golemInspected) {
      return {
        stepId: 'golem_inspect_tooltip',
        stepIndex: 8,
        totalSteps,
        highlightCoords: [{ ...TUTORIAL_FLOOR_COORDS.golem }],
      };
    }
    return {
      stepId: 'golem_bypass',
      stepIndex: 9,
      totalSteps,
      highlightCoords: [
        { ...TUTORIAL_FLOOR_COORDS.golemBypass },
        { ...TUTORIAL_FLOOR_COORDS.purpleAnchor },
      ],
    };
  }

  if (slimeAlive) {
    return {
      stepId: 'zone3_defeat_slime',
      stepIndex: 10,
      totalSteps,
      highlightCoords: [{ ...TUTORIAL_FLOOR_COORDS.slime }],
    };
  }

  return {
    stepId: 'zone3_enter_portal',
    stepIndex: 11,
    totalSteps,
    highlightCoords: [{ ...TUTORIAL_FLOOR_COORDS.exit }],
  };
}

/**
 * Prevents accidental trap detonation or fatal clash with the optional POD 5 Golem during Floor 0.
 */
export function isTutorialHazardBlockedMove(
  state: GameState,
  dRow: number,
  dCol: number,
): 'trap' | 'golem' | null {
  if (state.floor !== 0) return null;
  const rows = state.grid.length;
  const cols = state.grid[0]?.length ?? 0;
  const target: Coord = {
    row: state.hero.position.row + dRow,
    col: state.hero.position.col + dCol,
  };
  if (!isInBounds(target, rows, cols)) return null;
  const tile = state.grid[target.row][target.col];

  if (isTileActiveTrap(tile)) {
    return 'trap';
  }

  if (
    coordKey(target) === coordKey(TUTORIAL_FLOOR_COORDS.golem) &&
    isTileLivingMonster(tile) &&
    tile.monster &&
    tile.monster.power > getEffectivePower(state.hero)
  ) {
    return 'golem';
  }

  return null;
}

/**
 * Anti-softlock safeguard for Floor 0:
 * - Never allows HP death or distracting level-up popups.
 * - Auto-replenishes Lockpicks if depleted while a tutorial trap remains active.
 * - Auto-replenishes Mana if depleted before completing the Zone 2 Rune step.
 */
export function enforceTutorialFloorSafeguards(
  state: GameState,
  golemInspected = false,
): {
  state: GameState;
  replenishedLockpicks: boolean;
  replenishedMana: boolean;
} {
  if (state.floor !== 0) {
    return { state, replenishedLockpicks: false, replenishedMana: false };
  }

  let hero = state.hero;
  let changed = false;
  let replenishedLockpicks = false;
  let replenishedMana = false;
  let status = state.status;

  if (status === 'lost' || hero.isGhost || hero.hp < 2) {
    hero = { ...hero, hp: hero.maxHp, isGhost: false };
    status = 'playing';
    changed = true;
  }

  // Keep XP calibrated below Level 2 so no level-up modal interrupts Floor 0
  if (hero.pendingLevelUps > 0 || hero.xp >= hero.xpToNextLevel) {
    hero = {
      ...hero,
      xp: Math.min(hero.xp, hero.xpToNextLevel - 1),
      pendingLevelUps: 0,
      pendingLevelUpLevels: [],
    };
    changed = true;
  }

  const trap1 = state.grid[TUTORIAL_FLOOR_COORDS.trap1.row]?.[TUTORIAL_FLOOR_COORDS.trap1.col];
  const trap2 = state.grid[TUTORIAL_FLOOR_COORDS.trap2.row]?.[TUTORIAL_FLOOR_COORDS.trap2.col];
  const hasActiveTrap = Boolean(
    (trap1 && isTileActiveTrap(trap1)) || (trap2 && isTileActiveTrap(trap2)),
  );
  if (hasActiveTrap && hero.lockpicks < 1) {
    hero = { ...hero, lockpicks: 2 };
    replenishedLockpicks = true;
    changed = true;
  }

  const step = getTutorialFloorStep({ ...state, hero, status }, golemInspected);
  if ((step.stepId === 'zone2_cast_rune' || step.stepId === 'golem_cast_rune') && hero.mana < 1) {
    hero = { ...hero, mana: 2 };
    replenishedMana = true;
    changed = true;
  }

  if (!changed) {
    return { state, replenishedLockpicks: false, replenishedMana: false };
  }

  return {
    state: {
      ...state,
      hero,
      party: [hero],
      status,
    },
    replenishedLockpicks,
    replenishedMana,
  };
}
