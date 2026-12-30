import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { JOB_BALANCE, getJobAbility, getJobDefinition, isAbilityUnlocked } from '../engine';
import type { AbilityId, HeroState } from '../engine';
import { useI18n } from '../i18n/I18nProvider';
import { GameTooltip } from './GameTooltip';

export type ArmedActionId =
  | AbilityId
  | 'rune_seal'
  | 'disable_device'
  | 'venom_vial'
  | 'dispel_scroll'
  | 'banish_scroll';

interface ActionDockProps {
  hero: HeroState;
  armedAction: ArmedActionId | null;
  disabled: boolean;
  lockpickPulse: number;
  isTouchMode?: boolean;
  isLevelUpModalOpen?: boolean;
  isLogOpen?: boolean;
  manaSurcharge?: number;
  tutorialHighlightAction?: 'disable_device' | 'rune_seal' | null;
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

/** Descriptive Arcane Eye / Runic Radar Glyph for Exploration Rune. */
export function RuneIcon({ size = 32 }: { size?: number }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} fill="none" aria-hidden="true">
      {/* Outer arcane radar arc */}
      <circle
        cx="16"
        cy="16"
        r="12.5"
        stroke="#c084fc"
        strokeWidth="1.8"
        strokeDasharray="5 3"
        opacity="0.72"
      />
      {/* Eye silhouette */}
      <path
        d="M4.5 16 Q16 7.5 27.5 16 Q16 24.5 4.5 16 Z"
        fill="rgba(139, 92, 246, 0.28)"
        stroke="#67e8f9"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* Iris & runic pupil */}
      <circle cx="16" cy="16" r="4.6" fill="#0e2a47" stroke="#38e4ff" strokeWidth="1.9" />
      <polygon points="16,12.6 18.4,16 16,19.4 13.6,16" fill="#e0f2fe" />
    </svg>
  );
}

/** Descriptive Crossed Locksmith Picks / Tension Wrench SVG for Disable Device. */
export function LockpickDockIcon({ size = 28 }: { size?: number }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} fill="none" aria-hidden="true">
      {/* Pick 1: hooked rake */}
      <path
        d="M7 25 L21 11 L24 12 L25 9 L22 7"
        stroke="#ffd84d"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect
        x="4.5"
        y="22.5"
        width="6.5"
        height="4.2"
        rx="1.8"
        transform="rotate(-45 7.5 24.5)"
        fill="#f59e0b"
        stroke="#fef08a"
        strokeWidth="1.2"
      />
      {/* Pick 2: tension wrench crossed */}
      <path
        d="M25 25 L10 10 L7 12.5"
        stroke="#fde68a"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="24" cy="24" r="2.6" fill="#1e1b4b" stroke="#ffd84d" strokeWidth="1.8" />
    </svg>
  );
}

/** Mini SVG Mouse icon highlighting left (gold) or right (cyan/violet) mouse button for PC hints. */
export function MouseHintIcon({
  side,
  width = 14,
  height = 17,
}: {
  side: 'left' | 'right';
  width?: number;
  height?: number;
}) {
  const accent = side === 'left' ? '#ffd84d' : '#67e8f9';
  return (
    <svg viewBox="0 0 18 22" width={width} height={height} fill="none" aria-hidden="true">
      <rect
        x="2"
        y="1.5"
        width="14"
        height="19"
        rx="7"
        fill="#0d112b"
        stroke="rgba(186, 200, 255, 0.55)"
        strokeWidth="1.4"
      />
      {side === 'left' ? (
        <path d="M2.6 9.5 V8.2 C2.6 4.7 5.2 2.2 8.8 2.1 V9.5 Z" fill={accent} />
      ) : (
        <path d="M9.2 9.5 V2.1 C12.8 2.2 15.4 4.7 15.4 8.2 V9.5 Z" fill={accent} />
      )}
      <line x1="9" y1="2" x2="9" y2="9.8" stroke="#0d112b" strokeWidth="1.2" />
      <line x1="2.5" y1="9.8" x2="15.5" y2="9.8" stroke="rgba(186, 200, 255, 0.45)" strokeWidth="1.1" />
    </svg>
  );
}

/** Tiny monochrome linear padlock icon for locked level badges (`Nv 2`, `Nv 4`, `Nv 7`). */
function MiniPadlockIcon() {
  return (
    <svg
      viewBox="0 0 14 14"
      width="10"
      height="10"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="6.2" width="8" height="6" rx="1.5" />
      <path d="M5 6.2V4.5a2 2 0 0 1 4 0v1.7" />
    </svg>
  );
}

export function AbilityIcon({
  abilityId,
  size = 32,
}: {
  abilityId: AbilityId;
  size?: number;
}) {
  switch (abilityId) {
    case 'crushing_blow':
      return (
        <svg viewBox="0 0 28 28" width={size} height={size} fill="none" aria-hidden="true">
          <path d="M20 3 L24 7 L12 21 L8 22 L9 18 Z" fill="#e2e8f0" stroke="#ffffff" strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M20 4.5 L22.5 7 L11.5 19.5 L10 20 Z" fill="#f8fafc" />
          <path d="M7 17 L11 21 M5.5 19.5 L8.5 22.5" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" />
          <path d="M5 13 L3.5 11.5 M9 9 L7.5 7.5 M16 6 L17 4 M22 13 L24 12" stroke="#67e8f9" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M8.5 18.5 L5.5 21.5" stroke="#fde68a" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'warrior_vigor':
      return (
        <svg viewBox="0 0 28 28" width={size} height={size} fill="none" aria-hidden="true">
          <path
            d="M14 23.5 C14 23.5 4.2 17.2 4.2 10.4 C4.2 7.2 6.6 5.2 9.4 5.2 C11.4 5.2 13 6.4 14 8.1 C15 6.4 16.6 5.2 18.6 5.2 C21.4 5.2 23.8 7.2 23.8 10.4 C23.8 17.2 14 23.5 14 23.5 Z"
            fill="rgba(255, 59, 107, 0.34)"
            stroke="#ff6b96"
            strokeWidth="2.2"
          />
          <path d="M14 10.5 L14 17.5 M10.5 14 L17.5 14" stroke="#ffffff" strokeWidth="2.3" strokeLinecap="round" />
        </svg>
      );
    case 'warrior_stun':
      return (
        <svg viewBox="0 0 28 28" width={size} height={size} fill="none" aria-hidden="true">
          <circle
            cx="14"
            cy="14"
            r="10"
            fill="rgba(253, 224, 71, 0.18)"
            stroke="#fde047"
            strokeWidth="2"
            strokeDasharray="5 3"
          />
          <polygon
            points="14,4.5 16.7,11.3 23.5,11.3 18,15.6 20,22.5 14,18.2 8,22.5 10,15.6 4.5,11.3 11.3,11.3"
            fill="#fde047"
            stroke="#ff4d79"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'shadow_hands':
      return (
        <svg viewBox="0 0 28 28" width={size} height={size} fill="none" aria-hidden="true">
          <path d="M8 24 L6.5 20 Q5.5 18 7 16.8 L9 18 V9.5 Q9 8 10.3 8 Q11.6 8 11.6 9.5 V15.5 V6.5 Q11.6 5 13 5 Q14.4 5 14.4 6.5 V15 V7.5 Q14.4 6 15.8 6 Q17.2 6 17.2 7.5 V15.5 V10 Q17.2 8.5 18.6 8.5 Q20 8.5 20 10 V17 L22 14.8 Q23.2 13.5 24.3 14.5 Q25.3 15.5 24.2 16.8 L20.5 22 Q19.2 24 16.5 24 Z" fill="#111827" stroke="#0f766e" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M7.4 19.5 L9.4 21.2 M12.8 17.5 V20 M16 17.5 V20" stroke="#1f2937" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );
    case 'master_alchemist':
      return (
        <svg viewBox="0 0 28 28" width={size} height={size} fill="none" aria-hidden="true">
          <path d="M10 3.5 H18 M12 3.5 V10 L6 21.5 Q5 24 8 24.5 H20 Q23 24 22 21.5 L16 10 V3.5" fill="rgba(74, 222, 128, 0.2)" stroke="#86efac" strokeWidth="2" strokeLinejoin="round" />
          <path d="M8.2 18 H19.8 M11 14.5 H17" stroke="#4ade80" strokeWidth="2" strokeLinecap="round" />
          <circle cx="14" cy="21" r="1.3" fill="#d9f99d" />
        </svg>
      );
    case 'rogue_shadow_cloak':
      return (
        <svg viewBox="0 0 28 28" width={size} height={size} fill="none" aria-hidden="true">
          <path d="M14 2.5 L22.5 9 L20.5 18.5 Q18 23 14 25.5 Q10 23 7.5 18.5 L5.5 9 Z" fill="#111827" stroke="#6ee7b7" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M8 10 Q8.8 5 14 4 Q19.2 5 20 10 L17.6 13.5 L17 19 Q14 21.5 11 19 L10.4 13.5 Z" fill="#020617" stroke="#334155" strokeWidth="1.1" strokeLinejoin="round" />
          <path d="M10.5 13.2 L13 12.3 L14 13.4 L15 12.3 L17.5 13.2 L16.4 15.5 Q14 17 11.6 15.5 Z" fill="#020617" />
          <path d="M11.5 14 L12.8 13.7 M15.2 13.7 L16.5 14" stroke="#67e8f9" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M8.5 18 Q14 22 19.5 18" stroke="#0f766e" strokeWidth="1.1" fill="none" />
        </svg>
      );
    case 'mage_dispel':
      return (
        <svg viewBox="0 0 28 28" width={size} height={size} fill="none" aria-hidden="true">
          <path d="M14 2.5 L16.3 10.2 L24 12.5 L16.3 14.8 L14 22.5 L11.7 14.8 L4 12.5 L11.7 10.2 Z" fill="#38e4ff" stroke="#dffbff" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M14 6.5 L15.4 11.1 L20 12.5 L15.4 13.9 L14 18.5 L12.6 13.9 L8 12.5 L12.6 11.1 Z" fill="#bae6fd" />
          <circle cx="14" cy="12.5" r="1.4" fill="#ffffff" />
          <path d="M5.5 5.5 L6 7 L7.5 7.5 L6 8 L5.5 9.5 L5 8 L3.5 7.5 L5 7 Z M22.5 19 L23.2 20.8 L25 21.5 L23.2 22.2 L22.5 24 L21.8 22.2 L20 21.5 L21.8 20.8 Z" fill="#67e8f9" />
        </svg>
      );
    case 'mage_far_sight':
      return (
        <svg viewBox="0 0 28 28" width={size} height={size} fill="none" aria-hidden="true">
          <path d="M14 2.5 L17.2 8.8 L24.5 7.5 L21.5 14 L24.5 20.5 L17.2 19.2 L14 25.5 L10.8 19.2 L3.5 20.5 L6.5 14 L3.5 7.5 L10.8 8.8 Z" fill="rgba(56, 228, 255, 0.12)" stroke="#67e8f9" strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="14" cy="14" r="8.2" stroke="#c084fc" strokeWidth="1.4" strokeDasharray="2.4 2" />
          <path d="M5.5 14 Q14 7.5 22.5 14 Q14 20.5 5.5 14 Z" fill="rgba(168, 85, 247, 0.24)" stroke="#e9d5ff" strokeWidth="1.7" />
          <circle cx="14" cy="14" r="3.7" fill="#0f172a" stroke="#38e4ff" strokeWidth="1.5" />
          <circle cx="14" cy="14" r="1.2" fill="#ffffff" />
        </svg>
      );
    case 'mage_antimagic_shield':
      return (
        <svg viewBox="0 0 28 28" width={size} height={size} fill="none" aria-hidden="true">
          <path
            d="M14 3.2 L23 7.2 L21.8 15.8 C20.9 20.6 17.6 23.6 14 25 C10.4 23.6 7.1 20.6 6.2 15.8 L5 7.2 Z"
            fill="rgba(56, 228, 255, 0.28)"
            stroke="#38e4ff"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <polygon
            points="14,8.2 18.2,13.6 14,19 9.8,13.6"
            fill="#a855f7"
            stroke="#e0f2fe"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <circle cx="14" cy="13.6" r="1.7" fill="#ffffff" />
        </svg>
      );
    case 'cleric_heal':
      return (
        <svg viewBox="0 0 28 28" width={size} height={size} fill="none" aria-hidden="true">
          <circle cx="14" cy="14" r="10.2" fill="rgba(44, 234, 163, 0.24)" stroke="#2ceaa3" strokeWidth="2.2" />
          <path d="M14 7.5 L14 20.5 M7.5 14 L20.5 14" stroke="#6effc8" strokeWidth="3.2" strokeLinecap="round" />
        </svg>
      );
    case 'blessing_of_luck':
      return (
        <svg viewBox="0 0 28 28" width={size} height={size} fill="none" aria-hidden="true">
          <circle cx="10.2" cy="10.2" r="4.4" fill="rgba(253, 224, 71, 0.3)" stroke="#fde047" strokeWidth="1.9" />
          <circle cx="17.8" cy="10.2" r="4.4" fill="rgba(253, 224, 71, 0.3)" stroke="#fde047" strokeWidth="1.9" />
          <circle cx="10.2" cy="17.8" r="4.4" fill="rgba(253, 224, 71, 0.3)" stroke="#fde047" strokeWidth="1.9" />
          <circle cx="17.8" cy="17.8" r="4.4" fill="rgba(253, 224, 71, 0.3)" stroke="#fde047" strokeWidth="1.9" />
        </svg>
      );
    case 'power_infusion':
    default:
      return (
        <svg viewBox="0 0 28 28" width={size} height={size} fill="none" aria-hidden="true">
          <polygon
            points="14,2.8 17.2,10.8 25.2,14 17.2,17.2 14,25.2 10.8,17.2 2.8,14 10.8,10.8"
            fill="rgba(253, 224, 71, 0.34)"
            stroke="#fde047"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
}

export function ActionDock({
  hero,
  armedAction,
  disabled,
  lockpickPulse,
  isTouchMode = false,
  isLevelUpModalOpen = false,
  isLogOpen = false,
  manaSurcharge = 0,
  tutorialHighlightAction = null,
  onToggleRuneSeal,
  onToggleDisarmMode,
  onTriggerAbility,
  onCancelArmedAction,
}: ActionDockProps) {
  const { t } = useI18n();
  const dk = t.inGame.dock;
  const jobDef = getJobDefinition(hero.job);
  const jobCopy = t.jobs[hero.job];
  const ability1 = jobDef.abilities[0];
  const passive = jobDef.abilities[1];
  const ultimate = jobDef.abilities[2];

  const ab1Copy = jobCopy.abilities[ability1.id];
  const passiveCopy = jobCopy.abilities[passive.id];
  const ultCopy = jobCopy.abilities[ultimate.id];

  const isRuneTutorialHighlight = tutorialHighlightAction === 'rune_seal';
  const isDisarmTutorialHighlight = tutorialHighlightAction === 'disable_device';

  const showKeyHints = !isTouchMode;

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

  useEffect(() => {
    if (
      armedAction &&
      armedAction !== 'rune_seal' &&
      armedAction !== 'disable_device' &&
      armedAction !== 'venom_vial' &&
      armedAction !== 'dispel_scroll' &&
      armedAction !== 'banish_scroll'
    ) {
      dismissNewBadge(armedAction);
    }
  }, [armedAction, dismissNewBadge]);

  const [touchInspectCard, setTouchInspectCard] = useState<TouchInspectCard | null>(null);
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

  useEffect(() => {
    if (!isTouchMode || isLogOpen) {
      setTouchInspectCard(null);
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
  }, [clearInspectTimer, isLogOpen, isTouchMode, touchInspectCard]);

  const runeManaCost = 1 + manaSurcharge;
  const ab1ManaCost = ability1.manaCost + manaSurcharge;
  const ultManaCost = ultimate.manaCost + manaSurcharge;
  const isSurcharged = manaSurcharge > 0;

  const canCastRune = !disabled && hero.mana >= runeManaCost;
  const isRuneArmed = armedAction === 'rune_seal';
  const isDisarmArmed = armedAction === 'disable_device';
  const canDisarm = !disabled && hero.lockpicks > 0;

  const ab1Unlocked = isAbilityUnlocked(hero.job, ability1.id, hero.level);
  const ab1HasMana = hero.mana >= ab1ManaCost;
  const ab1Armed = armedAction === ability1.id;
  const ab1Ready = !disabled && ab1Unlocked && ab1HasMana;

  const passiveUnlocked = isAbilityUnlocked(hero.job, passive.id, hero.level);

  const ultUnlocked = isAbilityUnlocked(hero.job, ultimate.id, hero.level);
  const ultAlreadyInfused = ultimate.id === 'power_infusion' && hero.powerInfusionActive;
  const ultHasMana = hero.mana >= ultManaCost;
  const ultArmed = armedAction === ultimate.id;
  const ultReady = !disabled && ultUnlocked && ultHasMana && !ultAlreadyInfused;

  const ab1IsNew = !isLevelUpModalOpen && newlyUnlockedIds.has(ability1.id);
  const passiveIsNew = !isLevelUpModalOpen && newlyUnlockedIds.has(passive.id);
  const ultIsNew = !isLevelUpModalOpen && newlyUnlockedIds.has(ultimate.id);

  const ab1Status = !ab1Unlocked
    ? dk.lockedAt(ability1.unlockLevel)
    : ab1Armed
      ? dk.targetingActive
        : ab1HasMana
          ? dk.available
          : dk.noMana(ab1ManaCost);

  const ultStatus = !ultUnlocked
    ? dk.lockedAt(ultimate.unlockLevel)
    : ultAlreadyInfused
      ? dk.alreadyActiveFloor
      : ultArmed
        ? dk.targetingActive
        : ultHasMana
          ? dk.available
          : dk.noMana(ultManaCost);

  const runeInspectCard: TouchInspectCard = {
    id: 'rune_seal',
    title: dk.runeTitle,
    categoryLabel: t.inGame.tooltipCategories.action,
    badge: `${runeManaCost} MP`,
    description: dk.runeDesc,
    status: hero.mana >= runeManaCost ? dk.available : dk.noMana(runeManaCost),
    tone: hero.mana >= runeManaCost ? 'cyan' : 'danger',
  };

  const disarmInspectCard: TouchInspectCard = {
    id: 'disable_device',
    title: dk.disarmTitle,
    categoryLabel: t.inGame.tooltipCategories.action,
    badge: dk.lockpicksCount(hero.lockpicks),
    description: dk.disarmDesc,
    status: hero.lockpicks > 0 ? dk.available : dk.lockpicksCount(0),
    tone: hero.lockpicks > 0 ? 'gold' : 'danger',
  };

  const ab1InspectCard: TouchInspectCard = {
    id: ability1.id,
    title: ab1Copy.name,
    categoryLabel: t.inGame.tooltipCategories.active,
    badge: !ab1Unlocked ? `${t.levelPrefix} ${ability1.unlockLevel}` : `${ability1.manaCost} MP`,
    description: ab1Copy.tooltipDesc,
    status: ab1Status,
    tone: !ab1Unlocked || !ab1HasMana ? 'danger' : 'cyan',
  };

  const ultInspectCard: TouchInspectCard = {
    id: ultimate.id,
    title: ultCopy.name,
    categoryLabel: t.inGame.tooltipCategories.ultimate,
    badge: !ultUnlocked ? `${t.levelPrefix} ${ultimate.unlockLevel}` : `${ultimate.manaCost} MP`,
    description: ultCopy.tooltipDesc,
    status: ultStatus,
    tone: !ultUnlocked || !ultHasMana ? 'danger' : 'gold',
  };

  const passiveInspectCard: TouchInspectCard = {
    id: passive.id,
    title: passiveCopy.name,
    categoryLabel: t.inGame.tooltipCategories.passive,
    badge: passiveUnlocked ? dk.passiveActive : `${t.levelPrefix} ${passive.unlockLevel}`,
    description: passiveCopy.tooltipDesc,
    status: passiveUnlocked ? dk.passiveActive : dk.lockedAt(passive.unlockLevel),
    tone: passiveUnlocked ? 'gold' : 'violet',
  };

  const makeTouchPointerProps = (card: TouchInspectCard, abilityToDismiss?: AbilityId) => ({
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
    onPointerUp: () => clearLongPressTimer(),
    onPointerCancel: () => clearLongPressTimer(),
    onPointerLeave: () => clearLongPressTimer(),
  });

  const getTouchContextualBanner = () => {
    if (!isTouchMode) return null;
    if (armedAction === 'disable_device') {
      return {
        title: dk.disarmTitle,
        costBadge: dk.lockpicksCount(hero.lockpicks),
        effect: dk.disarmDesc.split('\n')[0],
        instruction: dk.tapHighlighted,
        tone: 'gold' as const,
      };
    }
    if (armedAction === 'rune_seal') {
      return {
        title: dk.runeTitle,
        costBadge: '1 MP',
        effect: dk.runeDesc.split('\n')[0],
        instruction: dk.tapHighlighted,
        tone: 'violet' as const,
      };
    }
    if (armedAction === 'venom_vial') {
      const copy = t.inGame.inventory.items.venom_vial;
      return {
        title: copy.name,
        costBadge: copy.shortTag,
        effect: copy.shortDesc,
        instruction: dk.tapHighlighted,
        tone: 'cyan' as const,
      };
    }
    if (armedAction === 'dispel_scroll') {
      const copy = t.inGame.inventory.items.dispel_scroll;
      return {
        title: copy.name,
        costBadge: copy.shortTag,
        effect: copy.shortDesc,
        instruction: dk.tapHighlighted,
        tone: 'violet' as const,
      };
    }
    if (armedAction === 'banish_scroll') {
      const copy = t.inGame.inventory.items.banish_scroll;
      return {
        title: copy.name,
        costBadge: copy.shortTag,
        effect: copy.shortDesc,
        instruction: dk.tapHighlighted,
        tone: 'gold' as const,
      };
    }
    if (armedAction) {
      const ab = getJobAbility(hero.job, armedAction);
      if (ab) {
        const copy = jobCopy.abilities[ab.id];
        return {
          title: copy.name,
          costBadge: `${ab.manaCost} MP`,
          effect: copy.shortDesc,
          instruction: dk.tapHighlighted,
          tone:
            ab.unlockLevel >= JOB_BALANCE.abilityUnlockLevels.tier3
              ? ('gold' as const)
              : ('cyan' as const),
        };
      }
    }
    return null;
  };

  const touchBanner = getTouchContextualBanner();

  const handleCancelBanner = () => {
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
      <AnimatePresence>
        {touchBanner && (
          <motion.div
            key={`touch-banner-${touchBanner.title}`}
            className={`touch-targeting-banner is-tone-${touchBanner.tone}`}
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 10, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ duration: 0.14 }}
          >
            <div className="ttb-main">
              <div className="ttb-head">
                <strong className="ttb-title">{touchBanner.title}</strong>
                <span className="ttb-cost">{touchBanner.costBadge}</span>
                <span className="ttb-hint">· {touchBanner.instruction}</span>
              </div>
              <p className="ttb-desc">{touchBanner.effect}</p>
            </div>
            <button type="button" className="ttb-cancel-btn" onClick={handleCancelBanner}>
              {dk.cancel}
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isTouchMode && touchInspectCard && (
          <motion.div
            ref={inspectPopoverRef}
            key={`inspect-${touchInspectCard.id}`}
            className={`touch-paw-inspect-popover is-tone-${touchInspectCard.tone}`}
            role="dialog"
            aria-label={touchInspectCard.title}
            initial={{ opacity: 0, y: 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.96 }}
            transition={{ duration: 0.13 }}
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
                aria-label={t.mp.closeNoticeAria}
              >
                ✕
              </button>
            </div>
            <strong className="tpi-title">{touchInspectCard.title}</strong>
            <p className="tpi-desc">{touchInspectCard.description.replace('\n', ' ')}</p>
            <div className="tpi-status">{touchInspectCard.status}</div>
          </motion.div>
        )}
      </AnimatePresence>

      <section
        ref={clusterRef}
        className={`unified-paw-cluster ${isTouchMode ? 'is-touch-mode' : 'is-pc-mode'} ${
          isLogOpen ? 'is-hidden-for-log' : ''
        }`}
        aria-label="Actions"
        onContextMenu={(e) => e.preventDefault()}
      >
        {/* 1. CENTRAL PAD: Exploration Rune (Right-Mouse Icon in PC) */}
        <div className="paw-slot is-central-rune">
          <GameTooltip
            title={dk.runeTitle}
            category="action"
            badge="1 MP"
            description={dk.runeDesc}
            placement="left"
            disabled={isTouchMode}
          >
            <button
              type="button"
              className={`paw-btn is-central-rune ${isRuneArmed ? 'is-active-mode' : ''} ${
                !canCastRune ? 'is-no-mana' : ''
              } ${isRuneTutorialHighlight ? 'is-tutorial-highlight' : ''}`}
              disabled={!isTouchMode && !canCastRune && !isRuneArmed}
              aria-disabled={isTouchMode ? !canCastRune && !isRuneArmed : undefined}
              {...makeTouchPointerProps(runeInspectCard)}
              onClick={() => {
                if (isTouchMode && longPressTriggeredRef.current) {
                  longPressTriggeredRef.current = false;
                  return;
                }
                if (isTouchMode && !canCastRune && !isRuneArmed) {
                  openTouchInspect(runeInspectCard);
                  return;
                }
                setTouchInspectCard(null);
                onToggleRuneSeal();
              }}
              aria-pressed={isRuneArmed}
              aria-label={dk.runeTitle}
            >
              {isRuneTutorialHighlight && <span className="paw-tutorial-ring" aria-hidden="true" />}
              {showKeyHints && (
                <span className="paw-mouse-hint is-right" aria-hidden="true">
                  <MouseHintIcon side="right" />
                </span>
              )}
              <RuneIcon size={isTouchMode ? 34 : 44} />
              <span className="paw-label">{dk.runeLabel}</span>
              <span className={`paw-cost-pill is-mp ${isSurcharged ? 'is-surcharged' : ''} ${hero.mana < runeManaCost ? 'is-depleted' : ''}`}>
                {runeManaCost} MP
              </span>
            </button>
          </GameTooltip>
        </div>

        {/* 2. LEFT SATELLITE: Lockpicks / Disable Device (Left-Mouse Icon in PC) */}
        <div className="paw-slot is-sat-disarm">
          <GameTooltip
            title={dk.disarmTitle}
            category="action"
            badge={dk.lockpicksCount(hero.lockpicks)}
            description={dk.disarmDesc}
            placement="left"
            disabled={isTouchMode}
          >
            <motion.button
              key={`paw-lp-${lockpickPulse}`}
              type="button"
              className={`paw-btn is-sat-disarm ${isDisarmArmed ? 'is-armed' : ''} ${
                hero.lockpicks <= 0 ? 'is-empty-resource' : ''
              } ${isDisarmTutorialHighlight ? 'is-tutorial-highlight' : ''}`}
              disabled={!isTouchMode && (disabled || (!canDisarm && !isDisarmArmed))}
              aria-disabled={isTouchMode ? disabled || (!canDisarm && !isDisarmArmed) : undefined}
              animate={lockpickPulse > 0 ? { scale: [1, 1.1, 1] } : undefined}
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
              aria-label={dk.disarmTitle}
            >
              {isDisarmTutorialHighlight && <span className="paw-tutorial-ring" aria-hidden="true" />}
              {showKeyHints && (
                <span className="paw-mouse-hint is-left" aria-hidden="true">
                  <MouseHintIcon side="left" />
                </span>
              )}
              <LockpickDockIcon size={isTouchMode ? 28 : 34} />
              <span className={`paw-count-badge ${hero.lockpicks <= 0 ? 'is-zero' : ''}`}>
                {hero.lockpicks}
              </span>
            </motion.button>
          </GameTooltip>
        </div>

        {/* 3. TOP-LEFT ARC SATELLITE: Skill 1 (Lv 2 · Keycap Q in PC) */}
        <div className="paw-slot is-sat-ab1">
          <GameTooltip
            title={ab1Copy.name}
            category="active"
            badge={
              !ab1Unlocked ? `${t.levelPrefix} ${ability1.unlockLevel}` : `${ability1.manaCost} MP`
            }
            description={ab1Copy.tooltipDesc}
            footer={!ab1Unlocked || !ab1HasMana ? ab1Status : undefined}
            placement="left"
            disabled={isTouchMode}
          >
            <button
              type="button"
              className={`paw-btn is-sat-ab1 ${!ab1Unlocked ? 'is-locked' : ''} ${
                ab1Armed ? 'is-armed' : ''
              } ${ab1Ready && !ab1Armed ? 'is-ready' : ''} ${
                ab1Unlocked && !ab1HasMana ? 'is-no-mana' : ''
              } ${ab1IsNew ? 'is-newly-unlocked' : ''}`}
              disabled={!isTouchMode && (!ab1Unlocked || (!ab1Ready && !ab1Armed))}
              aria-disabled={isTouchMode ? !ab1Unlocked || (!ab1Ready && !ab1Armed) : undefined}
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
              aria-label={ab1Copy.name}
            >
              {ab1IsNew && <span className="paw-new-badge">{dk.newBadge}</span>}
              {showKeyHints && <kbd className="paw-keycap is-ab1">Q</kbd>}
              <AbilityIcon abilityId={ability1.id} size={isTouchMode ? 30 : 37} />
              {!ab1Unlocked ? (
                <span className="paw-lock-badge">
                  <MiniPadlockIcon />
                  <span>
                    {t.levelPrefix} {ability1.unlockLevel}
                  </span>
                </span>
              ) : (
                <span className={`paw-cost-pill is-mp ${isSurcharged ? 'is-surcharged' : ''} ${!ab1HasMana ? 'is-depleted' : ''}`}>
                  {ab1ManaCost} MP
                </span>
              )}
            </button>
          </GameTooltip>
        </div>

        {/* 4. TOP-RIGHT ARC SATELLITE: Ultimate (Lv 7 · Keycap E in PC) */}
        <div className="paw-slot is-sat-ult">
          <GameTooltip
            title={ultCopy.name}
            category="ultimate"
            badge={
              !ultUnlocked ? `${t.levelPrefix} ${ultimate.unlockLevel}` : `${ultimate.manaCost} MP`
            }
            description={ultCopy.tooltipDesc}
            footer={!ultUnlocked || !ultHasMana || ultAlreadyInfused ? ultStatus : undefined}
            placement="left"
            disabled={isTouchMode}
          >
            <button
              type="button"
              className={`paw-btn is-sat-ult ${!ultUnlocked ? 'is-locked' : ''} ${
                ultArmed ? 'is-armed' : ''
              } ${ultReady && !ultArmed ? 'is-ready' : ''} ${
                ultUnlocked && !ultHasMana ? 'is-no-mana' : ''
              } ${ultAlreadyInfused ? 'is-infused' : ''} ${ultIsNew ? 'is-newly-unlocked' : ''}`}
              disabled={!isTouchMode && (!ultUnlocked || (!ultReady && !ultArmed))}
              aria-disabled={isTouchMode ? !ultUnlocked || (!ultReady && !ultArmed) : undefined}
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
              aria-label={ultCopy.name}
            >
              {ultIsNew && <span className="paw-new-badge">{dk.newBadge}</span>}
              {showKeyHints && <kbd className="paw-keycap is-ult">E</kbd>}
              <AbilityIcon abilityId={ultimate.id} size={isTouchMode ? 30 : 37} />
              {!ultUnlocked ? (
                <span className="paw-lock-badge">
                  <MiniPadlockIcon />
                  <span>
                    {t.levelPrefix} {ultimate.unlockLevel}
                  </span>
                </span>
              ) : ultAlreadyInfused ? (
                <span className="paw-cost-pill is-gold">ON</span>
              ) : (
                <span className={`paw-cost-pill is-mp ${isSurcharged ? 'is-surcharged' : ''} ${!ultHasMana ? 'is-depleted' : ''}`}>
                  {ultManaCost} MP
                </span>
              )}
            </button>
          </GameTooltip>
        </div>

        {/* 5. DISCRETE PASSIVE EMBLEM (Lv 4) */}
        <div className="paw-slot is-passive-emblem">
          <GameTooltip
            title={passiveCopy.name}
            category="passive"
            badge={passiveUnlocked ? dk.passiveActive : `${t.levelPrefix} ${passive.unlockLevel}`}
            description={passiveCopy.tooltipDesc}
            footer={!passiveUnlocked ? dk.lockedAt(passive.unlockLevel) : undefined}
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
              aria-label={passiveCopy.name}
            >
              {passiveIsNew && <span className="paw-new-badge is-mini">{dk.newBadge}</span>}
              <AbilityIcon abilityId={passive.id} size={isTouchMode ? 22 : 26} />
              <span className="paw-passive-tag">
                {passiveUnlocked ? (
                  dk.passiveTag
                ) : (
                  <span className="paw-lock-inline">
                    <MiniPadlockIcon />
                    <span>
                      {t.levelPrefix} {passive.unlockLevel}
                    </span>
                  </span>
                )}
              </span>
            </button>
          </GameTooltip>
        </div>
      </section>
    </>
  );
}
