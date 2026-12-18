import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { getItemDefinition } from '../engine';
import type { ConsumableItemId, HeroState } from '../engine';
import { GameTooltip } from './GameTooltip';

interface InventoryBarProps {
  hero: HeroState;
  disabled: boolean;
  isTouchMode?: boolean;
  isLogOpen?: boolean;
  onUseSlot: (slotIndex: number) => void;
  onDropSlot?: (slotIndex: number) => void;
}

function ConsumableGlyph({ itemId }: { itemId: ConsumableItemId }) {
  if (itemId === 'health_potion') {
    return (
      <svg viewBox="0 0 32 32" width="26" height="26" fill="none" aria-hidden="true">
        <rect x="12" y="4" width="8" height="5" rx="2" fill="#e2e8f0" />
        <path d="M13 9 L19 9 L20 12 L12 12 Z" fill="#94a3b8" />
        <circle cx="16" cy="20" r="9" fill="#ff3b6b" stroke="#ffd6e0" strokeWidth="1.8" />
        <circle cx="13" cy="17.5" r="2.2" fill="#ffffff" opacity="0.7" />
      </svg>
    );
  }

  if (itemId === 'mana_potion') {
    return (
      <svg viewBox="0 0 32 32" width="26" height="26" fill="none" aria-hidden="true">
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
      <svg viewBox="0 0 32 32" width="26" height="26" fill="none" aria-hidden="true">
        <rect x="12" y="4" width="8" height="4.5" rx="1.8" fill="#fde047" />
        <path d="M13 8.5 L19 8.5 L20 11 L12 11 Z" fill="#f59e0b" />
        <polygon
          points="16,11 26,21 22,28 10,28 6,21"
          fill="#e11d48"
          stroke="#fde047"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path d="M12.5 23 L19.5 16 M16 16 L19.5 16 L19.5 19.5" stroke="#fef08a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  if (itemId === 'clarity_elixir') {
    return (
      <svg viewBox="0 0 32 32" width="26" height="26" fill="none" aria-hidden="true">
        <rect x="12" y="4" width="8" height="4.5" rx="1.8" fill="#bae6fd" />
        <path d="M13 8.5 L19 8.5 L20 11 L12 11 Z" fill="#38bdf8" />
        <circle cx="16" cy="20" r="9" fill="#0e7490" stroke="#67e8f9" strokeWidth="1.8" />
        <path d="M9.5 20 Q16 14.5 22.5 20 Q16 25.5 9.5 20 Z" fill="#0f172a" stroke="#67e8f9" strokeWidth="1.3" />
        <circle cx="16" cy="20" r="2.3" fill="#38e4ff" />
      </svg>
    );
  }

  if (itemId === 'phoenix_scroll') {
    return (
      <svg viewBox="0 0 32 32" width="26" height="26" fill="none" aria-hidden="true">
        <rect x="6" y="5" width="20" height="22" rx="4.5" fill="#fff7ed" stroke="#f97316" strokeWidth="2" />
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
      <svg viewBox="0 0 32 32" width="26" height="26" fill="none" aria-hidden="true">
        <rect x="6" y="5" width="20" height="22" rx="4.5" fill="#fef3c7" stroke={accent} strokeWidth="2.2" />
        <path d="M10 9.5 H22 M10 22.5 H22" stroke={accent} strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
        <polygon
          points="16,11 18,14.5 21.8,15.2 19,17.8 19.8,21.5 16,19.6 12.2,21.5 13,17.8 10.2,15.2 14,14.5"
          fill={accent}
        />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 32 32" width="26" height="26" fill="none" aria-hidden="true">
      <rect x="7" y="5" width="18" height="22" rx="4" fill="#fef3c7" stroke="#f59e0b" strokeWidth="2" />
      <circle cx="16" cy="16" r="5.5" fill="none" stroke="#0284c7" strokeWidth="2" />
      <path d="M16 9 L16 23 M9 16 L23 16" stroke="#0284c7" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="16" cy="16" r="2" fill="#38e4ff" />
    </svg>
  );
}

export function InventoryBar({
  hero,
  disabled,
  isTouchMode = false,
  isLogOpen = false,
  onUseSlot,
  onDropSlot,
}: InventoryBarProps) {
  const slots = Array.from({ length: hero.inventorySlots }, (_, idx) => hero.inventory[idx] ?? null);
  const [openTouchSlot, setOpenTouchSlot] = useState<number | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);

  // Close touch popover when tapping outside or when slot empties / mode switches
  useEffect(() => {
    if (!isTouchMode || openTouchSlot === null) return undefined;
    if (!slots[openTouchSlot] || disabled) {
      setOpenTouchSlot(null);
      return undefined;
    }

    const handleOutside = (event: PointerEvent) => {
      if (barRef.current && !barRef.current.contains(event.target as Node)) {
        setOpenTouchSlot(null);
      }
    };
    window.addEventListener('pointerdown', handleOutside);
    return () => window.removeEventListener('pointerdown', handleOutside);
  }, [disabled, isTouchMode, openTouchSlot, slots]);

  useEffect(() => {
    if (!isTouchMode || isLogOpen) setOpenTouchSlot(null);
  }, [isLogOpen, isTouchMode]);

  return (
    <div
      ref={barRef}
      className={`inventory-bar-shell is-overlay ${isTouchMode ? 'is-touch-inv' : ''}`}
      aria-label="Barra de inventario de consumibles"
    >
      <div className="inventory-slots-row">
        {slots.map((itemId, idx) => {
          const def = itemId ? getItemDefinition(itemId) : null;
          const isPopoverOpen = isTouchMode && openTouchSlot === idx && def !== null;

          return (
            <div key={`slot-${idx}`} className="inv-slot-anchor">
              {/* Hito 8A Touch Inventory Popover: info + Usar + Soltar */}
              <AnimatePresence>
                {isPopoverOpen && def && (
                  <motion.div
                    className="touch-inv-popover"
                    role="dialog"
                    aria-label={`Opciones de ${def.name}`}
                    initial={{ opacity: 0, y: 8, scale: 0.92 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.94 }}
                    transition={{ duration: 0.14 }}
                  >
                    <div className="tip-pop-head">
                      <strong>{def.name}</strong>
                      <span>{def.shortTag}</span>
                    </div>
                    <p className="tip-pop-desc">{def.description}</p>
                    <div className="tip-pop-actions">
                      <button
                        type="button"
                        className="tip-pop-btn is-use"
                        onClick={() => {
                          setOpenTouchSlot(null);
                          onUseSlot(idx);
                        }}
                      >
                        Usar
                      </button>
                      {onDropSlot && (
                        <button
                          type="button"
                          className="tip-pop-btn is-drop"
                          onClick={() => {
                            setOpenTouchSlot(null);
                            onDropSlot(idx);
                          }}
                        >
                          Soltar
                        </button>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <GameTooltip
                title={def ? def.name : `Ranura ${idx + 1} (Vacía)`}
                category="item"
                badge={def ? def.shortTag : `Tecla ${idx + 1}`}
                description={
                  def
                    ? def.description
                    : 'Recoge pociones, elixires o pergaminos en las casillas amarillas (o del suelo) para guardarlos aquí.'
                }
                metaRows={
                  def
                    ? [
                        { label: 'Usar', value: `Clic Izq / Tecla ${idx + 1}`, tone: 'cyan' },
                        ...(onDropSlot
                          ? [{ label: 'Soltar al piso', value: 'Clic Derecho', tone: 'gold' as const }]
                          : []),
                      ]
                    : undefined
                }
                placement="top"
                disabled={isTouchMode}
              >
                <motion.button
                  type="button"
                  className={`inv-slot ${def ? 'has-item' : 'is-empty'} ${
                    itemId === 'phoenix_scroll' ? 'is-phoenix' : ''
                  } ${isPopoverOpen ? 'is-popover-open' : ''}`}
                  disabled={!def || disabled}
                  whileTap={def && !disabled ? { scale: 0.93 } : undefined}
                  onClick={() => {
                    if (!def || disabled) return;
                    if (isTouchMode) {
                      setOpenTouchSlot((curr) => (curr === idx ? null : idx));
                      return;
                    }
                    onUseSlot(idx);
                  }}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (!isTouchMode && def && !disabled && onDropSlot) {
                      onDropSlot(idx);
                    }
                  }}
                  aria-label={def ? `[${idx + 1}] ${def.name}` : `Ranura ${idx + 1} vacía`}
                >
                  {!isTouchMode && <span className="inv-key-badge">{idx + 1}</span>}
                  {def && itemId ? (
                    <>
                      <ConsumableGlyph itemId={itemId} />
                      <span className="inv-item-tag">{def.shortTag}</span>
                    </>
                  ) : (
                    <span className="inv-empty-dot" />
                  )}
                </motion.button>
              </GameTooltip>
            </div>
          );
        })}
      </div>
    </div>
  );
}
