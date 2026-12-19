import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { getItemDefinition } from '../engine';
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

  if (itemId === 'phoenix_scroll') {
    return (
      <svg viewBox="0 0 32 32" width={size} height={size} fill="none" aria-hidden="true">
        <rect
          x="6"
          y="5"
          width="20"
          height="22"
          rx="4.5"
          fill="#fff7ed"
          stroke="#f97316"
          strokeWidth="2"
        />
        <path d="M16 9 C21 14, 23 18, 16 24 C9 18, 11 14, 16 9 Z" fill="#ff3b6b" />
        <path d="M16 14 C18.5 16.5, 19.5 19, 16 22 C12.5 19, 13.5 16.5, 16 14 Z" fill="#fde047" />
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
                      <ConsumableGlyph itemId={itemId} size={isTouchMode ? 24 : 30} />
                      <span className="inv-item-tag">{itemCopy.shortTag}</span>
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
