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

export function ConsumableGlyph({
  itemId,
  size = 28,
}: {
  itemId: ConsumableItemId;
  size?: number;
}) {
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
        <rect x="12" y="4" width="8" height="4.5" rx="1.8" fill="#fde047" />
        <path d="M13 8.5 L19 8.5 L20 11 L12 11 Z" fill="#f59e0b" />
        <polygon
          points="16,11 26,21 22,28 10,28 6,21"
          fill="#e11d48"
          stroke="#fde047"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M12.5 23 L19.5 16 M16 16 L19.5 16 L19.5 19.5"
          stroke="#fef08a"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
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

  if (itemId === 'arcane_blessing_scroll') {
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

  if (itemId === 'phoenix_scroll') {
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

  if (
    itemId === 'scroll_power' ||
    itemId === 'scroll_perception' ||
    itemId === 'scroll_vitality' ||
    itemId === 'scroll_mana'
  ) {
    const accent =
      itemId === 'scroll_power'
        ? '#ff4d79'
        : itemId === 'scroll_perception'
          ? '#38e4ff'
          : itemId === 'scroll_vitality'
            ? '#2ceaa3'
            : '#c084fc';
    return (
      <svg viewBox="0 0 32 32" width={size} height={size} fill="none" aria-hidden="true">
        <rect
          x="6"
          y="5"
          width="20"
          height="22"
          rx="4.5"
          fill="#fef3c7"
          stroke={accent}
          strokeWidth="2.2"
        />
        <path
          d="M10 9.5 H22 M10 22.5 H22"
          stroke={accent}
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity="0.7"
        />
        <polygon
          points="16,11 18,14.5 21.8,15.2 19,17.8 19.8,21.5 16,19.6 12.2,21.5 13,17.8 10.2,15.2 14,14.5"
          fill={accent}
        />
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
    <div
      ref={barRef}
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
                    itemId === 'phoenix_scroll' ? 'is-phoenix' : ''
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
                        <ConsumableGlyph itemId={itemId} size={isTouchMode ? 24 : 28} />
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
  );
}
