import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useI18n } from '../i18n/I18nProvider';

export type TooltipCategory =
  | 'stat'
  | 'item'
  | 'active'
  | 'passive'
  | 'ultimate'
  | 'action'
  | 'monster';
export type TooltipPlacement = 'top' | 'bottom' | 'left' | 'right';

export interface TooltipMetaRow {
  label: string;
  value: string;
  tone?: 'default' | 'danger' | 'success' | 'cyan' | 'gold' | 'violet';
}

interface GameTooltipProps {
  title: string;
  category: TooltipCategory;
  badge?: string;
  description: string;
  metaRows?: TooltipMetaRow[];
  footer?: string;
  placement?: TooltipPlacement;
  /** Aligns tooltip's right edge with trigger's right edge (prevents clipping on top-right HUD). */
  alignRight?: boolean;
  disabled?: boolean;
  children: ReactNode;
}

const VIEWPORT_PADDING = 12;
const OFFSET_GAP = 10;

export function GameTooltip({
  title,
  category,
  badge,
  description,
  metaRows,
  footer,
  placement = 'top',
  alignRight = false,
  disabled = false,
  children,
}: GameTooltipProps) {
  const { t } = useI18n();
  const triggerRef = useRef<HTMLDivElement | null>(null);
  const tooltipRef = useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(null);

  const computePosition = useCallback(() => {
    const triggerEl = triggerRef.current;
    const tipEl = tooltipRef.current;
    if (!triggerEl || !tipEl) return;

    const triggerRect = triggerEl.getBoundingClientRect();
    const tipRect = tipEl.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let preferred = placement;
    if (preferred === 'top' && triggerRect.top - tipRect.height - OFFSET_GAP < VIEWPORT_PADDING) {
      preferred = 'bottom';
    } else if (
      preferred === 'bottom' &&
      triggerRect.bottom + tipRect.height + OFFSET_GAP > vh - VIEWPORT_PADDING
    ) {
      preferred = 'top';
    } else if (
      preferred === 'right' &&
      triggerRect.right + tipRect.width + OFFSET_GAP > vw - VIEWPORT_PADDING
    ) {
      preferred = 'left';
    } else if (
      preferred === 'left' &&
      triggerRect.left - tipRect.width - OFFSET_GAP < VIEWPORT_PADDING
    ) {
      preferred = 'right';
    }

    let top = 0;
    let left = 0;

    if (preferred === 'top') {
      top = triggerRect.top - tipRect.height - OFFSET_GAP;
      left = alignRight
        ? triggerRect.right - tipRect.width
        : triggerRect.left + triggerRect.width / 2 - tipRect.width / 2;
    } else if (preferred === 'bottom') {
      top = triggerRect.bottom + OFFSET_GAP;
      left = alignRight
        ? triggerRect.right - tipRect.width
        : triggerRect.left + triggerRect.width / 2 - tipRect.width / 2;
    } else if (preferred === 'right') {
      top = triggerRect.top + triggerRect.height / 2 - tipRect.height / 2;
      left = triggerRect.right + OFFSET_GAP;
    } else {
      top = triggerRect.top + triggerRect.height / 2 - tipRect.height / 2;
      left = triggerRect.left - tipRect.width - OFFSET_GAP;
    }

    const clampedLeft = Math.max(
      VIEWPORT_PADDING,
      Math.min(vw - tipRect.width - VIEWPORT_PADDING, left),
    );
    const clampedTop = Math.max(
      VIEWPORT_PADDING,
      Math.min(vh - tipRect.height - VIEWPORT_PADDING, top),
    );

    setCoords({ top: clampedTop, left: clampedLeft });
  }, [alignRight, placement]);

  useLayoutEffect(() => {
    if (!open || disabled) return;
    computePosition();
  }, [open, disabled, computePosition, title, description, badge, metaRows, footer]);

  useEffect(() => {
    if (!open) return undefined;
    const handleReposition = () => computePosition();
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    return () => {
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [open, computePosition]);

  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);

  useEffect(() => {
    const handleDismissAll = () => setOpen(false);
    window.addEventListener('ds:close-tooltips', handleDismissAll);
    return () => window.removeEventListener('ds:close-tooltips', handleDismissAll);
  }, []);

  const descLines = description.split('\n');

  return (
    <div
      ref={triggerRef}
      className="tooltip-trigger-wrap"
      onMouseEnter={() => {
        if (!disabled) setOpen(true);
      }}
      onMouseLeave={() => setOpen(false)}
      onFocusCapture={() => {
        if (!disabled) setOpen(true);
      }}
      onBlurCapture={() => setOpen(false)}
    >
      {children}

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && !disabled && (
              <motion.div
                ref={tooltipRef}
                role="tooltip"
                className={`game-tooltip-box is-cat-${category}`}
                style={{
                  top: coords ? `${coords.top}px` : '-9999px',
                  left: coords ? `${coords.left}px` : '-9999px',
                  visibility: coords ? 'visible' : 'hidden',
                }}
                initial={{ opacity: 0, scale: 0.96, y: 3 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.12, ease: 'easeOut' }}
              >
                <div className="gt-top-row">
                  <span className={`gt-cat-pill is-cat-${category}`}>
                    {t.inGame.tooltipCategories[category]}
                  </span>
                  {badge && <span className="gt-badge">{badge}</span>}
                </div>

                <div className="gt-title">{title}</div>
                <div className="gt-desc">
                  {descLines.map((line, i) => (
                    <p key={i}>{line}</p>
                  ))}
                </div>

                {metaRows && metaRows.length > 0 && (
                  <div className="gt-meta-list">
                    {metaRows.map((row) => (
                      <div key={row.label} className="gt-meta-row">
                        <span className="gt-meta-label">{row.label}</span>
                        <span className={`gt-meta-value is-tone-${row.tone ?? 'default'}`}>
                          {row.value}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {footer && <div className="gt-footer">{footer}</div>}
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </div>
  );
}
