import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  COMBAT_BALANCE,
  JOB_BALANCE,
  MOVEMENT_BALANCE,
  audioSystem,
  getClairvoyanceTargets,
  getClericHealTargets,
  getCrushingBlowTargets,
  getDisarmableTileIds,
  getHero3x3TileIds,
  getJobAbility,
  getTeleportTargets,
  getWarriorStunTargets,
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

const JOB_COLOR_HEX: Record<JobId, string> = {
  WARRIOR: '#ff4d79',
  ROGUE: '#2ceaa3',
  MAGE: '#c084fc',
  CLERIC: '#fde047',
};

interface UseCoopGameBridgeOptions {
  mp: UseMultiplayerLobbyResult;
  isTutorialOpen: boolean;
  isLogDrawerOpen: boolean;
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
  clairvoyanceTargetIds: Set<string>;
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
  teleportPulse: { id: number; from: Coord; to: Coord } | null;
  lockpickPulse: number;
  manaPulse: number;
  sealedBlockedTileId: string | null;
  feedbacks: FloatingFeedback[];
  openLevelUpModal: () => void;
  closeLevelUpModal: () => void;
  minimizeDeathOverlay: () => void;
  restoreDeathOverlay: () => void;
  confirmPhoenixRevive: (allyId: string) => void;
  cancelPhoenixRevive: () => void;
  handleTileLeftClick: (coord: Coord) => void;
  handleTileRightClick: (coord: Coord) => void;
  handleToggleRuneSeal: () => void;
  handleTriggerAbility: (abilityId: AbilityId) => void;
  handleUseInventorySlot: (slotIndex: number) => void;
  handleDropInventorySlot: (slotIndex: number) => void;
  handleChooseLevelUp: (choice: LevelUpChoice) => void;
  handleChooseCampfire: (supplyId: CampfireSupplyId) => void;
}

export function useCoopGameBridge({
  mp,
  isTutorialOpen,
  isLogDrawerOpen,
  closeLogDrawer,
}: UseCoopGameBridgeOptions): UseCoopGameBridgeResult {
  const state = mp.gameState;

  const [armedAction, setArmedAction] = useState<ArmedActionId | null>(null);
  const [isLevelUpModalOpen, setIsLevelUpModalOpen] = useState(false);
  const [isDeathMinimized, setIsDeathMinimized] = useState(false);
  const [phoenixPickerSlot, setPhoenixPickerSlot] = useState<number | null>(null);
  const [ghostSpectatePos, setGhostSpectatePos] = useState<Coord | null>(null);

  // FX states
  const [walkPulse, setWalkPulse] = useState(0);
  const [walkDustFx, setWalkDustFx] = useState<WalkDustFx | null>(null);
  const [damagePulse, setDamagePulse] = useState(0);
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
  const [teleportPulse, setTeleportPulse] = useState<{ id: number; from: Coord; to: Coord } | null>(null);
  const [sealedBlockedTileId, setSealedBlockedTileId] = useState<string | null>(null);
  const [feedbacks, setFeedbacks] = useState<FloatingFeedback[]>([]);

  const fxIdRef = useRef(0);
  const lastMoveTimeRef = useRef(0);
  const lastProcessedStateRef = useRef<GameState | null>(null);
  const combatTimersRef = useRef<number[]>([]);

  const clearCombatTimers = useCallback(() => {
    for (const tid of combatTimersRef.current) {
      window.clearTimeout(tid);
    }
    combatTimersRef.current = [];
  }, []);

  useEffect(() => clearCombatTimers, [clearCombatTimers]);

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

  // Reset Ghost camera / death overlay when floor changes or hero revives
  useEffect(() => {
    if (!state) {
      setGhostSpectatePos(null);
      setIsDeathMinimized(false);
      setArmedAction(null);
      setPhoenixPickerSlot(null);
      return;
    }
    if (!state.hero.isGhost && state.status !== 'lost') {
      setGhostSpectatePos(null);
      setIsDeathMinimized(false);
    }
    if (state.status !== 'playing') {
      setArmedAction(null);
      setPhoenixPickerSlot(null);
      // Hito 6.2: Strictly close LevelUpModal & clear any residual combat lock on floor_cleared / lost
      if (state.status === 'floor_cleared' || state.status === 'starting_supply') {
        setIsLevelUpModalOpen(false);
        clearCombatTimers();
        setCombatSequence(null);
      }
    }
  }, [clearCombatTimers, state?.floor, state?.hero.isGhost, state?.status]);

  const pushFeedback = useCallback((coord: Coord, text: string, tone: FeedbackTone) => {
    const id = ++fxIdRef.current;
    setFeedbacks((prev) => [...prev.slice(-6), { id, coord, text, tone }]);
    window.setTimeout(() => {
      setFeedbacks((prev) => prev.filter((item) => item.id !== id));
    }, 1500);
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

    if (
      prev &&
      prev.floor === state.floor &&
      !hero.isGhost &&
      (prev.hero.position.row !== heroPos.row || prev.hero.position.col !== heroPos.col)
    ) {
      setWalkPulse((p) => p + 1);
    }

    for (const event of state.events) {
      switch (event.type) {
        case 'hero_moved':
          triggerWalkDust(event.from);
          break;

        case 'trap_triggered': {
          audioSystem.playSfx('combat_lose');
          setDamagePulse((p) => p + 1);
          setClashShakePulse((p) => p + 1);
          if (event.shieldAbsorbed > 0) setShieldBreakPulse((p) => p + 1);
          pushFeedback(
            event.at,
            event.shieldAbsorbed > 0 && event.hpLost === 0
              ? 'Escudo absorbió trampa'
              : '¡Trampa! -1 HP',
            event.hpLost === 0 ? 'cyan' : 'danger',
          );
          break;
        }

        case 'trap_disarmed':
          audioSystem.playSfx('disarm_success');
          triggerDisarmFx(heroPos, event.at, true);
          if (!event.viaShadowHands) setLockpickPulse((p) => p + 1);
          pushFeedback(
            event.at,
            event.viaShadowHands
              ? `✓ +${event.xpGained} XP (sin ganzúa)`
              : `✓ Desactivada +${event.xpGained} XP`,
            'success',
          );
          break;

        case 'disarm_hit_monster':
          audioSystem.playSfx('disarm_fail');
          triggerDisarmFx(heroPos, event.at, false);
          if (!event.viaShadowHands) setLockpickPulse((p) => p + 1);
          pushFeedback(
            event.at,
            event.viaShadowHands
              ? `✦ ${event.monsterName} (PWR ${event.power})`
              : `✕ Ganzúa rota · ${event.monsterName} (PWR ${event.power})`,
            event.viaShadowHands ? 'cyan' : 'warning',
          );
          break;

        case 'lockpick_broken':
          audioSystem.playSfx('disarm_fail');
          triggerDisarmFx(heroPos, event.at, false);
          setLockpickPulse((p) => p + 1);
          pushFeedback(event.at, '✕ Ganzúa rota', 'warning');
          break;

        case 'disarm_blocked':
          if (event.reason === 'no_lockpicks') {
            audioSystem.playSfx('disarm_fail');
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
          audioSystem.playSfx('power_cast');
          triggerPowerWave(heroJob);
          setManaPulse((p) => p + 1);
          if (event.mode === 'inspect_hidden') {
            if (event.outcome === 'trap_revealed') {
              pushFeedback(event.at, '⚠ ¡Trampa revelada y sellada!', 'warning');
            } else if (event.outcome === 'full') {
              pushFeedback(event.at, `✦ ${event.monsterName} (PWR ${event.power})`, 'cyan');
            } else if (event.outcome === 'shadow') {
              pushFeedback(event.at, '✦ Monstruo Sombrío (?)', 'info');
            } else if (event.outcome === 'undetected_monster') {
              pushFeedback(event.at, 'Sello colocado (-1 Maná)', 'info');
            } else {
              pushFeedback(event.at, '✓ Sin peligros', 'success');
            }
          } else if (event.outcome === 'full') {
            pushFeedback(event.at, `✦ ${event.monsterName} (PWR ${event.power})`, 'cyan');
          } else {
            pushFeedback(event.at, 'Sigilo demasiado alto (?)', 'warning');
          }
          break;
        }

        case 'rune_seal_blocked':
          pushFeedback(event.at, 'Solo en área 3×3', 'warning');
          break;

        case 'mana_insufficient':
          setManaPulse((p) => p + 1);
          pushFeedback(event.at, `¡Necesitas ${event.required} MP!`, 'danger');
          break;

        case 'cleric_luck_triggered':
          pushFeedback(event.at, `🍀 Fortuna: ${event.bonusDetail}`, 'gold');
          break;

        case 'level_up_ready':
          pushFeedback(heroPos, `★ ¡LEVEL UP! (NV ${event.newLevel})`, 'gold');
          break;

        case 'level_up_chosen': {
          if (!event.isGhost && event.manaRecovered > 0) {
            setManaPulse((p) => p + 1);
          }
          if (!event.isGhost && (event.hpRecovered > 0 || event.manaRecovered > 0)) {
            const parts: string[] = [];
            if (event.hpRecovered > 0) parts.push(`+${event.hpRecovered} HP`);
            if (event.manaRecovered > 0) parts.push(`+${event.manaRecovered} MP`);
            pushFeedback(heroPos, `✦ Nivel: ${parts.join(' · ')}`, 'success');
          }
          break;
        }

        case 'ability_unlocked':
          pushFeedback(heroPos, `★ ${event.abilityName} desbloqueado`, 'gold');
          break;

        case 'ability_used': {
          audioSystem.playSfx('power_cast');
          triggerPowerWave(heroJob);
          setManaPulse((p) => p + 1);
          const jobColor = JOB_COLOR_HEX[heroJob];
          pushFeedback(
            event.at,
            event.abilityId === 'warrior_stun'
              ? '★ ¡Expulsado! (0 XP)'
              : `✦ ${event.abilityName}: ${event.detail}`,
            event.abilityId === 'warrior_stun' ? 'gold' : 'cyan',
          );
          if (event.abilityId === 'warrior_stun' && event.expelledVisualId) {
            triggerStunExpelFx(event.at, event.expelledVisualId);
            setClashShakePulse((p) => p + 1);
          } else if (event.abilityId === 'rogue_sweep') {
            triggerAreaPulse(event.at, JOB_BALANCE.rogueSweepRadius, jobColor);
          } else if (event.abilityId === 'mage_clairvoyance') {
            triggerAreaPulse(event.at, 1, '#38e4ff');
          } else if (event.abilityId === 'cleric_heal') {
            triggerAreaPulse(event.at, 1, '#2ceaa3');
          } else if (event.abilityId === 'power_infusion') {
            triggerAreaPulse(event.at, 1, jobColor);
          } else if (event.abilityId === 'mage_teleport') {
            triggerAreaPulse(event.at, JOB_BALANCE.TELEPORT_RADIUS, jobColor);
            const fromPos = prev?.hero.position ?? heroPos;
            const id = ++fxIdRef.current;
            setTeleportPulse({ id, from: fromPos, to: event.at });
            window.setTimeout(() => {
              setTeleportPulse((curr) => (curr?.id === id ? null : curr));
            }, 640);
          }
          break;
        }

        case 'ability_blocked':
          pushFeedback(event.at, event.detail, 'warning');
          break;

        case 'combat_victory': {
          audioSystem.playSfx('combat_win');
          const isLocalCombat =
            event.from.row === heroPos.row && event.from.col === heroPos.col;
          if (isLocalCombat) {
            startCombatSequence({
              outcome: 'victory',
              heroFrom: event.from,
              monsterAt: event.at,
              monsterVisualId: event.visualId,
              monsterName: event.monsterName,
              shieldBroken: false,
            });
          } else {
            setClashShakePulse((p) => p + 1);
          }
          pushFeedback(event.at, `⚔ ¡Derrotado! +${event.xpGained} XP`, 'gold');
          break;
        }

        case 'combat_bounce': {
          audioSystem.playSfx('combat_lose');
          const isLocalCombat =
            event.from.row === heroPos.row && event.from.col === heroPos.col;
          if (isLocalCombat) {
            startCombatSequence({
              outcome: 'bounce',
              heroFrom: event.from,
              monsterAt: event.at,
              monsterVisualId: event.visualId,
              monsterName: event.monsterName,
              shieldBroken: event.shieldAbsorbed > 0,
            });
          }
          setDamagePulse((p) => p + 1);
          if (event.shieldAbsorbed > 0) setShieldBreakPulse((p) => p + 1);
          if (event.manaDrained > 0) setManaPulse((p) => p + 1);
          pushFeedback(
            event.at,
            event.armorBroken ? '🛡 Armadura rota' : `-1 PWR (→ ${event.newMonsterPower})`,
            'warning',
          );
          break;
        }

        case 'lockpicks_collected':
          setLockpickPulse((p) => p + 1);
          pushFeedback(
            event.at,
            `+${event.amount} Ganzúa${event.amount > 1 ? 's' : ''}`,
            'gold',
          );
          break;

        case 'passive_collected':
          pushFeedback(event.at, `${event.itemName} (${event.shortTag})`, 'gold');
          break;

        case 'consumable_collected':
          pushFeedback(event.at, `+ ${event.itemName}`, 'cyan');
          break;

        case 'consumable_used':
          audioSystem.playSfx('power_cast');
          if (event.itemId === 'radar_scroll' || event.itemId === 'clarity_elixir') {
            triggerAreaPulse(event.at, 1, '#38e4ff');
          } else if (event.itemId === 'mana_potion') {
            setManaPulse((p) => p + 1);
          } else if (event.itemId === 'power_elixir') {
            triggerPowerWave(heroJob);
          }
          pushFeedback(event.at, `✦ ${event.itemName}: ${event.detail}`, 'cyan');
          break;

        case 'consumable_blocked':
          if (event.reason === 'full_hp') pushFeedback(event.at, 'Vida al máximo', 'info');
          if (event.reason === 'full_mana') pushFeedback(event.at, 'Maná al máximo', 'info');
          if (event.reason === 'already_active') {
            pushFeedback(event.at, 'Buff ya activo en este piso', 'warning');
          }
          if (event.reason === 'no_fallen_allies') {
            pushFeedback(event.at, 'Auto-revive al morir (3 HP/3 MP)', 'gold');
          }
          break;

        case 'item_dropped':
          pushFeedback(event.at, `↓ ${event.itemName} al suelo`, 'info');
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
          audioSystem.playSfx('power_cast');
          triggerPhoenixBurst(event.at);
          setManaPulse((p) => p + 1);
          pushFeedback(
            event.at,
            `🔥 ¡Fénix revivió a ${event.heroName}! (${event.hp} HP / ${event.mana} MP)`,
            'gold',
          );
          break;

        case 'phoenix_ally_revived':
          audioSystem.playSfx('power_cast');
          triggerPhoenixBurst(event.at);
          pushFeedback(
            event.at,
            `🔥 ${event.targetHeroName} revivió (${event.hp} HP / ${event.mana} MP)`,
            'gold',
          );
          break;

        case 'player_became_ghost':
          audioSystem.playSfx('combat_lose');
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

        case 'floor_completed':
          audioSystem.playSfx('floor_complete');
          pushFeedback(heroPos, `✦ ¡Piso ${event.floor} completado! +${event.xpGained} XP`, 'cyan');
          break;

        default:
          break;
      }
    }
  }, [
    pushFeedback,
    startCombatSequence,
    state,
    triggerAreaPulse,
    triggerDisarmFx,
    triggerPhoenixBurst,
    triggerPowerWave,
    triggerStunExpelFx,
    triggerWalkDust,
  ]);

  const fallenAllies = useMemo(
    () => (state ? state.party.filter((m) => m.isGhost && m.id !== state.hero.id) : []),
    [state],
  );

  // Target highlights
  const hero3x3TileIds = useMemo(
    () => (state && !state.hero.isGhost ? getHero3x3TileIds(state) : new Set<string>()),
    [state],
  );

  const disarmableTileIds = useMemo(
    () => (state && !state.hero.isGhost ? getDisarmableTileIds(state) : new Set<string>()),
    [state],
  );

  const crushingTargetIds = useMemo(
    () =>
      state && armedAction === 'crushing_blow'
        ? getCrushingBlowTargets(state)
        : new Set<string>(),
    [armedAction, state],
  );

  const stunTargetIds = useMemo(
    () =>
      state && armedAction === 'warrior_stun'
        ? getWarriorStunTargets(state)
        : new Set<string>(),
    [armedAction, state],
  );

  const teleportTargetIds = useMemo(
    () =>
      state && armedAction === 'mage_teleport'
        ? getTeleportTargets(state)
        : new Set<string>(),
    [armedAction, state],
  );

  const clairvoyanceTargetIds = useMemo(
    () =>
      state && armedAction === 'mage_clairvoyance'
        ? getClairvoyanceTargets(state)
        : new Set<string>(),
    [armedAction, state],
  );

  const clericHealTargetIds = useMemo(
    () =>
      state && armedAction === 'cleric_heal'
        ? getClericHealTargets(state)
        : new Set<string>(),
    [armedAction, state],
  );

  const isCombatAnimating = combatSequence !== null;

  // Actions
  const handleToggleRuneSeal = useCallback(() => {
    if (!state || state.status !== 'playing' || state.hero.isGhost || state.hero.atExitPortal || isCombatAnimating) return;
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
  }, [armedAction, isCombatAnimating, pushFeedback, state]);

  const handleTriggerAbility = useCallback(
    (abilityId: AbilityId) => {
      if (!state || state.status !== 'playing' || state.hero.isGhost || state.hero.atExitPortal || isCombatAnimating) return;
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
        setManaPulse((p) => p + 1);
        pushFeedback(state.hero.position, `¡Necesitas ${def.manaCost} MP!`, 'danger');
        return;
      }

      if (
        abilityId === 'crushing_blow' ||
        abilityId === 'warrior_stun' ||
        abilityId === 'shadow_hands' ||
        abilityId === 'mage_clairvoyance' ||
        abilityId === 'mage_teleport' ||
        abilityId === 'cleric_heal'
      ) {
        if (abilityId === 'crushing_blow' && getCrushingBlowTargets(state).size === 0) {
          pushFeedback(state.hero.position, 'Sin monstruos revelados en 3×3', 'warning');
          return;
        }
        if (abilityId === 'warrior_stun' && getWarriorStunTargets(state).size === 0) {
          pushFeedback(state.hero.position, 'Sin monstruos en 3×3', 'warning');
          return;
        }
        if (abilityId === 'shadow_hands' && getDisarmableTileIds(state).size === 0) {
          pushFeedback(state.hero.position, 'Sin casillas ocultas en 3×3', 'warning');
          return;
        }
        if (abilityId === 'mage_teleport' && getTeleportTargets(state).size === 0) {
          pushFeedback(state.hero.position, 'Sin destinos en 5×5', 'warning');
          return;
        }
        setArmedAction(abilityId);
        return;
      }

      // Immediate abilities: rogue_sweep, cleric_power_infusion
      mp.sendAbility(abilityId);
    },
    [armedAction, isCombatAnimating, mp, pushFeedback, state],
  );

  const handleUseInventorySlot = useCallback(
    (slotIndex: number) => {
      if (!state || state.status !== 'playing' || state.hero.isGhost || state.hero.atExitPortal || isCombatAnimating) return;
      const itemId = state.hero.inventory[slotIndex];
      if (!itemId) return;

      if (itemId === 'phoenix_scroll') {
        if (fallenAllies.length === 0) {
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
    [fallenAllies, isCombatAnimating, mp, pushFeedback, state],
  );

  const handleDropInventorySlot = useCallback(
    (slotIndex: number) => {
      if (!state || state.status !== 'playing' || state.hero.isGhost || state.hero.atExitPortal || isCombatAnimating) return;
      mp.sendDropItem(slotIndex);
    },
    [isCombatAnimating, mp, state],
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

  const handleTileLeftClick = useCallback(
    (coord: Coord) => {
      if (!state || state.status !== 'playing' || state.hero.isGhost || state.hero.atExitPortal || isCombatAnimating) return;
      const key = `${coord.row}-${coord.col}`;

      if (armedAction === 'rune_seal') {
        mp.sendRuneSeal(coord);
        setArmedAction(null);
        return;
      }

      if (armedAction === 'crushing_blow') {
        if (!crushingTargetIds.has(key)) {
          pushFeedback(coord, 'Elige un monstruo revelado en 3×3', 'warning');
          return;
        }
        mp.sendAbility('crushing_blow', coord);
        setArmedAction(null);
        return;
      }

      if (armedAction === 'warrior_stun') {
        if (!stunTargetIds.has(key)) {
          pushFeedback(coord, 'Elige un monstruo en 3×3', 'warning');
          return;
        }
        mp.sendAbility('warrior_stun', coord);
        setArmedAction(null);
        return;
      }

      if (armedAction === 'shadow_hands') {
        if (!disarmableTileIds.has(key)) {
          pushFeedback(coord, 'Elige una casilla oculta en 3×3', 'warning');
          return;
        }
        mp.sendAbility('shadow_hands', coord);
        setArmedAction(null);
        return;
      }

      if (armedAction === 'mage_clairvoyance') {
        if (!clairvoyanceTargetIds.has(key)) {
          pushFeedback(coord, 'Elige una casilla en 7×7', 'warning');
          return;
        }
        mp.sendAbility('mage_clairvoyance', coord);
        setArmedAction(null);
        return;
      }

      if (armedAction === 'mage_teleport') {
        if (!teleportTargetIds.has(key)) {
          pushFeedback(coord, 'Destino inválido o sellado', 'warning');
          return;
        }
        mp.sendAbility('mage_teleport', coord);
        setArmedAction(null);
        return;
      }

      if (armedAction === 'cleric_heal') {
        if (!clericHealTargetIds.has(key)) {
          pushFeedback(coord, 'Elige tu casilla o la de un aliado vivo en 3×3', 'warning');
          return;
        }
        const allyAtTile = state.party.find(
          (m) => !m.isGhost && m.position.row === coord.row && m.position.col === coord.col,
        );
        if (!allyAtTile) {
          pushFeedback(coord, 'No hay un héroe vivo en esa casilla', 'warning');
          return;
        }
        mp.sendAbility('cleric_heal', coord, allyAtTile.id);
        setArmedAction(null);
        return;
      }

      // Default Left-Click: Disable Device (3x3)
      mp.sendDisarm(coord);
    },
    [
      armedAction,
      clairvoyanceTargetIds,
      clericHealTargetIds,
      crushingTargetIds,
      disarmableTileIds,
      isCombatAnimating,
      mp,
      pushFeedback,
      state,
      stunTargetIds,
      teleportTargetIds,
    ],
  );

  const handleTileRightClick = useCallback(
    (coord: Coord) => {
      if (!state || state.status !== 'playing' || state.hero.isGhost || state.hero.atExitPortal || isCombatAnimating) return;
      if (armedAction !== null) {
        setArmedAction(null);
        return;
      }
      mp.sendRuneSeal(coord);
    },
    [armedAction, isCombatAnimating, mp, state],
  );

  const handleChooseLevelUp = useCallback(
    (choice: LevelUpChoice) => {
      mp.sendLevelUp(choice);
    },
    [mp],
  );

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

  // Keyboard controls for Cooperative Multiplayer
  useEffect(() => {
    if (mp.view !== 'in_game' || !state) return undefined;

    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return;
      }

      if (isTutorialOpen) return;

      if (event.key === 'Escape') {
        if (phoenixPickerSlot !== null) {
          event.preventDefault();
          setPhoenixPickerSlot(null);
          return;
        }
        if (isLevelUpModalOpen) {
          event.preventDefault();
          setIsLevelUpModalOpen(false);
          return;
        }
        if (armedAction !== null) {
          event.preventDefault();
          setArmedAction(null);
          return;
        }
        if (isLogDrawerOpen) {
          event.preventDefault();
          closeLogDrawer();
        }
        return;
      }

      // Campfire hotkeys (1-3) take strict priority over LevelUpModal during floor_cleared
      if (state.status === 'floor_cleared' && !state.hero.campfirePicked) {
        const idx = Number(event.key) - 1;
        const choices = state.hero.campfireChoices;
        if (idx >= 0 && idx < choices.length) {
          event.preventDefault();
          mp.sendCampfirePick(choices[idx].id);
        }
        return;
      }

      // Level Up Modal hotkeys (1-4)
      if (state.status === 'playing' && isLevelUpModalOpen && state.hero.pendingLevelUps > 0) {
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

      if (phoenixPickerSlot !== null) return;

      // Ghost free camera roaming (both during live Ghost Mode and minimized party-wipe Ghost Mode)
      const isGhostCameraActive =
        (state.status === 'playing' && state.hero.isGhost) ||
        (state.status === 'lost' && isDeathMinimized);

      if (isGhostCameraActive) {
        let dRow = 0;
        let dCol = 0;
        const key = event.key.toLowerCase();
        if (key === 'w' || event.key === 'ArrowUp') dRow = -1;
        else if (key === 's' || event.key === 'ArrowDown') dRow = 1;
        else if (key === 'a' || event.key === 'ArrowLeft') dCol = -1;
        else if (key === 'd' || event.key === 'ArrowRight') dCol = 1;

        if (dRow !== 0 || dCol !== 0) {
          event.preventDefault();
          setGhostSpectatePos((curr) => {
            const base = curr ?? state.hero.position;
            const nextRow = Math.max(0, Math.min(state.grid.length - 1, base.row + dRow));
            const nextCol = Math.max(0, Math.min((state.grid[0]?.length ?? 1) - 1, base.col + dCol));
            return { row: nextRow, col: nextCol };
          });
        }
        return;
      }

      if (state.status !== 'playing' || state.hero.atExitPortal || isCombatAnimating) return;

      // Inventory hotkeys 1..N
      if (/^[1-8]$/.test(event.key)) {
        const slotIdx = Number(event.key) - 1;
        if (slotIdx < state.hero.inventorySlots) {
          event.preventDefault();
          handleUseInventorySlot(slotIdx);
        }
        return;
      }

      const key = event.key.toLowerCase();
      let dRow = 0;
      let dCol = 0;
      let facing: HeroFacing | null = null;

      if (key === 'w' || event.key === 'ArrowUp') {
        dRow = -1;
        facing = 'UP';
      } else if (key === 's' || event.key === 'ArrowDown') {
        dRow = 1;
        facing = 'DOWN';
      } else if (key === 'a' || event.key === 'ArrowLeft') {
        dCol = -1;
        facing = 'LEFT';
      } else if (key === 'd' || event.key === 'ArrowRight') {
        dCol = 1;
        facing = 'RIGHT';
      }

      if (!facing) return;
      event.preventDefault();

      if (event.repeat) return;

      const now = performance.now();
      if (now - lastMoveTimeRef.current < MOVEMENT_BALANCE.stepCooldownMs) {
        return;
      }
      lastMoveTimeRef.current = now;

      if (event.shiftKey) {
        mp.sendTurn(facing);
        return;
      }

      if (armedAction !== null) {
        setArmedAction(null);
      }

      mp.sendMove(dRow, dCol);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    armedAction,
    closeLogDrawer,
    handleUseInventorySlot,
    isCombatAnimating,
    isDeathMinimized,
    isLevelUpModalOpen,
    isLogDrawerOpen,
    isTutorialOpen,
    mp,
    phoenixPickerSlot,
    state,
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
    return state.hero.position;
  }, [ghostSpectatePos, isDeathMinimized, state]);

  // Keep JOB_BALANCE referenced cleanly so unused-import lint stays happy if needed
  void JOB_BALANCE;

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
    clairvoyanceTargetIds,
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
    teleportPulse,
    lockpickPulse,
    manaPulse,
    sealedBlockedTileId,
    feedbacks,
    openLevelUpModal,
    closeLevelUpModal,
    minimizeDeathOverlay,
    restoreDeathOverlay,
    confirmPhoenixRevive,
    cancelPhoenixRevive,
    handleTileLeftClick,
    handleTileRightClick,
    handleToggleRuneSeal,
    handleTriggerAbility,
    handleUseInventorySlot,
    handleDropInventorySlot,
    handleChooseLevelUp,
    handleChooseCampfire,
  };
}
