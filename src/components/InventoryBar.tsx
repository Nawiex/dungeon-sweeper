import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { canRogueAlchemyPoison, getItemDefinition } from '../engine';
import type { ConsumableItemId, HeroState } from '../engine';
import { useI18n } from '../i18n/I18nProvider';
import { GameTooltip } from './GameTooltip';

interface InventoryBarProps {
  hero: HeroState;
  disabled: boolean;
  isReadOnly?: boolean;
  isTouchMode?: boolean;
  isLogOpen?: boolean;
  onUseSlot: (slotIndex: number) => void;
  onPoisonSlot?: (slotIndex: number) => void;
  onDropSlot?: (slotIndex: number) => void;
}

export function GoldCoinIcon({ size = 16 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" fill="#f59e0b" stroke="#fef08a" strokeWidth="1.9" />
      <circle cx="12" cy="12" r="6" fill="none" stroke="#b45309" strokeWidth="1.5" />
      <path d="M12 8.2 V15.8 M9.5 10.6 C9.5 9.2 14.5 9.2 14.5 10.8 C14.5 12.2 9.5 12.1 9.5 13.7 C9.5 15.1 14.5 15.1 14.5 13.6" stroke="#fef9c3" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function ConsumableGlyph({
  itemId,
  size = 28,
}: {
  itemId: ConsumableItemId;
  size?: number;
}) {
  if (itemId === 'recovery_potion') {
    return (
      <svg viewBox="0 0 32 32" width={size} height={size} fill="none" aria-hidden="true">
        <rect x="12" y="4" width="8" height="4.5" rx="1.8" fill="#fef08a" />
        <path d="M13 8.5 L19 8.5 L20 11.5 L12 11.5 Z" fill="#cbd5e1" />
        <circle cx="16" cy="20" r="9" fill="#0f172a" stroke="#fde047" strokeWidth="1.8" />
        <path d="M16 11 A9 9 0 0 0 16 29 Z" fill="#ff3b6b" />
        <path d="M16 11 A9 9 0 0 1 16 29 Z" fill="#38bdf8" />
        <path d="M16 16 V24 M12 20 H20" stroke="#ffffff" strokeWidth="2.1" strokeLinecap="round" />
      </svg>
    );
  }

  if (itemId === 'dispel_scroll') {
    return (
      <svg viewBox="0 0 32 32" width={size} height={size} fill="none" aria-hidden="true">
        <rect x="6" y="5" width="20" height="22" rx="4.5" fill="#fef3c7" stroke="#c084fc" strokeWidth="2.1" />
        <path d="M10 9 H22 M10 23 H22" stroke="#7e22ce" strokeWidth="1.5" strokeLinecap="round" opacity="0.65" />
        <path d="M16 10.5 L18 14.5 L22 16 L18 17.5 L16 21.5 L14 17.5 L10 16 L14 14.5 Z" fill="#9333ea" stroke="#38e4ff" strokeWidth="1.1" strokeLinejoin="round" />
      </svg>
    );
  }

  if (itemId === 'banish_scroll') {
    return (
      <svg viewBox="0 0 32 32" width={size} height={size} fill="none" aria-hidden="true">
        <rect x="6" y="5" width="20" height="22" rx="4.5" fill="#fef3c7" stroke="#f97316" strokeWidth="2.1" />
        <circle cx="16" cy="16" r="6" fill="rgba(249, 115, 22, 0.22)" stroke="#ea580c" strokeWidth="1.7" />
        <path d="M12.5 19.5 L19.5 12.5 M15 12.5 H19.5 V17" stroke="#c2410c" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  if (itemId === 'kings_gem') {
    return (
      <svg viewBox="0 0 32 32" width={size} height={size} fill="none" aria-hidden="true">
        <path d="M10 9 L13 12 L16 7 L19 12 L22 9 L21 13 H11 Z" fill="#fde047" stroke="#b45309" strokeWidth="1.2" strokeLinejoin="round" />
        <polygon points="16,12.5 25,18.5 16,28 7,18.5" fill="#f59e0b" stroke="#fef08a" strokeWidth="1.8" strokeLinejoin="round" />
        <polygon points="16,12.5 21,18.5 16,28 11,18.5" fill="#fde047" />
        <polygon points="16,14 19,18.5 16,22.5 13,18.5" fill="#ffffff" opacity="0.72" />
      </svg>
    );
  }

  if (itemId === 'runic_sword') {
    return (
      <svg viewBox="0 0 32 32" width={size} height={size} fill="none" aria-hidden="true">
        <path d="M23 5 L27 5 L27 9 L15 21 L11 17 Z" fill="#ff4d79" stroke="#ffe4e6" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M9 15 L17 23" stroke="#fde047" strokeWidth="2.8" strokeLinecap="round" />
        <path d="M12.5 19.5 L7.5 24.5" stroke="#f59e0b" strokeWidth="2.8" strokeLinecap="round" />
        <circle cx="6.5" cy="25.5" r="2.2" fill="#fde047" />
      </svg>
    );
  }

  if (itemId === 'arcane_lenses') {
    return (
      <svg viewBox="0 0 32 32" width={size} height={size} fill="none" aria-hidden="true">
        <circle cx="10.5" cy="17.5" r="6" fill="rgba(56, 228, 255, 0.25)" stroke="#38e4ff" strokeWidth="2.2" />
        <circle cx="21.5" cy="17.5" r="6" fill="rgba(56, 228, 255, 0.25)" stroke="#38e4ff" strokeWidth="2.2" />
        <path d="M16.5 17.5 Q16 14 15.5 17.5" stroke="#e0f2fe" strokeWidth="2.2" />
        <path d="M4.5 16 L7.5 10.5 M27.5 16 L24.5 10.5" stroke="#fde047" strokeWidth="1.9" strokeLinecap="round" />
        <circle cx="9" cy="16" r="1.4" fill="#ffffff" />
        <circle cx="20" cy="16" r="1.4" fill="#ffffff" />
      </svg>
    );
  }

  if (itemId === 'runic_armor') {
    return (
      <svg viewBox="0 0 32 32" width={size} height={size} fill="none" aria-hidden="true">
        <path d="M9 7 L13 5 H19 L23 7 L27 12 L23 15 L21 13 V26 H11 V13 L9 15 L5 12 Z" fill="#059669" stroke="#6ee7b7" strokeWidth="1.8" strokeLinejoin="round" />
        <polygon points="16,11.5 19.5,16 16,20.5 12.5,16" fill="#2ceaa3" stroke="#ecfdf5" strokeWidth="1.2" />
      </svg>
    );
  }

  if (itemId === 'magic_crown') {
    return (
      <svg viewBox="0 0 32 32" width={size} height={size} fill="none" aria-hidden="true">
        <path d="M5 23 L7 10 L13 15.5 L16 8 L19 15.5 L25 10 L27 23 Z" fill="#9333ea" stroke="#fde047" strokeWidth="1.9" strokeLinejoin="round" />
        <rect x="6" y="23" width="20" height="4" rx="1.5" fill="#f59e0b" stroke="#fef08a" strokeWidth="1.3" />
        <circle cx="16" cy="17.5" r="2.2" fill="#38e4ff" />
      </svg>
    );
  }
  if (itemId === 'health_potion') {
    return (
      <svg viewBox="0 0 32 32" width={size} height={size} fill="none" aria-hidden="true">
        <rect x="12" y="4" width="8" height="5" rx="2" fill="#e2e8f0" />
        <path d="M13 9 L19 9 L20 12 L12 12 Z" fill="#94a3b8" />
        <circle cx="16" cy="20" r="9" fill="#ff3b6b" stroke="#ffd6e0" strokeWidth="1.8" />
        <circle cx="13" cy="17.5" r="2.2" fill="#ffffff" opacity="0.7" />
      </svg>
    );
  }

  if (itemId === 'mana_potion') {
    return (
      <svg viewBox="0 0 32 32" width={size} height={size} fill="none" aria-hidden="true">
        <rect x="12" y="4" width="8" height="5" rx="2" fill="#e2e8f0" />
        <path d="M13 9 L19 9 L20 12 L12 12 Z" fill="#94a3b8" />
        <polygon
          points="16,11 25,20 16,29 7,20"
          fill="#8b5cf6"
          stroke="#67e8f9"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <circle cx="14" cy="18.5" r="2" fill="#e0f2fe" opacity="0.85" />
      </svg>
    );
  }

  if (itemId === 'power_elixir') {
    return (
      <svg viewBox="0 0 32 32" width={size} height={size} fill="none" aria-hidden="true">
        {/* Red flask with centered crisp golden-white mini sword */}
        <rect x="12" y="4" width="8" height="4.5" rx="1.8" fill="#fde047" />
        <path d="M13 8.5 L19 8.5 L20 11 L12 11 Z" fill="#f59e0b" />
        <polygon
          points="16,11 26,20.5 22,28 10,28 6,20.5"
          fill="#e11d48"
          stroke="#fde047"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <polygon points="16,11 20,20.5 16,28 12,20.5" fill="#fb7185" opacity="0.28" />
        {/* Mini upright glowing sword */}
        <polygon points="16,13.2 18.2,17.2 17.5,21.5 14.5,21.5 13.8,17.2" fill="#fffbeb" stroke="#7c2d12" strokeWidth="0.9" strokeLinejoin="round" />
        <line x1="16" y1="14.5" x2="16" y2="21.2" stroke="#f59e0b" strokeWidth="0.9" strokeLinecap="round" />
        <rect x="12.2" y="21.2" width="7.6" height="2" rx="0.9" fill="#fde047" stroke="#7c2d12" strokeWidth="0.8" />
        <rect x="15" y="23.2" width="2" height="2.8" rx="0.6" fill="#fef08a" stroke="#7c2d12" strokeWidth="0.7" />
      </svg>
    );
  }

  if (itemId === 'clarity_elixir') {
    return (
      <svg viewBox="0 0 32 32" width={size} height={size} fill="none" aria-hidden="true">
        <rect x="12" y="4" width="8" height="4.5" rx="1.8" fill="#bae6fd" />
        <path d="M13 8.5 L19 8.5 L20 11 L12 11 Z" fill="#38bdf8" />
        <circle cx="16" cy="20" r="9" fill="#0e7490" stroke="#67e8f9" strokeWidth="1.8" />
        <path
          d="M9.5 20 Q16 14.5 22.5 20 Q16 25.5 9.5 20 Z"
          fill="#0f172a"
          stroke="#67e8f9"
          strokeWidth="1.3"
        />
        <circle cx="16" cy="20" r="2.3" fill="#38e4ff" />
      </svg>
    );
  }

  if (itemId === 'cleanse_elixir') {
    return (
      <svg viewBox="0 0 32 32" width={size} height={size} fill="none" aria-hidden="true">
        {/* Cyan-gold purifying flask + four-point sparkle */}
        <rect x="12" y="4" width="8" height="4.5" rx="1.8" fill="#fde047" />
        <path d="M13 8.5 L19 8.5 L20 11.5 L12 11.5 Z" fill="#38e4ff" />
        <path
          d="M12 11.5 L20 11.5 L25 21 C25.6 24.8, 22.8 28, 19 28 L13 28 C9.2 28, 6.4 24.8, 7 21 Z"
          fill="#0c4a6e"
          stroke="#38e4ff"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M9.6 21.5 L22.4 21.5 L22.8 23.2 C22.4 25.2, 20.8 26.2, 18.8 26.2 L13.2 26.2 C11.2 26.2, 9.6 25.2, 9.2 23.2 Z"
          fill="#2ceaa3"
          opacity="0.88"
        />
        {/* Crisp four-point gold-cyan sparkle */}
        <path
          d="M16 13.5 L17.4 17.6 L21.5 19 L17.4 20.4 L16 24.5 L14.6 20.4 L10.5 19 L14.6 17.6 Z"
          fill="#fef08a"
        />
      </svg>
    );
  }

  if (itemId === 'venom_vial') {
    return (
      <svg viewBox="0 0 32 32" width={size} height={size} fill="none" aria-hidden="true">
        {/* Toxic green venom vial */}
        <rect x="12.5" y="4" width="7" height="4.5" rx="1.6" fill="#d97706" stroke="#fde68a" strokeWidth="1.1" />
        <path d="M13 8.5 L19 8.5 L20 11.5 L12 11.5 Z" fill="#86efac" />
        <path
          d="M12 11.5 L20 11.5 L25 21.5 C25.8 25.2, 23 28.2, 19.2 28.2 L12.8 28.2 C9 28.2, 6.2 25.2, 7 21.5 Z"
          fill="#14532d"
          stroke="#4ade80"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M9.4 20.8 L22.6 20.8 L23.1 22.8 C22.8 25.2, 21 26.4, 18.8 26.4 L13.2 26.4 C11 26.4, 9.2 25.2, 8.9 22.8 Z"
          fill="#22c55e"
        />
        <circle cx="13.5" cy="23" r="1.8" fill="#bbf7d0" />
        <circle cx="18.2" cy="18.2" r="1.5" fill="#4ade80" />
        <circle cx="15.2" cy="15.2" r="1.1" fill="#bbf7d0" />
      </svg>
    );
  }

  if (itemId === 'shield_scroll') {
    return (
      <svg viewBox="0 0 32 32" width={size} height={size} fill="none" aria-hidden="true">
        {/* Parchment scroll with glowing blue arcane shield */}
        <rect
          x="6"
          y="5"
          width="20"
          height="22"
          rx="4.5"
          fill="#fef3c7"
          stroke="#38e4ff"
          strokeWidth="2.1"
        />
        <path
          d="M10 9 H22 M10 23 H22"
          stroke="#0284c7"
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity="0.6"
        />
        <path
          d="M16 10.2 L21.8 12.6 L21 17.8 C20.4 20.4, 18.2 22.1, 16 23 C13.8 22.1, 11.6 20.4, 11 17.8 L10.2 12.6 Z"
          fill="#0284c7"
          stroke="#7dd3fc"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path d="M16 13.5 V19.5 M13.2 16.5 H18.8" stroke="#e0f2fe" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }

  if (itemId === 'phoenix_feather') {
    return (
      <svg viewBox="0 0 32 32" width={size} height={size} fill="none" aria-hidden="true">
        {/* Radiant golden-orange Phoenix Feather */}
        <path
          d="M25.5 5.5 C19.5 5.5, 13.5 9.2, 9.8 14.8 L12.4 15.8 L8.5 18 C7.5 20.2, 7.2 22.5, 8 24.4 C10.4 25.1, 13.4 24.4, 16.2 22.4 L15.4 19.8 L18.5 20.5 C23.2 16.5, 26.2 11.2, 25.5 5.5 Z"
          fill="#f97316"
          stroke="#fef08a"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path
          d="M24.2 6.8 C19.6 7.4, 15.2 10.6, 12.2 15.4 C14.5 17.6, 18.6 17.4, 21.8 13.8 C23.6 11.7, 24.6 9.2, 24.2 6.8 Z"
          fill="#facc15"
        />
        <path
          d="M24.5 6.5 C20.2 10.8, 14.2 17.2, 6.2 26.2"
          stroke="#fffbeb"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <circle cx="22.8" cy="8.2" r="1.7" fill="#ffffff" />
      </svg>
    );
  }

  if (itemId === 'gem_power') {
    return (
      <svg viewBox="0 0 32 32" width={size} height={size} fill="none" aria-hidden="true">
        {/* Ruby: Aggressive triangular shield/arrowhead cut */}
        <polygon
          points="5,9 16,5 27,9 23.5,19 16,28 8.5,19"
          fill="#e11d48"
          stroke="#ffe4e6"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <polygon points="16,5 23,11 16,28 9,11" fill="#ff4d79" />
        <polygon points="16,11 23,11 16,28" fill="#9f1239" opacity="0.45" />
        <polygon points="8.5,10 15.5,7 12.5,15" fill="#ffffff" opacity="0.72" />
        <line x1="16" y1="5" x2="16" y2="28" stroke="#ffe4e6" strokeWidth="1" opacity="0.55" />
      </svg>
    );
  }

  if (itemId === 'gem_perception') {
    return (
      <svg viewBox="0 0 32 32" width={size} height={size} fill="none" aria-hidden="true">
        {/* Sapphire: Elongated marquise / faceted eye cut */}
        <polygon
          points="2.5,16 11,8.2 21,8.2 29.5,16 21,23.8 11,23.8"
          fill="#0284c7"
          stroke="#e0f2fe"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <polygon points="6.5,16 16,10.5 25.5,16 16,21.5" fill="#38e4ff" />
        <polygon points="16,10.5 25.5,16 16,21.5" fill="#0369a1" opacity="0.4" />
        <polygon points="16,12.5 20.5,16 16,19.5 11.5,16" fill="#e0f2fe" />
        <circle cx="14.5" cy="14.5" r="1.4" fill="#ffffff" />
      </svg>
    );
  }

  if (itemId === 'gem_vitality') {
    return (
      <svg viewBox="0 0 32 32" width={size} height={size} fill="none" aria-hidden="true">
        {/* Emerald: Sturdy octagonal step cut */}
        <polygon
          points="10,4.5 22,4.5 27,9.5 27,22.5 22,27.5 10,27.5 5,22.5 5,9.5"
          fill="#059669"
          stroke="#d1fae5"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <polygon
          points="12,8.5 20,8.5 23,11.5 23,20.5 20,23.5 12,23.5 9,20.5 9,11.5"
          fill="#2ceaa3"
        />
        <polygon points="9,11.5 12,8.5 20,8.5 16,16 9,16" fill="#ffffff" opacity="0.42" />
        <path d="M10 4.5 L12 8.5 M22 4.5 L20 8.5 M27 22.5 L23 20.5 M5 22.5 L9 20.5" stroke="#d1fae5" strokeWidth="1.1" opacity="0.7" />
      </svg>
    );
  }

  if (itemId === 'gem_mana') {
    return (
      <svg viewBox="0 0 32 32" width={size} height={size} fill="none" aria-hidden="true">
        {/* Amethyst: Tall hexagonal crystal / faceted drop */}
        <polygon
          points="16,3 24.5,11.5 23,23.5 16,29 9,23.5 7.5,11.5"
          fill="#7e22ce"
          stroke="#f3e8ff"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <polygon points="16,3 21,12.5 16,29 11,12.5" fill="#c084fc" />
        <polygon points="16,12.5 21,12.5 16,29" fill="#581c87" opacity="0.48" />
        <polygon points="16,3 11,12.5 16,12.5" fill="#ffffff" opacity="0.72" />
        <circle cx="14" cy="9" r="1.4" fill="#ffffff" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 32 32" width={size} height={size} fill="none" aria-hidden="true">
      <rect
        x="7"
        y="5"
        width="18"
        height="22"
        rx="4"
        fill="#fef3c7"
        stroke="#f59e0b"
        strokeWidth="2"
      />
      <circle cx="16" cy="16" r="5.5" fill="none" stroke="#0284c7" strokeWidth="2" />
      <path d="M16 9 L16 23 M9 16 L23 16" stroke="#0284c7" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="16" cy="16" r="2" fill="#38e4ff" />
    </svg>
  );
}

/**
 * Standardized PC + Mobile Inventory Bar:
 * - Left-click (PC) AND tap (Mobile) open the compact `Use / Drop` popover with localized item info.
 * - PC hotkeys `1–4` immediately execute `Use` (handled in game hooks).
 * - Larger slots on desktop; slot numbers hidden on mobile.
 */
export function InventoryBar({
  hero,
  disabled,
  isReadOnly = false,
  isTouchMode = false,
  isLogOpen = false,
  onUseSlot,
  onPoisonSlot,
  onDropSlot,
}: InventoryBarProps) {
  const { t } = useI18n();
  const inv = t.inGame.inventory;
  const hh = t.inGame.heroHud;
  const slots = Array.from({ length: hero.inventorySlots }, (_, idx) => hero.inventory[idx] ?? null);
  const [openSlotIdx, setOpenSlotIdx] = useState<number | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (openSlotIdx === null) return undefined;
    if (!slots[openSlotIdx] || (disabled && !isReadOnly)) {
      setOpenSlotIdx(null);
      return undefined;
    }

    const handleOutside = (event: PointerEvent) => {
      if (barRef.current && !barRef.current.contains(event.target as Node)) {
        setOpenSlotIdx(null);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenSlotIdx(null);
    };
    window.addEventListener('pointerdown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      window.removeEventListener('pointerdown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [disabled, isReadOnly, openSlotIdx, slots]);

  useEffect(() => {
    if (isLogOpen) setOpenSlotIdx(null);
  }, [isLogOpen]);

  return (
    <div ref={barRef} className={`inventory-dock-row ${isTouchMode ? 'is-touch-inv' : ''}`}>
      {/* Compact Gold badge directly left of Inventory Bar (Desktop only; shown in top-right toolbar on mobile/touch) */}
      {!isTouchMode && (
        <GameTooltip
          title={hh.goldTitle}
          category="stat"
          badge={String(hero.gold)}
          description={hh.goldDesc}
          placement="top"
        >
          <div
            className="inv-gold-dock-pill"
            aria-label={`${hh.goldTitle}: ${hero.gold}`}
          >
            <GoldCoinIcon size={20} />
            <span className="inv-gold-dock-val">{hero.gold}</span>
          </div>
        </GameTooltip>
      )}

      <div
        className={`inventory-bar-shell is-overlay ${isTouchMode ? 'is-touch-inv' : ''} ${
          isReadOnly ? 'is-readonly-inv' : ''
        }`}
        aria-label="Inventory"
      >
        <div className="inventory-slots-row">
        {slots.map((itemId, idx) => {
          const def = itemId ? getItemDefinition(itemId) : null;
          const itemCopy = itemId ? inv.items[itemId] : null;
          const isPopoverOpen = openSlotIdx === idx && def !== null && itemCopy !== null;
          const canPoison =
            itemId !== null && canRogueAlchemyPoison(hero, itemId) && Boolean(onPoisonSlot);

          return (
            <div key={`slot-${idx}`} className="inv-slot-anchor">
              {/* Unified Use / Drop Popover (PC left-click & Mobile tap) */}
              <AnimatePresence>
                {isPopoverOpen && itemCopy && (
                  <motion.div
                    className="touch-inv-popover"
                    role="dialog"
                    aria-label={itemCopy.name}
                    initial={{ opacity: 0, y: 6, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.96 }}
                    transition={{ duration: 0.12 }}
                  >
                    <div className="tip-pop-head">
                      <strong>{itemCopy.name}</strong>
                      <span>{itemCopy.shortTag}</span>
                    </div>
                    <p className="tip-pop-desc">{itemCopy.shortDesc}</p>
                    {isReadOnly ? (
                      <div className="tip-pop-readonly">{inv.readOnlyNote}</div>
                    ) : (
                      <div className="tip-pop-actions">
                        <button
                          type="button"
                          className="tip-pop-btn is-use"
                          onClick={() => {
                            setOpenSlotIdx(null);
                            onUseSlot(idx);
                          }}
                        >
                          {inv.useBtn}
                        </button>
                        {canPoison && (
                          <button
                            type="button"
                            className="tip-pop-btn is-poison"
                            onClick={() => {
                              setOpenSlotIdx(null);
                              onPoisonSlot?.(idx);
                            }}
                          >
                            {inv.poisonBtn}
                          </button>
                        )}
                        {onDropSlot && (
                          <button
                            type="button"
                            className="tip-pop-btn is-drop"
                            onClick={() => {
                              setOpenSlotIdx(null);
                              onDropSlot(idx);
                            }}
                          >
                            {inv.dropBtn}
                          </button>
                        )}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              <GameTooltip
                title={itemCopy ? itemCopy.name : inv.emptySlotTitle(idx + 1)}
                category="item"
                badge={itemCopy ? itemCopy.shortTag : undefined}
                description={itemCopy ? itemCopy.shortDesc : inv.emptySlotDesc}
                footer={isReadOnly && itemCopy ? inv.readOnlyNote : undefined}
                placement="top"
                disabled={isTouchMode || isPopoverOpen}
              >
                <button
                  type="button"
                  className={`inv-slot ${def ? 'has-item' : 'is-empty'} ${
                    itemId === 'phoenix_feather' ? 'is-phoenix' : ''
                  } ${isPopoverOpen ? 'is-popover-open' : ''} ${
                    isReadOnly ? 'is-readonly-slot' : ''
                  }`}
                  disabled={!def || (disabled && !isReadOnly)}
                  onClick={() => {
                    if (!def || (disabled && !isReadOnly)) return;
                    setOpenSlotIdx((curr) => (curr === idx ? null : idx));
                  }}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (!isTouchMode && !isReadOnly && def && !disabled && onDropSlot) {
                      setOpenSlotIdx(null);
                      onDropSlot(idx);
                    }
                  }}
                  aria-label={itemCopy ? `${idx + 1}: ${itemCopy.name}` : inv.emptySlotTitle(idx + 1)}
                >
                  {!isTouchMode && <span className="inv-key-badge">{idx + 1}</span>}
                  {def && itemId && itemCopy ? (
                    <>
                      <span className="inv-item-icon-wrap">
                        <ConsumableGlyph itemId={itemId} size={isTouchMode ? 27 : 28} />
                      </span>
                      <span className="inv-item-tag">{itemCopy.slotLabel}</span>
                    </>
                  ) : (
                    <span className="inv-empty-dot" />
                  )}
                </button>
              </GameTooltip>
            </div>
          );
        })}
      </div>
      </div>
    </div>
  );
}
