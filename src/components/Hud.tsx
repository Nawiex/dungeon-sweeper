import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { DEFAULT_EXPEDITION_LENGTH, EXPEDITION_LENGTH_CONFIG } from '../engine';
import type { BiomeRoomEffect, ExpeditionLength, FloorMechanicsState } from '../engine';
import { useI18n } from '../i18n/I18nProvider';

interface HudProps {
  floor: number;
  expeditionLength?: ExpeditionLength;
  infiniteMode?: boolean;
  floorMechanics?: FloorMechanicsState;
  activeRoomEffects?: readonly BiomeRoomEffect[];
  isMultiplayer?: boolean;
  pingMs?: number | null;
  mapZoom?: number;
  onResetMapZoom?: () => void;
}

/**
 * Top-center floating HUD: Floor progress indicator (`PISO 03/05` or `PISO 16 ∞`) +
 * Active Floor Mechanic / Boss Altar badge + MP Latency +
 * simplified 3-Primary Color Legend with integrated `+ Mezclas` / `+ Mixes` popover.
 */
export function Hud({
  floor,
  expeditionLength = DEFAULT_EXPEDITION_LENGTH,
  infiniteMode = false,
  floorMechanics,
  activeRoomEffects,
  isMultiplayer = false,
  pingMs = null,
  mapZoom = 1,
  onResetMapZoom,
}: HudProps) {
  const { t } = useI18n();
  const h = t.inGame.hud;
  const biomesT = t.inGame.biomes;
  const zoomPct = Math.round(mapZoom * 100);
  const targetFloors = EXPEDITION_LENGTH_CONFIG[expeditionLength].totalFloors;
  const paddedFloor = String(floor).padStart(2, '0');
  const floorLabel =
    floor === 0
      ? t.tutorialFloor.floorBadge
      : infiniteMode
        ? `${h.floorWord} ${paddedFloor} ${h.endlessSuffix}`
        : `${h.floorWord} ${paddedFloor}/${String(targetFloors).padStart(2, '0')}`;
  const [mixesOpen, setMixesOpen] = useState(false);
  const [biomeInfoOpen, setBiomeInfoOpen] = useState(false);
  const [roomEffInfoOpen, setRoomEffInfoOpen] = useState(false);
  const mixesWrapRef = useRef<HTMLDivElement | null>(null);
  const biomeWrapRef = useRef<HTMLDivElement | null>(null);
  const roomEffWrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!mixesOpen && !biomeInfoOpen && !roomEffInfoOpen) return undefined;
    const handleOutside = (event: PointerEvent) => {
      if (mixesWrapRef.current && !mixesWrapRef.current.contains(event.target as Node)) {
        setMixesOpen(false);
      }
      if (biomeWrapRef.current && !biomeWrapRef.current.contains(event.target as Node)) {
        setBiomeInfoOpen(false);
      }
      if (roomEffWrapRef.current && !roomEffWrapRef.current.contains(event.target as Node)) {
        setRoomEffInfoOpen(false);
      }
    };
    window.addEventListener('pointerdown', handleOutside);
    return () => window.removeEventListener('pointerdown', handleOutside);
  }, [mixesOpen, biomeInfoOpen, roomEffInfoOpen]);

  const mechanicBadge = (() => {
    if (!floorMechanics) return null;
    if (floorMechanics.isBossFloor) {
      if (floorMechanics.bossDefeated) {
        return {
          text: h.portalOpen,
          tone: 'is-secret',
          iconKind: 'unlock' as const,
        };
      }
      const remainingAltars = Math.max(0, floorMechanics.ritualAltarsRemaining);
      if (remainingAltars > 0) {
        return {
          text: h.bossAltarsLabel(remainingAltars, floorMechanics.ritualAltarsTotal),
          tone: 'is-boss-altars',
          iconKind: 'boss' as const,
        };
      }
      return {
        text: h.bossVulnerable,
        tone: 'is-boss-vulnerable',
        iconKind: 'boss' as const,
      };
    }
    if (floorMechanics.hasMinorRitualAltar && floorMechanics.minorRitualAltarActive) {
      return {
        text: h.minorAltarActive,
        tone: 'is-boss-altars',
        iconKind: 'altar' as const,
      };
    }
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

        {floor > 0 && floorMechanics && (
          <div
            className="hud-biome-wrap"
            ref={biomeWrapRef}
            onMouseEnter={() => setBiomeInfoOpen(true)}
            onMouseLeave={() => setBiomeInfoOpen(false)}
          >
            <button
              type="button"
              className={`hud-biome-badge is-${floorMechanics.biomeId.toLowerCase()}`}
              onClick={() => setBiomeInfoOpen((v) => !v)}
              aria-expanded={biomeInfoOpen}
            >
              <span>{biomesT.names[floorMechanics.biomeId]}</span>
              <span className="hud-biome-tier">T{floorMechanics.biomeTier ?? 1}</span>
            </button>
            <AnimatePresence>
              {biomeInfoOpen && (
                <motion.div
                  className="hud-biome-popover"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  transition={{ duration: 0.12 }}
                >
                  <div className="hbp-head">
                    <strong>{biomesT.names[floorMechanics.biomeId]}</strong>
                    <span>Tier {floorMechanics.biomeTier ?? 1}</span>
                  </div>
                  {(floorMechanics.activeBiomeEffects ?? []).length === 0 ? (
                    <p className="hbp-empty">{biomesT.noActiveEffects}</p>
                  ) : (
                    <ul className="hbp-list">
                      {(floorMechanics.activeBiomeEffects ?? []).map((eff) => (
                        <li key={eff}>
                          <strong>{biomesT.effects[eff].name}:</strong>{' '}
                          <span>{biomesT.effects[eff].desc}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {activeRoomEffects && activeRoomEffects.length > 0 && (
          <div
            className="hud-biome-wrap"
            ref={roomEffWrapRef}
            onMouseEnter={() => setRoomEffInfoOpen(true)}
            onMouseLeave={() => setRoomEffInfoOpen(false)}
          >
            <button
              type="button"
              className={`hud-room-effect-pill is-eff-${activeRoomEffects[0].toLowerCase()}`}
              onClick={() => setRoomEffInfoOpen((v) => !v)}
              aria-expanded={roomEffInfoOpen}
            >
              <span>{biomesT.roomPills[activeRoomEffects[0]]}</span>
              {activeRoomEffects.length > 1 && (
                <span className="hud-biome-tier">+{activeRoomEffects.length - 1}</span>
              )}
            </button>
            <AnimatePresence>
              {roomEffInfoOpen && (
                <motion.div
                  className="hud-biome-popover"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  transition={{ duration: 0.12 }}
                >
                  <ul className="hbp-list">
                    {activeRoomEffects.map((eff) => (
                      <li key={eff}>
                        <strong>{biomesT.effects[eff].name}:</strong>{' '}
                        <span>{biomesT.effects[eff].desc}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="hbp-altar-hint">{biomesT.disableByAltarHint}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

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
              {mechanicBadge.iconKind === 'boss' && (
                <>
                  <path d="M4.5 10a4.5 4.5 0 1 1 9 0c0 1.6-.8 2.8-1.8 3.4V15H6.3v-1.6C5.3 12.8 4.5 11.6 4.5 10Z" />
                  <circle cx="7.4" cy="9.6" r="0.9" fill="currentColor" stroke="none" />
                  <circle cx="10.6" cy="9.6" r="0.9" fill="currentColor" stroke="none" />
                </>
              )}
              {mechanicBadge.iconKind === 'altar' && (
                <>
                  <polygon points="9,2.5 14.5,11 9,15.5 3.5,11" />
                  <circle cx="9" cy="9.5" r="1.4" fill="currentColor" stroke="none" />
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

        {zoomPct !== 100 && onResetMapZoom && (
          <button
            type="button"
            className="hud-zoom-reset-pill"
            onClick={onResetMapZoom}
            title={h.zoomResetTooltip}
            aria-label={`${zoomPct}% — ${h.zoomResetTooltip}`}
          >
            <span>{zoomPct}%</span>
            <span aria-hidden="true">· ↺</span>
          </button>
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
