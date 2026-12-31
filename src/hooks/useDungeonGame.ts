import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '../i18n/I18nProvider';
import { getOrInitHeroName, saveHeroName } from '../utils/playerNameStorage';
import { setTutorialFloorDismissed } from '../utils/tutorialStorage';
import { reconcileGameStateSharing } from '../utils/gridStructuralSharing';
import {
  APP_VERSION,
  COMBAT_BALANCE,
  DEFAULT_EXPEDITION_LENGTH,
  INITIAL_PLAYER_STATS,
  MONSTER_CATALOG,
  MOVEMENT_BALANCE,
  activateJobAbility,
  audioSystem,
  buyShopOffer,
  canRogueAlchemyPoison,
  castRuneSeal,
  chooseCampfireSupply,
  chooseLevelUpUpgrade,
  chooseStartingSupply,
  computeRadarSignals,
  confirmExitPortal,
  continueEndlessMode,
  coordDeltaToMirrorDir,
  createFloor,
  createMonsterInstance,
  createSeededRNG,
  createTutorialFloor,
  TUTORIAL_FLOOR_COORDS,
  disableDevice,
  drinkMagicWell,
  dropInventorySlot,
  enforceTutorialFloorSafeguards,
  finishShopAndDescend,
  getClericHealTargets,
  getCrushingBlowTargets,
  getDisarmableTileIds,
  getDispelTargets,
  getHero3x3TileIds,
  getJobAbility,
  getJobDefinition,
  getRuneSealTargets,
  getTutorialFloorStep,
  getVenomVialTargets,
  getWarriorStunTargets,
  grantXp,
  isInBounds,
  isTileActiveTrap,
  isTileLivingMonster,
  isTutorialHazardBlockedMove,
  moveHeroByDelta,
  recalculateRoomAffixAuras,
  rollShopOffers,
  sellInventoryItemInShop,
  turnHeroFacing,
  useInventorySlot,
} from '../engine';
import type {
  AbilityId,
  BiomeId,
  BiomeTier,
  CampfireSupplyId,
  Coord,
  ExpeditionLength,
  GameState,
  HeroFacing,
  JobId,
  LevelUpChoice,
  MonsterVisualId,
  TutorialStepSnapshot,
} from '../engine';
import type { RunTelemetryPayload } from '../engine/netProtocol';
import { sendRunTelemetry } from '../net/runTelemetry';
import type { ArmedActionId } from '../components/ActionDock';
import { getGameplayEventSoundCues } from '../utils/gameplayAudio';
import type {
  FloorEventBannerData,
  FloorEventBannerTone,
  OffscreenEdgeHint,
} from '../components/FloorEventBanner';
import type { ActiveCombatSequence, PowerCastPulse } from '../components/HeroAvatar';

export type AppScreen = 'menu' | 'setup' | 'playing';
export type FeedbackTone = 'success' | 'danger' | 'warning' | 'info' | 'gold' | 'cyan';

export interface FloatingFeedback {
  id: number;
  coord: Coord;
  text: string;
  tone: FeedbackTone;
}

export interface AreaPulseFx {
  id: number;
  center: Coord;
  radius: number;
  color: string;
}

export interface DisarmFx {
  id: number;
  from: Coord;
  to: Coord;
  success: boolean;
}

export interface WalkDustFx {
  id: number;
  at: Coord;
}

export interface StunExpelFx {
  id: number;
  at: Coord;
  visualId: MonsterVisualId;
}

const JOB_COLOR_HEX: Record<JobId, string> = {
  WARRIOR: '#ff4d79',
  ROGUE: '#2ceaa3',
  MAGE: '#c084fc',
  CLERIC: '#fde047',
};

const EMPTY_TILE_SET = new Set<string>();

interface SpDirCommand {
  dRow: number;
  dCol: number;
  facing: HeroFacing;
}

function spKeyToDir(lowerKey: string): SpDirCommand | null {
  if (lowerKey === 'arrowup' || lowerKey === 'w') return { dRow: -1, dCol: 0, facing: 'UP' };
  if (lowerKey === 'arrowdown' || lowerKey === 's') return { dRow: 1, dCol: 0, facing: 'DOWN' };
  if (lowerKey === 'arrowleft' || lowerKey === 'a') return { dRow: 0, dCol: -1, facing: 'LEFT' };
  if (lowerKey === 'arrowright' || lowerKey === 'd') return { dRow: 0, dCol: 1, facing: 'RIGHT' };
  return null;
}

/**
 * Hito 7.2 Tactical Anti-Suicide Brake:
 * Continuous held-key auto-advance may ONLY enter tiles that are ALREADY revealed and safe
 * (never hidden tiles, monsters, traps, or EXIT). Intentional keydown is required for those.
 */
function isSpTileSafeForAutoAdvance(state: GameState, dir: SpDirCommand): boolean {
  const target: Coord = {
    row: state.hero.position.row + dir.dRow,
    col: state.hero.position.col + dir.dCol,
  };
  const rows = state.grid.length;
  const cols = state.grid[0]?.length ?? 0;
  if (!isInBounds(target, rows, cols)) return false;

  const tile = state.grid[target.row][target.col];
  if (
    tile.category === 'VOID' ||
    (tile.category === 'EXIT' && !tile.portalHidden) ||
    (tile.category === 'MAGIC_WELL' && tile.magicWell && !tile.magicWell.used) ||
    tile.category === 'SPECIAL'
  ) {
    return false;
  }
  if (tile.visibility !== 'revealed') return false;
  if (isTileLivingMonster(tile) || isTileActiveTrap(tile)) return false;
  if (tile.category === 'DANGER' && tile.dangerSubtype === 'TRAP' && !tile.disarmed && !tile.destroyed) {
    return false;
  }
  return true;
}

export interface UseDungeonGameResult {
  state: GameState;
  visualHeroPosition: Coord;
  screen: AppScreen;
  isTutorialOpen: boolean;
  isLogDrawerOpen: boolean;
  isLevelUpModalOpen: boolean;
  isDeathMinimized: boolean;
  isCombatAnimating: boolean;
  lastHeroName: string;
  lastJob: JobId;
  lastExpeditionLength: ExpeditionLength;
  armedAction: ArmedActionId | null;
  hero3x3TileIds: Set<string>;
  disarmableTileIds: Set<string>;
  crushingTargetIds: Set<string>;
  stunTargetIds: Set<string>;
  teleportTargetIds: Set<string>;
  dispelTargetIds: Set<string>;
  venomTargetIds: Set<string>;
  runeTargetIds: Set<string>;
  clericHealTargetIds: Set<string>;
  walkPulse: number;
  walkDustFx: WalkDustFx | null;
  damagePulse: number;
  clashShakePulse: number;
  shieldBreakPulse: number;
  powerCastPulse: PowerCastPulse | null;
  phoenixPulse: { id: number; at: Coord } | null;
  combatSequence: ActiveCombatSequence | null;
  stunExpelFx: StunExpelFx | null;
  disarmFx: DisarmFx | null;
  areaPulse: AreaPulseFx | null;
  lockpickPulse: number;
  manaPulse: number;
  sealedBlockedTileId: string | null;
  feedbacks: FloatingFeedback[];
  floorBanner: FloorEventBannerData | null;
  dismissFloorBanner: (id?: number) => void;
  edgeHint: OffscreenEdgeHint | null;
  isExitConfirmOpen: boolean;
  isPortalSealedModalOpen: boolean;
  magicWellPrompt: { coord: Coord; hp: number; mana: number } | null;
  isTutorialFloor: boolean;
  tutorialStep: TutorialStepSnapshot | null;
  isTutorialCompleteOpen: boolean;
  openSetupFromMenu: () => void;
  startTutorialFloor: () => void;
  skipTutorialFloor: (destination: 'setup' | 'menu') => void;
  handleInspectMonster: (coord: Coord) => void;
  returnToMenu: () => void;
  openTutorial: () => void;
  closeTutorial: () => void;
  toggleLogDrawer: () => void;
  closeLogDrawer: () => void;
  openLevelUpModal: () => void;
  closeLevelUpModal: () => void;
  minimizeDeathOverlay: () => void;
  restoreDeathOverlay: () => void;
  startExpedition: (heroName: string, job: JobId, expeditionLength?: ExpeditionLength) => void;
  handleContinueEndless: () => void;
  openNewRunModal: () => void;
  handleTileLeftClick: (coord: Coord) => void;
  handleTileRightClick: (coord: Coord) => void;
  handleDirectDisarmTile: (coord: Coord) => void;
  handleRemoveSealTile: (coord: Coord) => void;
  handleToggleRuneSeal: () => void;
  handleToggleDisarmMode: () => void;
  handleCancelArmedAction: () => void;
  handleTriggerAbility: (abilityId: AbilityId) => void;
  handleVirtualDirDown: (facing: HeroFacing) => void;
  handleVirtualDirUp: (facing: HeroFacing) => void;
  handleVirtualDirCancel: () => void;
  handleUseInventorySlot: (slotIndex: number) => void;
  handlePoisonInventorySlot: (slotIndex: number) => void;
  handleDropInventorySlot: (slotIndex: number) => void;
  handleChooseLevelUp: (choice: LevelUpChoice) => void;
  handleChooseStartingSupply: (supplyId: CampfireSupplyId) => void;
  handleChooseCampfire: (supplyId: CampfireSupplyId) => void;
  handleBuyShopOffer: (offerId: string) => void;
  handleSellShopSlot: (slotIndex: number) => void;
  handleFinishShop: () => void;
  kingsGemSlot: number | null;
  confirmKingsGemStat: (stat: LevelUpChoice) => void;
  cancelKingsGemModal: () => void;
  handleConfirmExit: () => void;
  handleCancelExit: () => void;
  handleClosePortalSealed: () => void;
  handleDrinkMagicWell: () => void;
  handleLeaveMagicWell: () => void;
  devSandbox?: {
    applyPreset: (mode: 'shop' | 'shop-ghost' | 'levelup' | 'affixes' | 'miniboss' | 'boss', bossOverride?: string) => void;
  loadBiomePreset: (biomeId: BiomeId, tier: BiomeTier) => void;
    openShop: () => void;
    addGold: (amount: number) => void;
    grantLevelUp: () => void;
    nextFloor: () => void;
    giveKingAndGear: () => void;
    toggleGhostMode: () => void;
  };
}

export function useDungeonGame(isTouchMode = false): UseDungeonGameResult {
  const { t, lang } = useI18n();
  const tRef = useRef(t);
  tRef.current = t;
  const localeRef = useRef(lang);
  localeRef.current = lang;
  const isTouchModeRef = useRef(isTouchMode);
  isTouchModeRef.current = isTouchMode;
  const [screen, setScreen] = useState<AppScreen>('menu');
  const [isTutorialOpen, setIsTutorialOpen] = useState<boolean>(false);
  const [isLogDrawerOpen, setIsLogDrawerOpen] = useState<boolean>(false);
  const [isLevelUpModalOpen, setIsLevelUpModalOpen] = useState<boolean>(false);
  const [isExitConfirmOpen, setIsExitConfirmOpen] = useState<boolean>(false);
  const [isPortalSealedModalOpen, setIsPortalSealedModalOpen] = useState<boolean>(false);
  const [magicWellPrompt, setMagicWellPrompt] = useState<{
    coord: Coord;
    hp: number;
    mana: number;
  } | null>(null);
  const [isDeathMinimized, setIsDeathMinimized] = useState<boolean>(false);
  const [isTutorialCompleteOpen, setIsTutorialCompleteOpen] = useState<boolean>(false);
  const [tutorialGolemInspected, setTutorialGolemInspected] = useState<boolean>(false);
  const tutorialGolemInspectedRef = useRef(tutorialGolemInspected);
  tutorialGolemInspectedRef.current = tutorialGolemInspected;
  const [ghostSpectatePos, setGhostSpectatePos] = useState<Coord | null>(null);
  const [lastHeroName, setLastHeroName] = useState<string>(() => getOrInitHeroName());
  const [lastJob, setLastJob] = useState<JobId>(INITIAL_PLAYER_STATS.defaultJob);
  const [lastExpeditionLength, setLastExpeditionLength] = useState<ExpeditionLength>(
    DEFAULT_EXPEDITION_LENGTH,
  );
  const [armedAction, setArmedAction] = useState<ArmedActionId | null>(null);
  const armedVenomSlotRef = useRef<number | null>(null);
  const armedConsumableSlotRef = useRef<number | null>(null);
  const [kingsGemSlot, setKingsGemSlot] = useState<number | null>(null);
  const [state, setRawState] = useState<GameState>(() =>
    createFloor({
      floor: 1,
      heroName: getOrInitHeroName(),
      job: INITIAL_PLAYER_STATS.defaultJob,
    }),
  );

  // Structural-sharing wrapper: preserves grid/row/tile/room/boss object identity
  // when moving over revealed floor tiles in Single Player (0 tile & boss re-renders!).
  const setState = useCallback(
    (updater: GameState | ((prev: GameState) => GameState)) => {
      setRawState((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        return reconcileGameStateSharing(prev, next);
      });
    },
    [],
  );

  // Animation & FX pulses
  const [walkPulse, setWalkPulse] = useState<number>(0);
  const [walkDustFx, setWalkDustFx] = useState<WalkDustFx | null>(null);
  const [damagePulse, setDamagePulse] = useState<number>(0);
  const [clashShakePulse, setClashShakePulse] = useState<number>(0);
  const [shieldBreakPulse, setShieldBreakPulse] = useState<number>(0);
  const [lockpickPulse, setLockpickPulse] = useState<number>(0);
  const [manaPulse, setManaPulse] = useState<number>(0);
  const [powerCastPulse, setPowerCastPulse] = useState<PowerCastPulse | null>(null);
  const [phoenixPulse, setPhoenixPulse] = useState<{ id: number; at: Coord } | null>(null);
  const [combatSequence, setCombatSequence] = useState<ActiveCombatSequence | null>(null);
  const [stunExpelFx, setStunExpelFx] = useState<StunExpelFx | null>(null);
  const [disarmFx, setDisarmFx] = useState<DisarmFx | null>(null);
  const [areaPulse, setAreaPulse] = useState<AreaPulseFx | null>(null);
  const [sealedBlockedTileId, setSealedBlockedTileId] = useState<string | null>(null);
  const [feedbacks, setFeedbacks] = useState<FloatingFeedback[]>([]);
  const [floorBanner, setFloorBanner] = useState<FloorEventBannerData | null>(null);
  const [edgeHint, setEdgeHint] = useState<OffscreenEdgeHint | null>(null);

  const feedbackIdRef = useRef(0);
  const notifTimerRef = useRef<number | null>(null);
  const currentBannerRef = useRef<FloorEventBannerData | null>(null);
  const pendingBannerRef = useRef<FloorEventBannerData | null>(null);
  const lastNotifRef = useRef<{ key: string; at: number }>({ key: '', at: 0 });
  const lastMoveTimeRef = useRef(0);
  const combatTimersRef = useRef<number[]>([]);
  // Hito 7.2: Tactical DAS (260ms) + Auto-Repeat (155ms) + 70ms Input Buffer for Single Player
  const spStateRef = useRef<GameState>(state);
  spStateRef.current = state;
  const runStartedAtRef = useRef<number | null>(null);
  const runReportedRef = useRef(false);
  const devSandboxActiveRef = useRef(false);
  const spPressedDirsRef = useRef<SpDirCommand[]>([]);
  const spBufferedDirRef = useRef<SpDirCommand | null>(null);
  const spBufferTimerRef = useRef<number | null>(null);
  const spDasTimerRef = useRef<number | null>(null);
  const spAutoRepeatTimerRef = useRef<number | null>(null);

  const reportSpRun = useCallback((requestedOutcome: RunTelemetryPayload['outcome']) => {
    const startedAt = runStartedAtRef.current;
    if (startedAt === null || runReportedRef.current) return;
    if (spStateRef.current.floor === 0) return;
    if (devSandboxActiveRef.current) return;

    runReportedRef.current = true;
    const snapshot = spStateRef.current;
    const outcome =
      snapshot.status === 'expedition_victory'
        ? 'VICTORY'
        : snapshot.status === 'lost'
          ? 'DEFEAT'
          : requestedOutcome;
    const nick = snapshot.hero.name;

    sendRunTelemetry({
      appVersion: APP_VERSION,
      mode: 'SP',
      expedition_length: snapshot.expeditionLength,
      player_count: 1,
      classes: [snapshot.hero.job],
      players: [{ nick, job: snapshot.hero.job }],
      floor_reached: snapshot.floor,
      level_reached: snapshot.hero.level,
      outcome,
      death_cause: outcome === 'DEFEAT' ? snapshot.runStats.deathCause : null,
      duration_sec: Math.max(0, Math.floor((Date.now() - startedAt) / 1000)),
      device: isTouchModeRef.current ? 'mobile' : 'desktop',
    });
  }, []);

  useEffect(() => {
    const onPageHide = () => {
      const current = spStateRef.current;
      const hasActed = current.turn > 0 || current.status !== 'starting_supply';
      if (hasActed) reportSpRun('ABANDONED');
    };

    window.addEventListener('pagehide', onPageHide);
    return () => window.removeEventListener('pagehide', onPageHide);
  }, [reportSpRun]);

  useEffect(() => {
    if (state.status === 'expedition_victory') {
      reportSpRun('VICTORY');
    } else if (state.status === 'lost') {
      reportSpRun('DEFEAT');
    }
  }, [reportSpRun, state.status]);

  const stopSpAutoAdvanceTimers = useCallback(() => {
    if (spDasTimerRef.current !== null) {
      window.clearTimeout(spDasTimerRef.current);
      spDasTimerRef.current = null;
    }
    if (spAutoRepeatTimerRef.current !== null) {
      window.clearTimeout(spAutoRepeatTimerRef.current);
      spAutoRepeatTimerRef.current = null;
    }
  }, []);

  const clearSpBuffer = useCallback(() => {
    spBufferedDirRef.current = null;
    if (spBufferTimerRef.current !== null) {
      window.clearTimeout(spBufferTimerRef.current);
      spBufferTimerRef.current = null;
    }
  }, []);

  const clearSpInputQueue = useCallback(() => {
    spPressedDirsRef.current = [];
    clearSpBuffer();
    stopSpAutoAdvanceTimers();
  }, [clearSpBuffer, stopSpAutoAdvanceTimers]);

  const isCombatAnimating = combatSequence !== null;
  const isTutorialFloor = state.floor === 0;
  const tutorialStep = useMemo<TutorialStepSnapshot | null>(
    () => (isTutorialFloor ? getTutorialFloorStep(state, tutorialGolemInspected) : null),
    [isTutorialFloor, state, tutorialGolemInspected],
  );

  const isGameInputPaused =
    screen !== 'playing' ||
    isTutorialOpen ||
    isTutorialCompleteOpen ||
    isCombatAnimating ||
    isExitConfirmOpen ||
    isPortalSealedModalOpen ||
    magicWellPrompt !== null;

  const visualHeroPosition: Coord =
    state.status === 'lost' && isDeathMinimized && ghostSpectatePos
      ? ghostSpectatePos
      : state.hero.position;

  useEffect(() => {
    audioSystem.playMusic('bgm_exploration');
  }, []);

  const clearCombatTimers = useCallback(() => {
    for (const tid of combatTimersRef.current) {
      window.clearTimeout(tid);
    }
    combatTimersRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      clearCombatTimers();
      clearSpInputQueue();
      if (notifTimerRef.current !== null) {
        window.clearTimeout(notifTimerRef.current);
        notifTimerRef.current = null;
      }
    };
  }, [clearCombatTimers, clearSpInputQueue]);

  const scheduleBannerClear = useCallback((item: FloorEventBannerData) => {
    if (notifTimerRef.current !== null) {
      window.clearTimeout(notifTimerRef.current);
      notifTimerRef.current = null;
    }
    const duration = item.priority === 'high' ? 3000 : 2500;
    notifTimerRef.current = window.setTimeout(() => {
      notifTimerRef.current = null;
      const pending = pendingBannerRef.current;
      pendingBannerRef.current = null;
      if (pending) {
        currentBannerRef.current = pending;
        setFloorBanner(pending);
        scheduleBannerClear(pending);
      } else {
        currentBannerRef.current = null;
        setFloorBanner(null);
      }
    }, duration);
  }, []);

  const clearAllNotifications = useCallback(() => {
    if (notifTimerRef.current !== null) {
      window.clearTimeout(notifTimerRef.current);
      notifTimerRef.current = null;
    }
    pendingBannerRef.current = null;
    currentBannerRef.current = null;
    lastNotifRef.current = { key: '', at: 0 };
    setFloorBanner(null);
  }, []);

  const dismissFloorBanner = useCallback(
    (id?: number) => {
      const current = currentBannerRef.current;
      if (id !== undefined && current && current.id !== id) return;
      if (notifTimerRef.current !== null) {
        window.clearTimeout(notifTimerRef.current);
        notifTimerRef.current = null;
      }
      const pending = pendingBannerRef.current;
      pendingBannerRef.current = null;
      if (pending) {
        currentBannerRef.current = pending;
        setFloorBanner(pending);
        scheduleBannerClear(pending);
      } else {
        currentBannerRef.current = null;
        setFloorBanner(null);
      }
    },
    [scheduleBannerClear],
  );

  const enqueueBanner = useCallback(
    (
      title: string,
      subtitle: string | undefined,
      tone: FloorEventBannerTone,
      priority: 'high' | 'normal',
    ) => {
      const cleanTitle = title.trim();
      const cleanSub = subtitle?.trim() || undefined;
      if (!cleanTitle) return;
      const key = `${cleanTitle}|${cleanSub ?? ''}`;
      const now = Date.now();
      if (lastNotifRef.current.key === key && now - lastNotifRef.current.at < 1200) {
        return;
      }
      lastNotifRef.current = { key, at: now };

      const id = ++feedbackIdRef.current;
      const nextItem: FloorEventBannerData = {
        id,
        title: cleanTitle,
        subtitle: cleanSub,
        tone,
        priority,
      };
      const current = currentBannerRef.current;
      if (priority === 'normal' && current?.priority === 'high') {
        pendingBannerRef.current = nextItem;
        return;
      }
      if (priority === 'high') {
        pendingBannerRef.current = null;
      }
      currentBannerRef.current = nextItem;
      setFloorBanner(nextItem);
      scheduleBannerClear(nextItem);
    },
    [scheduleBannerClear],
  );

  const pushFeedback = useCallback((coord: Coord, text: string, tone: FeedbackTone) => {
    const id = ++feedbackIdRef.current;
    setFeedbacks((prev) => [...prev.slice(-5), { id, coord, text, tone }]);
    window.setTimeout(() => {
      setFeedbacks((prev) => prev.filter((item) => item.id !== id));
    }, 1200);
  }, []);

  const pushToast = useCallback(
    (_icon: string, text: string, kind: 'loot' | 'consume' | 'power' | 'curse') => {
      const toneMap: Record<'loot' | 'consume' | 'power' | 'curse', FloorEventBannerTone> = {
        loot: 'loot',
        consume: 'info',
        power: 'power',
        curse: 'curse',
      };
      enqueueBanner(text, undefined, toneMap[kind], 'normal');
    },
    [enqueueBanner],
  );

  const showFloorBanner = useCallback(
    (_icon: string, title: string, subtitle: string, tone: FloorEventBannerTone) => {
      enqueueBanner(title, subtitle, tone, 'high');
    },
    [enqueueBanner],
  );

  const showEdgeHint = useCallback((target: Coord, label: string, tone: 'secret' | 'portal') => {
    const id = ++feedbackIdRef.current;
    setEdgeHint({ id, target, label, tone });
    window.setTimeout(() => {
      setEdgeHint((curr) => (curr?.id === id ? null : curr));
    }, 5500);
  }, []);

  const triggerWalkDust = useCallback((at: Coord) => {
    const id = ++feedbackIdRef.current;
    setWalkPulse((p) => p + 1);
    setWalkDustFx({ id, at });
    window.setTimeout(() => {
      setWalkDustFx((curr) => (curr?.id === id ? null : curr));
    }, 420);
  }, []);

  const triggerAreaPulse = useCallback((center: Coord, radius: number, color: string) => {
    const pulseId = ++feedbackIdRef.current;
    setAreaPulse({ id: pulseId, center, radius, color });
    window.setTimeout(() => {
      setAreaPulse((curr) => (curr?.id === pulseId ? null : curr));
    }, 820);
  }, []);

  const triggerPowerWave = useCallback((job: JobId) => {
    const id = ++feedbackIdRef.current;
    setPowerCastPulse({ id, job });
    window.setTimeout(() => {
      setPowerCastPulse((curr) => (curr?.id === id ? null : curr));
    }, 640);
  }, []);

  const triggerDisarmFx = useCallback((from: Coord, to: Coord, success: boolean) => {
    const id = ++feedbackIdRef.current;
    setDisarmFx({ id, from, to, success });
    window.setTimeout(() => {
      setDisarmFx((curr) => (curr?.id === id ? null : curr));
    }, 620);
  }, []);

  const triggerStunExpelFx = useCallback((at: Coord, visualId: MonsterVisualId) => {
    const id = ++feedbackIdRef.current;
    setStunExpelFx({ id, at, visualId });
    window.setTimeout(() => {
      setStunExpelFx((curr) => (curr?.id === id ? null : curr));
    }, 760);
  }, []);

  /**
   * Choreographs the 2-phase combat sequence (all inputs locked for `COMBAT_ANIMATION_MS`):
   * - Phase 1 (`attack`, 0–42%): Hero stays in original tile and strikes toward monster tile.
   * - Phase 2 (`resolve`, 42–100%):
   *    - Victory: monster shatters & disappears, tile becomes free, hero REMAINS on original tile.
   *    - Bounce: hero takes damage / shield-break flash in original tile.
   */
  const startCombatSequence = useCallback(
    (
      seq: Omit<ActiveCombatSequence, 'id' | 'durationMs' | 'phase'>,
      onResolvePhase?: () => void,
    ) => {
      clearCombatTimers();
      const id = ++feedbackIdRef.current;
      const durationMs = Math.max(1000, Math.min(3000, COMBAT_BALANCE.COMBAT_ANIMATION_MS));
      const phase2At = Math.round(durationMs * 0.42);

      setCombatSequence({ ...seq, id, durationMs, phase: 'attack' });

      // Impact shake hits right as the strike connects
      const tImpact = window.setTimeout(() => {
        setClashShakePulse((p) => p + 1);
      }, Math.round(durationMs * 0.16));

      // Phase 2: resolution (monster shatter on win, or hero damage flash on bounce)
      const tResolve = window.setTimeout(() => {
        setCombatSequence((curr) => (curr?.id === id ? { ...curr, phase: 'resolve' } : curr));
        onResolvePhase?.();
      }, phase2At);

      // End sequence & unlock inputs
      const tEnd = window.setTimeout(() => {
        setCombatSequence((curr) => (curr?.id === id ? null : curr));
        combatTimersRef.current = [];
      }, durationMs);

      combatTimersRef.current.push(tImpact, tResolve, tEnd);
    },
    [clearCombatTimers],
  );

  const processEvents = useCallback(
    (next: GameState) => {
      const heroJob = next.hero.job;
      const heroPos = next.hero.position;

      // Hito 7.2: Automatically clear inputBuffer & brake continuous movement on tactical events
      const shouldHaltAutoMovement = next.events.some(
        (ev) =>
          (ev.type === 'hero_moved' && ev.revealedCoords.length > 0) ||
          ev.type === 'trap_triggered' ||
          ev.type === 'combat_victory' ||
          ev.type === 'combat_bounce' ||
          ev.type === 'level_up_ready' ||
          ev.type === 'floor_completed' ||
          ev.type === 'hero_arrived_exit' ||
          ev.type === 'move_blocked' ||
          ev.type === 'game_lost',
      );
      if (shouldHaltAutoMovement) {
        clearSpBuffer();
        stopSpAutoAdvanceTimers();
      }

      for (const event of next.events) {
        for (const cue of getGameplayEventSoundCues(event, next)) {
          audioSystem.playSfx(cue.soundId, cue.delayMs);
        }

        switch (event.type) {
          case 'hero_moved':
            triggerWalkDust(event.from);
            break;

          case 'hero_arrived_exit':
            clearSpInputQueue();
            setArmedAction(null);
            setIsExitConfirmOpen(true);
            break;

          case 'portal_sealed_blocked':
            clearSpInputQueue();
            setArmedAction(null);
            setIsPortalSealedModalOpen(true);
            break;

          case 'magic_well_arrived':
            clearSpInputQueue();
            setArmedAction(null);
            setMagicWellPrompt({ coord: event.at, hp: event.hp, mana: event.mana });
            break;

          case 'magic_well_drunk': {
            setManaPulse((p) => p + 1);
            const tr = tRef.current.inGame.toasts;
            const recParts: string[] = [];
            if (event.hpRestored > 0) recParts.push(`+${event.hpRestored} HP`);
            if (event.manaRestored > 0) recParts.push(`+${event.manaRestored} MP`);
            if (event.curseCleansed) recParts.push(tr.curseCleansed);
            if (event.blindCleansed) recParts.push(tr.blindCleansed);
            const detail = recParts.length > 0 ? recParts.join(' · ') : '+0';
            pushFeedback(event.at, `⛲ ${detail}`, 'gold');
            break;
          }

          case 'portal_seal_broken': {
            const tr = tRef.current.inGame.toasts;
            pushFeedback(
              event.at,
              event.portalUnlocked
                ? tr.bannerPortalUnlockedTitle
                : `🔓 ${event.sealsBroken}/${event.sealsTotal}`,
              'cyan',
            );
            showFloorBanner(
              event.portalUnlocked ? '🔓' : '🛡️',
              event.portalUnlocked
                ? tr.bannerPortalUnlockedTitle
                : tr.bannerSealBrokenTitle(event.sealsBroken, event.sealsTotal),
              event.source === 'guardian'
                ? tr.bannerSealGuardianSub(next.hero.name, event.sourceName)
                : tr.bannerSealSwitchSub(next.hero.name, event.sourceName),
              event.portalUnlocked ? 'portal' : 'seal',
            );
            break;
          }

          case 'portal_revealed': {
            const tr = tRef.current.inGame.toasts;
            triggerAreaPulse(event.exitAt, 1, '#38e4ff');
            pushFeedback(event.at, `🌀 ${event.obeliskName}`, 'cyan');
            showFloorBanner(
              '🌀',
              tr.bannerPortalRevealedTitle,
              tr.bannerPortalRevealedSub(next.hero.name, event.obeliskName),
              'portal',
            );
            showEdgeHint(event.exitAt, tr.edgePortalRevealed, 'portal');
            break;
          }

          case 'secret_passage_opened': {
            const tr = tRef.current.inGame.toasts;
            triggerAreaPulse(event.doorAt, 1, '#38e4ff');
            pushFeedback(event.doorAt, `🔓 ${tr.bannerSecretPassageTitle}`, 'cyan');
            showFloorBanner(
              '🔓',
              event.isFullRoom ? tr.bannerSecretRoomTitle : tr.bannerSecretPassageTitle,
              tr.bannerSecretSub(next.hero.name),
              'secret',
            );
            showEdgeHint(
              event.doorAt,
              event.isFullRoom ? tr.edgeSecretRoom : tr.edgeSecretPassage,
              'secret',
            );
            break;
          }

          case 'trap_triggered': {
            setDamagePulse((p) => p + 1);
            setClashShakePulse((p) => p + 1);
            if (event.shieldAbsorbed > 0) {
              setShieldBreakPulse((p) => p + 1);
            }
            if (event.manaDrained && event.manaDrained > 0) {
              setManaPulse((p) => p + 1);
            }
            const baseMsg =
              event.shieldAbsorbed > 0 && event.hpLost === 0
                ? `-${event.shieldAbsorbed} 🛡`
                : `-${event.hpLost} HP`;
            const drainSuffix =
              event.manaDrained && event.manaDrained > 0 ? ` · -${event.manaDrained} MP` : '';
            pushFeedback(
              event.at,
              `${baseMsg}${drainSuffix}`,
              event.hpLost === 0 ? 'cyan' : 'danger',
            );
            const tr = tRef.current.inGame.toasts;
            const statusNotes: string[] = [];
            if (event.cursedApplied) statusNotes.push(tr.curseApplied);
            if (event.blindedApplied) statusNotes.push(tr.blindApplied);
            if (statusNotes.length > 0) {
              pushToast('☠', statusNotes.join(' · '), 'curse');
            } else {
              const trapShieldCount =
                (event.shieldBlockedCurse ? 1 : 0) +
                (event.shieldBlockedDrain ? 1 : 0) +
                (event.shieldBlockedBlind ? 1 : 0);
              if (trapShieldCount >= 2) {
                pushToast('🛡', tr.shieldBlockedBoth, 'power');
              } else if (event.shieldBlockedCurse) {
                pushToast('🛡', tr.shieldBlockedCurse, 'power');
              } else if (event.shieldBlockedBlind) {
                pushToast('🛡', tr.shieldBlockedBlind, 'power');
              } else if (event.shieldBlockedDrain) {
                pushToast('🛡', tr.shieldBlockedDrain, 'power');
              }
            }
            break;
          }

          case 'trap_disarmed':
            triggerDisarmFx(heroPos, event.at, true);
            if (!event.viaShadowHands) setLockpickPulse((p) => p + 1);
            pushFeedback(event.at, `+${event.xpGained} XP`, 'gold');
            break;

          case 'disarm_hit_monster':
            if (event.viaShadowHands) {
              triggerDisarmFx(heroPos, event.at, true);
              const msg = tRef.current.inGame.toasts.shadowHandsMonster;
              pushFeedback(event.at, `✦ ${event.monsterName} (${event.power})`, 'cyan');
              pushToast('👁', msg, 'power');
            } else {
              triggerDisarmFx(heroPos, event.at, false);
              setLockpickPulse((p) => p + 1);
              pushFeedback(
                event.at,
                `✕ ${event.monsterName} (${event.power})`,
                'warning',
              );
            }
            break;

          case 'lockpick_broken':
            if (event.viaShadowHands) {
              triggerDisarmFx(heroPos, event.at, true);
              const msg = tRef.current.inGame.toasts.shadowHandsNoTrap;
              pushFeedback(event.at, msg, 'info');
              pushToast('✦', msg, 'power');
            } else {
              triggerDisarmFx(heroPos, event.at, false);
              setLockpickPulse((p) => p + 1);
              pushFeedback(event.at, '✕ Ganzúa rota', 'warning');
            }
            break;

          case 'disarm_blocked':
            if (event.reason === 'cannot_disarm_lava') {
              const msg = tRef.current.inGame.biomes.cannotDisarmLava;
              pushFeedback(event.at, msg, 'warning');
              pushToast('🔥', msg, 'power');
            } else if (event.reason === 'no_lockpicks') {
              setLockpickPulse((p) => p + 1);
              pushFeedback(event.at, '¡Sin ganzúas!', 'danger');
            }
            break;

          case 'monster_detected':
            if (event.level === 'full') {
              pushFeedback(event.at, `👁 ${event.monsterName} (PWR ${event.power})`, 'info');
            } else {
              pushFeedback(event.at, '👁 Monstruo Sombrío (?)', 'info');
            }
            break;

          case 'rune_seal_cast': {
            triggerPowerWave(heroJob);
            setManaPulse((p) => p + 1);
            const tr = tRef.current.inGame.toasts;
            if (event.mode === 'inspect_hidden') {
              if (event.outcome === 'trap_revealed') {
                pushFeedback(event.at, `⚠ ${tr.runeTrap}`, 'warning');
                pushToast('✦', tr.runeTrap, 'power');
              } else if (event.outcome === 'full') {
                const label = tr.mageArcaneRuneReveal(event.monsterName ?? '', event.power ?? 1);
                pushFeedback(event.at, `✦ ${label}`, 'cyan');
                pushToast('✦', label, 'power');
              } else if (event.outcome === 'shadow') {
                pushFeedback(event.at, `✦ ${tr.runeShadow}`, 'info');
                pushToast('✦', tr.runeShadow, 'power');
              } else if (event.revealedCategory === 'EXIT') {
                pushFeedback(event.at, `✦ ${tr.runePortal}`, 'cyan');
                pushToast('✦', tr.runePortal, 'power');
              } else if (event.revealedCategory === 'POWERUP') {
                pushFeedback(event.at, `✦ ${tr.runeLoot}`, 'gold');
                pushToast('✦', tr.runeLoot, 'power');
              } else {
                pushToast('✦', tr.runeSafe, 'power');
              }
            } else {
              const label = tr.runeMonster(event.monsterName ?? '', event.power ?? 1);
              pushFeedback(event.at, `✦ ${label}`, 'cyan');
              pushToast('✦', label, 'power');
            }
            break;
          }

          case 'level_up_ready':
            pushFeedback(heroPos, `★ LV ${event.newLevel}`, 'gold');
            enqueueBanner(tRef.current.inGame.toasts.levelUpReady(event.newLevel), undefined, 'loot', 'normal');
            break;

          case 'rune_seal_blocked':
            pushFeedback(event.at, 'Fuera de alcance', 'warning');
            break;

          case 'cleric_luck_triggered':
            pushFeedback(event.at, `🍀 ${tRef.current.inGame.toasts.clericLuck(event.bonusDetail)}`, 'gold');
            pushToast('🍀', tRef.current.inGame.toasts.clericLuck(event.bonusDetail), 'loot');
            break;

          case 'mana_insufficient':
            setManaPulse((p) => p + 1);
            pushFeedback(event.at, `¡Necesitas ${event.required} MP!`, 'danger');
            break;

          case 'ability_unlocked':
            pushFeedback(next.hero.position, `★ ${event.abilityName}`, 'gold');
            break;

          case 'ability_used': {
            triggerPowerWave(heroJob);
            setManaPulse((p) => p + 1);
            const jobColor = JOB_COLOR_HEX[heroJob];
            const tr = tRef.current.inGame.toasts;
            const locAbilityName = tRef.current.jobs[heroJob].abilities[event.abilityId]?.name ?? event.abilityName;

            if (event.abilityId === 'warrior_stun' && event.expelledVisualId) {
              setClashShakePulse((p) => p + 1);
              triggerStunExpelFx(event.at, event.expelledVisualId);
            } else if (event.abilityId === 'mage_dispel') {
              triggerAreaPulse(event.at, 1, '#4ade80');
            } else if (event.abilityId === 'mage_antimagic_shield') {
              triggerAreaPulse(event.at, 1.5, '#38e4ff');
            } else if (event.abilityId === 'cleric_heal' || event.abilityId === 'power_infusion') {
              triggerAreaPulse(event.at, 1, jobColor);
            }
            pushFeedback(
              event.at,
              event.abilityId === 'warrior_stun'
                ? `★ ${locAbilityName}`
                : event.abilityId === 'mage_antimagic_shield'
                  ? `🛡 ${locAbilityName}`
                  : `⚡ ${locAbilityName}`,
              event.abilityId === 'warrior_stun' ? 'gold' : 'cyan',
            );
            if (event.abilityId === 'mage_dispel') {
              const dispelText =
                event.dispelTarget === 'hero'
                  ? tr.dispelHero(event.targetHeroName ?? next.hero.name)
                  : event.dispelTarget === 'trap'
                    ? tr.dispelTrap
                    : event.roomAuraWeakened && event.dispelledTrait
                      ? tr.dispelWeakenedRoom(event.dispelledTrait)
                      : event.dispelledTrait
                        ? tr.dispelRemovedTrait(event.dispelledTrait)
                        : tr.dispelMonster(event.detail);
              pushToast('✦', dispelText, 'power');
            } else if (event.abilityId === 'mage_antimagic_shield') {
              pushToast('🛡', tr.antimagicShieldCast, 'power');
            } else {
              pushToast('⚡', tr.abilityUsed(locAbilityName, event.detail), 'power');
            }
            break;
          }

          case 'ability_blocked':
            if (event.reason === 'max_shield') {
              const msg = tRef.current.inGame.toasts.partyAlreadyShielded;
              pushFeedback(event.at, msg, 'warning');
              pushToast('🛡', msg, 'power');
            } else if (event.reason === 'boss_immune') {
              const msg = tRef.current.inGame.toasts.bossesImmuneToStun;
              pushFeedback(event.at, msg, 'warning');
              pushToast('⛔', msg, 'power');
            } else {
              pushFeedback(event.at, event.detail, 'warning');
            }
            break;

          case 'combat_victory': {
            const winManaDrained = event.manaDrained ?? 0;
            const winShieldUsed = (event.shieldAbsorbed ?? 0) > 0;
            startCombatSequence(
              {
                outcome: 'victory',
                heroFrom: event.from,
                monsterAt: event.at,
                monsterVisualId: event.visualId,
                monsterName: event.monsterName,
                shieldBroken: winShieldUsed,
              },
              () => {
                if (winShieldUsed) {
                  setShieldBreakPulse((p) => p + 1);
                }
                if (winManaDrained > 0) {
                  setManaPulse((p) => p + 1);
                }
                const drainSuffix = winManaDrained > 0 ? ` · -${winManaDrained} MP` : '';
                const shieldSuffix = winShieldUsed ? ' · -1 🛡' : '';
                pushFeedback(
                  event.from,
                  `+${event.xpGained} XP${shieldSuffix}${drainSuffix}`,
                  'gold',
                );
                const tr = tRef.current.inGame.toasts;
                const statusNotes: string[] = [];
                if (event.cursedApplied) statusNotes.push(tr.curseApplied);
                if (event.blindedApplied) statusNotes.push(tr.blindApplied);
                if (statusNotes.length > 0) {
                  pushToast('☠', statusNotes.join(' · '), 'curse');
                } else {
                  const winShieldCount =
                    (event.shieldBlockedCurse ? 1 : 0) +
                    (event.shieldBlockedDrain ? 1 : 0) +
                    (event.shieldBlockedBlind ? 1 : 0);
                  if (winShieldCount >= 2) {
                    pushToast('🛡', tr.shieldBlockedBoth, 'power');
                  } else if (event.shieldBlockedCurse) {
                    pushToast('🛡', tr.shieldBlockedCurse, 'power');
                  } else if (event.shieldBlockedBlind) {
                    pushToast('🛡', tr.shieldBlockedBlind, 'power');
                  } else if (event.shieldBlockedDrain) {
                    pushToast('🛡', tr.shieldBlockedDrain, 'power');
                  }
                }
              },
            );
            break;
          }

          case 'combat_bounce': {
            if (event.manaDrained > 0) setManaPulse((p) => p + 1);
            const wearLabel = event.armorBroken
              ? '🛡 Armadura rota'
              : event.powerLost > 0
                ? `-${event.powerLost} PWR`
                : `PWR ${event.newMonsterPower}`;
            const drainLabel = event.manaDrained > 0 ? ` · -${event.manaDrained}M` : '';

            startCombatSequence(
              {
                outcome: 'bounce',
                heroFrom: event.from,
                monsterAt: event.at,
                monsterVisualId: event.visualId,
                monsterName: event.monsterName,
                shieldBroken: event.shieldAbsorbed > 0,
              },
              () => {
                setDamagePulse((p) => p + 1);
                if (event.shieldAbsorbed > 0) {
                  setShieldBreakPulse((p) => p + 1);
                }
                const tr = tRef.current.inGame.toasts;
                if (event.blindedApplied) {
                  pushToast('👁', tr.blindApplied, 'curse');
                }
                if (event.shieldBlockedDrain && event.shieldBlockedBlind) {
                  pushToast('🛡', tr.shieldBlockedBoth, 'power');
                } else if (event.shieldBlockedBlind) {
                  pushToast('🛡', tr.shieldBlockedBlind, 'power');
                } else if (event.shieldBlockedDrain) {
                  pushToast('🛡', tr.shieldBlockedDrain, 'power');
                }
                pushFeedback(
                  event.from,
                  event.hpLost > 0 ? `-${event.hpLost} HP` : `-${event.shieldAbsorbed} 🛡`,
                  event.hpLost > 0 ? 'danger' : 'cyan',
                );
                pushFeedback(event.at, `${wearLabel}${drainLabel}`, 'warning');
              },
            );
            break;
          }

          case 'biome_altar_activated': {
            triggerAreaPulse(event.at, 1.5, '#38e4ff');
            const bt = tRef.current.inGame.biomes;
            showFloorBanner('✦', bt.altarBanner(event.altarName), bt.altarActivated(event.altarName), 'seal');
            break;
          }

          case 'ice_cracked': {
            const bt = tRef.current.inGame.biomes;
            pushFeedback(
              event.at,
              event.broken ? bt.iceBroken : bt.iceCracked(event.remainingUses),
              event.broken ? 'danger' : 'cyan',
            );
            break;
          }

          case 'lava_triggered': {
            setDamagePulse((p) => p + 1);
            if (event.shieldAbsorbed > 0) setShieldBreakPulse((p) => p + 1);
            const bt = tRef.current.inGame.biomes;
            pushFeedback(
              event.at,
              event.hpLost > 0 ? bt.lavaDamaged(event.hpLost) : `-${event.shieldAbsorbed} 🛡`,
              event.hpLost > 0 ? 'danger' : 'cyan',
            );
            break;
          }

          case 'lava_detected': {
            pushToast('🔥', tRef.current.inGame.biomes.lavaDetected, 'power');
            break;
          }

          case 'ritual_altar_destroyed': {
            triggerAreaPulse(event.at, 1, '#38e4ff');
            const tr = tRef.current.inGame.toasts;
            const detail = tr.ritualAltarDestroyed(
              event.altarName,
              event.altarsRemaining,
              event.isMinor,
            );
            showFloorBanner('⚡', tr.ritualAltarBanner(event.isMinor), detail, 'seal');
            break;
          }

          case 'boss_defeated': {
            triggerAreaPulse(event.at, 2, '#fde047');
            const tr = tRef.current.inGame.toasts;
            const locBoss =
              tRef.current.inGame.monsterCard.names[
                next.grid[event.at.row]?.[event.at.col]?.monster?.definitionId ?? ''
              ] ?? event.bossName;
            showFloorBanner('☠', tr.bossDefeatedBanner(locBoss), tr.bossDefeated(locBoss), 'portal');
            break;
          }

          case 'multitile_core_invulnerable': {
            const mc = tRef.current.inGame.monsterCard;
            audioSystem.playSfx('action_blocked');
            pushFeedback(event.at, '🔒', 'warning');
            pushToast(
              '🔒',
              mc.multiTileCoreInvulnToast(
                event.bossName,
                event.remainingFlanks,
                event.remainingAltars,
              ),
              'curse',
            );
            break;
          }

          case 'flank_defeated': {
            const mc = tRef.current.inGame.monsterCard;
            const flankLabel =
              localeRef.current === 'en' ? event.flankLabelEn : event.flankLabelEs;
            audioSystem.playSfx('objective_complete');
            pushToast(
              '⚔',
              mc.multiTileFlankDefeatedToast(
                flankLabel,
                event.bossName,
                event.remainingFlanks,
                event.coreNowVulnerable,
              ),
              'power',
            );
            break;
          }

          case 'miniboss_defeated': {
            const mc = tRef.current.inGame.monsterCard;
            triggerAreaPulse(event.at, 2, '#fbbf24');
            audioSystem.playSfx('loot_rare');
            pushToast(
              '★',
              mc.multiTileMiniBossDefeatedToast(
                event.bossName,
                event.xpBonus,
                event.goldBonus,
                event.droppedItemName,
              ),
              'loot',
            );
            break;
          }

          case 'boss_phase2_triggered': {
            const mc = tRef.current.inGame.monsterCard;
            audioSystem.playSfx('perception_boss');
            setClashShakePulse((p) => p + 1);
            showFloorBanner(
              '🔥',
              mc.multiTilePhase2BannerTitle(event.bossName),
              mc.multiTilePhase2BannerSub,
              'boss',
            );
            break;
          }

          case 'passive_objective_proc': {
            if (event.job === 'WARRIOR') {
              pushFeedback(event.at, '+1 HP', 'success');
            }
            break;
          }

          case 'expedition_completed':
            break;

          case 'floor_completed':
            break;

          case 'lockpicks_collected':
            setLockpickPulse((p) => p + 1);
            pushFeedback(event.at, `+${event.amount} 🗝️`, 'gold');
            break;

          case 'passive_collected': {
            const locItem = tRef.current.inGame.inventory.items[event.itemId];
            pushToast(
              '🛡️',
              tRef.current.inGame.toasts.itemUsed(
                locItem?.name ?? event.itemName,
                locItem?.shortTag ?? event.shortTag,
              ),
              'loot',
            );
            break;
          }

          case 'magic_pouch_left_for_party':
            pushToast('🎒', tRef.current.inGame.toasts.magicPouchLeftForParty, 'loot');
            break;

          case 'magic_pouch_converted':
            setLockpickPulse((p) => p + 1);
            if (event.manaGained > 0) setManaPulse((p) => p + 1);
            pushFeedback(
              event.at,
              event.manaGained > 0
                ? `+${event.lockpicksGained} 🗝️ · +${event.manaGained} MP`
                : `+${event.lockpicksGained} 🗝️`,
              'gold',
            );
            pushToast(
              '🎒',
              tRef.current.inGame.toasts.magicPouchConverted(
                event.lockpicksGained,
                event.manaGained,
              ),
              'loot',
            );
            break;

          case 'consumable_collected': {
            const locItem = tRef.current.inGame.inventory.items[event.itemId];
            pushToast(
              event.itemId.startsWith('gem_') ? '💎' : '✨',
              tRef.current.inGame.toasts.itemCollected(locItem?.name ?? event.itemName),
              'loot',
            );
            break;
          }

          case 'inventory_full':
            pushFeedback(event.at, tRef.current.inGame.toasts.inventoryFull(event.itemName), 'warning');
            break;

          case 'consumable_used': {
            const tr = tRef.current.inGame.toasts;
            const locItem = tRef.current.inGame.inventory.items[event.itemId];
            if (event.itemId.startsWith('gem_') || event.itemId === 'shield_scroll') {
              triggerPowerWave(heroJob);
              if (event.itemId === 'gem_mana') setManaPulse((p) => p + 1);
            }
            if (event.itemId === 'mana_potion') {
              setManaPulse((p) => p + 1);
            }
            if (event.itemId === 'power_elixir') {
              triggerPowerWave(heroJob);
            }
            if (event.itemId === 'clarity_elixir') {
              triggerAreaPulse(event.at, 1, '#38e4ff');
            }
            if (event.itemId === 'cleanse_elixir') {
              triggerAreaPulse(event.at, 1, '#4ade80');
            }
            if (event.venomPowerLost !== undefined) {
              triggerAreaPulse(event.at, 1, '#22c55e');
              const loss = event.venomPowerLost ?? 2;
              pushFeedback(
                event.at,
                `☠ -${loss} ${tRef.current.inGame.powerShort}`,
                'success',
              );
              pushToast(
                '☠',
                tr.venomApplied(
                  event.venomMonsterName ?? '',
                  loss,
                  event.venomNewPower ?? 1,
                  event.improvisedPoison,
                ),
                'consume',
              );
              break;
            }
            if (event.itemId === 'dispel_scroll') {
              triggerAreaPulse(event.at, 2, '#c084fc');
              if (event.dispelledTrait) {
                pushToast(
                  '✦',
                  event.roomAuraWeakened
                    ? tr.dispelWeakenedRoom(event.dispelledTrait)
                    : tr.dispelRemovedTrait(event.dispelledTrait),
                  'power',
                );
                break;
              }
            }
            if (event.itemId === 'banish_scroll' && event.expelledVisualId) {
              triggerAreaPulse(event.at, 1, '#f97316');
              pushToast('↗', tr.banishExpelled(event.banishedMonsterName ?? ''), 'power');
              break;
            }
            if (event.itemId === 'radar_scroll') {
              triggerAreaPulse(event.at, 1, '#38e4ff');
            }
            pushToast(
              event.itemId.startsWith('gem_')
                ? '💎'
                : event.itemId === 'shield_scroll'
                  ? '📜'
                  : '🧪',
              tr.itemUsed(locItem?.name ?? event.itemName, locItem?.shortTag ?? event.detail),
              'consume',
            );
            break;
          }

          case 'consumable_blocked': {
            const tr = tRef.current.inGame.toasts;
            if (event.reason === 'full_hp') pushToast('♥', tr.fullHp, 'consume');
            if (event.reason === 'full_mana') pushToast('♦', tr.fullMana, 'consume');
            if (event.reason === 'full_hp_and_mana') pushToast('♥', tr.fullHpAndMana, 'consume');
            if (event.reason === 'max_shield') pushToast('🛡', tr.maxShield, 'consume');
            if (event.reason === 'no_status_ailments') {
              pushToast('🧪', tr.noStatusAilments, 'consume');
            }
            if (event.reason === 'no_venom_targets') {
              pushToast('☠', tr.noVenomTargets, 'consume');
            }
            if (event.reason === 'no_dispel_targets') {
              pushToast('✦', tr.noDispelTargets, 'consume');
            }
            if (event.reason === 'no_banish_targets') {
              pushToast('↗', tr.noBanishTargets, 'consume');
            }
            if (event.reason === 'boss_immune') {
              pushToast('☠', tr.bossesImmuneToStun, 'consume');
            }
            if (event.reason === 'equipment_max_tier') {
              pushToast('⚔', tr.equipmentMaxTier, 'consume');
            }
            if (event.reason === 'already_active') {
              pushToast('⚠', tr.alreadyActiveFloor(event.itemName ?? ''), 'consume');
            }
            if (event.reason === 'no_fallen_allies') {
              pushToast('🪶', tr.noFallenAllies, 'consume');
            }
            if (event.reason === 'stat_cap_reached') {
              pushToast('🔒', tr.statCapReached(event.capLevel ?? 3), 'curse');
            }
            break;
          }

          case 'gold_collected': {
            pushFeedback(event.at, `+${event.amount} ${tRef.current.inGame.heroHud.goldLabel}`, 'gold');
            break;
          }

          case 'equipment_upgraded': {
            const tr = tRef.current.inGame.toasts;
            const roman = event.newTier === 1 ? 'I' : event.newTier === 2 ? 'II' : 'III';
            pushFeedback(event.at, `Tier ${roman}`, 'gold');
            pushToast('⚔', tr.equipmentUpgraded(event.itemName, roman), 'power');
            break;
          }

          case 'shop_bought': {
            const tr = tRef.current.inGame.toasts;
            audioSystem.playSfx('power_cast');
            pushToast('🛒', tr.shopBought(event.label, event.price), 'loot');
            break;
          }

          case 'shop_sold': {
            const tr = tRef.current.inGame.toasts;
            const locItem = tRef.current.inGame.inventory.items[event.itemId]?.name ?? event.itemName;
            pushToast('🪙', tr.shopSold(locItem, event.goldEarned), 'loot');
            break;
          }

          case 'item_dropped':
            pushFeedback(event.at, `↓ ${event.itemName} soltado`, 'info');
            break;

          case 'pending_drop_spawned':
            pushFeedback(event.at, `↓ Inv. lleno: ${event.itemName} en el suelo`, 'gold');
            break;

          case 'item_drop_blocked':
            if (event.reason === 'tile_occupied' || event.reason === 'invalid_tile') {
              pushFeedback(event.at, 'No puedes soltar aquí', 'warning');
            }
            break;

          case 'phoenix_auto_revive': {
            const pid = ++feedbackIdRef.current;
            setPhoenixPulse({ id: pid, at: event.at });
            window.setTimeout(() => {
              setPhoenixPulse((curr) => (curr?.id === pid ? null : curr));
            }, 820);
            pushFeedback(
              event.at,
              `🔥 ¡Fénix! Reviviste (${event.hp} HP / ${event.mana} MP)`,
              'gold',
            );
            break;
          }

          case 'move_blocked':
            if (event.reason === 'sealed') {
              setSealedBlockedTileId(`${event.at.row}-${event.at.col}`);
              pushFeedback(event.at, 'Sello activo', 'info');
            }
            break;

          case 'level_up_chosen': {
            const labelMap: Record<LevelUpChoice, string> = {
              power: '+1 Power',
              perception: '+1 Percepción',
              vitality: '+1 HP Máx',
              mana: '+1 Maná Máx',
            };
            if (!event.isGhost && event.manaRecovered > 0) {
              setManaPulse((p) => p + 1);
            }
            const recovParts: string[] = [];
            if (!event.isGhost && event.hpRecovered > 0) recovParts.push(`+${event.hpRecovered} HP`);
            if (!event.isGhost && event.manaRecovered > 0) recovParts.push(`+${event.manaRecovered} MP`);
            const suffix = recovParts.length > 0 ? ` (${recovParts.join(', ')})` : '';
            pushFeedback(next.hero.position, `${labelMap[event.choice]}${suffix}`, 'gold');
            break;
          }

          default:
            break;
        }
      }
    },
    [
      clearSpBuffer,
      clearSpInputQueue,
      enqueueBanner,
      pushFeedback,
      pushToast,
      showEdgeHint,
      showFloorBanner,
      startCombatSequence,
      stopSpAutoAdvanceTimers,
      triggerAreaPulse,
      triggerDisarmFx,
      triggerPowerWave,
      triggerStunExpelFx,
      triggerWalkDust,
    ],
  );

  useEffect(() => {
    if (!sealedBlockedTileId) return undefined;
    const timer = window.setTimeout(() => setSealedBlockedTileId(null), 320);
    return () => window.clearTimeout(timer);
  }, [sealedBlockedTileId]);

  const clearCombatLock = useCallback(() => {
    clearCombatTimers();
    setCombatSequence(null);
  }, [clearCombatTimers]);

  const openSetupFromMenu = useCallback(() => {
    audioSystem.unlockFromUserGesture();
    setArmedAction(null);
    setScreen('setup');
  }, []);

  const returnToMenu = useCallback(() => {
    reportSpRun('ABANDONED');
    clearCombatLock();
    setArmedAction(null);
    setIsLogDrawerOpen(false);
    setScreen('menu');
  }, [clearCombatLock, reportSpRun]);

  const openTutorial = useCallback(() => {
    audioSystem.unlockFromUserGesture();
    setArmedAction(null);
    setIsTutorialOpen(true);
  }, []);

  const closeTutorial = useCallback(() => {
    setIsTutorialOpen(false);
  }, []);

  const toggleLogDrawer = useCallback(() => {
    setIsLogDrawerOpen((prev) => {
      const next = !prev;
      if (next && typeof window !== 'undefined') {
        window.dispatchEvent(new Event('ds:close-tooltips'));
      }
      return next;
    });
  }, []);

  const closeLogDrawer = useCallback(() => {
    setIsLogDrawerOpen(false);
  }, []);

  // Hito 6.2: Strict modal priority — entering FLOOR_REWARD / STARTING_SUPPLY always closes
  // LevelUpModal and clears any residual combat animation lock so floor reward cards are never blocked.
  useEffect(() => {
    if (
      state.status === 'floor_cleared' ||
      state.status === 'starting_supply' ||
      state.status === 'expedition_victory'
    ) {
      setIsLevelUpModalOpen(false);
      setIsExitConfirmOpen(false);
      setIsPortalSealedModalOpen(false);
      setMagicWellPrompt(null);
      clearCombatLock();
      setArmedAction(null);
    } else if (state.status !== 'playing') {
      setIsExitConfirmOpen(false);
      setIsPortalSealedModalOpen(false);
      setMagicWellPrompt(null);
    }
  }, [clearCombatLock, state.status]);

  const openLevelUpModal = useCallback(() => {
    if (
      state.status === 'floor_cleared' ||
      state.status === 'starting_supply' ||
      state.status === 'expedition_victory'
    ) {
      pushFeedback(state.hero.position, 'Elige primero tu recompensa de piso', 'info');
      return;
    }
    setArmedAction(null);
    setIsLevelUpModalOpen(true);
  }, [pushFeedback, state.hero.position, state.status]);

  const closeLevelUpModal = useCallback(() => {
    setIsLevelUpModalOpen(false);
  }, []);

  const minimizeDeathOverlay = useCallback(() => {
    setGhostSpectatePos({ ...state.hero.position });
    setIsDeathMinimized(true);
  }, [state.hero.position]);

  const restoreDeathOverlay = useCallback(() => {
    setIsDeathMinimized(false);
  }, []);

  const startExpedition = useCallback(
    (heroName: string, job: JobId, expeditionLength: ExpeditionLength = DEFAULT_EXPEDITION_LENGTH) => {
      audioSystem.unlockFromUserGesture();
      audioSystem.playMusic('bgm_exploration');
      clearCombatLock();
      reportSpRun('ABANDONED');
      runStartedAtRef.current = Date.now();
      runReportedRef.current = false;
      const cleanName = saveHeroName(heroName) || getOrInitHeroName();
      setLastHeroName(cleanName);
      setLastJob(job);
      setLastExpeditionLength(expeditionLength);
      setState(
        createFloor({
          floor: 1,
          heroName: cleanName,
          job,
          expeditionLength,
          withStartingSupply: true,
        }),
      );
      setArmedAction(null);
      setFeedbacks([]);
      clearAllNotifications();
      setEdgeHint(null);
      setSealedBlockedTileId(null);
      setIsLogDrawerOpen(false);
      setIsLevelUpModalOpen(false);
      setIsExitConfirmOpen(false);
      setIsPortalSealedModalOpen(false);
      setMagicWellPrompt(null);
      setIsDeathMinimized(false);
      setIsTutorialCompleteOpen(false);
      setTutorialGolemInspected(false);
      setGhostSpectatePos(null);
      setScreen('playing');
    },
    [clearAllNotifications, clearCombatLock, reportSpRun],
  );

  const startTutorialFloor = useCallback(() => {
    audioSystem.unlockFromUserGesture();
    audioSystem.playMusic('bgm_exploration');
    clearCombatLock();
    clearSpInputQueue();
    // Explicitly exclude Floor 0 from run telemetry
    runStartedAtRef.current = null;
    runReportedRef.current = true;
    const cleanName = lastHeroName.trim() || getOrInitHeroName();
    setState(createTutorialFloor(cleanName));
    setArmedAction(null);
    setFeedbacks([]);
    clearAllNotifications();
    setEdgeHint(null);
    setSealedBlockedTileId(null);
    setIsLogDrawerOpen(false);
    setIsLevelUpModalOpen(false);
    setIsExitConfirmOpen(false);
    setIsPortalSealedModalOpen(false);
    setMagicWellPrompt(null);
    setIsDeathMinimized(false);
    setIsTutorialCompleteOpen(false);
    setTutorialGolemInspected(false);
    setGhostSpectatePos(null);
    setScreen('playing');
  }, [clearAllNotifications, clearCombatLock, clearSpInputQueue, lastHeroName]);

  const skipTutorialFloor = useCallback(
    (destination: 'setup' | 'menu') => {
      setTutorialFloorDismissed(true);
      clearCombatLock();
      clearSpInputQueue();
      setArmedAction(null);
      setFeedbacks([]);
      clearAllNotifications();
      setEdgeHint(null);
      setIsLogDrawerOpen(false);
      setIsLevelUpModalOpen(false);
      setIsExitConfirmOpen(false);
      setIsPortalSealedModalOpen(false);
      setMagicWellPrompt(null);
      setIsDeathMinimized(false);
      setIsTutorialCompleteOpen(false);
      setTutorialGolemInspected(false);
      setGhostSpectatePos(null);
      setScreen(destination);
    },
    [clearAllNotifications, clearCombatLock, clearSpInputQueue],
  );

  const handleInspectMonster = useCallback((coord: Coord) => {
    const curr = spStateRef.current;
    if (curr.floor !== 0) return;
    if (
      coord.row === TUTORIAL_FLOOR_COORDS.golem.row &&
      coord.col === TUTORIAL_FLOOR_COORDS.golem.col &&
      curr.grid[coord.row]?.[coord.col]?.monster?.revealLevel === 'full'
    ) {
      setTutorialGolemInspected(true);
    }
  }, []);

  const applyTutorialSafeguards = useCallback(
    (rawNext: GameState): GameState => {
      if (rawNext.floor !== 0) return rawNext;
      const guarded = enforceTutorialFloorSafeguards(rawNext, tutorialGolemInspectedRef.current);
      if (guarded.replenishedLockpicks) {
        pushFeedback(
          guarded.state.hero.position,
          tRef.current.tutorialFloor.replenishLockpicks,
          'gold',
        );
      }
      if (guarded.replenishedMana) {
        pushFeedback(
          guarded.state.hero.position,
          tRef.current.tutorialFloor.replenishMana,
          'cyan',
        );
      }
      return guarded.state;
    },
    [pushFeedback],
  );

  const handleContinueEndless = useCallback(() => {
    setState((prev) => continueEndlessMode(prev));
  }, []);

  // Hito 8F: Cleanly clear Game Over summary, Ghost state, and pending modals before showing Hero Setup
  const openNewRunModal = useCallback(() => {
    reportSpRun('ABANDONED');
    clearCombatLock();
    clearSpInputQueue();
    setArmedAction(null);
    setFeedbacks([]);
    clearAllNotifications();
    setEdgeHint(null);
    setIsLogDrawerOpen(false);
    setIsLevelUpModalOpen(false);
    setIsExitConfirmOpen(false);
    setIsDeathMinimized(false);
    setGhostSpectatePos(null);
    setScreen('setup');
  }, [clearAllNotifications, clearCombatLock, clearSpInputQueue, reportSpRun]);

  const handleConfirmExit = useCallback(() => {
    setIsExitConfirmOpen(false);
    setArmedAction(null);
    clearSpInputQueue();
    if (spStateRef.current.floor === 0) {
      setTutorialFloorDismissed(true);
      audioSystem.playSfx('floor_complete');
      setIsTutorialCompleteOpen(true);
      return;
    }
    setState((prev) => {
      const next = confirmExitPortal(prev);
      processEvents(next);
      return next;
    });
  }, [clearSpInputQueue, processEvents]);

  const handleCancelExit = useCallback(() => {
    setIsExitConfirmOpen(false);
  }, []);

  const handleClosePortalSealed = useCallback(() => {
    setIsPortalSealedModalOpen(false);
  }, []);

  const handleDrinkMagicWell = useCallback(() => {
    const prompt = magicWellPrompt;
    setMagicWellPrompt(null);
    setArmedAction(null);
    clearSpInputQueue();
    if (!prompt) return;
    setState((prev) => {
      const next = drinkMagicWell(prev, prompt.coord);
      processEvents(next);
      return next;
    });
  }, [clearSpInputQueue, magicWellPrompt, processEvents]);

  const handleLeaveMagicWell = useCallback(() => {
    setMagicWellPrompt(null);
  }, []);

  const handleCancelArmedAction = useCallback(() => {
    setArmedAction(null);
  }, []);

  const handleToggleRuneSeal = useCallback(() => {
    if (isGameInputPaused || state.status !== 'playing') {
      return;
    }
    // Hito 8F: Explicit toggle in BOTH PC and Touch Mode (Neutral default in Touch Mode!)
    if (armedAction === 'rune_seal') {
      setArmedAction(null);
      return;
    }
    if (state.hero.mana < 1) {
      audioSystem.playSfx('action_blocked');
      setManaPulse((p) => p + 1);
      pushFeedback(state.hero.position, '¡Sin Maná!', 'danger');
      return;
    }
    setArmedAction('rune_seal');
  }, [
    armedAction,
    isGameInputPaused,
    pushFeedback,
    state.hero.mana,
    state.hero.position,
    state.status,
  ]);

  const handleToggleDisarmMode = useCallback(() => {
    if (isGameInputPaused || state.status !== 'playing') {
      return;
    }
    if (armedAction === 'disable_device') {
      setArmedAction(null);
      return;
    }
    if (state.hero.lockpicks <= 0) {
      audioSystem.playSfx('action_blocked');
      setLockpickPulse((p) => p + 1);
      pushFeedback(state.hero.position, '¡Sin ganzúas!', 'danger');
      return;
    }
    setArmedAction('disable_device');
  }, [
    armedAction,
    isGameInputPaused,
    pushFeedback,
    state.hero.lockpicks,
    state.hero.position,
    state.status,
  ]);

  const handleTriggerAbility = useCallback(
    (abilityId: AbilityId) => {
      if (isGameInputPaused || state.status !== 'playing') {
        return;
      }

      const ability = getJobAbility(state.hero.job, abilityId);
      if (!ability || ability.kind === 'passive') return;

      if (ability.targeting !== 'none') {
        if (armedAction === abilityId) {
          setArmedAction(null);
          return;
        }
        if (state.hero.mana < ability.manaCost) {
          audioSystem.playSfx('action_blocked');
          setManaPulse((p) => p + 1);
          pushFeedback(state.hero.position, `¡Necesitas ${ability.manaCost} MP!`, 'danger');
          return;
        }
        setArmedAction(abilityId);
        return;
      }

      setArmedAction(null);
      setState((prev) => {
        const next = activateJobAbility(prev, abilityId);
        processEvents(next);
        return next;
      });
    },
    [
      armedAction,
      isGameInputPaused,
      processEvents,
      pushFeedback,
      state.hero.job,
      state.hero.mana,
      state.hero.pendingLevelUps,
      state.hero.position,
      state.status,
    ],
  );

  const isGameInputPausedRef = useRef(isGameInputPaused);
  isGameInputPausedRef.current = isGameInputPaused;
  const armedActionRef = useRef(armedAction);
  armedActionRef.current = armedAction;

  const handleTileLeftClick = useCallback(
    (coord: Coord) => {
      if (isGameInputPausedRef.current) return;
      const armed = armedActionRef.current;

      if (armed === 'rune_seal') {
        if (!getRuneSealTargets(spStateRef.current).has(`${coord.row}-${coord.col}`)) {
          audioSystem.playSfx('action_blocked');
          return;
        }
        setState((prev) => {
          const next = castRuneSeal(prev, coord);
          const wasBlocked = next.events.some((e) => e.type === 'rune_seal_blocked');
          if (!wasBlocked) {
            setArmedAction(null);
          }
          processEvents(next);
          return applyTutorialSafeguards(next);
        });
        return;
      }

      if (armed === 'disable_device') {
        setState((prev) => {
          const next = disableDevice(prev, coord);
          setArmedAction(null);
          processEvents(next);
          return applyTutorialSafeguards(next);
        });
        return;
      }

      if (armed === 'dispel_scroll') {
        const slotIdx = armedConsumableSlotRef.current;
        const key = `${coord.row}-${coord.col}`;
        if (slotIdx === null || !getDispelTargets(spStateRef.current).has(key)) {
          audioSystem.playSfx('action_blocked');
          pushFeedback(coord, tRef.current.inGame.toasts.noDispelTargets, 'warning');
          return;
        }
        armedConsumableSlotRef.current = null;
        setArmedAction(null);
        setState((prev) => {
          const next = useInventorySlot(prev, slotIdx, coord);
          processEvents(next);
          return next;
        });
        return;
      }

      if (armed === 'banish_scroll') {
        const slotIdx = armedConsumableSlotRef.current;
        const key = `${coord.row}-${coord.col}`;
        if (slotIdx === null || !getWarriorStunTargets(spStateRef.current).has(key)) {
          audioSystem.playSfx('action_blocked');
          pushFeedback(coord, tRef.current.inGame.toasts.noBanishTargets, 'warning');
          return;
        }
        armedConsumableSlotRef.current = null;
        setArmedAction(null);
        setState((prev) => {
          const next = useInventorySlot(prev, slotIdx, coord);
          processEvents(next);
          return next;
        });
        return;
      }

      if (armed === 'venom_vial') {
        const slotIdx = armedVenomSlotRef.current;
        const key = `${coord.row}-${coord.col}`;
        if (slotIdx === null || !getVenomVialTargets(spStateRef.current).has(key)) {
          audioSystem.playSfx('action_blocked');
          pushFeedback(coord, tRef.current.inGame.toasts.noVenomTargets, 'warning');
          return;
        }
        armedVenomSlotRef.current = null;
        setArmedAction(null);
        setState((prev) => {
          const next = useInventorySlot(prev, slotIdx, coord);
          processEvents(next);
          return next;
        });
        return;
      }

      if (armed) {
        const chosenAbility = armed;
        setState((prev) => {
          const next = activateJobAbility(prev, chosenAbility, coord);
          const wasBlocked = next.events.some((e) => e.type === 'ability_blocked');
          if (!wasBlocked) {
            setArmedAction(null);
          }
          processEvents(next);
          return next;
        });
        return;
      }

      // Hito 8F Neutral Touch Mode: tapping a tile without an armed power never casts Runa or shows errors
      if (isTouchModeRef.current) {
        return;
      }

      setState((prev) => {
        const next = disableDevice(prev, coord);
        processEvents(next);
        return applyTutorialSafeguards(next);
      });
    },
    [applyTutorialSafeguards, processEvents, pushFeedback],
  );

  const handleTileRightClick = useCallback(
    (coord: Coord) => {
      if (isGameInputPausedRef.current) return;
      if (armedActionRef.current) {
        setArmedAction(null);
        return;
      }
      setState((prev) => {
        const next = castRuneSeal(prev, coord);
        processEvents(next);
        return applyTutorialSafeguards(next);
      });
    },
    [applyTutorialSafeguards, processEvents],
  );

  const handleDirectDisarmTile = useCallback(
    (coord: Coord) => {
      if (isGameInputPausedRef.current) return;
      setArmedAction(null);
      setState((prev) => {
        const next = disableDevice(prev, coord);
        processEvents(next);
        return applyTutorialSafeguards(next);
      });
    },
    [applyTutorialSafeguards, processEvents],
  );

  const handleRemoveSealTile = useCallback(
    (coord: Coord) => {
      if (isGameInputPausedRef.current) return;
      setArmedAction(null);
      setState((prev) => {
        const next = castRuneSeal(prev, coord);
        processEvents(next);
        return next;
      });
    },
    [processEvents],
  );

  const handleUseInventorySlot = useCallback(
    (slotIndex: number) => {
      if (isGameInputPaused) return;
      const curr = spStateRef.current;
      const itemId = curr.hero.inventory[slotIndex];
      if (itemId === 'kings_gem') {
        setKingsGemSlot(slotIndex);
        return;
      }
      if (itemId === 'dispel_scroll') {
        if (armedAction === 'dispel_scroll' && armedConsumableSlotRef.current === slotIndex) {
          armedConsumableSlotRef.current = null;
          setArmedAction(null);
          return;
        }
        const validTargets = getDispelTargets(curr);
        if (validTargets.size === 0) {
          audioSystem.playSfx('action_blocked');
          const msg = tRef.current.inGame.toasts.noDispelTargets;
          pushToast('✦', msg, 'consume');
          pushFeedback(curr.hero.position, msg, 'warning');
          return;
        }
        armedConsumableSlotRef.current = slotIndex;
        setArmedAction('dispel_scroll');
        return;
      }
      if (itemId === 'banish_scroll') {
        if (armedAction === 'banish_scroll' && armedConsumableSlotRef.current === slotIndex) {
          armedConsumableSlotRef.current = null;
          setArmedAction(null);
          return;
        }
        const validTargets = getWarriorStunTargets(curr);
        if (validTargets.size === 0) {
          audioSystem.playSfx('action_blocked');
          const msg = tRef.current.inGame.toasts.noBanishTargets;
          pushToast('↗', msg, 'consume');
          pushFeedback(curr.hero.position, msg, 'warning');
          return;
        }
        armedConsumableSlotRef.current = slotIndex;
        setArmedAction('banish_scroll');
        return;
      }
      if (itemId === 'venom_vial') {
        if (armedAction === 'venom_vial' && armedVenomSlotRef.current === slotIndex) {
          armedVenomSlotRef.current = null;
          setArmedAction(null);
          return;
        }
        const validTargets = getVenomVialTargets(curr);
        if (validTargets.size === 0) {
          audioSystem.playSfx('action_blocked');
          const msg = tRef.current.inGame.toasts.noVenomTargets;
          pushToast('☠', msg, 'consume');
          pushFeedback(curr.hero.position, msg, 'warning');
          return;
        }
        armedVenomSlotRef.current = slotIndex;
        setArmedAction('venom_vial');
        return;
      }
      armedVenomSlotRef.current = null;
      setArmedAction(null);
      setState((prev) => {
        const next = useInventorySlot(prev, slotIndex);
        processEvents(next);
        return next;
      });
    },
    [armedAction, isGameInputPaused, processEvents, pushFeedback, pushToast],
  );
  const handlePoisonInventorySlot = useCallback(
    (slotIndex: number) => {
      if (isGameInputPaused) return;
      const curr = spStateRef.current;
      const itemId = curr.hero.inventory[slotIndex];
      if (!itemId || !canRogueAlchemyPoison(curr.hero, itemId)) return;
      const validTargets = getVenomVialTargets(curr);
      if (validTargets.size === 0) {
        audioSystem.playSfx('action_blocked');
        const msg = tRef.current.inGame.toasts.noVenomTargets;
        pushToast('☠', msg, 'consume');
        pushFeedback(curr.hero.position, msg, 'warning');
        return;
      }
      armedVenomSlotRef.current = slotIndex;
      setArmedAction('venom_vial');
    },
    [isGameInputPaused, pushFeedback, pushToast],
  );
  const handleUseInventorySlotRef = useRef(handleUseInventorySlot);
  handleUseInventorySlotRef.current = handleUseInventorySlot;

  const handleDropInventorySlot = useCallback(
    (slotIndex: number) => {
      if (isGameInputPaused) return;
      setArmedAction(null);
      setState((prev) => {
        const next = dropInventorySlot(prev, slotIndex);
        processEvents(next);
        return next;
      });
    },
    [isGameInputPaused, processEvents],
  );

  const handleChooseLevelUp = useCallback(
    (choice: LevelUpChoice) => {
      if (isGameInputPaused) return;
      setState((prev) => {
        const next = chooseLevelUpUpgrade(prev, choice);
        if (next.hero.pendingLevelUps <= 0) {
          setIsLevelUpModalOpen(false);
        }
        processEvents(next);
        return next;
      });
    },
    [isGameInputPaused, processEvents],
  );

  const handleChooseStartingSupply = useCallback(
    (supplyId: CampfireSupplyId) => {
      setArmedAction(null);
      setState((prev) => {
        const next = chooseStartingSupply(prev, supplyId);
        processEvents(next);
        return next;
      });
    },
    [processEvents],
  );

  const handleBuyShopOffer = useCallback(
    (offerId: string) => {
      setState((prev) => {
        const next = buyShopOffer(prev, offerId);
        processEvents(next);
        return next;
      });
    },
    [processEvents],
  );

  const handleSellShopSlot = useCallback(
    (slotIndex: number) => {
      setState((prev) => {
        const next = sellInventoryItemInShop(prev, slotIndex);
        processEvents(next);
        return next;
      });
    },
    [processEvents],
  );

  const handleFinishShop = useCallback(() => {
    clearCombatLock();
    setIsLevelUpModalOpen(false);
    setArmedAction(null);
    setKingsGemSlot(null);
    setFeedbacks([]);
    setSealedBlockedTileId(null);
    setState((prev) => {
      const next = finishShopAndDescend(prev);
      processEvents(next);
      return next;
    });
  }, [clearCombatLock, processEvents]);

  const confirmKingsGemStat = useCallback(
    (stat: LevelUpChoice) => {
      if (kingsGemSlot === null) return;
      const slotIdx = kingsGemSlot;
      setKingsGemSlot(null);
      setState((prev) => {
        const next = useInventorySlot(prev, slotIdx, undefined, stat);
        processEvents(next);
        return next;
      });
    },
    [kingsGemSlot, processEvents],
  );

  const cancelKingsGemModal = useCallback(() => {
    setKingsGemSlot(null);
  }, []);

  const handleChooseCampfire = useCallback(
    (supplyId: CampfireSupplyId) => {
      clearCombatLock();
      setIsLevelUpModalOpen(false);
      setArmedAction(null);
      setFeedbacks([]);
      setSealedBlockedTileId(null);
      setState((prev) => {
        const next = chooseCampfireSupply(prev, supplyId);
        processEvents(next);
        return next;
      });
    },
    [clearCombatLock, processEvents],
  );

  const isLevelUpModalOpenRef = useRef(isLevelUpModalOpen);
  isLevelUpModalOpenRef.current = isLevelUpModalOpen;
  const isExitConfirmOpenRef = useRef(isExitConfirmOpen);
  isExitConfirmOpenRef.current = isExitConfirmOpen;
  const isPortalSealedModalOpenRef = useRef(isPortalSealedModalOpen);
  isPortalSealedModalOpenRef.current = isPortalSealedModalOpen;
  const magicWellPromptRef = useRef(magicWellPrompt);
  magicWellPromptRef.current = magicWellPrompt;
  const isDeathMinimizedRef = useRef(isDeathMinimized);
  isDeathMinimizedRef.current = isDeathMinimized;
  const isLogDrawerOpenRef = useRef(isLogDrawerOpen);
  isLogDrawerOpenRef.current = isLogDrawerOpen;

  useEffect(() => {
    if (isGameInputPaused || state.status !== 'playing') {
      clearSpInputQueue();
    }
  }, [clearSpInputQueue, isGameInputPaused, state.status]);

  const executeSpMove = useCallback(
    (dir: SpDirCommand) => {
      const curr = spStateRef.current;
      if (isGameInputPausedRef.current || isLevelUpModalOpenRef.current || curr.status !== 'playing') {
        return;
      }
      lastMoveTimeRef.current = performance.now();
      setArmedAction(null);
      setState((prev) => {
        if (prev.floor === 0) {
          const hazard = isTutorialHazardBlockedMove(prev, dir.dRow, dir.dCol);
          if (hazard === 'trap') {
            audioSystem.playSfx('action_blocked');
            pushFeedback(prev.hero.position, tRef.current.tutorialFloor.guardTrapWarn, 'warning');
            pushToast('⚠', tRef.current.tutorialFloor.guardTrapWarn, 'curse');
            stopSpAutoAdvanceTimers();
            return prev;
          }
          if (hazard === 'golem') {
            audioSystem.playSfx('action_blocked');
            pushFeedback(prev.hero.position, tRef.current.tutorialFloor.guardGolemWarn, 'danger');
            pushToast('⚠', tRef.current.tutorialFloor.guardGolemWarn, 'curse');
            stopSpAutoAdvanceTimers();
            return prev;
          }
        }
        const next = moveHeroByDelta(prev, dir.dRow, dir.dCol);
        processEvents(next);
        return applyTutorialSafeguards(next);
      });
    },
    [applyTutorialSafeguards, processEvents, pushFeedback, pushToast, stopSpAutoAdvanceTimers],
  );

  const scheduleSpAutoRepeatTick = useCallback(() => {
    if (spAutoRepeatTimerRef.current !== null) {
      window.clearTimeout(spAutoRepeatTimerRef.current);
    }
    spAutoRepeatTimerRef.current = window.setTimeout(() => {
      spAutoRepeatTimerRef.current = null;
      const curr = spStateRef.current;
      const held = spPressedDirsRef.current;
      if (
        held.length === 0 ||
        isGameInputPausedRef.current ||
        isLevelUpModalOpenRef.current ||
        curr.status !== 'playing'
      ) {
        return;
      }

      const activeDir = held[held.length - 1];
      // Tactical Anti-Suicide Brake: NEVER auto-advance onto hidden tile, monster, trap, or EXIT!
      if (!isSpTileSafeForAutoAdvance(curr, activeDir)) {
        stopSpAutoAdvanceTimers();
        return;
      }

      executeSpMove(activeDir);
      scheduleSpAutoRepeatTick();
    }, MOVEMENT_BALANCE.autoRepeatIntervalMs);
  }, [executeSpMove, stopSpAutoAdvanceTimers]);

  const startSpDasTimer = useCallback(() => {
    stopSpAutoAdvanceTimers();
    spDasTimerRef.current = window.setTimeout(() => {
      spDasTimerRef.current = null;
      const curr = spStateRef.current;
      const held = spPressedDirsRef.current;
      if (
        held.length === 0 ||
        isGameInputPausedRef.current ||
        isLevelUpModalOpenRef.current ||
        curr.status !== 'playing'
      ) {
        return;
      }

      const activeDir = held[held.length - 1];
      if (!isSpTileSafeForAutoAdvance(curr, activeDir)) {
        return;
      }

      executeSpMove(activeDir);
      scheduleSpAutoRepeatTick();
    }, MOVEMENT_BALANCE.dasDelayMs);
  }, [executeSpMove, scheduleSpAutoRepeatTick, stopSpAutoAdvanceTimers]);

  const scheduleSpBufferedMove = useCallback(
    (waitMs: number) => {
      if (spBufferTimerRef.current !== null) {
        window.clearTimeout(spBufferTimerRef.current);
      }
      spBufferTimerRef.current = window.setTimeout(() => {
        spBufferTimerRef.current = null;
        const buffered = spBufferedDirRef.current;
        spBufferedDirRef.current = null;
        if (!buffered) return;

        const curr = spStateRef.current;
        if (
          isGameInputPausedRef.current ||
          isLevelUpModalOpenRef.current ||
          curr.status !== 'playing'
        ) {
          return;
        }

        executeSpMove(buffered);
        if (spPressedDirsRef.current.some((d) => d.facing === buffered.facing)) {
          startSpDasTimer();
        }
      }, Math.max(0, waitMs));
    },
    [executeSpMove, startSpDasTimer],
  );

  const handleTriggerAbilityRef = useRef(handleTriggerAbility);
  handleTriggerAbilityRef.current = handleTriggerAbility;

  const triggerSpDirectionalDown = useCallback(
    (dir: SpDirCommand) => {
      const curr = spStateRef.current;
      if (isGameInputPausedRef.current) return;

      // Ghost Mode free camera roaming after minimizing death overlay in SP
      if (curr.status === 'lost' && isDeathMinimizedRef.current) {
        setGhostSpectatePos((prevPos) => {
          const base = prevPos ?? curr.hero.position;
          const nr = base.row + dir.dRow;
          const nc = base.col + dir.dCol;
          if (
            nr >= 0 &&
            nr < curr.grid.length &&
            nc >= 0 &&
            nc < (curr.grid[0]?.length ?? 0) &&
            curr.grid[nr][nc].category !== 'VOID'
          ) {
            return { row: nr, col: nc };
          }
          return base;
        });
        return;
      }

      if (isLevelUpModalOpenRef.current || curr.status !== 'playing') return;

      spPressedDirsRef.current = [
        ...spPressedDirsRef.current.filter((d) => d.facing !== dir.facing),
        dir,
      ];

      const elapsed = performance.now() - lastMoveTimeRef.current;
      const remaining = MOVEMENT_BALANCE.stepCooldownMs - elapsed;

      if (remaining <= 0) {
        clearSpBuffer();
        executeSpMove(dir);
        startSpDasTimer();
      } else if (remaining <= MOVEMENT_BALANCE.inputBufferWindowMs) {
        stopSpAutoAdvanceTimers();
        spBufferedDirRef.current = dir;
        scheduleSpBufferedMove(remaining);
      }
    },
    [clearSpBuffer, executeSpMove, scheduleSpBufferedMove, startSpDasTimer, stopSpAutoAdvanceTimers],
  );

  const triggerSpDirectionalUp = useCallback(
    (facing: HeroFacing) => {
      spPressedDirsRef.current = spPressedDirsRef.current.filter((d) => d.facing !== facing);
      clearSpBuffer();
      stopSpAutoAdvanceTimers();
      if (spPressedDirsRef.current.length > 0) {
        startSpDasTimer();
      }
    },
    [clearSpBuffer, startSpDasTimer, stopSpAutoAdvanceTimers],
  );

  const handleVirtualDirDown = useCallback(
    (facing: HeroFacing) => {
      const dir: SpDirCommand =
        facing === 'UP'
          ? { dRow: -1, dCol: 0, facing }
          : facing === 'DOWN'
            ? { dRow: 1, dCol: 0, facing }
            : facing === 'LEFT'
              ? { dRow: 0, dCol: -1, facing }
              : { dRow: 0, dCol: 1, facing };
      triggerSpDirectionalDown(dir);
    },
    [triggerSpDirectionalDown],
  );

  const handleVirtualDirUp = useCallback(
    (facing: HeroFacing) => {
      triggerSpDirectionalUp(facing);
    },
    [triggerSpDirectionalUp],
  );

  const handleVirtualDirCancel = useCallback(() => {
    clearSpInputQueue();
  }, [clearSpInputQueue]);

  // Hito 7.2 + 8A: Tactical Keyboard bindings (Q/E skills + Strict !e.repeat + 260ms DAS + 155ms Safe Auto-Advance + 70ms Buffer)
  useEffect(() => {
    if (screen !== 'playing') return undefined;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;
      if (isExitConfirmOpenRef.current || isPortalSealedModalOpenRef.current || magicWellPromptRef.current) {
        if (event.key === 'Escape') {
          event.preventDefault();
          setIsExitConfirmOpen(false);
          setIsPortalSealedModalOpen(false);
          setMagicWellPrompt(null);
        }
        return;
      }
      if (isGameInputPausedRef.current) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const targetEl = event.target as HTMLElement | null;
      if (
        targetEl &&
        (targetEl.tagName === 'INPUT' || targetEl.tagName === 'TEXTAREA' || targetEl.isContentEditable)
      ) {
        return;
      }

      const curr = spStateRef.current;
      const key = event.key.toLowerCase();

      if (key === 'escape') {
        if (isLevelUpModalOpenRef.current) {
          event.preventDefault();
          setIsLevelUpModalOpen(false);
          return;
        }
        if (armedActionRef.current) {
          event.preventDefault();
          setArmedAction(null);
          return;
        }
        if (isLogDrawerOpenRef.current) {
          event.preventDefault();
          setIsLogDrawerOpen(false);
          return;
        }
      }

      if (key === 'r') {
        event.preventDefault();
        openNewRunModal();
        return;
      }

      if (key === 'enter' && curr.status === 'lost') {
        event.preventDefault();
        openNewRunModal();
        return;
      }

      // Hito 8A: Q -> Ability 1 (Nv 3), E -> Ultimate (Nv 10)
      if ((key === 'q' || key === 'e') && curr.status === 'playing' && !isLevelUpModalOpenRef.current) {
        const jobDef = getJobDefinition(curr.hero.job);
        const ab = key === 'q' ? jobDef.abilities[0] : jobDef.abilities[2];
        if (ab) {
          event.preventDefault();
          handleTriggerAbilityRef.current(ab.id);
        }
        return;
      }

      if (/^[1-8]$/.test(key)) {
        const num = Number(key);
        event.preventDefault();

        if (curr.status === 'starting_supply' || curr.status === 'floor_cleared') {
          // Handled by FloorOverlay (1-3 selects card; Enter / "Elegir" confirms)
          return;
        }

        if (isLevelUpModalOpenRef.current && curr.hero.pendingLevelUps > 0) {
          const choices: LevelUpChoice[] = ['power', 'perception', 'vitality', 'mana'];
          const chosen = choices[num - 1];
          if (!chosen) return;
          setState((prev) => {
            const next = chooseLevelUpUpgrade(prev, chosen);
            if (next.hero.pendingLevelUps <= 0) setIsLevelUpModalOpen(false);
            processEvents(next);
            return next;
          });
          return;
        }

        handleUseInventorySlotRef.current(num - 1);
        return;
      }

      const dir = spKeyToDir(key);
      if (!dir) return;

      event.preventDefault();

      if (event.shiftKey) {
        setState((prev) => turnHeroFacing(prev, dir.facing));
        return;
      }

      triggerSpDirectionalDown(dir);
    };

    const onKeyUp = (event: KeyboardEvent) => {
      const dir = spKeyToDir(event.key.toLowerCase());
      if (!dir) return;
      triggerSpDirectionalUp(dir.facing);
    };

    const onBlur = () => {
      clearSpInputQueue();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [
    clearSpInputQueue,
    handleChooseCampfire,
    handleChooseStartingSupply,
    openNewRunModal,
    processEvents,
    screen,
    triggerSpDirectionalDown,
    triggerSpDirectionalUp,
  ]);

  const hero3x3TileIds = useMemo(
    () => (isGameInputPaused ? EMPTY_TILE_SET : getHero3x3TileIds(state)),
    [isGameInputPaused, state],
  );

  const disarmableTileIds = useMemo(
    () => (isGameInputPaused ? EMPTY_TILE_SET : getDisarmableTileIds(state)),
    [isGameInputPaused, state],
  );

  const crushingTargetIds = useMemo(
    () =>
      armedAction === 'crushing_blow' ? getCrushingBlowTargets(state) : EMPTY_TILE_SET,
    [armedAction, state],
  );

  const stunTargetIds = useMemo(
    () =>
      armedAction === 'warrior_stun' || armedAction === 'banish_scroll'
        ? getWarriorStunTargets(state)
        : EMPTY_TILE_SET,
    [armedAction, state],
  );

  const teleportTargetIds = EMPTY_TILE_SET;

  const dispelTargetIds = useMemo(
    () =>
      armedAction === 'mage_dispel' || armedAction === 'dispel_scroll'
        ? getDispelTargets(state)
        : EMPTY_TILE_SET,
    [armedAction, state],
  );

  const venomTargetIds = useMemo(
    () => (armedAction === 'venom_vial' ? getVenomVialTargets(state) : EMPTY_TILE_SET),
    [armedAction, state],
  );

  const runeTargetIds = useMemo(
    () => (armedAction === 'rune_seal' ? getRuneSealTargets(state) : EMPTY_TILE_SET),
    [armedAction, state],
  );

  const clericHealTargetIds = useMemo(
    () =>
      armedAction === 'cleric_heal' ? getClericHealTargets(state) : EMPTY_TILE_SET,
    [armedAction, state],
  );

  const devSandbox = useMemo(() => {
    if (!import.meta.env.DEV) return undefined;
    const activateDev = () => {
      devSandboxActiveRef.current = true;
      runStartedAtRef.current = null;
      runReportedRef.current = true;
      setIsDeathMinimized(false);
      setIsExitConfirmOpen(false);
      setMagicWellPrompt(null);
      setArmedAction(null);
    };
    return {
      applyPreset: (mode: 'shop' | 'shop-ghost' | 'levelup' | 'affixes' | 'miniboss' | 'boss', bossOverride?: string) => {
        activateDev();
        if (mode === 'miniboss') {
          const base = createFloor({
            floor: 3,
            seed: 31122,
            heroName: 'Tester',
            job: 'WARRIOR',
            floorConfig: {
              biomeId: 'SPORE_SWAMP',
              biomeTier: 2,
              miniBossOverride: bossOverride ?? 'giant_turtle',
            },
          });
          const mb = base.multiTileBosses?.find((b) => b.kind === 'MINIBOSS');
          const room = base.rooms.find((r) => r.roomId === mb?.roomId);
          const nextGrid = base.grid.map((row) => row.map((tile) => ({ ...tile })));
          let heroPos = { ...base.hero.position };
          if (mb && room) {
            for (let r = room.row; r < room.row + room.height; r += 1) {
              for (let c = room.col; c < room.col + room.width; c += 1) {
                const t = nextGrid[r]?.[c];
                if (t && t.category !== 'VOID') {
                  t.visibility = 'revealed';
                  t.sealed = false;
                }
              }
            }
            const entrance = room.entrances[0];
            if (entrance && nextGrid[entrance.row]?.[entrance.col]) {
              nextGrid[entrance.row][entrance.col].visibility = 'revealed';
              heroPos = { ...entrance };
            } else {
              heroPos = { row: Math.max(0, mb.originRow - 1), col: mb.originCol };
            }
            const firstFlank = mb.flanks[0];
            if (firstFlank && nextGrid[firstFlank.row]?.[firstFlank.col]?.monster) {
              nextGrid[firstFlank.row][firstFlank.col].monster = {
                ...nextGrid[firstFlank.row][firstFlank.col].monster!,
                revealLevel: 'full',
              };
            }
          }
          const hero: GameState['hero'] = {
            ...base.hero,
            position: heroPos,
            level: 7,
            power: 7,
            perception: 3,
            maxHp: 6,
            hp: 6,
            maxMana: 5,
            mana: 5,
            lockpicks: 4,
            inventorySlots: 6,
            inventory: ['venom_vial', 'dispel_scroll', 'banish_scroll'],
          };
          const updatedBosses = base.multiTileBosses?.map((b) =>
            mb && b.id === mb.id ? { ...b, silhouetteRevealed: true } : b,
          );
          setState({
            ...base,
            grid: nextGrid,
            multiTileBosses: updatedBosses,
            hero,
            party: [hero],
            status: 'playing',
          });
          setScreen('playing');
          return;
        }
        if (mode === 'boss') {
          const base = createFloor({
            floor: 5,
            seed: 51199,
            heroName: 'Tester',
            job: 'WARRIOR',
            expeditionLength: 'SHORT',
            floorConfig: {
              biomeId: 'VOLCANIC_ABYSS',
              biomeTier: 4,
              bossOverride: bossOverride ?? 'red_dragon',
            },
          });
          const boss = base.multiTileBosses?.find((b) => b.kind === 'BOSS');
          const room = base.rooms.find((r) => r.roomId === boss?.roomId);
          const nextGrid = base.grid.map((row) => row.map((tile) => ({ ...tile })));
          let heroPos = { ...base.hero.position };
          let updatedBosses = base.multiTileBosses?.map((b) => ({
            ...b,
            coreMonster: { ...b.coreMonster, bossAltarPowerBonus: 0, bossAltarPowerCount: 0, bossAltarTraits: [], abilities: [] },
          }));
          if (boss && room) {
            for (let r = room.row; r < room.row + room.height; r += 1) {
              for (let c = room.col; c < room.col + room.width; c += 1) {
                const t = nextGrid[r]?.[c];
                if (t && t.category !== 'VOID') {
                  t.visibility = 'revealed';
                  t.sealed = false;
                }
              }
            }
            for (const ent of room.entrances) {
              if (nextGrid[ent.row]?.[ent.col]) {
                nextGrid[ent.row][ent.col].visibility = 'revealed';
              }
            }
            // Defeat 3 of 4 limbs; leave ONLY the first limb alive with low POD so 1 step triggers Phase 2!
            boss.flanks.forEach((f, idx) => {
              const ft = nextGrid[f.row]?.[f.col];
              if (!ft || !ft.monster) return;
              if (idx === 0) {
                ft.monster = {
                  ...ft.monster,
                  power: 3,
                  bossBasePower: 3,
                  bossAltarPowerBonus: 0,
                  bossAltarTraits: [],
                  abilities: [],
                  revealLevel: 'full',
                  defeated: false,
                };
                heroPos = { row: f.row, col: Math.max(0, f.col - 1) };
              } else {
                ft.monster = {
                  ...ft.monster,
                  defeated: true,
                  revealLevel: 'full',
                };
              }
            });
            updatedBosses = updatedBosses?.map((b) =>
              b.id === boss.id ? { ...b, silhouetteRevealed: true } : b,
            );
          }
          const hero: GameState['hero'] = {
            ...base.hero,
            position: heroPos,
            level: 7,
            power: 10,
            perception: 5,
            maxHp: 8,
            hp: 8,
            maxMana: 6,
            mana: 6,
            shield: 1,
            lockpicks: 6,
            inventorySlots: 6,
            inventory: ['health_potion', 'mana_potion', 'venom_vial'],
          };
          setState({
            ...base,
            grid: nextGrid,
            multiTileBosses: updatedBosses,
            floorMechanics: {
              ...base.floorMechanics,
              ritualAltarsRemaining: 0,
            },
            hero,
            party: [hero],
            status: 'playing',
          });
          setScreen('playing');
          return;
        }
        if (mode === 'affixes') {
          const base = createFloor({
            floor: 4,
            seed: 40404,
            heroName: 'Tester',
            job: 'MAGE',
          });
          const roomId = 'room-affix-lab';
          const size = 9;
          const grid: GameState['grid'] = [];
          for (let r = 0; r < size; r += 1) {
            const rowTiles = [];
            for (let c = 0; c < size; c += 1) {
              const isInside = r >= 1 && r <= 7 && c >= 1 && c <= 7;
              rowTiles.push({
                id: `${r}-${c}`,
                row: r,
                col: c,
                category: (isInside ? 'EMPTY' : 'VOID') as GameState['grid'][number][number]['category'],
                roomId: isInside ? roomId : undefined,
                visibility: (isInside ? 'revealed' : 'hidden') as GameState['grid'][number][number]['visibility'],
                sealed: false,
                disarmed: false,
                destroyed: false,
                collected: false,
                radarScanned: false,
                runeVariant: (r * 3 + c) % 8,
                crackVariant: (r + c * 2) % 6,
                signals: { danger: 0, exit: 0, powerup: 0, total: 0, color: 'none' as const },
              });
            }
            grid.push(rowTiles);
          }

          const pickDef = (id: string) =>
            MONSTER_CATALOG.find((m) => m.id === id) ?? MONSTER_CATALOG[0];
          const placements: Array<{
            r: number;
            c: number;
            id: string;
            traits: GameState['grid'][number][number]['monster'] extends { abilities: infer A } | undefined
              ? NonNullable<A>
              : never;
          }> = [
            { r: 2, c: 2, id: 'goblin_stalker', traits: ['ELITE'] },
            { r: 2, c: 4, id: 'abyss_golem', traits: ['CHAMPION'] },
            { r: 2, c: 6, id: 'runic_skeleton', traits: ['COMMANDER'] },
            { r: 6, c: 2, id: 'void_wraith', traits: ['AMBUSHER'] },
            { r: 6, c: 4, id: 'crystal_mimic', traits: ['TRAPMASTER'] },
            { r: 6, c: 6, id: 'slime_indigo', traits: ['AVATAR'] },
          ];
          for (const p of placements) {
            const inst = createMonsterInstance(pickDef(p.id), p.traits);
            inst.revealLevel = 'full';
            grid[p.r][p.c].category = 'DANGER';
            grid[p.r][p.c].dangerSubtype = 'MONSTER';
            grid[p.r][p.c].monster = inst;
          }

          // Place 2 revealed/scanned NORMAL traps so TRAPMASTER upgrades them live
          for (const tc of [
            { r: 4, c: 2 },
            { r: 4, c: 6 },
          ]) {
            grid[tc.r][tc.c].category = 'DANGER';
            grid[tc.r][tc.c].dangerSubtype = 'TRAP';
            grid[tc.r][tc.c].trapVariant = 'NORMAL';
            grid[tc.r][tc.c].radarScanned = true;
            grid[tc.r][tc.c].visibility = 'revealed';
          }

          // Place EXIT portal in top-right interior corner
          grid[1][7].category = 'EXIT';

          recalculateRoomAffixAuras(grid, roomId);
          computeRadarSignals(grid);

          const hero: GameState['hero'] = {
            ...base.hero,
            job: 'MAGE',
            level: 5,
            position: { row: 4, col: 4 },
            power: 4,
            perception: 4,
            maxHp: 5,
            hp: 5,
            maxMana: 6,
            mana: 6,
            lockpicks: 6,
            gold: 100,
            inventorySlots: 6,
            inventory: ['dispel_scroll', 'dispel_scroll', 'banish_scroll', 'mana_potion'],
            pendingLevelUps: 0,
            pendingLevelUpLevels: [],
          };

          setState({
            ...base,
            floor: 4,
            grid,
            rooms: [
              {
                id: 0,
                roomId,
                row: 1,
                col: 1,
                height: 7,
                width: 7,
                center: { row: 4, col: 4 },
                bounds: { x: 1, y: 1, width: 7, height: 7 },
                role: 'MINIBOSS',
                connectedRoomIds: [],
                entrances: [],
                biomeEffect: null,
                effectActive: false,
              },
            ],
            exitCoord: { row: 1, col: 7 },
            floorMechanics: {
              ...base.floorMechanics,
              portalSealed: false,
              portalSealsTotal: 0,
              portalSealsBroken: 0,
              portalKeyCollected: true,
              portalHidden: false,
              portalRevealed: true,
              isBossFloor: false,
              bossDefeated: true,
              ritualAltarsTotal: 0,
              ritualAltarsRemaining: 0,
            },
            status: 'playing',
            hero,
            party: [hero],
            shopOffers: [],
          });
          setIsLevelUpModalOpen(false);
          setScreen('playing');
          return;
        }
        const isGhostPreset = mode === 'shop-ghost';
        const base = createFloor({
          floor: 2,
          seed: 10101,
          heroName: 'Tester',
          job: 'WARRIOR',
        });
        const hero = {
          ...base.hero,
          level: 3,
          power: 3,
          perception: 2,
          maxHp: 4,
          hp: isGhostPreset ? 0 : 4,
          maxMana: 4,
          mana: isGhostPreset ? 0 : 3,
          isGhost: isGhostPreset,
          gold: isGhostPreset ? 80 : 120,
          inventorySlots: 6,
          inventory: isGhostPreset
            ? (['power_elixir', 'radar_scroll', 'recovery_potion'] as GameState['hero']['inventory'])
            : (['health_potion', 'power_elixir', 'venom_vial'] as GameState['hero']['inventory']),
          pendingLevelUps: mode === 'levelup' ? 1 : 0,
          pendingLevelUpLevels: mode === 'levelup' ? [4] : [],
        };
        const offers = rollShopOffers(createSeededRNG(20261), 3, hero);
        const withShop = { ...hero, shopInventory: offers, shopReady: false };
        setState({
          ...base,
          status: mode === 'levelup' ? 'playing' : 'floor_cleared',
          hero: withShop,
          party: [withShop],
          shopOffers: offers,
          lastFloorClearXp: 4,
          lastFloorClearGold: 26,
        });
        setIsLevelUpModalOpen(mode === 'levelup');
        setScreen('playing');
      },
      loadBiomePreset: (biomeId: BiomeId, tier: BiomeTier) => {
        activateDev();
        const floorNum = tier <= 2 ? 4 : tier <= 4 ? 8 : 12;
        const base = createFloor({
          floor: floorNum,
          seed: 70700 + tier * 31 + biomeId.length,
          heroName: 'Tester',
          job: 'MAGE',
          floorConfig: {
            biomeId,
            biomeTier: tier,
          },
        });
        const nextGrid = base.grid.map((row) => row.map((tile) => ({ ...tile })));
        const affectedRoom = base.rooms.find((r) => r.effectActive);
        let heroPos = { ...base.hero.position };
        if (affectedRoom) {
          const isDarkCatacombs =
            biomeId === 'CATACOMBS' &&
            Boolean(affectedRoom.effectActive) &&
            (affectedRoom.biomeEffects?.includes('DARKNESS') ||
              affectedRoom.biomeEffect === 'DARKNESS');
          let placed = false;
          if (isDarkCatacombs && affectedRoom.entrances.length > 0) {
            const ent = affectedRoom.entrances[0];
            if (nextGrid[ent.row]?.[ent.col] && nextGrid[ent.row][ent.col].category !== 'VOID') {
              nextGrid[ent.row][ent.col].visibility = 'revealed';
              heroPos = { ...ent };
              placed = true;
            }
          }
          for (let r = affectedRoom.row; r < affectedRoom.row + affectedRoom.height; r += 1) {
            for (let c = affectedRoom.col; c < affectedRoom.col + affectedRoom.width; c += 1) {
              const t = nextGrid[r]?.[c];
              if (!t || t.category === 'VOID') continue;
              t.visibility = 'revealed';
              t.sealed = false;
              if (t.dangerSubtype === 'MONSTER' && t.monster) {
                t.monster = { ...t.monster, revealLevel: 'full' };
              }
              if (t.dangerSubtype === 'LAVA') {
                t.radarScanned = true;
              }
              if (!placed && t.category === 'EMPTY' && !t.brokenIce) {
                heroPos = { row: r, col: c };
                placed = true;
              }
            }
          }
          // Reveal any biome_altar linked to this affected room
          for (const row of nextGrid) {
            for (const t of row) {
              if (
                t.specialFeature?.kind === 'biome_altar' &&
                t.specialFeature.targetRoomId === affectedRoom.roomId
              ) {
                t.visibility = 'revealed';
              }
            }
          }
          // v0.14.3 DEV Preset: In FROZEN_PEAK tier >= 3, guarantee at least one revealed mirror points to a revealed living monster (dist=1)
          if (biomeId === 'FROZEN_PEAK' && tier >= 3) {
            const roomMirrors: typeof nextGrid[number] = [];
            const roomMonsters: typeof nextGrid[number] = [];
            for (let r = affectedRoom.row; r < affectedRoom.row + affectedRoom.height; r += 1) {
              for (let c = affectedRoom.col; c < affectedRoom.col + affectedRoom.width; c += 1) {
                const t = nextGrid[r]?.[c];
                if (!t || t.category === 'VOID') continue;
                if (t.isMirrorTile) roomMirrors.push(t);
                if (isTileLivingMonster(t) && !t.multiTileRef) roomMonsters.push(t);
              }
            }
            const hasMonsterMirror = roomMirrors.some((m) => {
              if (!m.mirrorDir) return false;
              const d = m.mirrorDir === 'N' ? [-1, 0] : m.mirrorDir === 'S' ? [1, 0] : m.mirrorDir === 'E' ? [0, 1] : [0, -1];
              const adj = nextGrid[m.row + d[0]]?.[m.col + d[1]];
              return Boolean(adj && isTileLivingMonster(adj) && !adj.multiTileRef);
            });
            if (!hasMonsterMirror && roomMonsters.length > 0) {
              const targetMon = roomMonsters[0];
              const dirs: ReadonlyArray<[number, number]> = [[-1, 0], [1, 0], [0, -1], [0, 1]];
              for (const [dr, dc] of dirs) {
                const cand = nextGrid[targetMon.row + dr]?.[targetMon.col + dc];
                if (!cand || cand.category !== 'EMPTY' || cand.roomId !== affectedRoom.roomId) continue;
                const dir = coordDeltaToMirrorDir(cand, targetMon);
                if (!dir) continue;
                cand.isMirrorTile = true;
                cand.mirrorDir = dir;
                cand.mirrorSource = { row: targetMon.row, col: targetMon.col };
                cand.visibility = 'revealed';
                break;
              }
            }
            computeRadarSignals(nextGrid, base.rooms);
          }
        }
        const hero: GameState['hero'] = {
          ...base.hero,
          position: heroPos,
          level: 5,
          power: 5,
          perception: 4,
          maxHp: 6,
          hp: 6,
          maxMana: 6,
          mana: 6,
          lockpicks: 6,
          inventorySlots: 6,
          inventory: ['mana_potion', 'health_potion', 'radar_scroll', 'dispel_scroll'],
        };
        setState({
          ...base,
          grid: nextGrid,
          hero,
          party: [hero],
          status: 'playing',
        });
        setIsLevelUpModalOpen(false);
        setScreen('playing');
      },
      openShop: () => {
        activateDev();
        setState((prev) => {
          const offers = rollShopOffers(
            createSeededRNG(Date.now() & 0xffff),
            prev.floor + 1,
            prev.hero,
          );
          const hero = { ...prev.hero, shopInventory: offers, shopReady: false };
          return {
            ...prev,
            status: 'floor_cleared',
            hero,
            party: [hero],
            shopOffers: offers,
          };
        });
        setIsLevelUpModalOpen(false);
        setScreen('playing');
      },
      addGold: (amount: number) => {
        activateDev();
        setState((prev) => {
          const hero = { ...prev.hero, gold: prev.hero.gold + amount };
          return { ...prev, hero, party: [hero] };
        });
      },
      grantLevelUp: () => {
        activateDev();
        setState((prev) => {
          const xpRes = grantXp(prev.hero, prev.hero.xpToNextLevel);
          return { ...prev, hero: xpRes.hero, party: [xpRes.hero] };
        });
        setIsLevelUpModalOpen(true);
      },
      nextFloor: () => {
        activateDev();
        setState((prev) =>
          finishShopAndDescend({ ...prev, status: 'floor_cleared' }),
        );
        setScreen('playing');
      },
      giveKingAndGear: () => {
        activateDev();
        setState((prev) => {
          const desired = [
            'kings_gem',
            'runic_sword',
            'arcane_lenses',
            'runic_armor',
            'magic_crown',
          ] as GameState['hero']['inventory'];
          const maxSlots = Math.max(prev.hero.inventorySlots, 8);
          const nextInv = [...prev.hero.inventory];
          for (const item of desired) {
            if (nextInv.length < maxSlots) nextInv.push(item);
          }
          const hero = { ...prev.hero, inventorySlots: maxSlots, inventory: nextInv };
          return { ...prev, hero, party: [hero] };
        });
      },
      toggleGhostMode: () => {
        activateDev();
        setState((prev) => {
          const nextGhost = !prev.hero.isGhost;
          const nextBaseHero = {
            ...prev.hero,
            isGhost: nextGhost,
            hp: nextGhost ? 0 : Math.max(1, prev.hero.maxHp),
          };
          const offers =
            prev.status === 'floor_cleared'
              ? rollShopOffers(createSeededRNG(Date.now() & 0xffff), prev.floor + 1, nextBaseHero)
              : prev.shopOffers;
          const hero =
            prev.status === 'floor_cleared'
              ? { ...nextBaseHero, shopInventory: offers, shopReady: false }
              : nextBaseHero;
          return {
            ...prev,
            hero,
            party: [hero],
            shopOffers: offers,
          };
        });
      },
    };
  }, []);

  return {
    state,
    visualHeroPosition,
    screen,
    isTutorialOpen,
    isLogDrawerOpen,
    isLevelUpModalOpen,
    isDeathMinimized,
    isCombatAnimating,
    lastHeroName,
    lastJob,
    lastExpeditionLength,
    armedAction,
    hero3x3TileIds,
    disarmableTileIds,
    crushingTargetIds,
    stunTargetIds,
    teleportTargetIds,
    dispelTargetIds,
    venomTargetIds,
    runeTargetIds,
    clericHealTargetIds,
    walkPulse,
    walkDustFx,
    damagePulse,
    clashShakePulse,
    shieldBreakPulse,
    powerCastPulse,
    phoenixPulse,
    combatSequence,
    stunExpelFx,
    disarmFx,
    areaPulse,
    lockpickPulse,
    manaPulse,
    sealedBlockedTileId,
    feedbacks,
    floorBanner,
    dismissFloorBanner,
    edgeHint,
    isExitConfirmOpen,
    isPortalSealedModalOpen,
    magicWellPrompt,
    isTutorialFloor,
    tutorialStep,
    isTutorialCompleteOpen,
    openSetupFromMenu,
    startTutorialFloor,
    skipTutorialFloor,
    handleInspectMonster,
    returnToMenu,
    openTutorial,
    closeTutorial,
    toggleLogDrawer,
    closeLogDrawer,
    openLevelUpModal,
    closeLevelUpModal,
    minimizeDeathOverlay,
    restoreDeathOverlay,
    startExpedition,
    handleContinueEndless,
    openNewRunModal,
    handleTileLeftClick,
    handleTileRightClick,
    handleDirectDisarmTile,
    handleRemoveSealTile,
    handleToggleRuneSeal,
    handleToggleDisarmMode,
    handleCancelArmedAction,
    handleTriggerAbility,
    handleVirtualDirDown,
    handleVirtualDirUp,
    handleVirtualDirCancel,
    handleUseInventorySlot,
    handlePoisonInventorySlot,
    handleDropInventorySlot,
    handleChooseLevelUp,
    handleChooseStartingSupply,
    handleChooseCampfire,
    handleBuyShopOffer,
    handleSellShopSlot,
    handleFinishShop,
    kingsGemSlot,
    confirmKingsGemStat,
    cancelKingsGemModal,
    handleConfirmExit,
    handleCancelExit,
    handleClosePortalSealed,
    handleDrinkMagicWell,
    handleLeaveMagicWell,
    devSandbox,
  };
}
