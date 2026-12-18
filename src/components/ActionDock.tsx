import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { getJobAbility, getJobDefinition, isAbilityUnlocked } from '../engine';
import type { AbilityId, HeroState } from '../engine';
import { GameTooltip } from './GameTooltip';

export type ArmedActionId = AbilityId | 'rune_seal' | 'disable_device';

interface ActionDockProps {
  hero: HeroState;
  armedAction: ArmedActionId | null;
  disabled: boolean;
  lockpickPulse: number;
  isTouchMode?: boolean;
  isLevelUpModalOpen?: boolean;
  onToggleRuneSeal: () => void;
  onToggleDisarmMode: () => void;
  onTriggerAbility: (abilityId: AbilityId) => void;
  onCancelArmedAction?: () => void;
}

interface TouchInspectCard {
  id: string;
  title: string;
  categoryLabel: string;
  badge: string;
  description: string;
  status: string;
  tone: 'cyan' | 'gold' | 'violet' | 'danger';
}

const LONG_PRESS_MS = 350;
const INSPECT_AUTO_HIDE_MS = 4500;

export function RuneIcon({ size = 24 }: { size?: number }) {
  return (
    <svg viewBox="0 0 28 28" width={size} height={size} fill="none" aria-hidden="true">
      <polygon
        points="14,3 25,14 14,25 3,14"
        fill="rgba(168, 85, 247, 0.24)"
        stroke="#c084fc"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      <circle cx="14" cy="14" r="4.2" fill="#38e4ff" />
    </svg>
  );
}

export function LockpickDockIcon({ size = 24 }: { size?: number }) {
  return (
    <svg viewBox="0 0 28 28" width={size} height={size} fill="none" aria-hidden="true">
      <circle
        cx="9.5"
        cy="10.5"
        r="4.5"
        stroke="#ffd84d"
        strokeWidth="2.2"
        fill="rgba(255, 216, 77, 0.2)"
      />
      <path
        d="M13 13.5 L22.5 23 M18.5 19 L21.5 16 M20.5 21 L23.5 18"
        stroke="#ffd84d"
        strokeWidth="2.3"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function AbilityIcon({
  abilityId,
  size = 26,
}: {
  abilityId: AbilityId;
  size?: number;
}) {
  switch (abilityId) {
    case 'crushing_blow':
      return (
        <svg viewBox="0 0 28 28" width={size} height={size} fill="none" aria-hidden="true">
          <path
            d="M6 22 L19 9 M15 6 L22 6 L22 13"
            stroke="#ff7597"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M7 10 L11 10 L9 14" stroke="#ffd84d" strokeWidth="2.1" strokeLinecap="round" />
        </svg>
      );
    case 'warrior_vigor':
      return (
        <svg viewBox="0 0 28 28" width={size} height={size} fill="none" aria-hidden="true">
          <path
            d="M14 23 C14 23 4.5 17 4.5 10.5 C4.5 7.5 6.8 5.5 9.5 5.5 C11.4 5.5 13 6.6 14 8.2 C15 6.6 16.6 5.5 18.5 5.5 C21.2 5.5 23.5 7.5 23.5 10.5 C23.5 17 14 23 14 23 Z"
            fill="rgba(255, 59, 107, 0.25)"
            stroke="#ff5c8a"
            strokeWidth="2.1"
          />
          <path d="M14 11 L14 17 M11 14 L17 14" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'warrior_stun':
      return (
        <svg viewBox="0 0 28 28" width={size} height={size} fill="none" aria-hidden="true">
          <circle
            cx="14"
            cy="14"
            r="9.5"
            fill="rgba(253, 224, 71, 0.16)"
            stroke="#fde047"
            strokeWidth="1.8"
            strokeDasharray="5 3"
          />
          <polygon
            points="14,5 16.5,11.5 23,11.5 17.8,15.5 19.8,22 14,18 8.2,22 10.2,15.5 5,11.5 11.5,11.5"
            fill="#fde047"
            stroke="#ff4d79"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'shadow_hands':
      return (
        <svg viewBox="0 0 28 28" width={size} height={size} fill="none" aria-hidden="true">
          <circle
            cx="14"
            cy="14"
            r="9"
            fill="rgba(168, 85, 247, 0.2)"
            stroke="#c084fc"
            strokeWidth="2"
            strokeDasharray="4 2"
          />
          <path
            d="M10 14 L13 17 L19 11"
            stroke="#2ceaa3"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'trap_master':
      return (
        <svg viewBox="0 0 28 28" width={size} height={size} fill="none" aria-hidden="true">
          <polygon
            points="14,4 17,11 24,11 18.5,15.5 20.5,23 14,18.5 7.5,23 9.5,15.5 4,11 11,11"
            fill="rgba(255, 216, 77, 0.24)"
            stroke="#ffd84d"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'rogue_sweep':
      return (
        <svg viewBox="0 0 28 28" width={size} height={size} fill="none" aria-hidden="true">
          <circle cx="14" cy="14" r="9.5" stroke="#38e4ff" strokeWidth="2" />
          <circle cx="14" cy="14" r="5" stroke="#2ceaa3" strokeWidth="1.8" />
          <path d="M14 14 L21 7" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'mage_clairvoyance':
      return (
        <svg viewBox="0 0 28 28" width={size} height={size} fill="none" aria-hidden="true">
          <path
            d="M3 14 Q14 5 25 14 Q14 23 3 14 Z"
            fill="rgba(56, 228, 255, 0.2)"
            stroke="#67e8f9"
            strokeWidth="2.1"
          />
          <circle cx="14" cy="14" r="4" fill="#a855f7" stroke="#ffffff" strokeWidth="1.4" />
        </svg>
      );
    case 'arcane_siphon':
      return (
        <svg viewBox="0 0 28 28" width={size} height={size} fill="none" aria-hidden="true">
          <polygon
            points="14,3 22,14 14,25 6,14"
            fill="rgba(139, 92, 246, 0.28)"
            stroke="#c4b5fd"
            strokeWidth="2"
          />
          <circle cx="14" cy="14" r="3" fill="#38e4ff" />
        </svg>
      );
    case 'mage_teleport':
      return (
        <svg viewBox="0 0 28 28" width={size} height={size} fill="none" aria-hidden="true">
          <circle cx="14" cy="14" r="9" stroke="#c084fc" strokeWidth="2" strokeDasharray="5 3" />
          <polygon points="14,7 20,14 14,21 8,14" fill="#38e4ff" opacity="0.88" />
        </svg>
      );
    case 'cleric_heal':
      return (
        <svg viewBox="0 0 28 28" width={size} height={size} fill="none" aria-hidden="true">
          <circle cx="14" cy="14" r="10" fill="rgba(44, 234, 163, 0.2)" stroke="#2ceaa3" strokeWidth="2" />
          <path d="M14 8 L14 20 M8 14 L20 14" stroke="#6effc8" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'blessing_of_luck':
      return (
        <svg viewBox="0 0 28 28" width={size} height={size} fill="none" aria-hidden="true">
          <circle cx="10.5" cy="10.5" r="4.2" fill="rgba(253, 224, 71, 0.25)" stroke="#fde047" strokeWidth="1.8" />
          <circle cx="17.5" cy="10.5" r="4.2" fill="rgba(253, 224, 71, 0.25)" stroke="#fde047" strokeWidth="1.8" />
          <circle cx="10.5" cy="17.5" r="4.2" fill="rgba(253, 224, 71, 0.25)" stroke="#fde047" strokeWidth="1.8" />
          <circle cx="17.5" cy="17.5" r="4.2" fill="rgba(253, 224, 71, 0.25)" stroke="#fde047" strokeWidth="1.8" />
        </svg>
      );
    case 'power_infusion':
    default:
      return (
        <svg viewBox="0 0 28 28" width={size} height={size} fill="none" aria-hidden="true">
          <polygon
            points="14,3 17,11 25,14 17,17 14,25 11,17 3,14 11,11"
            fill="rgba(253, 224, 71, 0.3)"
            stroke="#fde047"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
}

/**
 * Hito 8B/8C Unified Radial "Patita de Gato" Action Cluster for BOTH PC and Mobile:
 * - Big Central Pad: Runa de Exploración (1 MP, [DER] in PC, default tap mode in Touch)
 * - Left Satellite: Disable Device / Ganzúas ([IZQ] in PC)
 * - Top-Left Satellite: Habilidad 1 / Nv 3 ([Q] in PC)
 * - Top-Right Satellite: Ultimate / Nv 10 ([E] in PC)
 * - Discrete Side Emblem: Pasiva / Nv 7 (with full GameTooltip / touch popover)
 * - Hito 8C: Celebratory "¡NUEVO!" glow on newly unlocked skills + Mobile Contextual Targeting
 *   Banner (with Cancelar) + 350ms Long-Press inspection without triggering skills.
 */
export function ActionDock({
  hero,
  armedAction,
  disabled,
  lockpickPulse,
  isTouchMode = false,
  isLevelUpModalOpen = false,
  onToggleRuneSeal,
  onToggleDisarmMode,
  onTriggerAbility,
  onCancelArmedAction,
}: ActionDockProps) {
  const jobDef = getJobDefinition(hero.job);
  const ability1 = jobDef.abilities[0];
  const passive = jobDef.abilities[1];
  const ultimate = jobDef.abilities[2];

  const showKeyHints = !isTouchMode;

  // Track newly unlocked abilities (Levels 3, 7, 10) for radiant "¡NUEVO!" HUD celebration
  const [newlyUnlockedIds, setNewlyUnlockedIds] = useState<Set<AbilityId>>(() => new Set());
  const prevHeroSnapRef = useRef<{ id: string; job: HeroState['job']; level: number }>({
    id: hero.id,
    job: hero.job,
    level: hero.level,
  });

  useEffect(() => {
    const prev = prevHeroSnapRef.current;
    if (prev.id !== hero.id || prev.job !== hero.job || hero.level < prev.level) {
      prevHeroSnapRef.current = { id: hero.id, job: hero.job, level: hero.level };
      setNewlyUnlockedIds(new Set());
      return;
    }

    if (hero.level > prev.level) {
      const gained: AbilityId[] = [];
      for (const ab of jobDef.abilities) {
        if (ab.unlockLevel > prev.level && ab.unlockLevel <= hero.level) {
          gained.push(ab.id);
        }
      }
      prevHeroSnapRef.current = { id: hero.id, job: hero.job, level: hero.level };
      if (gained.length > 0) {
        setNewlyUnlockedIds((curr) => {
          const next = new Set(curr);
          for (const id of gained) next.add(id);
          return next;
        });
      }
    }
  }, [hero.id, hero.job, hero.level, jobDef.abilities]);

  const dismissNewBadge = useCallback((abilityId: AbilityId) => {
    setNewlyUnlockedIds((curr) => {
      if (!curr.has(abilityId)) return curr;
      const next = new Set(curr);
      next.delete(abilityId);
      return next;
    });
  }, []);

  // Also dismiss "¡NUEVO!" if player triggered the skill via [Q] / [E] hotkey
  useEffect(() => {
    if (armedAction && armedAction !== 'rune_seal' && armedAction !== 'disable_device') {
      dismissNewBadge(armedAction);
    }
  }, [armedAction, dismissNewBadge]);

  // Mobile Touch Mode: Popover for locked skills, Passive Nv 7, and 350ms Long-Press inspection
  const [touchInspectCard, setTouchInspectCard] = useState<TouchInspectCard | null>(null);
  const [showRuneTouchBanner, setShowRuneTouchBanner] = useState<boolean>(false);
  const clusterRef = useRef<HTMLElement | null>(null);
  const inspectPopoverRef = useRef<HTMLDivElement | null>(null);
  const inspectTimerRef = useRef<number | null>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const longPressTriggeredRef = useRef<boolean>(false);

  const clearInspectTimer = useCallback(() => {
    if (inspectTimerRef.current !== null) {
      window.clearTimeout(inspectTimerRef.current);
      inspectTimerRef.current = null;
    }
  }, []);

  const clearLongPressTimer = useCallback(() => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }, []);

  const openTouchInspect = useCallback(
    (card: TouchInspectCard) => {
      clearInspectTimer();
      setTouchInspectCard(card);
      inspectTimerRef.current = window.setTimeout(() => {
        setTouchInspectCard(null);
        inspectTimerRef.current = null;
      }, INSPECT_AUTO_HIDE_MS);
    },
    [clearInspectTimer],
  );

  useEffect(() => {
    return () => {
      clearInspectTimer();
      clearLongPressTimer();
    };
  }, [clearInspectTimer, clearLongPressTimer]);

  // Close touch inspect popover on outside pointerdown or mode switch
  useEffect(() => {
    if (!isTouchMode) {
      setTouchInspectCard(null);
      setShowRuneTouchBanner(false);
      return undefined;
    }
    if (!touchInspectCard) return undefined;

    const handleOutside = (event: PointerEvent) => {
      const target = event.target as Node;
      const inCluster = clusterRef.current?.contains(target) ?? false;
      const inPopover = inspectPopoverRef.current?.contains(target) ?? false;
      if (!inCluster && !inPopover) {
        clearInspectTimer();
        setTouchInspectCard(null);
      }
    };
    window.addEventListener('pointerdown', handleOutside);
    return () => window.removeEventListener('pointerdown', handleOutside);
  }, [clearInspectTimer, isTouchMode, touchInspectCard]);

  // Auto-hide Runa info banner when another action becomes armed or hero moves/casts
  useEffect(() => {
    if (armedAction !== null) {
      setShowRuneTouchBanner(false);
    }
  }, [armedAction]);

  useEffect(() => {
    setShowRuneTouchBanner(false);
  }, [hero.position.row, hero.position.col, hero.mana]);

  const canCastRune = !disabled && hero.mana >= 1;
  const isRuneArmed = armedAction === 'rune_seal';
  const isRuneDefaultActive = isTouchMode ? armedAction === null || isRuneArmed : isRuneArmed;

  const isDisarmArmed = armedAction === 'disable_device';
  const canDisarm = !disabled && hero.lockpicks > 0;

  const ab1Unlocked = isAbilityUnlocked(hero.job, ability1.id, hero.level);
  const ab1HasMana = hero.mana >= ability1.manaCost;
  const ab1Armed = armedAction === ability1.id;
  const ab1Ready = !disabled && ab1Unlocked && ab1HasMana;

  const passiveUnlocked = isAbilityUnlocked(hero.job, passive.id, hero.level);

  const ultUnlocked = isAbilityUnlocked(hero.job, ultimate.id, hero.level);
  const ultAlreadyInfused = ultimate.id === 'power_infusion' && hero.powerInfusionActive;
  const ultHasMana = hero.mana >= ultimate.manaCost;
  const ultArmed = armedAction === ultimate.id;
  const ultReady = !disabled && ultUnlocked && ultHasMana && !ultAlreadyInfused;

  const ab1IsNew = !isLevelUpModalOpen && newlyUnlockedIds.has(ability1.id);
  const passiveIsNew = !isLevelUpModalOpen && newlyUnlockedIds.has(passive.id);
  const ultIsNew = !isLevelUpModalOpen && newlyUnlockedIds.has(ultimate.id);

  const ab1Status = !ab1Unlocked
    ? `Bloqueado · Se desbloquea en Nivel ${ability1.unlockLevel}`
    : ab1Armed
      ? 'Modo apuntado activo'
      : ab1HasMana
        ? 'Disponible para activar'
        : `Maná insuficiente (necesitas ${ability1.manaCost} MP)`;

  const ultStatus = !ultUnlocked
    ? `Bloqueado · Se desbloquea en Nivel ${ultimate.unlockLevel}`
    : ultAlreadyInfused
      ? 'Buff activo durante este piso'
      : ultArmed
        ? 'Modo apuntado activo'
        : ultHasMana
          ? 'Disponible para activar'
          : `Maná insuficiente (necesitas ${ultimate.manaCost} MP)`;

  // Touch inspect payloads
  const runeInspectCard: TouchInspectCard = {
    id: 'rune_seal',
    title: 'Runa de Exploración',
    categoryLabel: 'ACCIÓN DETERMINISTA',
    badge: '1 MP',
    description:
      'En 3×3: revela casillas seguras (vacía, ítem o EXIT), revela y sella trampas, revela monstruos ocultos como Sombrío (?) y una 2ª Runa revela sus stats reales.',
    status: hero.mana >= 1 ? 'Modo por defecto al tocar el tablero' : 'Sin Maná suficiente (1 MP)',
    tone: hero.mana >= 1 ? 'cyan' : 'danger',
  };

  const disarmInspectCard: TouchInspectCard = {
    id: 'disable_device',
    title: 'Disable Device (Ganzúas)',
    categoryLabel: 'ACCIÓN',
    badge: `${hero.lockpicks} Ganzúa${hero.lockpicks === 1 ? '' : 's'}`,
    description:
      'Desarma trampas en cualquier casilla oculta del 3×3 (+XP y despeja el paso). Si había monstruo, lo revela sin herirte.',
    status: hero.lockpicks > 0 ? 'Costo: 1 Ganzúa por uso' : 'Sin ganzúas disponibles',
    tone: hero.lockpicks > 0 ? 'gold' : 'danger',
  };

  const ab1InspectCard: TouchInspectCard = {
    id: ability1.id,
    title: ability1.name,
    categoryLabel: 'HABILIDAD 1',
    badge: !ab1Unlocked ? `Nv ${ability1.unlockLevel}` : `${ability1.manaCost} MP`,
    description: ability1.description,
    status: ab1Status,
    tone: !ab1Unlocked || !ab1HasMana ? 'danger' : 'cyan',
  };

  const ultInspectCard: TouchInspectCard = {
    id: ultimate.id,
    title: ultimate.name,
    categoryLabel: 'ULTIMATE',
    badge: !ultUnlocked ? `Nv ${ultimate.unlockLevel}` : `${ultimate.manaCost} MP`,
    description: ultimate.description,
    status: ultStatus,
    tone: !ultUnlocked || !ultHasMana ? 'danger' : 'gold',
  };

  const passiveInspectCard: TouchInspectCard = {
    id: passive.id,
    title: passive.name,
    categoryLabel: 'PASIVA NV 7',
    badge: passiveUnlocked ? 'Activa' : `Nv ${passive.unlockLevel}`,
    description: passive.description,
    status: passiveUnlocked
      ? 'Pasiva activa permanentemente'
      : `Bloqueado · Se desbloquea en Nivel ${passive.unlockLevel}`,
    tone: passiveUnlocked ? 'gold' : 'violet',
  };

  // Long-press (~350ms) + Short-tap binder for Touch Mode buttons
  const makeTouchPointerProps = (
    card: TouchInspectCard,
    abilityToDismiss?: AbilityId,
  ) => ({
    onPointerDown: (e: ReactPointerEvent<HTMLButtonElement>) => {
      if (!isTouchMode) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      clearLongPressTimer();
      longPressTriggeredRef.current = false;
      longPressTimerRef.current = window.setTimeout(() => {
        longPressTriggeredRef.current = true;
        longPressTimerRef.current = null;
        if (abilityToDismiss) dismissNewBadge(abilityToDismiss);
        openTouchInspect(card);
      }, LONG_PRESS_MS);
    },
    onPointerUp: () => {
      clearLongPressTimer();
    },
    onPointerCancel: () => {
      clearLongPressTimer();
    },
    onPointerLeave: () => {
      clearLongPressTimer();
    },
  });

  // Contextual Touch Targeting Banner Metadata
  const getTouchContextualBanner = () => {
    if (!isTouchMode) return null;

    if (armedAction === 'disable_device') {
      return {
        title: 'Disable Device',
        costBadge: `${hero.lockpicks} Ganzúa${hero.lockpicks === 1 ? '' : 's'}`,
        effect: 'Desarma trampas ocultas (+XP) o revela monstruos sin daño.',
        instruction: 'Toca una casilla resaltada en 3×3',
        tone: 'gold' as const,
      };
    }

    if (armedAction === 'rune_seal' || (armedAction === null && showRuneTouchBanner)) {
      return {
        title: 'Runa de Exploración',
        costBadge: '1 MP',
        effect: 'Revela casilla segura, sella trampa, o revela monstruo por capas (? → completo).',
        instruction: 'Toca una casilla en tu área 3×3',
        tone: 'violet' as const,
      };
    }

    if (armedAction) {
      const ab = getJobAbility(hero.job, armedAction);
      if (ab) {
        return {
          title: ab.name,
          costBadge: `${ab.manaCost} MP`,
          effect: ab.description,
          instruction: 'Toca una casilla resaltada',
          tone: ab.unlockLevel >= 10 ? ('gold' as const) : ('cyan' as const),
        };
      }
    }

    return null;
  };

  const touchBanner = getTouchContextualBanner();

  const handleCancelBanner = () => {
    setShowRuneTouchBanner(false);
    if (armedAction !== null) {
      if (onCancelArmedAction) {
        onCancelArmedAction();
      } else {
        onToggleRuneSeal();
      }
    }
  };

  return (
    <>
      {/* Hito 8C Touch Mode Contextual Targeting Banner (floating above InventoryBar) */}
      <AnimatePresence>
        {touchBanner && (
          <motion.div
            key={`touch-banner-${touchBanner.title}`}
            className={`touch-targeting-banner is-tone-${touchBanner.tone}`}
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.16 }}
          >
            <div className="ttb-main">
              <div className="ttb-head">
                <strong className="ttb-title">{touchBanner.title}</strong>
                <span className="ttb-cost">{touchBanner.costBadge}</span>
                <span className="ttb-hint">· {touchBanner.instruction}</span>
              </div>
              <p className="ttb-desc">{touchBanner.effect}</p>
            </div>
            <button
              type="button"
              className="ttb-cancel-btn"
              onClick={handleCancelBanner}
            >
              Cancelar
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hito 8C Mobile Long-Press / Locked / Passive Inspection Popover (unscaled 1:1 readability) */}
      <AnimatePresence>
        {isTouchMode && touchInspectCard && (
          <motion.div
            ref={inspectPopoverRef}
            key={`inspect-${touchInspectCard.id}`}
            className={`touch-paw-inspect-popover is-tone-${touchInspectCard.tone}`}
            role="dialog"
            aria-label={`Información de ${touchInspectCard.title}`}
            initial={{ opacity: 0, y: 8, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.95 }}
            transition={{ duration: 0.14 }}
          >
            <div className="tpi-top">
              <span className="tpi-cat">{touchInspectCard.categoryLabel}</span>
              <span className="tpi-badge">{touchInspectCard.badge}</span>
              <button
                type="button"
                className="tpi-close"
                onClick={() => {
                  clearInspectTimer();
                  setTouchInspectCard(null);
                }}
                aria-label="Cerrar información"
              >
                ✕
              </button>
            </div>
            <strong className="tpi-title">{touchInspectCard.title}</strong>
            <p className="tpi-desc">{touchInspectCard.description}</p>
            <div className="tpi-status">{touchInspectCard.status}</div>
          </motion.div>
        )}
      </AnimatePresence>

      <section
        ref={clusterRef}
        className={`unified-paw-cluster ${isTouchMode ? 'is-touch-mode' : 'is-pc-mode'}`}
        aria-label="Panel radial de acciones y habilidades"
        onContextMenu={(e) => e.preventDefault()}
      >

        {/* 1. BIG CENTRAL PAD: Runa de Exploración (1 MP · [DER] in PC / default mode in Touch) */}
        <div className="paw-slot is-central-rune">
          <GameTooltip
            title="Runa de Exploración [DER]"
            category="action"
            badge="1 MP · Clic Der"
            description="Determinista por capas en 3×3: casilla segura (vacía, ítem o EXIT) se revela al instante; trampa se revela y sella; monstruo oculto pasa a Sombrío (?); y una 2ª Runa sobre Sombrío (?) lo revela completo."
            metaRows={[
              { label: 'Atajo directo PC', value: 'Clic Derecho (3×3)', tone: 'cyan' },
              {
                label: 'Estado',
                value: hero.mana >= 1 ? 'Disponible' : 'Sin Maná',
                tone: hero.mana >= 1 ? 'success' : 'danger',
              },
            ]}
            footer="Nunca desperdicia Maná: siempre garantiza avance de información permanente."
            placement="left"
            disabled={isTouchMode}
          >
            <motion.button
              type="button"
              className={`paw-btn is-central-rune ${isRuneDefaultActive ? 'is-active-mode' : ''} ${
                !canCastRune ? 'is-no-mana' : ''
              }`}
              disabled={!isTouchMode && !canCastRune && !isRuneArmed}
              aria-disabled={isTouchMode ? !canCastRune && !isRuneArmed : undefined}
              whileTap={{ scale: 0.92 }}
              {...makeTouchPointerProps(runeInspectCard)}
              onClick={() => {
                if (isTouchMode && longPressTriggeredRef.current) {
                  longPressTriggeredRef.current = false;
                  return;
                }
                if (isTouchMode) {
                  setTouchInspectCard(null);
                  if (armedAction !== null) {
                    onToggleRuneSeal();
                    setShowRuneTouchBanner(false);
                  } else if (hero.mana < 1) {
                    openTouchInspect(runeInspectCard);
                  } else {
                    setShowRuneTouchBanner((prev) => !prev);
                  }
                  return;
                }
                onToggleRuneSeal();
              }}
              aria-pressed={isRuneDefaultActive}
              aria-label="Runa de Exploración (1 MP)"
            >
              {showKeyHints && <span className="paw-hotkey-badge is-mouse">[DER]</span>}
              <RuneIcon size={36} />
              <span className="paw-label">RUNA</span>
              <span className={`paw-cost-pill is-mp ${hero.mana < 1 ? 'is-depleted' : ''}`}>1 MP</span>
            </motion.button>
          </GameTooltip>
        </div>

        {/* 2. LEFT SATELLITE: Disable Device / Ganzúas ([IZQ] in PC) */}
        <div className="paw-slot is-sat-disarm">
          <GameTooltip
            title="Disable Device (Ganzúas) [IZQ]"
            category="action"
            badge={`${hero.lockpicks} Ganzúa${hero.lockpicks === 1 ? '' : 's'} · Clic Izq`}
            description="Haz Clic Izquierdo sobre cualquier casilla oculta en tu área 3×3 para desarmar trampas (+XP y despeja el paso). Si había un monstruo, lo revela sin herirte."
            metaRows={[
              { label: 'Atajo directo PC', value: 'Clic Izquierdo (3×3)', tone: 'gold' },
              {
                label: 'Costo por uso',
                value: '1 Ganzúa',
                tone: hero.lockpicks > 0 ? 'gold' : 'danger',
              },
            ]}
            footer="Pulsa aquí para resaltar las casillas desarmables adyacentes."
            placement="left"
            disabled={isTouchMode}
          >
            <motion.button
              key={`paw-lp-${lockpickPulse}`}
              type="button"
              className={`paw-btn is-sat-disarm ${isDisarmArmed ? 'is-armed' : ''} ${
                hero.lockpicks <= 0 ? 'is-empty-resource' : ''
              }`}
              disabled={!isTouchMode && (disabled || (!canDisarm && !isDisarmArmed))}
              aria-disabled={isTouchMode ? disabled || (!canDisarm && !isDisarmArmed) : undefined}
              animate={lockpickPulse > 0 ? { scale: [1, 1.12, 1] } : undefined}
              whileTap={{ scale: 0.92 }}
              {...makeTouchPointerProps(disarmInspectCard)}
              onClick={() => {
                if (isTouchMode && longPressTriggeredRef.current) {
                  longPressTriggeredRef.current = false;
                  return;
                }
                if (isTouchMode && (disabled || (!canDisarm && !isDisarmArmed))) {
                  openTouchInspect(disarmInspectCard);
                  return;
                }
                setTouchInspectCard(null);
                onToggleDisarmMode();
              }}
              aria-pressed={isDisarmArmed}
              aria-label={`Disable Device (${hero.lockpicks} ganzúas)`}
            >
              {showKeyHints && <span className="paw-hotkey-badge is-mouse is-gold">[IZQ]</span>}
              <LockpickDockIcon size={28} />
              <span className={`paw-count-badge ${hero.lockpicks <= 0 ? 'is-zero' : ''}`}>
                {hero.lockpicks}
              </span>
            </motion.button>
          </GameTooltip>
        </div>

        {/* 3. TOP-LEFT ARC SATELLITE: Habilidad 1 (Nv 3 · [Q] in PC) */}
        <div className="paw-slot is-sat-ab1">
          <GameTooltip
            title={`${ability1.name} [Q]`}
            category="active"
            badge={!ab1Unlocked ? `Nv ${ability1.unlockLevel}` : `${ability1.manaCost} MP`}
            description={ability1.description}
            metaRows={[
              { label: 'Atajo PC', value: 'Tecla [Q]', tone: 'cyan' },
              {
                label: 'Estado',
                value: ab1Status,
                tone: !ab1Unlocked ? 'default' : ab1HasMana ? 'cyan' : 'danger',
              },
            ]}
            placement="left"
            disabled={isTouchMode}
          >
            <motion.button
              type="button"
              className={`paw-btn is-sat-ab1 ${!ab1Unlocked ? 'is-locked' : ''} ${
                ab1Armed ? 'is-armed' : ''
              } ${ab1Ready && !ab1Armed ? 'is-ready' : ''} ${
                ab1Unlocked && !ab1HasMana ? 'is-no-mana' : ''
              } ${ab1IsNew ? 'is-newly-unlocked' : ''}`}
              disabled={!isTouchMode && (!ab1Unlocked || (!ab1Ready && !ab1Armed))}
              aria-disabled={isTouchMode ? !ab1Unlocked || (!ab1Ready && !ab1Armed) : undefined}
              whileTap={ab1Ready || ab1Armed || isTouchMode ? { scale: 0.92 } : undefined}
              onMouseEnter={() => {
                if (!isTouchMode && ab1IsNew) dismissNewBadge(ability1.id);
              }}
              {...makeTouchPointerProps(ab1InspectCard, ability1.id)}
              onClick={() => {
                if (ab1IsNew) dismissNewBadge(ability1.id);
                if (isTouchMode && longPressTriggeredRef.current) {
                  longPressTriggeredRef.current = false;
                  return;
                }
                if (!ab1Unlocked || (!ab1Ready && !ab1Armed)) {
                  if (isTouchMode) openTouchInspect(ab1InspectCard);
                  return;
                }
                setTouchInspectCard(null);
                onTriggerAbility(ability1.id);
              }}
              aria-pressed={ab1Armed}
              aria-label={`${ability1.name} [Q]`}
            >
              {ab1IsNew && <span className="paw-new-badge">¡NUEVO!</span>}
              {showKeyHints && <span className="paw-hotkey-badge is-ab1">[Q]</span>}
              <AbilityIcon abilityId={ability1.id} size={31} />
              {!ab1Unlocked ? (
                <span className="paw-lock-badge">🔒{ability1.unlockLevel}</span>
              ) : (
                <span className={`paw-cost-pill is-mp ${!ab1HasMana ? 'is-depleted' : ''}`}>
                  {ability1.manaCost} MP
                </span>
              )}
            </motion.button>
          </GameTooltip>
        </div>

        {/* 4. TOP-RIGHT ARC SATELLITE: Ultimate (Nv 10 · [E] in PC, highest to avoid accidental taps) */}
        <div className="paw-slot is-sat-ult">
          <GameTooltip
            title={`${ultimate.name} [E]`}
            category="active"
            badge={!ultUnlocked ? `Nv ${ultimate.unlockLevel}` : `${ultimate.manaCost} MP`}
            description={ultimate.description}
            metaRows={[
              { label: 'Atajo PC', value: 'Tecla [E]', tone: 'gold' },
              {
                label: 'Estado',
                value: ultStatus,
                tone: !ultUnlocked
                  ? 'default'
                  : ultAlreadyInfused
                    ? 'gold'
                    : ultHasMana
                      ? 'cyan'
                      : 'danger',
              },
            ]}
            placement="left"
            disabled={isTouchMode}
          >
            <motion.button
              type="button"
              className={`paw-btn is-sat-ult ${!ultUnlocked ? 'is-locked' : ''} ${
                ultArmed ? 'is-armed' : ''
              } ${ultReady && !ultArmed ? 'is-ready' : ''} ${
                ultUnlocked && !ultHasMana ? 'is-no-mana' : ''
              } ${ultAlreadyInfused ? 'is-infused' : ''} ${ultIsNew ? 'is-newly-unlocked' : ''}`}
              disabled={!isTouchMode && (!ultUnlocked || (!ultReady && !ultArmed))}
              aria-disabled={isTouchMode ? !ultUnlocked || (!ultReady && !ultArmed) : undefined}
              whileTap={ultReady || ultArmed || isTouchMode ? { scale: 0.92 } : undefined}
              onMouseEnter={() => {
                if (!isTouchMode && ultIsNew) dismissNewBadge(ultimate.id);
              }}
              {...makeTouchPointerProps(ultInspectCard, ultimate.id)}
              onClick={() => {
                if (ultIsNew) dismissNewBadge(ultimate.id);
                if (isTouchMode && longPressTriggeredRef.current) {
                  longPressTriggeredRef.current = false;
                  return;
                }
                if (!ultUnlocked || (!ultReady && !ultArmed)) {
                  if (isTouchMode) openTouchInspect(ultInspectCard);
                  return;
                }
                setTouchInspectCard(null);
                onTriggerAbility(ultimate.id);
              }}
              aria-pressed={ultArmed}
              aria-label={`${ultimate.name} [E]`}
            >
              {ultIsNew && <span className="paw-new-badge">¡NUEVO!</span>}
              {showKeyHints && <span className="paw-hotkey-badge is-ult">[E]</span>}
              <AbilityIcon abilityId={ultimate.id} size={31} />
              {!ultUnlocked ? (
                <span className="paw-lock-badge">🔒{ultimate.unlockLevel}</span>
              ) : ultAlreadyInfused ? (
                <span className="paw-cost-pill is-gold">ON</span>
              ) : (
                <span className={`paw-cost-pill is-mp ${!ultHasMana ? 'is-depleted' : ''}`}>
                  {ultimate.manaCost} MP
                </span>
              )}
            </motion.button>
          </GameTooltip>
        </div>

        {/* 5. DISCRETE PASSIVE EMBLEM (NV 7): Always visible next to the arc with tooltip & touch popover */}
        <div className="paw-slot is-passive-emblem">
          <GameTooltip
            title={passive.name}
            category="passive"
            badge={passiveUnlocked ? 'Pasivo Activo' : `Nv ${passive.unlockLevel}`}
            description={passive.description}
            metaRows={[
              {
                label: 'Estado',
                value: passiveUnlocked
                  ? 'Pasiva activa permanentemente'
                  : `Bloqueado · Se desbloquea en Nivel ${passive.unlockLevel}`,
                tone: passiveUnlocked ? 'gold' : 'default',
              },
            ]}
            placement="left"
            disabled={isTouchMode}
          >
            <button
              type="button"
              className={`paw-passive-badge ${passiveUnlocked ? 'is-unlocked' : 'is-locked'} ${
                passiveIsNew ? 'is-newly-unlocked' : ''
              }`}
              onMouseEnter={() => {
                if (!isTouchMode && passiveIsNew) dismissNewBadge(passive.id);
              }}
              {...makeTouchPointerProps(passiveInspectCard, passive.id)}
              onClick={() => {
                if (passiveIsNew) dismissNewBadge(passive.id);
                if (isTouchMode && longPressTriggeredRef.current) {
                  longPressTriggeredRef.current = false;
                  return;
                }
                if (isTouchMode) {
                  openTouchInspect(passiveInspectCard);
                }
              }}
              aria-label={`Pasiva Nivel ${passive.unlockLevel}: ${passive.name}`}
            >
              {passiveIsNew && <span className="paw-new-badge is-mini">¡NUEVO!</span>}
              <AbilityIcon abilityId={passive.id} size={22} />
              <span className="paw-passive-tag">
                {passiveUnlocked ? 'PAS' : `🔒${passive.unlockLevel}`}
              </span>
            </button>
          </GameTooltip>
        </div>
      </section>
    </>
  );
}
