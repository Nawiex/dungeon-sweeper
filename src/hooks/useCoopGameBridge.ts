import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '../i18n/I18nProvider';
import {
  COMBAT_BALANCE,
  MOVEMENT_BALANCE,
  audioSystem,
  canRogueAlchemyPoison,
  getClericHealTargets,
  getCrushingBlowTargets,
  getDisarmableTileIds,
  getDispelTargets,
  getHero3x3TileIds,
  getJobAbility,
  getJobDefinition,
  getRuneSealTargets,
  getVenomVialTargets,
  getWarriorStunTargets,
  isInBounds,
  isTileActiveTrap,
  isTileLivingMonster,
} from '../engine';
import type {
  AbilityId,
  CampfireSupplyId,
  Coord,
  GameState,
  HeroFacing,
  HeroState,
  JobId,
  LevelUpChoice,
  MonsterVisualId,
} from '../engine';
import type { ArmedActionId } from '../components/ActionDock';
import type {
  FloorEventBannerData,
  FloorEventBannerTone,
  OffscreenEdgeHint,
} from '../components/FloorEventBanner';
import type { ActiveCombatSequence, PowerCastPulse } from '../components/HeroAvatar';
import type {
  AreaPulseFx,
  DisarmFx,
  FeedbackTone,
  FloatingFeedback,
  StunExpelFx,
  WalkDustFx,
} from './useDungeonGame';
import type { UseMultiplayerLobbyResult } from './useMultiplayerLobby';
import { getGameplayEventSoundCues } from '../utils/gameplayAudio';

const JOB_COLOR_HEX: Record<JobId, string> = {
  WARRIOR: '#ff4d79',
  ROGUE: '#2ceaa3',
  MAGE: '#c084fc',
  CLERIC: '#fde047',
};

interface DirCommand {
  dRow: number;
  dCol: number;
  facing: HeroFacing;
}

interface PredictedStep {
  seq: number;
  from: Coord;
  to: Coord;
  facing: HeroFacing;
  sentAt: number;
}

const MAX_PREDICTED_STEPS = 3;
const HIGH_PING_THRESHOLD_MS = 110;
const PREDICTION_RECONCILE_TIMEOUT_MS = 520;
const ROLLBACK_INPUT_LOCK_MS = 160;
const EMPTY_TILE_SET = new Set<string>();

function getDynamicAutoRepeatMs(pingMs: number | null): number {
  if (pingMs === null || pingMs < HIGH_PING_THRESHOLD_MS) {
    return MOVEMENT_BALANCE.autoRepeatIntervalMs;
  }
  return Math.min(260, Math.max(MOVEMENT_BALANCE.autoRepeatIntervalMs, Math.round(pingMs + 45)));
}

function getMaxInFlightMoves(pingMs: number | null): number {
  return pingMs !== null && pingMs >= HIGH_PING_THRESHOLD_MS ? 1 : MAX_PREDICTED_STEPS;
}

function getDynamicReconcileTimeoutMs(pingMs: number | null): number {
  if (pingMs === null) return PREDICTION_RECONCILE_TIMEOUT_MS;
  return Math.max(PREDICTION_RECONCILE_TIMEOUT_MS, Math.round(pingMs * 3 + 200));
}

function keyToDir(eventKey: string): DirCommand | null {
  const lower = eventKey.toLowerCase();
  if (lower === 'w' || eventKey === 'ArrowUp') return { dRow: -1, dCol: 0, facing: 'UP' };
  if (lower === 's' || eventKey === 'ArrowDown') return { dRow: 1, dCol: 0, facing: 'DOWN' };
  if (lower === 'a' || eventKey === 'ArrowLeft') return { dRow: 0, dCol: -1, facing: 'LEFT' };
  if (lower === 'd' || eventKey === 'ArrowRight') return { dRow: 0, dCol: 1, facing: 'RIGHT' };
  return null;
}

function sameCoord(a: Coord, b: Coord): boolean {
  return a.row === b.row && a.col === b.col;
}

/**
 * Hito 7.2 Tactical Anti-Suicide Brake (Multiplayer):
 * Continuous held-key auto-advance may ONLY walk onto tiles that are ALREADY revealed,
 * safe (no hidden tile, monster, trap, or EXIT), and unoccupied by any living ally.
 */
function isCoopTileSafeForAutoAdvance(
  state: GameState,
  basePos: Coord,
  dir: DirCommand,
): boolean {
  const target: Coord = {
    row: basePos.row + dir.dRow,
    col: basePos.col + dir.dCol,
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

  const occupiedByAlly = state.party.some(
    (m) => !m.isGhost && m.id !== state.hero.id && sameCoord(m.position, target),
  );
  return !occupiedByAlly;
}

interface UseCoopGameBridgeOptions {
  mp: UseMultiplayerLobbyResult;
  isTutorialOpen: boolean;
  isLogDrawerOpen: boolean;
  isTouchMode?: boolean;
  closeLogDrawer: () => void;
}

export interface UseCoopGameBridgeResult {
  visualHeroPosition: Coord;
  armedAction: ArmedActionId | null;
  isCombatAnimating: boolean;
  isLevelUpModalOpen: boolean;
  isDeathMinimized: boolean;
  phoenixPickerSlot: number | null;
  fallenAllies: HeroState[];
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
  allyDamagePulses: Record<string, number>;
  rollbackPulse: number;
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
  openLevelUpModal: () => void;
  closeLevelUpModal: () => void;
  minimizeDeathOverlay: () => void;
  restoreDeathOverlay: () => void;
  confirmPhoenixRevive: (allyId: string) => void;
  cancelPhoenixRevive: () => void;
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
}

export function useCoopGameBridge({
  mp,
  isTutorialOpen,
  isLogDrawerOpen,
  isTouchMode = false,
  closeLogDrawer,
}: UseCoopGameBridgeOptions): UseCoopGameBridgeResult {
  const { t, lang } = useI18n();
  const tRef = useRef(t);
  tRef.current = t;
  const localeRef = useRef(lang);
  localeRef.current = lang;
  const state = mp.gameState;
  const isTouchModeRef = useRef(isTouchMode);
  isTouchModeRef.current = isTouchMode;

  const [armedAction, setArmedAction] = useState<ArmedActionId | null>(null);
  const armedVenomSlotRef = useRef<number | null>(null);
  const armedConsumableSlotRef = useRef<number | null>(null);
  const [kingsGemSlot, setKingsGemSlot] = useState<number | null>(null);
  const [isLevelUpModalOpen, setIsLevelUpModalOpen] = useState(false);
  const [isExitConfirmOpen, setIsExitConfirmOpen] = useState(false);
  const [isPortalSealedModalOpen, setIsPortalSealedModalOpen] = useState(false);
  const [magicWellPrompt, setMagicWellPrompt] = useState<{
    coord: Coord;
    hp: number;
    mana: number;
  } | null>(null);
  const [isDeathMinimized, setIsDeathMinimized] = useState(false);
  const [phoenixPickerSlot, setPhoenixPickerSlot] = useState<number | null>(null);
  const [ghostSpectatePos, setGhostSpectatePos] = useState<Coord | null>(null);
  const [predictedPos, setPredictedPos] = useState<Coord | null>(null);

  // FX states
  const [walkPulse, setWalkPulse] = useState(0);
  const [walkDustFx, setWalkDustFx] = useState<WalkDustFx | null>(null);
  const [damagePulse, setDamagePulse] = useState(0);
  const [allyDamagePulses, setAllyDamagePulses] = useState<Record<string, number>>({});
  const [rollbackPulse, setRollbackPulse] = useState(0);
  const [clashShakePulse, setClashShakePulse] = useState(0);
  const [shieldBreakPulse, setShieldBreakPulse] = useState(0);
  const [lockpickPulse, setLockpickPulse] = useState(0);
  const [manaPulse, setManaPulse] = useState(0);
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

  const fxIdRef = useRef(0);
  const notifTimerRef = useRef<number | null>(null);
  const currentBannerRef = useRef<FloorEventBannerData | null>(null);
  const pendingBannerRef = useRef<FloorEventBannerData | null>(null);
  const lastNotifRef = useRef<{ key: string; at: number }>({ key: '', at: 0 });
  const lastMoveTimeRef = useRef(0);
  const lastNetMoveSentAtRef = useRef(0);
  const lastProcessedStateRef = useRef<GameState | null>(null);
  const combatTimersRef = useRef<number[]>([]);
  // Hito 7.1 + 7.2 + 8D: Client-side prediction queue with moveSeq, dynamic ping pacing & 160ms rollback brake
  const stateRef = useRef<GameState | null>(state);
  stateRef.current = state;
  const pingMsRef = useRef<number | null>(mp.pingMs);
  pingMsRef.current = mp.pingMs;
  const moveSeqRef = useRef(0);
  const rollbackLockUntilRef = useRef(0);
  const pendingPredictionsRef = useRef<PredictedStep[]>([]);
  const reconcileTimerRef = useRef<number | null>(null);
  const pressedDirsRef = useRef<DirCommand[]>([]);
  const bufferedDirRef = useRef<DirCommand | null>(null);
  const bufferTimerRef = useRef<number | null>(null);
  const dasTimerRef = useRef<number | null>(null);
  const autoRepeatTimerRef = useRef<number | null>(null);

  const clearPredictions = useCallback(() => {
    pendingPredictionsRef.current = [];
    if (reconcileTimerRef.current !== null) {
      window.clearTimeout(reconcileTimerRef.current);
      reconcileTimerRef.current = null;
    }
    setPredictedPos(null);
  }, []);

  const stopAutoAdvanceTimers = useCallback(() => {
    if (dasTimerRef.current !== null) {
      window.clearTimeout(dasTimerRef.current);
      dasTimerRef.current = null;
    }
    if (autoRepeatTimerRef.current !== null) {
      window.clearTimeout(autoRepeatTimerRef.current);
      autoRepeatTimerRef.current = null;
    }
  }, []);

  const clearBuffer = useCallback(() => {
    bufferedDirRef.current = null;
    if (bufferTimerRef.current !== null) {
      window.clearTimeout(bufferTimerRef.current);
      bufferTimerRef.current = null;
    }
  }, []);

  const clearInputQueue = useCallback(() => {
    pressedDirsRef.current = [];
    clearBuffer();
    stopAutoAdvanceTimers();
  }, [clearBuffer, stopAutoAdvanceTimers]);

  const clearCombatTimers = useCallback(() => {
    for (const tid of combatTimersRef.current) {
      window.clearTimeout(tid);
    }
    combatTimersRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      clearCombatTimers();
      clearPredictions();
      clearInputQueue();
      if (notifTimerRef.current !== null) {
        window.clearTimeout(notifTimerRef.current);
        notifTimerRef.current = null;
      }
    };
  }, [clearCombatTimers, clearInputQueue, clearPredictions]);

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

      const id = ++fxIdRef.current;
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

  // Ensure BGM is running once in coop dungeon
  useEffect(() => {
    if (mp.view === 'in_game' && state) {
      audioSystem.unlockFromUserGesture();
    }
  }, [mp.view, state]);

  // Auto-close level-up modal when all pending level-ups are spent
  useEffect(() => {
    if (!state || state.hero.pendingLevelUps === 0) {
      setIsLevelUpModalOpen(false);
    }
  }, [state]);

  // Reset Ghost camera / death overlay / predictions ONLY when floor, status, or life/portal-lock actually changes.
  // Hotfix: NEVER close Portal / Magic Well modals due to unrelated server `room_state` / `game_state` re-syncs!
  useEffect(() => {
    clearPredictions();
    if (!state) {
      setGhostSpectatePos(null);
      setIsDeathMinimized(false);
      setIsExitConfirmOpen(false);
      setIsPortalSealedModalOpen(false);
      setMagicWellPrompt(null);
      setArmedAction(null);
      setPhoenixPickerSlot(null);
      clearAllNotifications();
      clearInputQueue();
      return;
    }
    if (!state.hero.isGhost && state.status !== 'lost') {
      setGhostSpectatePos(null);
      setIsDeathMinimized(false);
    }
    if (state.status !== 'playing' || state.hero.isGhost || state.hero.atExitPortal) {
      setIsExitConfirmOpen(false);
      setIsPortalSealedModalOpen(false);
    }
    if (state.status !== 'playing' || state.hero.isGhost) {
      setMagicWellPrompt(null);
    }
    if (state.status !== 'playing') {
      setArmedAction(null);
      setPhoenixPickerSlot(null);
      clearInputQueue();
      // Hito 6.2: Strictly close LevelUpModal & clear any residual combat lock on floor_cleared / lost
      if (state.status === 'floor_cleared' || state.status === 'starting_supply') {
        setIsLevelUpModalOpen(false);
        clearCombatTimers();
        setCombatSequence(null);
      }
    }
  }, [
    clearCombatTimers,
    clearInputQueue,
    clearPredictions,
    state?.floor,
    state?.hero.atExitPortal,
    state?.hero.isGhost,
    state?.status,
  ]);

  // Close Magic Well prompt ONLY if the well itself was actually consumed/dried (e.g., by an ally in MP)
  useEffect(() => {
    if (!magicWellPrompt || !state) return;
    const wellTile = state.grid[magicWellPrompt.coord.row]?.[magicWellPrompt.coord.col];
    if (!wellTile || wellTile.category !== 'MAGIC_WELL' || !wellTile.magicWell || wellTile.magicWell.used) {
      setMagicWellPrompt(null);
    }
  }, [magicWellPrompt, state]);

  const pushFeedback = useCallback((coord: Coord, text: string, tone: FeedbackTone) => {
    const id = ++fxIdRef.current;
    setFeedbacks((prev) => [...prev.slice(-6), { id, coord, text, tone }]);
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
    const id = ++fxIdRef.current;
    setEdgeHint({ id, target, label, tone });
    window.setTimeout(() => {
      setEdgeHint((curr) => (curr?.id === id ? null : curr));
    }, 5500);
  }, []);

  const triggerAreaPulse = useCallback((center: Coord, radius: number, color: string) => {
    const id = ++fxIdRef.current;
    setAreaPulse({ id, center, radius, color });
    window.setTimeout(() => {
      setAreaPulse((curr) => (curr?.id === id ? null : curr));
    }, 780);
  }, []);

  const triggerWalkDust = useCallback((at: Coord) => {
    const id = ++fxIdRef.current;
    setWalkDustFx({ id, at });
    window.setTimeout(() => {
      setWalkDustFx((curr) => (curr?.id === id ? null : curr));
    }, 440);
  }, []);

  const triggerPowerWave = useCallback((job: JobId) => {
    const id = ++fxIdRef.current;
    setPowerCastPulse({ id, job });
    window.setTimeout(() => {
      setPowerCastPulse((curr) => (curr?.id === id ? null : curr));
    }, 640);
  }, []);

  const triggerPhoenixBurst = useCallback((at: Coord) => {
    const id = ++fxIdRef.current;
    setPhoenixPulse({ id, at });
    window.setTimeout(() => {
      setPhoenixPulse((curr) => (curr?.id === id ? null : curr));
    }, 1150);
  }, []);

  const triggerDisarmFx = useCallback((from: Coord, to: Coord, success: boolean) => {
    const id = ++fxIdRef.current;
    setDisarmFx({ id, from, to, success });
    window.setTimeout(() => {
      setDisarmFx((curr) => (curr?.id === id ? null : curr));
    }, 620);
  }, []);

  const triggerStunExpelFx = useCallback((at: Coord, visualId: MonsterVisualId) => {
    const id = ++fxIdRef.current;
    setStunExpelFx({ id, at, visualId });
    window.setTimeout(() => {
      setStunExpelFx((curr) => (curr?.id === id ? null : curr));
    }, 760);
  }, []);

  const startCombatSequence = useCallback(
    (seq: Omit<ActiveCombatSequence, 'id' | 'durationMs' | 'phase'>) => {
      clearCombatTimers();
      const id = ++fxIdRef.current;
      const durationMs = Math.max(1000, Math.min(3000, COMBAT_BALANCE.COMBAT_ANIMATION_MS));
      const phase2At = Math.round(durationMs * 0.42);

      setCombatSequence({ ...seq, id, durationMs, phase: 'attack' });

      const tImpact = window.setTimeout(() => {
        setClashShakePulse((p) => p + 1);
      }, Math.round(durationMs * 0.16));

      const tResolve = window.setTimeout(() => {
        setCombatSequence((curr) => (curr?.id === id ? { ...curr, phase: 'resolve' } : curr));
      }, phase2At);

      const tEnd = window.setTimeout(() => {
        setCombatSequence((curr) => (curr?.id === id ? null : curr));
        combatTimersRef.current = [];
      }, durationMs);

      combatTimersRef.current.push(tImpact, tResolve, tEnd);
    },
    [clearCombatTimers],
  );

  // Process authoritative server events once per received GameState reference
  useEffect(() => {
    if (!state || state === lastProcessedStateRef.current) return;
    const prev = lastProcessedStateRef.current;
    lastProcessedStateRef.current = state;

    const hero = state.hero;
    const heroJob = hero.job;
    const heroPos = hero.position;

    // Hito 7.1: Authoritative Reconciliation against Client-Side Prediction Queue
    const hasInterruptEvent = state.events.some(
      (e) =>
        e.type === 'combat_victory' ||
        e.type === 'combat_bounce' ||
        e.type === 'trap_triggered' ||
        e.type === 'move_blocked' ||
        e.type === 'ability_used' ||
        e.type === 'phoenix_auto_revive' ||
        e.type === 'hero_arrived_exit' ||
        e.type === 'portal_sealed_blocked' ||
        e.type === 'magic_well_arrived' ||
        e.type === 'portal_seal_broken' ||
        e.type === 'portal_revealed' ||
        e.type === 'secret_passage_opened' ||
        e.type === 'hero_entered_portal' ||
        e.type === 'floor_completed' ||
        e.type === 'player_became_ghost',
    );

    // Hito 7.2: Automatically cancel inputBuffer & brake continuous auto-advance on tactical events
    const shouldHaltAutoAdvance =
      hasInterruptEvent ||
      (prev !== null && prev.floor !== state.floor) ||
      state.events.some(
        (e) =>
          (e.type === 'hero_moved' && e.revealedCoords.length > 0) ||
          e.type === 'level_up_ready',
      );
    if (shouldHaltAutoAdvance) {
      clearBuffer();
      stopAutoAdvanceTimers();
    }

    let wasAlreadyPredicted = false;
    const queue = pendingPredictionsRef.current;
    const serverSeq = state.lastProcessedMoveSeq ?? 0;

    const triggerRollbackBrake = () => {
      clearPredictions();
      clearInputQueue();
      rollbackLockUntilRef.current = performance.now() + ROLLBACK_INPUT_LOCK_MS;
      setRollbackPulse((p) => p + 1);
    };

    if (
      hasInterruptEvent ||
      hero.isGhost ||
      hero.atExitPortal ||
      state.status !== 'playing' ||
      (prev && prev.floor !== state.floor)
    ) {
      const hadRejectedPrediction =
        queue.length > 0 && state.events.some((e) => e.type === 'move_blocked');
      if (hadRejectedPrediction) {
        triggerRollbackBrake();
      } else {
        clearPredictions();
      }
    } else if (queue.length > 0) {
      // Hito 8D Smart moveSeq Reconciliation:
      // NEVER overwrite predictedPos with stale server snapshots whose lastProcessedMoveSeq < lastSentMoveSeq!
      const acked = queue.filter((p) => p.seq <= serverSeq);
      const remaining = queue.filter((p) => p.seq > serverSeq);

      if (acked.length > 0) {
        const lastAcked = acked[acked.length - 1];
        if (sameCoord(lastAcked.to, heroPos)) {
          // Server confirmed our predicted step(s)! Pop acknowledged prefix without restarting walk FX.
          wasAlreadyPredicted = true;
          pendingPredictionsRef.current = remaining;
          if (remaining.length === 0) {
            if (reconcileTimerRef.current !== null) {
              window.clearTimeout(reconcileTimerRef.current);
              reconcileTimerRef.current = null;
            }
            setPredictedPos(null);
          } else {
            setPredictedPos(remaining[remaining.length - 1].to);
          }
        } else {
          // Authoritative server rejected or overruled a predicted step (e.g., player-vs-player collision)
          triggerRollbackBrake();
        }
      } else {
        // Stale snapshot (serverSeq < queue[0].seq): keep prediction unless it timed out or server moved unexpectedly
        const prevPos = prev?.hero.position;
        const serverMovedUnexpectedly =
          prevPos &&
          !sameCoord(prevPos, heroPos) &&
          !queue.some((p) => sameCoord(p.to, heroPos));
        const oldestAgeMs = performance.now() - queue[0].sentAt;
        if (serverMovedUnexpectedly || oldestAgeMs > getDynamicReconcileTimeoutMs(pingMsRef.current)) {
          triggerRollbackBrake();
        }
      }
    }

    if (
      !wasAlreadyPredicted &&
      prev &&
      prev.floor === state.floor &&
      !hero.isGhost &&
      !sameCoord(prev.hero.position, heroPos)
    ) {
      setWalkPulse((p) => p + 1);
    }

    for (const event of state.events) {
      for (const cue of getGameplayEventSoundCues(event, state, hero.id)) {
        audioSystem.playSfx(cue.soundId, cue.delayMs);
      }

      switch (event.type) {
        case 'hero_moved':
          if (!(wasAlreadyPredicted && sameCoord(event.to, heroPos))) {
            triggerWalkDust(event.from);
          }
          break;

        case 'hero_arrived_exit':
          if (event.heroId === hero.id) {
            clearInputQueue();
            setArmedAction(null);
            setIsExitConfirmOpen(true);
          }
          break;

        case 'portal_sealed_blocked':
          if (event.heroId === hero.id) {
            clearInputQueue();
            setArmedAction(null);
            setIsPortalSealedModalOpen(true);
          }
          break;

        case 'magic_well_arrived':
          if (event.heroId === hero.id) {
            clearInputQueue();
            setArmedAction(null);
            setMagicWellPrompt({ coord: event.at, hp: event.hp, mana: event.mana });
          }
          break;

        case 'magic_well_drunk': {
          const isLocalDrinker = event.heroId === hero.id;
          if (isLocalDrinker) setManaPulse((p) => p + 1);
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
              ? tr.bannerSealGuardianSub(event.heroName, event.sourceName)
              : tr.bannerSealSwitchSub(event.heroName, event.sourceName),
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
            tr.bannerPortalRevealedSub(event.heroName, event.obeliskName),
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
            tr.bannerSecretSub(event.heroName),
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
          // Hito 8F: Isolate damage shake/flash strictly to the player who took damage
          const isLocalVictim = !event.heroId || event.heroId === hero.id;
          const trapManaDrained = event.manaDrained ?? 0;
          if (isLocalVictim) {
            setDamagePulse((p) => p + 1);
            setClashShakePulse((p) => p + 1);
            if (event.shieldAbsorbed > 0) setShieldBreakPulse((p) => p + 1);
            if (trapManaDrained > 0) setManaPulse((p) => p + 1);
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
          } else if (event.heroId) {
            const victimId = event.heroId;
            setAllyDamagePulses((prevMap) => ({
              ...prevMap,
              [victimId]: (prevMap[victimId] ?? 0) + 1,
            }));
          }
          const baseMsg =
            event.hpLost > 0 ? `-${event.hpLost} HP` : `-${event.shieldAbsorbed} 🛡`;
          const drainSuffix = trapManaDrained > 0 ? ` · -${trapManaDrained} MP` : '';
          pushFeedback(
            event.at,
            `${baseMsg}${drainSuffix}`,
            event.hpLost > 0 ? 'danger' : 'cyan',
          );
          break;
        }

        case 'trap_disarmed':
          triggerDisarmFx(heroPos, event.at, true);
          if (!event.viaShadowHands) setLockpickPulse((p) => p + 1);
          pushFeedback(event.at, `+${event.xpGained} XP`, 'gold');
          break;

        case 'disarm_hit_monster': {
          const isLocalActor = !event.heroId || event.heroId === hero.id;
          if (event.viaShadowHands) {
            triggerDisarmFx(heroPos, event.at, true);
            pushFeedback(event.at, `✦ ${event.monsterName} (${event.power})`, 'cyan');
            if (isLocalActor) {
              pushToast('👁', tRef.current.inGame.toasts.shadowHandsMonster, 'power');
            }
          } else {
            triggerDisarmFx(heroPos, event.at, false);
            if (isLocalActor) setLockpickPulse((p) => p + 1);
            pushFeedback(event.at, `✕ ${event.monsterName} (${event.power})`, 'warning');
          }
          break;
        }

        case 'lockpick_broken': {
          const isLocalActor = !event.heroId || event.heroId === hero.id;
          if (event.viaShadowHands) {
            triggerDisarmFx(heroPos, event.at, true);
            const msg = tRef.current.inGame.toasts.shadowHandsNoTrap;
            pushFeedback(event.at, msg, 'info');
            if (isLocalActor) {
              pushToast('✦', msg, 'power');
            }
          } else {
            triggerDisarmFx(heroPos, event.at, false);
            if (isLocalActor) setLockpickPulse((p) => p + 1);
            pushFeedback(event.at, '✕ Ganzúa rota', 'warning');
          }
          break;
        }

        case 'disarm_blocked':
          if (event.reason === 'cannot_disarm_lava') {
            if (!event.heroId || event.heroId === hero.id) {
              const msg = tRef.current.inGame.biomes.cannotDisarmLava;
              pushFeedback(event.at, msg, 'warning');
              pushToast('🔥', msg, 'power');
            }
          } else if (event.reason === 'no_lockpicks') {
            setLockpickPulse((p) => p + 1);
            pushFeedback(event.at, '¡Sin ganzúas!', 'danger');
          }
          break;

        case 'monster_detected':
          pushFeedback(
            event.at,
            event.level === 'full'
              ? `👁 ${event.monsterName} (PWR ${event.power})`
              : '👁 Monstruo Sombrío (?)',
            'info',
          );
          break;

        case 'rune_seal_cast': {
          const isLocalCaster = !event.heroId || event.heroId === hero.id;
          const tr = tRef.current.inGame.toasts;
          if (isLocalCaster) {
            triggerPowerWave(heroJob);
            setManaPulse((p) => p + 1);
          }
          if (event.mode === 'inspect_hidden') {
            if (event.outcome === 'trap_revealed') {
              pushFeedback(event.at, `⚠ ${tr.runeTrap}`, 'warning');
              if (isLocalCaster) pushToast('✦', tr.runeTrap, 'power');
            } else if (event.outcome === 'full') {
              const label = tr.mageArcaneRuneReveal(event.monsterName ?? '', event.power ?? 1);
              pushFeedback(event.at, `✦ ${label}`, 'cyan');
              if (isLocalCaster) pushToast('✦', label, 'power');
            } else if (event.outcome === 'shadow') {
              pushFeedback(event.at, `✦ ${tr.runeShadow}`, 'info');
              if (isLocalCaster) pushToast('✦', tr.runeShadow, 'power');
            } else if (event.revealedCategory === 'EXIT') {
              pushFeedback(event.at, `✦ ${tr.runePortal}`, 'cyan');
              if (isLocalCaster) pushToast('✦', tr.runePortal, 'power');
            } else if (event.revealedCategory === 'POWERUP') {
              pushFeedback(event.at, `✦ ${tr.runeLoot}`, 'gold');
              if (isLocalCaster) pushToast('✦', tr.runeLoot, 'power');
            } else if (isLocalCaster) {
              pushToast('✦', tr.runeSafe, 'power');
            }
          } else {
            const label = tr.runeMonster(event.monsterName ?? '', event.power ?? 1);
            pushFeedback(event.at, `✦ ${label}`, 'cyan');
            if (isLocalCaster) pushToast('✦', label, 'power');
          }
          break;
        }

        case 'rune_seal_blocked':
          if (!event.heroId || event.heroId === hero.id) {
            pushFeedback(event.at, 'Fuera de alcance', 'warning');
          }
          break;

        case 'mana_insufficient':
          if (!event.heroId || event.heroId === hero.id) {
            setManaPulse((p) => p + 1);
            pushFeedback(event.at, `¡Necesitas ${event.required} MP!`, 'danger');
          }
          break;

        case 'cleric_luck_triggered':
          if (!event.heroId || event.heroId === hero.id) {
            pushFeedback(event.at, `🍀 ${tRef.current.inGame.toasts.clericLuck(event.bonusDetail)}`, 'gold');
          }
          pushToast('🍀', tRef.current.inGame.toasts.clericLuck(event.bonusDetail), 'loot');
          break;

        case 'level_up_ready':
          pushFeedback(heroPos, `★ LV ${event.newLevel}`, 'gold');
          enqueueBanner(tRef.current.inGame.toasts.levelUpReady(event.newLevel), undefined, 'loot', 'normal');
          break;

        case 'level_up_chosen': {
          if (event.heroId && event.heroId !== hero.id) break;
          if (!event.isGhost && event.manaRecovered > 0) {
            setManaPulse((p) => p + 1);
          }
          if (!event.isGhost && (event.hpRecovered > 0 || event.manaRecovered > 0)) {
            const parts: string[] = [];
            if (event.hpRecovered > 0) parts.push(`+${event.hpRecovered} HP`);
            if (event.manaRecovered > 0) parts.push(`+${event.manaRecovered} MP`);
            pushFeedback(heroPos, `✦ ${parts.join(' · ')}`, 'success');
          }
          break;
        }

        case 'ability_unlocked':
          if (!event.heroId || event.heroId === hero.id) {
            pushFeedback(heroPos, `★ ${event.abilityName}`, 'gold');
          }
          break;

        case 'ability_used': {
          const isLocalCaster = !event.heroId || event.heroId === hero.id;
          const isLocalTarget = event.targetHeroId === hero.id;
          const tr = tRef.current.inGame.toasts;
          const casterJob = state.party.find((m) => m.id === event.heroId)?.job ?? heroJob;
          const locAbilityName =
            tRef.current.jobs[casterJob].abilities[event.abilityId]?.name ?? event.abilityName;

          if (isLocalCaster) {
            triggerPowerWave(heroJob);
            setManaPulse((p) => p + 1);
          }
          const jobColor = JOB_COLOR_HEX[casterJob];
          pushFeedback(
            event.at,
            event.abilityId === 'warrior_stun'
              ? `★ ${locAbilityName}`
              : event.abilityId === 'mage_antimagic_shield'
                ? `🛡 ${locAbilityName}`
                : `⚡ ${locAbilityName}`,
            event.abilityId === 'warrior_stun' ? 'gold' : 'cyan',
          );
          if (event.abilityId === 'power_infusion') {
            pushToast('⚡', tr.abilityUsed(locAbilityName, `+1 ${tRef.current.inGame.powerShort}`), 'power');
          } else if (event.abilityId === 'mage_antimagic_shield') {
            pushToast('🛡', tr.antimagicShieldCast, 'power');
          } else if (event.abilityId === 'mage_dispel') {
            if (isLocalCaster || isLocalTarget) {
              const dispelText =
                event.dispelTarget === 'hero'
                  ? tr.dispelHero(event.targetHeroName ?? hero.name)
                  : event.dispelTarget === 'trap'
                    ? tr.dispelTrap
                    : event.roomAuraWeakened && event.dispelledTrait
                      ? tr.dispelWeakenedRoom(event.dispelledTrait)
                      : event.dispelledTrait
                        ? tr.dispelRemovedTrait(event.dispelledTrait)
                        : tr.dispelMonster(event.detail);
              pushToast('✦', dispelText, 'power');
            }
          } else if (isLocalCaster || isLocalTarget) {
            pushToast('⚡', tr.abilityUsed(locAbilityName, event.detail), 'power');
          }

          if (event.abilityId === 'warrior_stun' && event.expelledVisualId) {
            triggerStunExpelFx(event.at, event.expelledVisualId);
            setClashShakePulse((p) => p + 1);
          } else if (event.abilityId === 'mage_dispel') {
            triggerAreaPulse(event.at, 1, '#4ade80');
          } else if (event.abilityId === 'mage_antimagic_shield') {
            triggerAreaPulse(heroPos, 1.5, '#38e4ff');
            if (!isLocalCaster) {
              triggerPowerWave('MAGE');
            }
          } else if (event.abilityId === 'cleric_heal') {
            triggerAreaPulse(event.at, 1, '#2ceaa3');
          } else if (event.abilityId === 'power_infusion') {
            triggerAreaPulse(event.at, 1, jobColor);
          }
          break;
        }

        case 'ability_blocked':
          if (!event.heroId || event.heroId === hero.id) {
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
          }
          break;

        case 'combat_victory': {
          const isLocalCombat = event.heroId
            ? event.heroId === hero.id
            : event.from.row === heroPos.row && event.from.col === heroPos.col;
          const winManaDrained = event.manaDrained ?? 0;
          const winShieldUsed = (event.shieldAbsorbed ?? 0) > 0;
          if (isLocalCombat) {
            startCombatSequence({
              outcome: 'victory',
              heroFrom: event.from,
              monsterAt: event.at,
              monsterVisualId: event.visualId,
              monsterName: event.monsterName,
              shieldBroken: winShieldUsed,
            });
            if (winShieldUsed) {
              setShieldBreakPulse((p) => p + 1);
            }
            if (winManaDrained > 0) {
              setManaPulse((p) => p + 1);
            }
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
          } else {
            setClashShakePulse((p) => p + 1);
          }
          const drainSuffix = winManaDrained > 0 ? ` · -${winManaDrained} MP` : '';
          const shieldSuffix = winShieldUsed ? ' · -1 🛡' : '';
          pushFeedback(event.from, `+${event.xpGained} XP${shieldSuffix}${drainSuffix}`, 'gold');
          break;
        }

        case 'combat_bounce': {
          // Hito 8F: Isolate damage shake/flash strictly to the heroId who took damage
          const isLocalVictim = event.heroId
            ? event.heroId === hero.id
            : event.from.row === heroPos.row && event.from.col === heroPos.col;
          if (isLocalVictim) {
            startCombatSequence({
              outcome: 'bounce',
              heroFrom: event.from,
              monsterAt: event.at,
              monsterVisualId: event.visualId,
              monsterName: event.monsterName,
              shieldBroken: event.shieldAbsorbed > 0,
            });
            setDamagePulse((p) => p + 1);
            if (event.shieldAbsorbed > 0) setShieldBreakPulse((p) => p + 1);
            if (event.manaDrained > 0) setManaPulse((p) => p + 1);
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
          } else if (event.heroId) {
            const victimId = event.heroId;
            setAllyDamagePulses((prevMap) => ({
              ...prevMap,
              [victimId]: (prevMap[victimId] ?? 0) + 1,
            }));
          }
          pushFeedback(
            event.from,
            event.hpLost > 0 ? `-${event.hpLost} HP` : `-${event.shieldAbsorbed} 🛡`,
            event.hpLost > 0 ? 'danger' : 'cyan',
          );
          pushFeedback(
            event.at,
            event.armorBroken ? '🛡 Armadura rota' : `-1 PWR (→ ${event.newMonsterPower})`,
            'warning',
          );
          break;
        }

        case 'gold_collected':
          if (!event.heroId || event.heroId === hero.id) {
            pushFeedback(event.at, `+${event.amount} ${tRef.current.inGame.heroHud.goldLabel}`, 'gold');
          }
          break;

        case 'equipment_upgraded':
          if (!event.heroId || event.heroId === hero.id) {
            const roman = event.newTier === 1 ? 'I' : event.newTier === 2 ? 'II' : 'III';
            pushFeedback(event.at, `Tier ${roman}`, 'gold');
            pushToast('⚔', tRef.current.inGame.toasts.equipmentUpgraded(event.itemName, roman), 'power');
          }
          break;

        case 'shop_bought':
          if (!event.heroId || event.heroId === hero.id) {
            audioSystem.playSfx('power_cast');
            pushToast('🛒', tRef.current.inGame.toasts.shopBought(event.label, event.price), 'loot');
          }
          break;

        case 'shop_sold':
          if (!event.heroId || event.heroId === hero.id) {
            const locItem = tRef.current.inGame.inventory.items[event.itemId]?.name ?? event.itemName;
            pushToast('🪙', tRef.current.inGame.toasts.shopSold(locItem, event.goldEarned), 'loot');
          }
          break;

        case 'lockpicks_collected':
          if (!event.heroId || event.heroId === hero.id) {
            setLockpickPulse((p) => p + 1);
            pushFeedback(event.at, `+${event.amount} 🗝️`, 'gold');
          }
          break;

        case 'passive_collected':
          if (!event.heroId || event.heroId === hero.id) {
            const locItem = tRef.current.inGame.inventory.items[event.itemId];
            pushToast(
              '🛡️',
              tRef.current.inGame.toasts.itemUsed(
                locItem?.name ?? event.itemName,
                locItem?.shortTag ?? event.shortTag,
              ),
              'loot',
            );
          }
          break;

        case 'magic_pouch_left_for_party':
          if (!event.heroId || event.heroId === hero.id) {
            pushToast('🎒', tRef.current.inGame.toasts.magicPouchLeftForParty, 'loot');
          }
          break;

        case 'magic_pouch_converted':
          if (!event.heroId || event.heroId === hero.id) {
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
          }
          break;

        case 'consumable_collected':
          if (!event.heroId || event.heroId === hero.id) {
            const locItem = tRef.current.inGame.inventory.items[event.itemId];
            pushToast(
              event.itemId.startsWith('gem_') ? '💎' : '✨',
              tRef.current.inGame.toasts.itemCollected(locItem?.name ?? event.itemName),
              'loot',
            );
          }
          break;

        case 'consumable_used': {
          const isLocalUser = !event.heroId || event.heroId === hero.id;
          const tr = tRef.current.inGame.toasts;
          if (event.itemId === 'radar_scroll' || event.itemId === 'clarity_elixir') {
            triggerAreaPulse(event.at, 1, '#38e4ff');
          } else if (event.itemId === 'cleanse_elixir') {
            triggerAreaPulse(event.at, 1, '#4ade80');
          } else if (event.venomPowerLost !== undefined) {
            triggerAreaPulse(event.at, 1, '#22c55e');
            const loss = event.venomPowerLost ?? 2;
            pushFeedback(event.at, `☠ -${loss} ${tRef.current.inGame.powerShort}`, 'success');
            if (isLocalUser) {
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
            }
            break;
          } else if (isLocalUser && (event.itemId === 'mana_potion' || event.itemId === 'gem_mana')) {
            setManaPulse((p) => p + 1);
          } else if (
            isLocalUser &&
            (event.itemId === 'power_elixir' ||
              event.itemId === 'shield_scroll' ||
              event.itemId.startsWith('gem_'))
          ) {
            triggerPowerWave(heroJob);
          }
          // Personal item consumption toast shown strictly to the affected player
          if (isLocalUser) {
            const locItem = tRef.current.inGame.inventory.items[event.itemId];
            pushToast(
              event.itemId.startsWith('gem_')
                ? '💎'
                : event.itemId === 'shield_scroll'
                  ? '📜'
                  : '🧪',
              tr.itemUsed(locItem?.name ?? event.itemName, locItem?.shortTag ?? event.detail),
              event.itemId.startsWith('gem_') ? 'loot' : 'consume',
            );
          }
          break;
        }

        case 'consumable_blocked':
          if (!event.heroId || event.heroId === hero.id) {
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
          }
          break;

        case 'item_dropped':
          if (!event.heroId || event.heroId === hero.id) {
            const locItem = tRef.current.inGame.inventory.items[event.itemId];
            pushFeedback(event.at, `↓ ${locItem?.name ?? event.itemName}`, 'info');
          }
          break;

        case 'pending_drop_spawned':
          pushFeedback(
            event.at,
            `↓ Inv. lleno: ${event.itemName} en el suelo`,
            'gold',
          );
          break;

        case 'hero_entered_portal':
          pushFeedback(
            event.at,
            `✦ ${event.heroName} en portal (${event.inPortalCount}/${event.livingCount})`,
            'cyan',
          );
          break;

        case 'player_removed_from_match':
          pushFeedback(
            heroPos,
            event.reason === 'timeout'
              ? `✕ ${event.heroName} desconectado (60s)`
              : `✕ ${event.heroName} abandonó`,
            'warning',
          );
          break;

        case 'item_drop_blocked':
          pushFeedback(event.at, 'No puedes soltar ítems aquí', 'warning');
          break;

        case 'phoenix_auto_revive':
          triggerPhoenixBurst(event.at);
          if (event.heroId === hero.id) setManaPulse((p) => p + 1);
          pushFeedback(
            event.at,
            `🔥 ${event.heroName} (${event.hp} HP / ${event.mana} MP)`,
            'gold',
          );
          // Global team toast for Phoenix revival
          pushToast(
            '🔥',
            tRef.current.inGame.toasts.phoenixAuto(event.heroName, event.hp, event.mana),
            'loot',
          );
          break;

        case 'phoenix_ally_revived':
          triggerPhoenixBurst(event.at);
          pushFeedback(
            event.at,
            `🔥 ${event.targetHeroName} (${event.hp} HP / ${event.mana} MP)`,
            'gold',
          );
          // Global team toast for Phoenix revival
          pushToast(
            '🔥',
            tRef.current.inGame.toasts.phoenixAlly(event.casterName, event.targetHeroName),
            'loot',
          );
          break;

        case 'player_became_ghost':
          pushFeedback(event.at, `👻 ${event.heroName} cayó (Modo Fantasma)`, 'danger');
          break;

        case 'inventory_full':
          pushFeedback(event.at, `Inventario lleno (${event.itemName})`, 'warning');
          break;

        case 'move_blocked':
          if (event.reason === 'sealed') {
            setSealedBlockedTileId(`${event.at.row}-${event.at.col}`);
            pushFeedback(event.at, 'Bloqueado por Sello', 'warning');
            window.setTimeout(() => setSealedBlockedTileId(null), 420);
          }
          break;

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
          const isLocalLavaVictim = !event.heroId || event.heroId === hero.id;
          if (isLocalLavaVictim) {
            setDamagePulse((p) => p + 1);
            if (event.shieldAbsorbed > 0) setShieldBreakPulse((p) => p + 1);
          }
          const bt = tRef.current.inGame.biomes;
          pushFeedback(
            event.at,
            event.hpLost > 0 ? bt.lavaDamaged(event.hpLost) : `-${event.shieldAbsorbed} 🛡`,
            event.hpLost > 0 ? 'danger' : 'cyan',
          );
          break;
        }

        case 'lava_detected': {
          if (!event.heroId || event.heroId === hero.id) {
            pushToast('🔥', tRef.current.inGame.biomes.lavaDetected, 'power');
          }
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
              state.grid[event.at.row]?.[event.at.col]?.monster?.definitionId ?? ''
            ] ?? event.bossName;
          showFloorBanner('☠', tr.bossDefeatedBanner(locBoss), tr.bossDefeated(locBoss), 'portal');
          break;
        }

        case 'multitile_core_invulnerable': {
          if (event.heroId === hero.id) {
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
          }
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
          showFloorBanner(
            '🔥',
            mc.multiTilePhase2BannerTitle(event.bossName),
            mc.multiTilePhase2BannerSub,
            'boss',
          );
          break;
        }

        case 'passive_objective_proc': {
          if (event.heroId === hero.id) {
            if (event.job === 'WARRIOR') {
              pushFeedback(event.at, '+1 HP', 'success');
            }
          }
          break;
        }

        case 'expedition_completed':
          break;

        case 'floor_completed':
          pushFeedback(heroPos, `✦ ¡Piso ${event.floor} completado! +${event.xpGained} XP`, 'cyan');
          break;

        default:
          break;
      }
    }
  }, [
    enqueueBanner,
    pushFeedback,
    pushToast,
    showEdgeHint,
    showFloorBanner,
    startCombatSequence,
    state,
    clearBuffer,
    clearInputQueue,
    clearPredictions,
    stopAutoAdvanceTimers,
    triggerAreaPulse,
    triggerDisarmFx,
    triggerPhoenixBurst,
    triggerPowerWave,
    triggerStunExpelFx,
    triggerWalkDust,
  ]);

  // Reset local moveSeq counter when switching room or leaving in-game session
  useEffect(() => {
    moveSeqRef.current = 0;
    rollbackLockUntilRef.current = 0;
  }, [mp.currentRoom?.id, mp.view]);

  const fallenAllies = useMemo(
    () => (state ? state.party.filter((m) => m.isGhost && m.id !== state.hero.id) : []),
    [state],
  );

  // Target highlights (reuse constant EMPTY_TILE_SET when inactive to preserve React.memo references)
  const hero3x3TileIds = useMemo(
    () => (state && !state.hero.isGhost ? getHero3x3TileIds(state) : EMPTY_TILE_SET),
    [state],
  );

  const disarmableTileIds = useMemo(
    () => (state && !state.hero.isGhost ? getDisarmableTileIds(state) : EMPTY_TILE_SET),
    [state],
  );

  const crushingTargetIds = useMemo(
    () =>
      state && armedAction === 'crushing_blow'
        ? getCrushingBlowTargets(state)
        : EMPTY_TILE_SET,
    [armedAction, state],
  );

  const stunTargetIds = useMemo(
    () =>
      state && (armedAction === 'warrior_stun' || armedAction === 'banish_scroll')
        ? getWarriorStunTargets(state)
        : EMPTY_TILE_SET,
    [armedAction, state],
  );

  const teleportTargetIds = EMPTY_TILE_SET;

  const dispelTargetIds = useMemo(
    () =>
      state && (armedAction === 'mage_dispel' || armedAction === 'dispel_scroll')
        ? getDispelTargets(state)
        : EMPTY_TILE_SET,
    [armedAction, state],
  );

  const venomTargetIds = useMemo(
    () =>
      state && armedAction === 'venom_vial' ? getVenomVialTargets(state) : EMPTY_TILE_SET,
    [armedAction, state],
  );

  const runeTargetIds = useMemo(
    () =>
      state && armedAction === 'rune_seal'
        ? getRuneSealTargets(state)
        : EMPTY_TILE_SET,
    [armedAction, state],
  );

  const clericHealTargetIds = useMemo(
    () =>
      state && armedAction === 'cleric_heal'
        ? getClericHealTargets(state)
        : EMPTY_TILE_SET,
    [armedAction, state],
  );

  const mpRef = useRef(mp);
  mpRef.current = mp;
  const disarmableTileIdsRef = useRef(disarmableTileIds);
  disarmableTileIdsRef.current = disarmableTileIds;
  const crushingTargetIdsRef = useRef(crushingTargetIds);
  crushingTargetIdsRef.current = crushingTargetIds;
  const stunTargetIdsRef = useRef(stunTargetIds);
  stunTargetIdsRef.current = stunTargetIds;
  const teleportTargetIdsRef = useRef(teleportTargetIds);
  teleportTargetIdsRef.current = teleportTargetIds;
  const dispelTargetIdsRef = useRef(dispelTargetIds);
  dispelTargetIdsRef.current = dispelTargetIds;
  const venomTargetIdsRef = useRef(venomTargetIds);
  venomTargetIdsRef.current = venomTargetIds;
  const clericHealTargetIdsRef = useRef(clericHealTargetIds);
  clericHealTargetIdsRef.current = clericHealTargetIds;

  const isCombatAnimating = combatSequence !== null;
  const isCombatAnimatingRef = useRef(isCombatAnimating);
  isCombatAnimatingRef.current = isCombatAnimating;
  const isTutorialOpenRef = useRef(isTutorialOpen);
  isTutorialOpenRef.current = isTutorialOpen;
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
  const phoenixPickerSlotRef = useRef(phoenixPickerSlot);
  phoenixPickerSlotRef.current = phoenixPickerSlot;
  const armedActionRef = useRef(armedAction);
  armedActionRef.current = armedAction;
  const isLogDrawerOpenRef = useRef(isLogDrawerOpen);
  isLogDrawerOpenRef.current = isLogDrawerOpen;

  /**
   * Executes one directional step with Hito 7.1 Client-Side Prediction:
   * - If target tile is revealed, walkable, safe (no living monster/trap/EXIT), and unoccupied by
   *   any other living player -> moves visual sprite immediately (0ms perceived latency) & plays walk FX.
   * - For hidden tiles, combat, or EXIT -> sends authoritative move immediately & gives instant facing feedback.
   */
  const dispatchPredictedMove = useCallback(
    (dir: DirCommand) => {
      const curr = stateRef.current;
      if (!curr || curr.status !== 'playing' || curr.hero.isGhost || curr.hero.atExitPortal) {
        return;
      }
      if (
        isCombatAnimatingRef.current ||
        isTutorialOpenRef.current ||
        isLevelUpModalOpenRef.current ||
        isExitConfirmOpenRef.current ||
        isPortalSealedModalOpenRef.current ||
        magicWellPromptRef.current !== null
      ) {
        return;
      }

      if (armedActionRef.current !== null) {
        setArmedAction(null);
      }

      // Hito 8D: 160ms micro-input-lock after a rejected collision/rollback
      const now = performance.now();
      if (now < rollbackLockUntilRef.current) {
        return;
      }

      // Hito 7.2: Strict 120ms network deduplication guard preventing duplicate `game:move` emissions
      if (now - lastNetMoveSentAtRef.current < MOVEMENT_BALANCE.networkMoveMinIntervalMs) {
        return;
      }

      // Hito 8D: When ping >= 110ms, cap unconfirmed in-flight moves to 1 to prevent rubber-banding
      const maxInFlight = getMaxInFlightMoves(pingMsRef.current);
      if (
        pingMsRef.current !== null &&
        pingMsRef.current >= HIGH_PING_THRESHOLD_MS &&
        pendingPredictionsRef.current.length >= maxInFlight
      ) {
        return;
      }

      lastMoveTimeRef.current = now;
      lastNetMoveSentAtRef.current = now;

      const basePos =
        pendingPredictionsRef.current.length > 0
          ? pendingPredictionsRef.current[pendingPredictionsRef.current.length - 1].to
          : curr.hero.position;
      const target: Coord = {
        row: basePos.row + dir.dRow,
        col: basePos.col + dir.dCol,
      };
      const rows = curr.grid.length;
      const cols = curr.grid[0]?.length ?? 0;
      if (!isInBounds(target, rows, cols)) {
        audioSystem.playSfx('action_blocked');
        return;
      }

      const tile = curr.grid[target.row][target.col];
      if (tile.category === 'VOID') {
        audioSystem.playSfx('action_blocked');
        return;
      }

      const occupiedByLivingAlly = curr.party.some(
        (m) => !m.isGhost && m.id !== curr.hero.id && sameCoord(m.position, target),
      );

      const moveSeq = ++moveSeqRef.current;

      const canPredictVisually =
        tile.visibility === 'revealed' &&
        tile.category === 'EMPTY' &&
        !isTileLivingMonster(tile) &&
        !isTileActiveTrap(tile) &&
        !occupiedByLivingAlly &&
        pendingPredictionsRef.current.length < maxInFlight;

      if (canPredictVisually) {
        pendingPredictionsRef.current.push({
          seq: moveSeq,
          from: basePos,
          to: target,
          facing: dir.facing,
          sentAt: now,
        });
        setPredictedPos(target);
        setWalkPulse((p) => p + 1);
        triggerWalkDust(basePos);

        if (reconcileTimerRef.current !== null) {
          window.clearTimeout(reconcileTimerRef.current);
        }
        reconcileTimerRef.current = window.setTimeout(() => {
          reconcileTimerRef.current = null;
          if (pendingPredictionsRef.current.length > 0) {
            pendingPredictionsRef.current = [];
            setPredictedPos(null);
          }
        }, getDynamicReconcileTimeoutMs(pingMsRef.current));
      }

      mp.sendMove(dir.dRow, dir.dCol, moveSeq);
    },
    [mp, triggerWalkDust],
  );

  const scheduleAutoRepeatTick = useCallback(() => {
    if (autoRepeatTimerRef.current !== null) {
      window.clearTimeout(autoRepeatTimerRef.current);
    }
    autoRepeatTimerRef.current = window.setTimeout(() => {
      autoRepeatTimerRef.current = null;
      const curr = stateRef.current;
      const held = pressedDirsRef.current;
      if (
        held.length === 0 ||
        !curr ||
        curr.status !== 'playing' ||
        curr.hero.isGhost ||
        curr.hero.atExitPortal ||
        isCombatAnimatingRef.current ||
        isTutorialOpenRef.current ||
        isLevelUpModalOpenRef.current ||
        isExitConfirmOpenRef.current ||
        isPortalSealedModalOpenRef.current ||
        magicWellPromptRef.current !== null ||
        phoenixPickerSlotRef.current !== null
      ) {
        return;
      }

      const activeDir = held[held.length - 1];
      const basePos =
        pendingPredictionsRef.current.length > 0
          ? pendingPredictionsRef.current[pendingPredictionsRef.current.length - 1].to
          : curr.hero.position;

      // Hito 7.2 Tactical Anti-Suicide Brake: NEVER auto-advance onto hidden tile, monster, trap, EXIT, or ally!
      if (!isCoopTileSafeForAutoAdvance(curr, basePos, activeDir)) {
        stopAutoAdvanceTimers();
        return;
      }

      dispatchPredictedMove(activeDir);
      scheduleAutoRepeatTick();
    }, getDynamicAutoRepeatMs(pingMsRef.current));
  }, [dispatchPredictedMove, stopAutoAdvanceTimers]);

  const startDasTimer = useCallback(() => {
    stopAutoAdvanceTimers();
    dasTimerRef.current = window.setTimeout(() => {
      dasTimerRef.current = null;
      const curr = stateRef.current;
      const held = pressedDirsRef.current;
      if (
        held.length === 0 ||
        !curr ||
        curr.status !== 'playing' ||
        curr.hero.isGhost ||
        curr.hero.atExitPortal ||
        isCombatAnimatingRef.current ||
        isTutorialOpenRef.current ||
        isLevelUpModalOpenRef.current ||
        isExitConfirmOpenRef.current ||
        isPortalSealedModalOpenRef.current ||
        magicWellPromptRef.current !== null ||
        phoenixPickerSlotRef.current !== null
      ) {
        return;
      }

      const activeDir = held[held.length - 1];
      const basePos =
        pendingPredictionsRef.current.length > 0
          ? pendingPredictionsRef.current[pendingPredictionsRef.current.length - 1].to
          : curr.hero.position;

      if (!isCoopTileSafeForAutoAdvance(curr, basePos, activeDir)) {
        return;
      }

      dispatchPredictedMove(activeDir);
      scheduleAutoRepeatTick();
    }, MOVEMENT_BALANCE.dasDelayMs);
  }, [dispatchPredictedMove, scheduleAutoRepeatTick, stopAutoAdvanceTimers]);

  const scheduleBufferedMove = useCallback(
    (waitMs: number) => {
      if (bufferTimerRef.current !== null) {
        window.clearTimeout(bufferTimerRef.current);
      }
      bufferTimerRef.current = window.setTimeout(() => {
        bufferTimerRef.current = null;
        const buffered = bufferedDirRef.current;
        bufferedDirRef.current = null;
        if (!buffered) return;

        const curr = stateRef.current;
        if (
          !curr ||
          curr.status !== 'playing' ||
          curr.hero.isGhost ||
          curr.hero.atExitPortal ||
          isCombatAnimatingRef.current ||
          isTutorialOpenRef.current ||
          isLevelUpModalOpenRef.current ||
          phoenixPickerSlotRef.current !== null
        ) {
          return;
        }

        dispatchPredictedMove(buffered);
        if (pressedDirsRef.current.some((d) => d.facing === buffered.facing)) {
          startDasTimer();
        }
      }, Math.max(0, waitMs));
    },
    [dispatchPredictedMove, startDasTimer],
  );

  // Actions
  const handleConfirmExit = useCallback(() => {
    setIsExitConfirmOpen(false);
    setArmedAction(null);
    clearInputQueue();
    mp.sendConfirmExit();
  }, [clearInputQueue, mp]);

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
    clearInputQueue();
    if (!prompt) return;
    mp.sendDrinkMagicWell(prompt.coord);
  }, [clearInputQueue, magicWellPrompt, mp]);

  const handleLeaveMagicWell = useCallback(() => {
    setMagicWellPrompt(null);
  }, []);

  const handleCancelArmedAction = useCallback(() => {
    setArmedAction(null);
  }, []);

  const handleToggleRuneSeal = useCallback(() => {
    if (
      !state ||
      state.status !== 'playing' ||
      state.hero.isGhost ||
      state.hero.atExitPortal ||
      isCombatAnimating ||
      isExitConfirmOpen
    ) {
      return;
    }
    // Hito 8F: Explicit toggle in BOTH PC and Touch Mode (Neutral default in Touch Mode!)
    if (armedAction === 'rune_seal') {
      setArmedAction(null);
      return;
    }
    if (state.hero.mana < 1) {
      setManaPulse((p) => p + 1);
      pushFeedback(state.hero.position, '¡Sin Maná!', 'danger');
      return;
    }
    setArmedAction('rune_seal');
  }, [armedAction, isCombatAnimating, isExitConfirmOpen, pushFeedback, state]);

  const handleToggleDisarmMode = useCallback(() => {
    if (
      !state ||
      state.status !== 'playing' ||
      state.hero.isGhost ||
      state.hero.atExitPortal ||
      isCombatAnimating ||
      isExitConfirmOpen
    ) {
      return;
    }
    if (armedAction === 'disable_device') {
      setArmedAction(null);
      return;
    }
    if (state.hero.lockpicks <= 0) {
      setLockpickPulse((p) => p + 1);
      pushFeedback(state.hero.position, '¡Sin ganzúas!', 'danger');
      return;
    }
    setArmedAction('disable_device');
  }, [armedAction, isCombatAnimating, isExitConfirmOpen, pushFeedback, state]);

  const handleTriggerAbility = useCallback(
    (abilityId: AbilityId) => {
      if (
        !state ||
        state.status !== 'playing' ||
        state.hero.isGhost ||
        state.hero.atExitPortal ||
        isCombatAnimating ||
        isExitConfirmOpen
      ) {
        return;
      }
      const def = getJobAbility(state.hero.job, abilityId);
      if (!def || def.kind !== 'active') return;

      if (armedAction === abilityId) {
        setArmedAction(null);
        return;
      }

      if (state.hero.level < def.unlockLevel) {
        pushFeedback(state.hero.position, `Desbloquea en Nv ${def.unlockLevel}`, 'warning');
        return;
      }

      if (state.hero.mana < def.manaCost) {
        audioSystem.playSfx('action_blocked');
        setManaPulse((p) => p + 1);
        pushFeedback(state.hero.position, `¡Necesitas ${def.manaCost} MP!`, 'danger');
        return;
      }

      if (
        abilityId === 'crushing_blow' ||
        abilityId === 'warrior_stun' ||
        abilityId === 'shadow_hands' ||
        abilityId === 'mage_dispel' ||
        abilityId === 'cleric_heal'
      ) {
        if (abilityId === 'crushing_blow' && getCrushingBlowTargets(state).size === 0) {
          audioSystem.playSfx('action_blocked');
          pushFeedback(state.hero.position, 'Sin monstruos revelados en 3×3', 'warning');
          return;
        }
        if (abilityId === 'warrior_stun' && getWarriorStunTargets(state).size === 0) {
          audioSystem.playSfx('action_blocked');
          pushFeedback(state.hero.position, 'Sin monstruos en 3×3', 'warning');
          return;
        }
        if (abilityId === 'shadow_hands' && getDisarmableTileIds(state).size === 0) {
          audioSystem.playSfx('action_blocked');
          pushFeedback(
            state.hero.position,
            'Sin casillas ocultas ni trampas activas en 3×3',
            'warning',
          );
          return;
        }
        if (abilityId === 'mage_dispel' && getDispelTargets(state).size === 0) {
          audioSystem.playSfx('action_blocked');
          pushFeedback(state.hero.position, 'Sin objetivos para Disipar en 5×5', 'warning');
          return;
        }
        setArmedAction(abilityId);
        return;
      }

      // Immediate abilities: Cloak of Shadows, Mage Antimagic Shield, Cleric Power Infusion
      mp.sendAbility(abilityId);
    },
    [armedAction, isCombatAnimating, isExitConfirmOpen, mp, pushFeedback, state],
  );

  const handleUseInventorySlot = useCallback(
    (slotIndex: number) => {
      if (
        !state ||
        state.status !== 'playing' ||
        state.hero.isGhost ||
        state.hero.atExitPortal ||
        isCombatAnimating ||
        isExitConfirmOpen
      ) {
        return;
      }
      const itemId = state.hero.inventory[slotIndex];
      if (!itemId) {
        audioSystem.playSfx('action_blocked');
        return;
      }

      if (itemId === 'venom_vial') {
        if (armedAction === 'venom_vial' && armedVenomSlotRef.current === slotIndex) {
          armedVenomSlotRef.current = null;
          setArmedAction(null);
          return;
        }
        const validTargets = getVenomVialTargets(state);
        if (validTargets.size === 0) {
          audioSystem.playSfx('action_blocked');
          const msg = tRef.current.inGame.toasts.noVenomTargets;
          pushToast('☠', msg, 'consume');
          pushFeedback(state.hero.position, msg, 'warning');
          return;
        }
        armedVenomSlotRef.current = slotIndex;
        setArmedAction('venom_vial');
        return;
      }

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
        if (getDispelTargets(state).size === 0) {
          audioSystem.playSfx('action_blocked');
          pushToast('✦', tRef.current.inGame.toasts.noDispelTargets, 'consume');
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
        if (getWarriorStunTargets(state).size === 0) {
          audioSystem.playSfx('action_blocked');
          pushToast('↗', tRef.current.inGame.toasts.noBanishTargets, 'consume');
          return;
        }
        armedConsumableSlotRef.current = slotIndex;
        setArmedAction('banish_scroll');
        return;
      }

      if (itemId === 'phoenix_feather') {
        if (fallenAllies.length === 0) {
          audioSystem.playSfx('action_blocked');
          pushFeedback(
            state.hero.position,
            'Sin aliados caídos (auto-revive al morir)',
            'gold',
          );
          return;
        }
        if (fallenAllies.length === 1) {
          mp.sendUseItem(slotIndex, fallenAllies[0].id);
          return;
        }
        setPhoenixPickerSlot(slotIndex);
        return;
      }

      mp.sendUseItem(slotIndex);
    },
    [armedAction, fallenAllies, isCombatAnimating, isExitConfirmOpen, mp, pushFeedback, pushToast, state],
  );

  const handlePoisonInventorySlot = useCallback(
    (slotIndex: number) => {
      if (
        !state ||
        state.status !== 'playing' ||
        state.hero.isGhost ||
        state.hero.atExitPortal ||
        isCombatAnimating ||
        isExitConfirmOpen
      ) {
        return;
      }
      const itemId = state.hero.inventory[slotIndex];
      if (!itemId || !canRogueAlchemyPoison(state.hero, itemId)) return;
      const validTargets = getVenomVialTargets(state);
      if (validTargets.size === 0) {
        audioSystem.playSfx('action_blocked');
        const msg = tRef.current.inGame.toasts.noVenomTargets;
        pushToast('☠', msg, 'consume');
        pushFeedback(state.hero.position, msg, 'warning');
        return;
      }
      armedVenomSlotRef.current = slotIndex;
      setArmedAction('venom_vial');
    },
    [isCombatAnimating, isExitConfirmOpen, pushFeedback, pushToast, state],
  );

  const handleDropInventorySlot = useCallback(
    (slotIndex: number) => {
      if (
        !state ||
        state.status !== 'playing' ||
        state.hero.isGhost ||
        state.hero.atExitPortal ||
        isCombatAnimating ||
        isExitConfirmOpen
      ) {
        return;
      }
      mp.sendDropItem(slotIndex);
    },
    [isCombatAnimating, isExitConfirmOpen, mp, state],
  );

  const confirmPhoenixRevive = useCallback(
    (allyId: string) => {
      if (phoenixPickerSlot === null) return;
      mp.sendUseItem(phoenixPickerSlot, allyId);
      setPhoenixPickerSlot(null);
    },
    [mp, phoenixPickerSlot],
  );

  const cancelPhoenixRevive = useCallback(() => {
    setPhoenixPickerSlot(null);
  }, []);

  // Stable ref-backed tile click handlers so DungeonTilesLayer / DungeonTile2D NEVER re-render on walk steps!
  const handleTileLeftClick = useCallback(
    (coord: Coord) => {
      const curr = stateRef.current;
      const armed = armedActionRef.current;
      const net = mpRef.current;
      if (
        !curr ||
        curr.status !== 'playing' ||
        curr.hero.isGhost ||
        curr.hero.atExitPortal ||
        isCombatAnimatingRef.current ||
        isExitConfirmOpenRef.current
      ) {
        return;
      }
      const key = `${coord.row}-${coord.col}`;

      if (armed === 'disable_device') {
        if (!disarmableTileIdsRef.current.has(key)) {
          audioSystem.playSfx('action_blocked');
          return;
        }
        net.sendDisarm(coord);
        setArmedAction(null);
        return;
      }

      if (armed === 'rune_seal') {
        if (!getRuneSealTargets(curr).has(key)) {
          audioSystem.playSfx('action_blocked');
          return;
        }
        net.sendRuneSeal(coord);
        setArmedAction(null);
        return;
      }

      if (armed === 'crushing_blow') {
        if (!crushingTargetIdsRef.current.has(key)) {
          audioSystem.playSfx('action_blocked');
          pushFeedback(coord, 'Elige un monstruo revelado en 3×3', 'warning');
          return;
        }
        net.sendAbility('crushing_blow', coord);
        setArmedAction(null);
        return;
      }

      if (armed === 'warrior_stun') {
        if (!stunTargetIdsRef.current.has(key)) {
          audioSystem.playSfx('action_blocked');
          pushFeedback(coord, 'Elige un monstruo en 3×3', 'warning');
          return;
        }
        net.sendAbility('warrior_stun', coord);
        setArmedAction(null);
        return;
      }

      if (armed === 'shadow_hands') {
        if (!disarmableTileIdsRef.current.has(key)) {
          audioSystem.playSfx('action_blocked');
          pushFeedback(coord, 'Elige una casilla oculta en 3×3', 'warning');
          return;
        }
        net.sendAbility('shadow_hands', coord);
        setArmedAction(null);
        return;
      }

      if (armed === 'mage_dispel') {
        if (!dispelTargetIdsRef.current.has(key)) {
          audioSystem.playSfx('action_blocked');
          pushFeedback(coord, 'Elige un objetivo válido en 5×5', 'warning');
          return;
        }
        net.sendAbility('mage_dispel', coord);
        setArmedAction(null);
        return;
      }

      if (armed === 'dispel_scroll') {
        const slotIdx = armedConsumableSlotRef.current;
        if (slotIdx === null || !dispelTargetIdsRef.current.has(key)) {
          audioSystem.playSfx('action_blocked');
          pushFeedback(coord, tRef.current.inGame.toasts.noDispelTargets, 'warning');
          return;
        }
        armedConsumableSlotRef.current = null;
        net.sendUseItem(slotIdx, undefined, coord);
        setArmedAction(null);
        return;
      }

      if (armed === 'banish_scroll') {
        const slotIdx = armedConsumableSlotRef.current;
        if (slotIdx === null || !stunTargetIdsRef.current.has(key)) {
          audioSystem.playSfx('action_blocked');
          pushFeedback(coord, tRef.current.inGame.toasts.noBanishTargets, 'warning');
          return;
        }
        armedConsumableSlotRef.current = null;
        net.sendUseItem(slotIdx, undefined, coord);
        setArmedAction(null);
        return;
      }

      if (armed === 'venom_vial') {
        const slotIdx = armedVenomSlotRef.current;
        if (slotIdx === null || !venomTargetIdsRef.current.has(key)) {
          audioSystem.playSfx('action_blocked');
          pushFeedback(coord, tRef.current.inGame.toasts.noVenomTargets, 'warning');
          return;
        }
        armedVenomSlotRef.current = null;
        net.sendUseItem(slotIdx, undefined, coord);
        setArmedAction(null);
        return;
      }

      if (armed === 'cleric_heal') {
        if (!clericHealTargetIdsRef.current.has(key)) {
          audioSystem.playSfx('action_blocked');
          pushFeedback(coord, 'Elige tu casilla o la de un aliado vivo en 3×3', 'warning');
          return;
        }
        const allyAtTile = curr.party.find(
          (m) => !m.isGhost && m.position.row === coord.row && m.position.col === coord.col,
        );
        if (!allyAtTile) {
          audioSystem.playSfx('action_blocked');
          pushFeedback(coord, 'No hay un héroe vivo en esa casilla', 'warning');
          return;
        }
        net.sendAbility('cleric_heal', coord, allyAtTile.id);
        setArmedAction(null);
        return;
      }

      // Hito 8F Neutral Touch Mode: tapping a tile without an armed power never casts Runa or shows errors
      if (isTouchModeRef.current) {
        return;
      }

      // Default PC Left-Click: Disable Device (3x3)
      if (!disarmableTileIdsRef.current.has(key)) {
        audioSystem.playSfx('action_blocked');
        return;
      }
      net.sendDisarm(coord);
    },
    [pushFeedback],
  );

  const handleTileRightClick = useCallback((coord: Coord) => {
    const curr = stateRef.current;
    if (
      !curr ||
      curr.status !== 'playing' ||
      curr.hero.isGhost ||
      curr.hero.atExitPortal ||
      isCombatAnimatingRef.current ||
      isExitConfirmOpenRef.current
    ) {
      return;
    }
    if (armedActionRef.current !== null) {
      setArmedAction(null);
      return;
    }
    if (!getRuneSealTargets(curr).has(`${coord.row}-${coord.col}`)) {
      audioSystem.playSfx('action_blocked');
      return;
    }
    mpRef.current.sendRuneSeal(coord);
  }, []);

  const handleDirectDisarmTile = useCallback((coord: Coord) => {
    const curr = stateRef.current;
    if (
      !curr ||
      curr.status !== 'playing' ||
      curr.hero.isGhost ||
      curr.hero.atExitPortal ||
      isCombatAnimatingRef.current ||
      isExitConfirmOpenRef.current
    ) {
      return;
    }
    setArmedAction(null);
    if (!disarmableTileIdsRef.current.has(`${coord.row}-${coord.col}`)) {
      audioSystem.playSfx('action_blocked');
      return;
    }
    mpRef.current.sendDisarm(coord);
  }, []);

  const handleRemoveSealTile = useCallback((coord: Coord) => {
    const curr = stateRef.current;
    if (
      !curr ||
      curr.status !== 'playing' ||
      curr.hero.isGhost ||
      curr.hero.atExitPortal ||
      isCombatAnimatingRef.current ||
      isExitConfirmOpenRef.current
    ) {
      return;
    }
    setArmedAction(null);
    if (!getRuneSealTargets(curr).has(`${coord.row}-${coord.col}`)) {
      audioSystem.playSfx('action_blocked');
      return;
    }
    mpRef.current.sendRuneSeal(coord);
  }, []);

  const handleChooseLevelUp = useCallback(
    (choice: LevelUpChoice) => {
      mp.sendLevelUp(choice);
    },
    [mp],
  );

  const handleBuyShopOffer = useCallback(
    (offerId: string) => {
      mp.sendShopBuy(offerId);
    },
    [mp],
  );

  const handleSellShopSlot = useCallback(
    (slotIndex: number) => {
      mp.sendShopSell(slotIndex);
    },
    [mp],
  );

  const handleFinishShop = useCallback(() => {
    setKingsGemSlot(null);
    mp.sendShopReady();
  }, [mp]);

  const confirmKingsGemStat = useCallback(
    (stat: LevelUpChoice) => {
      if (kingsGemSlot === null) return;
      mp.sendUseItem(kingsGemSlot, undefined, undefined, stat);
      setKingsGemSlot(null);
    },
    [kingsGemSlot, mp],
  );

  const cancelKingsGemModal = useCallback(() => {
    setKingsGemSlot(null);
  }, []);

  const handleChooseCampfire = useCallback(
    (supplyId: CampfireSupplyId) => {
      mp.sendCampfirePick(supplyId);
    },
    [mp],
  );

  const openLevelUpModal = useCallback(() => {
    if (!state || state.hero.pendingLevelUps <= 0) return;
    if (state.status === 'floor_cleared' || state.status === 'starting_supply') {
      pushFeedback(state.hero.position, 'Elige primero tu recompensa de piso', 'info');
      return;
    }
    setArmedAction(null);
    setIsLevelUpModalOpen(true);
  }, [pushFeedback, state]);

  const closeLevelUpModal = useCallback(() => {
    setIsLevelUpModalOpen(false);
  }, []);

  const minimizeDeathOverlay = useCallback(() => {
    if (!state) return;
    setIsDeathMinimized(true);
    setGhostSpectatePos(state.hero.position);
  }, [state]);

  const restoreDeathOverlay = useCallback(() => {
    setIsDeathMinimized(false);
  }, []);

  const handleTriggerAbilityRef = useRef(handleTriggerAbility);
  handleTriggerAbilityRef.current = handleTriggerAbility;

  const triggerCoopDirectionalDown = useCallback(
    (dir: DirCommand) => {
      const curr = stateRef.current;
      if (!curr) return;

      // Ghost free camera roaming
      const isGhostCameraActive =
        (curr.status === 'playing' && curr.hero.isGhost) ||
        (curr.status === 'lost' && isDeathMinimizedRef.current);

      if (isGhostCameraActive) {
        setGhostSpectatePos((prevGhost) => {
          const base = prevGhost ?? curr.hero.position;
          const nextRow = Math.max(0, Math.min(curr.grid.length - 1, base.row + dir.dRow));
          const nextCol = Math.max(0, Math.min((curr.grid[0]?.length ?? 1) - 1, base.col + dir.dCol));
          return { row: nextRow, col: nextCol };
        });
        return;
      }

      if (
        curr.status !== 'playing' ||
        curr.hero.atExitPortal ||
        isCombatAnimatingRef.current ||
        isTutorialOpenRef.current ||
        isLevelUpModalOpenRef.current ||
        isExitConfirmOpenRef.current ||
        isPortalSealedModalOpenRef.current ||
        magicWellPromptRef.current !== null ||
        phoenixPickerSlotRef.current !== null ||
        performance.now() < rollbackLockUntilRef.current
      ) {
        return;
      }

      pressedDirsRef.current = [
        ...pressedDirsRef.current.filter((d) => d.facing !== dir.facing),
        dir,
      ];

      const elapsed = performance.now() - lastMoveTimeRef.current;
      const remaining = MOVEMENT_BALANCE.stepCooldownMs - elapsed;

      if (remaining <= 0) {
        clearBuffer();
        dispatchPredictedMove(dir);
        startDasTimer();
      } else if (remaining <= MOVEMENT_BALANCE.inputBufferWindowMs) {
        stopAutoAdvanceTimers();
        bufferedDirRef.current = dir;
        scheduleBufferedMove(remaining);
      }
    },
    [clearBuffer, dispatchPredictedMove, scheduleBufferedMove, startDasTimer, stopAutoAdvanceTimers],
  );

  const triggerCoopDirectionalUp = useCallback(
    (facing: HeroFacing) => {
      pressedDirsRef.current = pressedDirsRef.current.filter((d) => d.facing !== facing);
      clearBuffer();
      stopAutoAdvanceTimers();
      if (pressedDirsRef.current.length > 0) {
        startDasTimer();
      }
    },
    [clearBuffer, startDasTimer, stopAutoAdvanceTimers],
  );

  const handleVirtualDirDown = useCallback(
    (facing: HeroFacing) => {
      const dir: DirCommand =
        facing === 'UP'
          ? { dRow: -1, dCol: 0, facing }
          : facing === 'DOWN'
            ? { dRow: 1, dCol: 0, facing }
            : facing === 'LEFT'
              ? { dRow: 0, dCol: -1, facing }
              : { dRow: 0, dCol: 1, facing };
      triggerCoopDirectionalDown(dir);
    },
    [triggerCoopDirectionalDown],
  );

  const handleVirtualDirUp = useCallback(
    (facing: HeroFacing) => {
      triggerCoopDirectionalUp(facing);
    },
    [triggerCoopDirectionalUp],
  );

  const handleVirtualDirCancel = useCallback(() => {
    clearInputQueue();
  }, [clearInputQueue]);

  // Hito 7.2 + 8A: Tactical Keyboard Controls (Q/E skills + Strict !e.repeat + 260ms DAS + 155ms Safe Auto-Advance + 70ms Buffer)
  useEffect(() => {
    if (mp.view !== 'in_game') return undefined;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;
      const curr = stateRef.current;
      if (!curr) return;

      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return;
      }

      if (isTutorialOpenRef.current) return;

      if (event.key === 'Escape') {
        if (
          isExitConfirmOpenRef.current ||
          isPortalSealedModalOpenRef.current ||
          magicWellPromptRef.current !== null
        ) {
          event.preventDefault();
          setIsExitConfirmOpen(false);
          setIsPortalSealedModalOpen(false);
          setMagicWellPrompt(null);
          return;
        }
        if (phoenixPickerSlotRef.current !== null) {
          event.preventDefault();
          setPhoenixPickerSlot(null);
          return;
        }
        if (isLevelUpModalOpenRef.current) {
          event.preventDefault();
          setIsLevelUpModalOpen(false);
          return;
        }
        if (armedActionRef.current !== null) {
          event.preventDefault();
          setArmedAction(null);
          return;
        }
        if (isLogDrawerOpenRef.current) {
          event.preventDefault();
          closeLogDrawer();
        }
        return;
      }

      if (
        isExitConfirmOpenRef.current ||
        isPortalSealedModalOpenRef.current ||
        magicWellPromptRef.current !== null
      ) {
        return;
      }

      // Campfire hotkeys (1-3 select, Enter confirms) are handled by FloorOverlay
      if (curr.status === 'floor_cleared' && !curr.hero.campfirePicked) {
        return;
      }

      // Level Up Modal hotkeys (1-4)
      if (curr.status === 'playing' && isLevelUpModalOpenRef.current && curr.hero.pendingLevelUps > 0) {
        if (event.key === '1') {
          event.preventDefault();
          mp.sendLevelUp('power');
        } else if (event.key === '2') {
          event.preventDefault();
          mp.sendLevelUp('perception');
        } else if (event.key === '3') {
          event.preventDefault();
          mp.sendLevelUp('vitality');
        } else if (event.key === '4') {
          event.preventDefault();
          mp.sendLevelUp('mana');
        }
        return;
      }

      if (phoenixPickerSlotRef.current !== null) return;

      const lowerKey = event.key.toLowerCase();

      // Hito 8A: Q -> Ability 1 (Nv 3), E -> Ultimate (Nv 10)
      if (
        (lowerKey === 'q' || lowerKey === 'e') &&
        curr.status === 'playing' &&
        !curr.hero.isGhost &&
        !curr.hero.atExitPortal &&
        !isCombatAnimatingRef.current
      ) {
        const jobDef = getJobDefinition(curr.hero.job);
        const ab = lowerKey === 'q' ? jobDef.abilities[0] : jobDef.abilities[2];
        if (ab) {
          event.preventDefault();
          handleTriggerAbilityRef.current(ab.id);
        }
        return;
      }

      const dir = keyToDir(event.key);

      // Inventory hotkeys 1..N
      if (
        !dir &&
        curr.status === 'playing' &&
        !curr.hero.isGhost &&
        !curr.hero.atExitPortal &&
        !isCombatAnimatingRef.current &&
        /^[1-8]$/.test(event.key)
      ) {
        const slotIdx = Number(event.key) - 1;
        if (slotIdx < curr.hero.inventorySlots) {
          event.preventDefault();
          handleUseInventorySlot(slotIdx);
        }
        return;
      }

      if (!dir) return;
      event.preventDefault();

      if (event.shiftKey && curr.status === 'playing' && !curr.hero.isGhost && !curr.hero.atExitPortal) {
        mp.sendTurn(dir.facing);
        return;
      }

      triggerCoopDirectionalDown(dir);
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      const dir = keyToDir(event.key);
      if (!dir) return;
      triggerCoopDirectionalUp(dir.facing);
    };

    const handleBlur = () => {
      clearInputQueue();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, [
    clearInputQueue,
    closeLogDrawer,
    handleUseInventorySlot,
    mp,
    triggerCoopDirectionalDown,
    triggerCoopDirectionalUp,
  ]);

  const visualHeroPosition: Coord = useMemo(() => {
    if (!state) return { row: 0, col: 0 };
    if (
      ((state.status === 'playing' && state.hero.isGhost) ||
        (state.status === 'lost' && isDeathMinimized)) &&
      ghostSpectatePos
    ) {
      return ghostSpectatePos;
    }
    if (predictedPos && state.status === 'playing' && !state.hero.isGhost && !state.hero.atExitPortal) {
      return predictedPos;
    }
    return state.hero.position;
  }, [ghostSpectatePos, isDeathMinimized, predictedPos, state]);


  return {
    visualHeroPosition,
    armedAction,
    isCombatAnimating,
    isLevelUpModalOpen,
    isDeathMinimized,
    phoenixPickerSlot,
    fallenAllies,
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
    allyDamagePulses,
    rollbackPulse,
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
    openLevelUpModal,
    closeLevelUpModal,
    minimizeDeathOverlay,
    restoreDeathOverlay,
    confirmPhoenixRevive,
    cancelPhoenixRevive,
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
  };
}
