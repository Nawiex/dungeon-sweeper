import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import type { FloorMechanicsState } from '../engine';
import { useI18n } from '../i18n/I18nProvider';

interface HudProps {
  floor: number;
  floorMechanics?: FloorMechanicsState;
  isMultiplayer?: boolean;
  pingMs?: number | null;
}

/**
 * Top-center floating HUD: Floor indicator + Active Floor Mechanic badge + MP Latency +
 * simplified 3-Primary Color Legend with integrated `+ Mezclas` / `+ Mixes` popover.
 */
export function Hud({
  floor,
  floorMechanics,
  isMultiplayer = false,
  pingMs = null,
}: HudProps) {
  const { t } = useI18n();
  const h = t.inGame.hud;
  const floorLabel = `${h.floorWord} ${String(floor).padStart(2, '0')}`;
  const [mixesOpen, setMixesOpen] = useState(false);
  const mixesWrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!mixesOpen) return undefined;
    const handleOutside = (event: PointerEvent) => {
      if (mixesWrapRef.current && !mixesWrapRef.current.contains(event.target as Node)) {
        setMixesOpen(false);
      }
    };
    window.addEventListener('pointerdown', handleOutside);
    return () => window.removeEventListener('pointerdown', handleOutside);
  }, [mixesOpen]);

  const mechanicBadge = (() => {
    if (!floorMechanics) return null;
    if (floorMechanics.portalSealsTotal > 0) {
      if (floorMechanics.portalSealed) {
        return {
          text: h.sealsLabel(floorMechanics.portalSealsBroken, floorMechanics.portalSealsTotal),
          tone: 'is-sealed',
          iconKind: 'lock' as const,
        };
      }
      return {
        text: h.portalOpen,
        tone: 'is-secret',
        iconKind: 'unlock' as const,
      };
    }
    if (floorMechanics.portalHidden) {
      return {
        text: h.portalHidden,
        tone: 'is-hidden',
        iconKind: 'hidden' as const,
      };
    }
    if (floorMechanics.portalRevealed) {
      return {
        text: h.portalRevealed,
        tone: 'is-revealed',
        iconKind: 'portal' as const,
      };
    }
    if (floorMechanics.secretPassageOpened) {
      return {
        text: h.secretOpen,
        tone: 'is-secret',
        iconKind: 'unlock' as const,
      };
    }
    return null;
  })();

  const pingToneClass =
    pingMs === null
      ? 'is-pending'
      : pingMs < 100
        ? 'is-good'
        : pingMs < 190
          ? 'is-warn'
          : 'is-bad';

  return (
    <header className="top-center-hud" aria-label={floorLabel}>
      <div className="top-center-floor-row">
        <div className="floor-banner is-compact">
          <span className="floor-dot" />
          <span className="floor-title">{floorLabel}</span>
          <span className="floor-dot" />
        </div>

        {mechanicBadge && (
          <div className={`hud-mechanic-badge ${mechanicBadge.tone}`}>
            <svg
              viewBox="0 0 18 18"
              width="13"
              height="13"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {mechanicBadge.iconKind === 'lock' && (
                <>
                  <rect x="4" y="8" width="10" height="7.5" rx="2" />
                  <path d="M6.5 8V5.5a2.5 2.5 0 0 1 5 0V8" />
                </>
              )}
              {mechanicBadge.iconKind === 'unlock' && (
                <>
                  <rect x="4" y="8" width="10" height="7.5" rx="2" />
                  <path d="M6.5 8V5.5a2.5 2.5 0 0 1 4.7-1.1" />
                </>
              )}
              {mechanicBadge.iconKind === 'hidden' && (
                <>
                  <circle cx="9" cy="9" r="6.5" />
                  <path d="M7.3 7.2a1.9 1.9 0 0 1 3.5.9c0 1.2-1.8 1.4-1.8 2.6" />
                  <circle cx="9" cy="13.2" r="0.6" fill="currentColor" />
                </>
              )}
              {mechanicBadge.iconKind === 'portal' && (
                <>
                  <circle cx="9" cy="9" r="6.5" />
                  <circle cx="9" cy="9" r="2.6" />
                </>
              )}
            </svg>
            <span>{mechanicBadge.text}</span>
          </div>
        )}

        {isMultiplayer && (
          <div
            className={`hud-ping-badge ${pingToneClass}`}
            aria-label={pingMs !== null ? `${pingMs} ms` : '-- ms'}
            title={h.pingTitle}
          >
            <span className="hud-ping-dot" aria-hidden="true" />
            <span>{pingMs !== null ? `${pingMs} ms` : '-- ms'}</span>
          </div>
        )}
      </div>

      {/* Simplified 3-Primary Color Legend + Compact "+ Mezclas" Popover Trigger */}
      <div className="primary-legend-bar" ref={mixesWrapRef}>
        <span className="legend-chip">
          <span className="legend-dot" style={{ backgroundColor: '#ff3366' }} />
          <span className="legend-label-desktop">{h.legendDesktop.red}</span>
          <span className="legend-label-mobile">{h.legendMobile.red}</span>
        </span>
        <span className="legend-sep" aria-hidden="true">·</span>
        <span className="legend-chip">
          <span className="legend-dot" style={{ backgroundColor: '#ffd84d' }} />
          <span className="legend-label-desktop">{h.legendDesktop.yellow}</span>
          <span className="legend-label-mobile">{h.legendMobile.yellow}</span>
        </span>
        <span className="legend-sep" aria-hidden="true">·</span>
        <span className="legend-chip">
          <span className="legend-dot" style={{ backgroundColor: '#38e4ff' }} />
          <span className="legend-label-desktop">{h.legendDesktop.blue}</span>
          <span className="legend-label-mobile">{h.legendMobile.blue}</span>
        </span>

        <div
          className="legend-mixes-anchor"
          onMouseEnter={() => setMixesOpen(true)}
          onMouseLeave={() => setMixesOpen(false)}
        >
          <button
            type="button"
            className={`legend-mixes-btn ${mixesOpen ? 'is-open' : ''}`}
            aria-expanded={mixesOpen}
            onClick={() => setMixesOpen((prev) => !prev)}
          >
            {h.mixesBtn}
          </button>

          <AnimatePresence>
            {mixesOpen && (
              <motion.div
                className="legend-mixes-popover"
                role="dialog"
                aria-label={h.mixesTitle}
                initial={{ opacity: 0, y: -4, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.97 }}
                transition={{ duration: 0.12 }}
              >
                <div className="lmp-title">{h.mixesTitle}</div>
                <div className="lmp-grid">
                  <div className="lmp-row">
                    <span className="lmp-formula">
                      <span className="legend-dot" style={{ backgroundColor: '#ff8c2b' }} />
                      <span className="lmp-eq">=</span>
                      <span className="legend-dot is-sm" style={{ backgroundColor: '#ff3366' }} />
                      <span>+</span>
                      <span className="legend-dot is-sm" style={{ backgroundColor: '#ffd84d' }} />
                    </span>
                    <span className="lmp-desc">{h.mixOrange}</span>
                  </div>

                  <div className="lmp-row">
                    <span className="lmp-formula">
                      <span className="legend-dot" style={{ backgroundColor: '#c084fc' }} />
                      <span className="lmp-eq">=</span>
                      <span className="legend-dot is-sm" style={{ backgroundColor: '#ff3366' }} />
                      <span>+</span>
                      <span className="legend-dot is-sm" style={{ backgroundColor: '#38e4ff' }} />
                    </span>
                    <span className="lmp-desc">{h.mixPurple}</span>
                  </div>

                  <div className="lmp-row">
                    <span className="lmp-formula">
                      <span className="legend-dot" style={{ backgroundColor: '#2ceaa3' }} />
                      <span className="lmp-eq">=</span>
                      <span className="legend-dot is-sm" style={{ backgroundColor: '#ffd84d' }} />
                      <span>+</span>
                      <span className="legend-dot is-sm" style={{ backgroundColor: '#38e4ff' }} />
                    </span>
                    <span className="lmp-desc">{h.mixGreen}</span>
                  </div>

                  <div className="lmp-row">
                    <span className="lmp-formula">
                      <span className="legend-dot is-white-dot" style={{ backgroundColor: '#ffffff' }} />
                      <span className="lmp-eq">=</span>
                      <span className="lmp-all3">{h.mixAllThree}</span>
                    </span>
                    <span className="lmp-desc">{h.mixWhite}</span>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}
