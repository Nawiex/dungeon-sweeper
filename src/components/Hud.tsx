import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { DEFAULT_EXPEDITION_LENGTH, EXPEDITION_LENGTH_CONFIG } from '../engine';
import type { BiomeRoomEffect, ExpeditionLength, FloorMechanicsState } from '../engine';
import { useI18n } from '../i18n/I18nProvider';
import { GameTooltip } from './GameTooltip';

interface HudProps {
  floor: number;
  expeditionLength?: ExpeditionLength;
  infiniteMode?: boolean;
  floorMechanics?: FloorMechanicsState;
  activeRoomEffects?: readonly BiomeRoomEffect[];
}

const ROOM_EFFECT_ICON: Record<BiomeRoomEffect, string> = {
  DARKNESS: '🌑',
  TRAPS_DENSE: '⚠',
  OVERGROWTH: '🌿',
  SILENCE_ZONE: '🔇',
  SPORE_FOG: '🍄',
  TOXIC_MIASMA: '☠',
  FRAGILE_ICE: '❄',
  CRYSTAL_MIRROR: '🪞',
  LAVA_TILES: '🔥',
};

/**
 * Compact balanced footer rendered inside the unified Hero Frame:
 * - Left: `F04/10 · Volcanic Abyss` (truncated cleanly if long)
 * - Right: compact icon-only micro-badges (+ short count for seals/altars)
 *   for active room modifier & exit/portal status, with tooltips on hover/tap.
 */
export function Hud({
  floor,
  expeditionLength = DEFAULT_EXPEDITION_LENGTH,
  infiniteMode = false,
  floorMechanics,
  activeRoomEffects,
}: HudProps) {
  const { t } = useI18n();
  const h = t.inGame.hud;
  const biomesT = t.inGame.biomes;
  const targetFloors = EXPEDITION_LENGTH_CONFIG[expeditionLength].totalFloors;
  const paddedFloor = String(floor).padStart(2, '0');
  const paddedTarget = String(targetFloors).padStart(2, '0');
  const floorLabel =
    floor === 0
      ? t.tutorialFloor.floorBadge
      : infiniteMode
        ? `${h.floorShortPrefix}${paddedFloor} ${h.endlessSuffix}`
        : `${h.floorShortPrefix}${paddedFloor}/${paddedTarget}`;
  const fullAriaFloor =
    floor === 0
      ? t.tutorialFloor.floorBadge
      : infiniteMode
        ? `${h.floorWord} ${paddedFloor} ${h.endlessSuffix}`
        : `${h.floorWord} ${paddedFloor}/${paddedTarget}`;

  const [biomeInfoOpen, setBiomeInfoOpen] = useState(false);
  const [roomEffInfoOpen, setRoomEffInfoOpen] = useState(false);
  const biomeWrapRef = useRef<HTMLDivElement | null>(null);
  const roomEffWrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!biomeInfoOpen && !roomEffInfoOpen) return undefined;
    const handleOutside = (event: PointerEvent) => {
      if (biomeWrapRef.current && !biomeWrapRef.current.contains(event.target as Node)) {
        setBiomeInfoOpen(false);
      }
      if (roomEffWrapRef.current && !roomEffWrapRef.current.contains(event.target as Node)) {
        setRoomEffInfoOpen(false);
      }
    };
    window.addEventListener('pointerdown', handleOutside);
    return () => window.removeEventListener('pointerdown', handleOutside);
  }, [biomeInfoOpen, roomEffInfoOpen]);

  const mechanicBadge = (() => {
    if (!floorMechanics) return null;
    if (floorMechanics.isBossFloor) {
      if (floorMechanics.bossDefeated) {
        return {
          tooltip: h.portalOpen,
          shortCount: null as string | null,
          tone: 'is-secret',
          iconKind: 'unlock' as const,
        };
      }
      const remainingAltars = Math.max(0, floorMechanics.ritualAltarsRemaining);
      if (remainingAltars > 0) {
        return {
          tooltip: h.bossAltarsLabel(remainingAltars, floorMechanics.ritualAltarsTotal),
          shortCount: `${remainingAltars}/${floorMechanics.ritualAltarsTotal}`,
          tone: 'is-boss-altars',
          iconKind: 'boss' as const,
        };
      }
      return {
        tooltip: h.bossVulnerable,
        shortCount: null as string | null,
        tone: 'is-boss-vulnerable',
        iconKind: 'boss' as const,
      };
    }
    if (floorMechanics.hasMinorRitualAltar && floorMechanics.minorRitualAltarActive) {
      return {
        tooltip: h.minorAltarActive,
        shortCount: null as string | null,
        tone: 'is-boss-altars',
        iconKind: 'altar' as const,
      };
    }
    if (floorMechanics.portalSealsTotal > 0) {
      if (floorMechanics.portalSealed) {
        return {
          tooltip: h.sealsLabel(floorMechanics.portalSealsBroken, floorMechanics.portalSealsTotal),
          shortCount: `${floorMechanics.portalSealsBroken}/${floorMechanics.portalSealsTotal}`,
          tone: 'is-sealed',
          iconKind: 'lock' as const,
        };
      }
      return {
        tooltip: h.portalOpen,
        shortCount: null as string | null,
        tone: 'is-secret',
        iconKind: 'unlock' as const,
      };
    }
    if (floorMechanics.portalHidden) {
      return {
        tooltip: h.portalHidden,
        shortCount: null as string | null,
        tone: 'is-hidden',
        iconKind: 'hidden' as const,
      };
    }
    if (floorMechanics.portalRevealed) {
      return {
        tooltip: h.portalRevealed,
        shortCount: null as string | null,
        tone: 'is-revealed',
        iconKind: 'portal' as const,
      };
    }
    if (floorMechanics.secretPassageOpened) {
      return {
        tooltip: h.secretOpen,
        shortCount: null as string | null,
        tone: 'is-secret',
        iconKind: 'unlock' as const,
      };
    }
    return null;
  })();

  const biomeToneClass =
    floor > 0 && floorMechanics ? `is-${floorMechanics.biomeId.toLowerCase()}` : '';
  const hasRightIcons =
    Boolean(activeRoomEffects && activeRoomEffects.length > 0) || Boolean(mechanicBadge);

  return (
    <div className="hud-floor-inline-bar" aria-label={fullAriaFloor}>
      <div className="hfib-left">
        <span className="hfib-floor">{floorLabel}</span>

        {floor > 0 && floorMechanics && (
          <>
            <span className="hfib-sep" aria-hidden="true">·</span>
            <div
              className="hud-biome-wrap is-truncate"
              ref={biomeWrapRef}
              onMouseEnter={() => setBiomeInfoOpen(true)}
              onMouseLeave={() => setBiomeInfoOpen(false)}
            >
              <button
                type="button"
                className={`hfib-inline-btn ${biomeToneClass}`}
                onClick={() => setBiomeInfoOpen((v) => !v)}
                aria-expanded={biomeInfoOpen}
                title={`${biomesT.names[floorMechanics.biomeId]} · Tier ${floorMechanics.biomeTier ?? 1}`}
              >
                <span className="hfib-biome-name">
                  {biomesT.names[floorMechanics.biomeId]}
                </span>
              </button>
              <AnimatePresence>
                {biomeInfoOpen && (
                  <motion.div
                    className="hud-biome-popover is-left-anchored"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 3 }}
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
          </>
        )}
      </div>

      {hasRightIcons && (
        <div className="hfib-right">
          {activeRoomEffects && activeRoomEffects.length > 0 && (
            <div
              className="hud-biome-wrap"
              ref={roomEffWrapRef}
              onMouseEnter={() => setRoomEffInfoOpen(true)}
              onMouseLeave={() => setRoomEffInfoOpen(false)}
            >
              <button
                type="button"
                className={`hfib-icon-pill is-mod is-eff-${activeRoomEffects[0].toLowerCase()} ${
                  activeRoomEffects.length > 1 ? 'has-count' : ''
                }`}
                onClick={() => setRoomEffInfoOpen((v) => !v)}
                aria-expanded={roomEffInfoOpen}
                aria-label={biomesT.effects[activeRoomEffects[0]].name}
                title={biomesT.effects[activeRoomEffects[0]].name}
              >
                <span aria-hidden="true">{ROOM_EFFECT_ICON[activeRoomEffects[0]]}</span>
                {activeRoomEffects.length > 1 && (
                  <span className="hfib-pill-count">+{activeRoomEffects.length - 1}</span>
                )}
              </button>
              <AnimatePresence>
                {roomEffInfoOpen && (
                  <motion.div
                    className="hud-biome-popover is-right-anchored"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 3 }}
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
            <GameTooltip
              title={mechanicBadge.tooltip}
              description={fullAriaFloor}
              category="action"
              placement="bottom"
            >
              <span
                className={`hfib-icon-pill ${mechanicBadge.tone} ${
                  mechanicBadge.shortCount ? 'has-count' : ''
                }`}
                aria-label={mechanicBadge.tooltip}
                role="img"
              >
                <svg
                  viewBox="0 0 18 18"
                  width="11"
                  height="11"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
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
                      <path d="M6.8 6.8a2.3 2.3 0 0 1 4.3 1.1c0 1.5-2.1 1.7-2.1 3.1" />
                      <circle cx="9" cy="13.8" r="0.85" fill="currentColor" stroke="none" />
                    </>
                  )}
                  {mechanicBadge.iconKind === 'portal' && (
                    <>
                      <circle cx="9" cy="9" r="6.3" />
                      <circle cx="9" cy="9" r="2.5" />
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
                {mechanicBadge.shortCount && (
                  <span className="hfib-pill-count">{mechanicBadge.shortCount}</span>
                )}
              </span>
            </GameTooltip>
          )}
        </div>
      )}
    </div>
  );
}
