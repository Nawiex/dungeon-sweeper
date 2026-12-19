import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import {
  FALLBACK_SPRITE_DATA_URI,
  JOB_LIST,
  getHeroPortraitPath,
  getHeroSpritePath,
  getMonsterSpritePath,
} from '../engine';
import type { JobId, MonsterVisualId } from '../engine';
import { useI18n } from '../i18n/I18nProvider';
import { LockpickDockIcon, MouseHintIcon, RuneIcon } from './ActionDock';
import { ConsumableGlyph } from './InventoryBar';

interface TutorialModalProps {
  onClose: () => void;
  isTouchMode?: boolean;
}

const TOTAL_SLIDES = 7;

/** Real SVG sprite loader with safe fallback. */
function GameSpriteImg({
  src,
  alt,
  size,
  className = '',
}: {
  src: string;
  alt: string;
  size: number;
  className?: string;
}) {
  const [imgSrc, setImgSrc] = useState(src);
  useEffect(() => {
    setImgSrc(src);
  }, [src]);

  return (
    <img
      src={imgSrc}
      alt={alt}
      width={size}
      height={size}
      className={className}
      draggable={false}
      onError={() => {
        if (imgSrc !== FALLBACK_SPRITE_DATA_URI) setImgSrc(FALLBACK_SPRITE_DATA_URI);
      }}
    />
  );
}

/** Real in-game spiked Trap SVG (matches DungeonTile2D). */
function RealTrapSvg({ size = 32 }: { size?: number }) {
  return (
    <svg viewBox="0 0 44 44" width={size} height={size} fill="none" aria-hidden="true">
      <circle cx="22" cy="22" r="18" fill="rgba(255, 43, 89, 0.22)" stroke="#ff3b6b" strokeWidth="2.2" />
      <polygon
        points="22,6 25.5,14.5 34.5,11.5 28.5,19.5 36.5,25 27,25.5 28.5,35 22,29 15.5,35 17,25.5 7.5,25 15.5,19.5 9.5,11.5 18.5,14.5"
        fill="#ff3b6b"
        stroke="#ffd6e0"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <circle cx="22" cy="22" r="4.5" fill="#1a1236" stroke="#fde047" strokeWidth="1.8" />
    </svg>
  );
}

/** Real in-game Electric Blue Portal SVG (matches ExitPortal2D). */
function RealPortalSvg({ size = 34 }: { size?: number }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} fill="none" aria-hidden="true">
      <defs>
        <radialGradient id="tutPortalGrad" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#e0f2fe" />
          <stop offset="48%" stopColor="#38e4ff" />
          <stop offset="100%" stopColor="#1d4ed8" />
        </radialGradient>
      </defs>
      <circle cx="24" cy="24" r="20" fill="url(#tutPortalGrad)" stroke="#7dd3fc" strokeWidth="2" />
      <path
        d="M24 8 C34 8, 39 17, 35 28 C32 36, 20 38, 14 31 C10 25, 14 14, 23 14 C29 14, 31 21, 26 25"
        stroke="#e0f2fe"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <circle cx="24" cy="24" r="4.2" fill="#ffffff" />
    </svg>
  );
}

/** Real in-game Shadow Monster (?) SVG (matches MonsterSprite shadow tier). */
function RealShadowMonsterSvg({ size = 40 }: { size?: number }) {
  return (
    <svg viewBox="0 0 60 60" width={size} height={size} fill="none" aria-hidden="true">
      <circle
        cx="30"
        cy="30"
        r="21"
        fill="rgba(88, 28, 135, 0.28)"
        stroke="rgba(192, 132, 252, 0.55)"
        strokeWidth="1.6"
      />
      <path
        d="M15 44 C13 30, 18 15, 30 14 C42 15, 47 30, 45 44 L40 41 L35 46 L30 41 L25 46 L20 41 Z"
        fill="#14102b"
        stroke="#7e22ce"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M20 28 C21 20, 25 17, 30 17 C35 17, 39 20, 40 28 Z" fill="#2e1065" opacity="0.75" />
      <ellipse cx="24" cy="29" rx="3.2" ry="2.2" fill="#e879f9" />
      <ellipse cx="36" cy="29" rx="3.2" ry="2.2" fill="#e879f9" />
      <circle cx="24" cy="29" r="1.2" fill="#ffffff" />
      <circle cx="36" cy="29" r="1.2" fill="#ffffff" />
      <g transform="translate(46, 13)">
        <rect x="-11" y="-9" width="22" height="18" rx="6" fill="#2e1065" stroke="#c084fc" strokeWidth="1.8" />
        <text
          x="0"
          y="4.5"
          textAnchor="middle"
          fontFamily="'JetBrains Mono', monospace"
          fontWeight="700"
          fontSize="12.5"
          fill="#f3e8ff"
        >
          ?
        </text>
      </g>
    </svg>
  );
}

/** Real hidden dark fog rune glyph (matches StoneFogRune). */
function RealFogRuneSvg({ variant = 0 }: { variant?: number }) {
  const stroke = variant % 2 === 0 ? '#5fd4ea' : '#b77dff';
  return (
    <svg viewBox="0 0 36 36" width="24" height="24" fill="none" aria-hidden="true" opacity="0.58">
      <g transform="translate(18, 18)" stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {variant % 4 === 0 && (
          <>
            <polygon points="0,-9 9,0 0,9 -9,0" />
            <circle cx="0" cy="0" r="2" fill={stroke} stroke="none" />
          </>
        )}
        {variant % 4 === 1 && (
          <>
            <path d="M-7 -6 L7 -6 L-7 6 L7 6" />
            <path d="M0 -9 L0 9" opacity="0.65" />
          </>
        )}
        {variant % 4 === 2 && (
          <>
            <polygon points="0,-9 9,7 -9,7" />
            <path d="M-4 2 L4 2" />
          </>
        )}
        {variant % 4 === 3 && (
          <>
            <circle cx="0" cy="0" r="6" />
            <path d="M0 -10 L0 -7 M0 7 L0 10 M-10 0 L-7 0 M7 0 L10 0" />
          </>
        )}
      </g>
    </svg>
  );
}

/** Small 2x2 real-icon D-Pad illustration for Mobile Touch Mode in Slide 4. */
function MiniDpadSvg() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true">
      <path
        d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6V3z"
        fill="rgba(56, 228, 255, 0.2)"
        stroke="#67e8f9"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Real HUD attribute SVGs for Slide 6 (matching HeroHudOverlay & LevelUpModal). */
function AttributeIcon({ kind }: { kind: 'hp' | 'mp' | 'power' | 'perception' }) {
  if (kind === 'hp') {
    return (
      <svg viewBox="0 0 32 32" width="26" height="26" fill="none" aria-hidden="true">
        <path
          d="M16 27 C16 27 4.5 19.8 4.5 12 C4.5 8.2 7.5 5.4 11.2 5.4 C13.4 5.4 15.1 6.6 16 8.3 C16.9 6.6 18.6 5.4 20.8 5.4 C24.5 5.4 27.5 8.2 27.5 12 C27.5 19.8 16 27 16 27 Z"
          fill="#2ceaa3"
          stroke="#d1fae5"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (kind === 'mp') {
    return (
      <svg viewBox="0 0 32 32" width="26" height="26" fill="none" aria-hidden="true">
        <polygon
          points="16,3.5 26,16 16,28.5 6,16"
          fill="#8b5cf6"
          stroke="#67e8f9"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <polygon points="16,7.5 21.5,16 16,16" fill="#e9d5ff" opacity="0.7" />
      </svg>
    );
  }
  if (kind === 'power') {
    return (
      <svg viewBox="0 0 32 32" width="26" height="26" fill="none" aria-hidden="true">
        <path
          d="M7 25 L22.5 9.5 M17 7.5 L24.5 7.5 L24.5 15 M10.5 18 L14 21.5"
          stroke="#ff7597"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 32 32" width="26" height="26" fill="none" aria-hidden="true">
      <path
        d="M3.5 16 Q16 6.5 28.5 16 Q16 25.5 3.5 16 Z"
        stroke="#67e8f9"
        strokeWidth="2.4"
        fill="rgba(56, 228, 255, 0.16)"
      />
      <circle cx="16" cy="16" r="4.5" fill="#38e4ff" />
    </svg>
  );
}

export function TutorialModal({ onClose, isTouchMode = false }: TutorialModalProps) {
  const { t } = useI18n();
  const tut = t.tutorial;
  const pwrShort = t.inGame.powerShort;
  const [slideIndex, setSlideIndex] = useState(0);

  const slideMeta = [
    { eyebrow: tut.slide1.eyebrow, title: tut.slide1.title, subtitle: tut.slide1.subtitle },
    { eyebrow: tut.slide2.eyebrow, title: tut.slide2.title, subtitle: tut.slide2.subtitle },
    { eyebrow: tut.slide3.eyebrow, title: tut.slide3.title, subtitle: tut.slide3.subtitle },
    { eyebrow: tut.slide4.eyebrow, title: tut.slide4.title, subtitle: tut.slide4.subtitle },
    { eyebrow: tut.slide5.eyebrow, title: tut.slide5.title, subtitle: tut.slide5.subtitle },
    { eyebrow: tut.slide6.eyebrow, title: tut.slide6.title, subtitle: tut.slide6.subtitle },
    { eyebrow: tut.slide7.eyebrow, title: tut.slide7.title, subtitle: tut.slide7.subtitle },
  ];

  const current = slideMeta[slideIndex];
  const isFirst = slideIndex === 0;
  const isLast = slideIndex === TOTAL_SLIDES - 1;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight') {
        setSlideIndex((i) => Math.min(TOTAL_SLIDES - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        setSlideIndex((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const monsterThumb = (id: MonsterVisualId, alt: string, size = 38) => (
    <GameSpriteImg src={getMonsterSpritePath(id)} alt={alt} size={size} className="tut-real-sprite" />
  );

  return (
    <motion.div
      className="modal-fullscreen-backdrop is-tutorial-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        className="tutorial-card is-v2-tutorial"
        initial={{ scale: 0.95, y: 12, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.96, opacity: 0 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={tut.ariaLabel}
      >
        {/* Plain Top Eyebrow (NO bordered pill) + Clean Close */}
        <div className="tut-v2-header">
          <span className="tut-v2-eyebrow">
            {slideIndex + 1} / {TOTAL_SLIDES} · {current.eyebrow}
          </span>
          <button
            type="button"
            className="tut-close-btn"
            onClick={onClose}
            aria-label={tut.closeAria}
          >
            ✕
          </button>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={`tut-v2-slide-${slideIndex}`}
            className="tut-v2-body"
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            transition={{ duration: 0.16 }}
          >
            <h2 className="tut-v2-title">{current.title}</h2>
            <p className="tut-v2-subtitle">{current.subtitle}</p>

            {/* SLIDE 1 / 7 — GOAL: 5x2 Real Stone Mini-Map with Detour Around Trap to Portal */}
            {slideIndex === 0 && (
              <div className="tut-v2-stage tut-s1-wrap">
                <div className="tut-s1-board-shell">
                  <div className="tut-s1-grid">
                    {/* Row 0 */}
                    <div className="tut-stone-tile is-revealed is-path">
                      <GameSpriteImg
                        src={getHeroSpritePath('WARRIOR')}
                        alt={t.jobs.WARRIOR.name}
                        size={40}
                        className="tut-real-sprite"
                      />
                      <span className="tut-tile-tag is-hero">{tut.slide1.startTag}</span>
                    </div>
                    <div className="tut-stone-tile is-revealed is-path">
                      <span className="tut-radar-digit is-red">1</span>
                    </div>
                    <div className="tut-stone-tile is-trap-blocked">
                      <RealTrapSvg size={32} />
                      <span className="tut-tile-tag is-trap">{tut.slide1.trapTag}</span>
                    </div>
                    <div className="tut-stone-tile is-revealed is-path">
                      <span className="tut-radar-digit is-blue">1</span>
                    </div>
                    <div className="tut-stone-tile is-revealed is-portal-tile">
                      <RealPortalSvg size={38} />
                      <span className="tut-tile-tag is-portal">{tut.slide1.portalTag}</span>
                    </div>

                    {/* Row 1 */}
                    <div className="tut-stone-tile is-fog">
                      <RealFogRuneSvg variant={0} />
                    </div>
                    <div className="tut-stone-tile is-revealed is-path">
                      <span className="tut-radar-digit is-red">1</span>
                    </div>
                    <div className="tut-stone-tile is-revealed is-path">
                      <span className="tut-radar-digit is-red">1</span>
                    </div>
                    <div className="tut-stone-tile is-revealed is-path">
                      <span className="tut-radar-digit is-blue">1</span>
                    </div>
                    <div className="tut-stone-tile is-fog">
                      <RealFogRuneSvg variant={2} />
                    </div>
                  </div>

                  {/* Crisp SVG dashed emerald detour arrow routing AROUND the trap (row 0 -> row 1 -> row 0) */}
                  <svg
                    className="tut-s1-detour-overlay"
                    viewBox="0 0 360 144"
                    preserveAspectRatio="none"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M 52 36 L 108 36 L 108 108 L 252 108 L 252 36 L 302 36"
                      stroke="#2ceaa3"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeDasharray="6 5"
                    />
                    <polygon points="310,36 299,29 299,43" fill="#2ceaa3" />
                  </svg>
                </div>

                <div className="tut-s1-caption">{tut.slide1.detourCaption}</div>
                <div className="tut-s1-tip">{tut.slide1.tipLine}</div>
              </div>
            )}

            {/* SLIDE 2 / 7 — RADAR: Real 3x3 Stone Tiles + 3 Base Colors + Color-Dot Mixes */}
            {slideIndex === 1 && (
              <div className="tut-s2-layout">
                <div className="tut-s2-left">
                  <div className="tut-s2-grid3">
                    {/* Top-left: Hidden Slime Danger (red outline) */}
                    <div className="tut-stone-tile is-fog is-peek-red">
                      {monsterThumb('slime', 'Slime', 34)}
                    </div>
                    <div className="tut-stone-tile is-fog">
                      <RealFogRuneSvg variant={1} />
                    </div>
                    <div className="tut-stone-tile is-fog">
                      <RealFogRuneSvg variant={2} />
                    </div>

                    <div className="tut-stone-tile is-fog">
                      <RealFogRuneSvg variant={3} />
                    </div>
                    {/* Center: Revealed Stone Tile with Orange 2 */}
                    <div className="tut-stone-tile is-revealed is-center-orange">
                      <span className="tut-radar-digit is-orange">2</span>
                    </div>
                    <div className="tut-stone-tile is-fog">
                      <RealFogRuneSvg variant={0} />
                    </div>

                    <div className="tut-stone-tile is-fog">
                      <RealFogRuneSvg variant={2} />
                    </div>
                    <div className="tut-stone-tile is-fog">
                      <RealFogRuneSvg variant={1} />
                    </div>
                    {/* Bottom-right: Hidden Potion Loot (yellow outline) */}
                    <div className="tut-stone-tile is-fog is-peek-yellow">
                      <ConsumableGlyph itemId="health_potion" size={28} />
                    </div>
                  </div>
                  <div className="tut-s2-grid-caption">{tut.slide2.gridCaption}</div>
                </div>

                <div className="tut-s2-right">
                  <div className="tut-s2-section-label">{tut.slide2.primariesHeading}</div>
                  <div className="tut-s2-primaries">
                    <div className="tut-s2-prim-row is-red">
                      <span className="tut-s2-prim-icon">
                        <RealTrapSvg size={22} />
                      </span>
                      <span className="tut-color-dot is-red" />
                      <span>{tut.slide2.redLabel}</span>
                    </div>
                    <div className="tut-s2-prim-row is-yellow">
                      <span className="tut-s2-prim-icon">
                        <ConsumableGlyph itemId="health_potion" size={22} />
                      </span>
                      <span className="tut-color-dot is-yellow" />
                      <span>{tut.slide2.yellowLabel}</span>
                    </div>
                    <div className="tut-s2-prim-row is-blue">
                      <span className="tut-s2-prim-icon">
                        <RealPortalSvg size={22} />
                      </span>
                      <span className="tut-color-dot is-blue" />
                      <span>{tut.slide2.blueLabel}</span>
                    </div>
                  </div>

                  <div className="tut-s2-section-label">{tut.slide2.mixesHeading}</div>
                  <div className="tut-s2-mixes">
                    <div className="tut-s2-mix-row">
                      <span className="tut-mix-dots">
                        <span className="tut-dot-mini is-red" />
                        <span className="tut-dot-mini is-yellow" />
                        <span className="tut-mix-arrow">→</span>
                        <span className="tut-dot-mini is-orange" />
                      </span>
                      <span>{tut.slide2.mixOrange}</span>
                    </div>
                    <div className="tut-s2-mix-row">
                      <span className="tut-mix-dots">
                        <span className="tut-dot-mini is-red" />
                        <span className="tut-dot-mini is-blue" />
                        <span className="tut-mix-arrow">→</span>
                        <span className="tut-dot-mini is-purple" />
                      </span>
                      <span>{tut.slide2.mixPurple}</span>
                    </div>
                    <div className="tut-s2-mix-row">
                      <span className="tut-mix-dots">
                        <span className="tut-dot-mini is-yellow" />
                        <span className="tut-dot-mini is-blue" />
                        <span className="tut-mix-arrow">→</span>
                        <span className="tut-dot-mini is-green" />
                      </span>
                      <span>{tut.slide2.mixGreen}</span>
                    </div>
                    <div className="tut-s2-mix-row">
                      <span className="tut-mix-dots">
                        <span className="tut-dot-mini is-red" />
                        <span className="tut-dot-mini is-yellow" />
                        <span className="tut-dot-mini is-blue" />
                        <span className="tut-mix-arrow">→</span>
                        <span className="tut-dot-mini is-white" />
                      </span>
                      <span>{tut.slide2.mixWhite}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* SLIDE 3 / 7 — HAZARDS: Traps vs Monsters */}
            {slideIndex === 2 && (
              <div className="tut-s3-grid">
                <div className="tut-s3-card is-trap">
                  <div className="tut-s3-top">
                    <div className="tut-stone-tile is-revealed is-s3-tile is-trap-tile">
                      <RealTrapSvg size={38} />
                    </div>
                    <div className="tut-s3-head-copy">
                      <strong>{tut.slide3.trapTitle}</strong>
                      <span className="tut-s3-tag is-trap">{tut.slide3.trapTag}</span>
                    </div>
                  </div>
                  <ul className="tut-s3-points">
                    <li>{tut.slide3.trapStep}</li>
                    <li className="is-good">{tut.slide3.trapSolve}</li>
                  </ul>
                </div>

                <div className="tut-s3-card is-monster">
                  <div className="tut-s3-top">
                    <div className="tut-stone-tile is-revealed is-s3-tile">
                      {monsterThumb('goblin', 'Goblin', 42)}
                      <span className="tut-pwr-pill is-warn">{pwrShort} 2</span>
                    </div>
                    <div className="tut-s3-head-copy">
                      <strong>{tut.slide3.monsterTitle}</strong>
                      <span className="tut-s3-tag is-monster">{tut.slide3.monsterTag}</span>
                    </div>
                  </div>
                  <ul className="tut-s3-points">
                    <li>{tut.slide3.monsterStep}</li>
                    <li className="is-good">{tut.slide3.monsterSolve}</li>
                  </ul>
                </div>
              </div>
            )}

            {/* SLIDE 4 / 7 — CONTROLS: Adaptive PC vs Mobile Touch Mode */}
            {slideIndex === 3 && (
              <div className="tut-s4-grid">
                <div className="tut-s4-card is-move">
                  <div className="tut-s4-icon-box">
                    <GameSpriteImg
                      src={getHeroSpritePath('WARRIOR')}
                      alt={t.jobs.WARRIOR.name}
                      size={36}
                      className="tut-real-sprite"
                    />
                  </div>
                  <div className="tut-s4-content">
                    <div className="tut-s4-head">
                      <strong>{tut.slide4.moveTitle}</strong>
                      <span className="tut-s4-ctrl-badge is-cyan">
                        {isTouchMode && <MiniDpadSvg />}
                        <span>{isTouchMode ? tut.slide4.moveTouchBadge : tut.slide4.movePcBadge}</span>
                      </span>
                    </div>
                    <p>{tut.slide4.moveDesc}</p>
                  </div>
                </div>

                <div className="tut-s4-card is-disarm">
                  <div className="tut-s4-icon-box">
                    <LockpickDockIcon size={32} />
                  </div>
                  <div className="tut-s4-content">
                    <div className="tut-s4-head">
                      <strong>{tut.slide4.disarmTitle}</strong>
                      <span className="tut-s4-ctrl-badge is-gold">
                        {!isTouchMode && <MouseHintIcon side="left" width={12} height={15} />}
                        <span>
                          {isTouchMode ? tut.slide4.disarmTouchBadge : tut.slide4.disarmPcBadge}
                        </span>
                      </span>
                    </div>
                    <p>{tut.slide4.disarmDesc}</p>
                  </div>
                </div>

                <div className="tut-s4-card is-rune">
                  <div className="tut-s4-icon-box">
                    <RuneIcon size={34} />
                  </div>
                  <div className="tut-s4-content">
                    <div className="tut-s4-head">
                      <strong>{tut.slide4.runeTitle}</strong>
                      <span className="tut-s4-ctrl-badge is-violet">
                        {!isTouchMode && <MouseHintIcon side="right" width={12} height={15} />}
                        <span>{isTouchMode ? tut.slide4.runeTouchBadge : tut.slide4.runePcBadge}</span>
                      </span>
                    </div>
                    <p>{tut.slide4.runeDesc}</p>
                  </div>
                </div>

                <div className="tut-s4-card is-items">
                  <div className="tut-s4-icon-box">
                    <ConsumableGlyph itemId="health_potion" size={32} />
                  </div>
                  <div className="tut-s4-content">
                    <div className="tut-s4-head">
                      <strong>{tut.slide4.itemsTitle}</strong>
                      <span className="tut-s4-ctrl-badge is-green">
                        <span>{isTouchMode ? tut.slide4.itemsTouchBadge : tut.slide4.itemsPcBadge}</span>
                      </span>
                    </div>
                    <p>{tut.slide4.itemsDesc}</p>
                  </div>
                </div>
              </div>
            )}

            {/* SLIDE 5 / 7 — VISUAL COMBAT & 3 DETECTION TIERS (Zero Formulas) */}
            {slideIndex === 4 && (
              <div className="tut-s5-stack">
                {/* Block 1: 2 Visual Combat Mini-Scenes */}
                <div className="tut-s5-block">
                  <div className="tut-s5-heading">{tut.slide5.combatHeading}</div>
                  <div className="tut-s5-combat-grid">
                    {/* Win Scene */}
                    <div className="tut-s5-scene is-win">
                      <div className="tut-s5-duel">
                        <div className="tut-s5-actor">
                          <GameSpriteImg
                            src={getHeroSpritePath('WARRIOR')}
                            alt={t.jobs.WARRIOR.name}
                            size={34}
                            className="tut-real-sprite"
                          />
                          <span className="tut-pwr-pill is-win">{pwrShort} 3</span>
                        </div>
                        <span className="tut-s5-vs">vs</span>
                        <div className="tut-s5-actor">
                          {monsterThumb('goblin', 'Goblin', 34)}
                          <span className="tut-pwr-pill is-win">{pwrShort} 2</span>
                        </div>
                      </div>
                      <div className="tut-s5-verdict is-win">{tut.slide5.winVerdict}</div>
                    </div>

                    {/* Bounce & Weaken Scene */}
                    <div className="tut-s5-scene is-lose">
                      <div className="tut-s5-duel">
                        <div className="tut-s5-actor">
                          <GameSpriteImg
                            src={getHeroSpritePath('WARRIOR')}
                            alt={t.jobs.WARRIOR.name}
                            size={34}
                            className="tut-real-sprite"
                          />
                          <span className="tut-pwr-pill is-lose">{pwrShort} 2</span>
                        </div>
                        <span className="tut-s5-vs">vs</span>
                        <div className="tut-s5-actor">
                          {monsterThumb('golem', 'Golem', 34)}
                          <span className="tut-pwr-pill is-lose">{pwrShort} 4</span>
                        </div>
                      </div>
                      <div className="tut-s5-verdict is-lose">{tut.slide5.loseVerdict}</div>
                    </div>
                  </div>
                </div>

                {/* Block 2: 3 Real Detection Tiles in a Row */}
                <div className="tut-s5-block">
                  <div className="tut-s5-heading">{tut.slide5.detectionHeading}</div>
                  <div className="tut-s5-detect-row">
                    <div className="tut-s5-tier">
                      <div className="tut-stone-tile is-fog is-s5-tile">
                        <RealFogRuneSvg variant={0} />
                      </div>
                      <strong>{tut.slide5.hiddenLabel}</strong>
                      <small>{tut.slide5.hiddenNote}</small>
                    </div>

                    <span className="tut-s5-arrow">→</span>

                    <div className="tut-s5-tier">
                      <div className="tut-stone-tile is-revealed is-s5-tile">
                        <RealShadowMonsterSvg size={40} />
                      </div>
                      <strong>{tut.slide5.shadowLabel}</strong>
                      <small>{tut.slide5.shadowNote}</small>
                    </div>

                    <span className="tut-s5-arrow">→</span>

                    <div className="tut-s5-tier">
                      <div className="tut-stone-tile is-revealed is-s5-tile">
                        {monsterThumb('goblin', 'Goblin', 38)}
                        <span className="tut-pwr-pill is-win">{pwrShort} 2</span>
                      </div>
                      <strong>{tut.slide5.revealedLabel}</strong>
                      <small>{tut.slide5.revealedNote}</small>
                    </div>
                  </div>
                  <div className="tut-s5-tip">{tut.slide5.detectionTip}</div>
                </div>
              </div>
            )}

            {/* SLIDE 6 / 7 — THE 4 ATTRIBUTES (2x2 Grid with Real HUD SVGs) */}
            {slideIndex === 5 && (
              <div className="tut-s6-grid">
                <div className="tut-s6-card is-hp">
                  <div className="tut-s6-icon-ring is-hp">
                    <AttributeIcon kind="hp" />
                  </div>
                  <div className="tut-s6-copy">
                    <strong>{tut.slide6.hpName}</strong>
                    <p>{tut.slide6.hpDesc}</p>
                  </div>
                </div>

                <div className="tut-s6-card is-mp">
                  <div className="tut-s6-icon-ring is-mp">
                    <AttributeIcon kind="mp" />
                  </div>
                  <div className="tut-s6-copy">
                    <strong>{tut.slide6.mpName}</strong>
                    <p>{tut.slide6.mpDesc}</p>
                  </div>
                </div>

                <div className="tut-s6-card is-power">
                  <div className="tut-s6-icon-ring is-power">
                    <AttributeIcon kind="power" />
                  </div>
                  <div className="tut-s6-copy">
                    <strong>{tut.slide6.powerName}</strong>
                    <p>{tut.slide6.powerDesc}</p>
                  </div>
                </div>

                <div className="tut-s6-card is-perception">
                  <div className="tut-s6-icon-ring is-perception">
                    <AttributeIcon kind="perception" />
                  </div>
                  <div className="tut-s6-copy">
                    <strong>{tut.slide6.perceptionName}</strong>
                    <p>{tut.slide6.perceptionDesc}</p>
                  </div>
                </div>
              </div>
            )}

            {/* SLIDE 7 / 7 — 4 CLASSES WITH REAL PORTRAITS & LV 2 / 4 / 7 PROGRESSION */}
            {slideIndex === 6 && (
              <div className="tut-s7-wrap">
                <div className="tut-s7-jobs-grid">
                  {JOB_LIST.map((job) => {
                    const jobCopy = t.jobs[job.id as JobId];
                    return (
                      <div key={job.id} className={`tut-s7-job-card is-${job.id.toLowerCase()}`}>
                        <div className="tut-s7-portrait">
                          <GameSpriteImg
                            src={getHeroPortraitPath(job.id)}
                            alt={jobCopy.name}
                            size={44}
                            className="tut-real-sprite"
                          />
                        </div>
                        <strong>{jobCopy.name}</strong>
                        <span className="tut-s7-bonus">{jobCopy.bonusShort}</span>
                      </div>
                    );
                  })}
                </div>

                <div className="tut-s7-progression">
                  <div className="tut-s7-step is-lv2">
                    <strong>{tut.slide7.lv2Tag}</strong>
                    <span>{tut.slide7.lv2Desc}</span>
                  </div>
                  <span className="tut-s7-arrow">→</span>
                  <div className="tut-s7-step is-lv4">
                    <strong>{tut.slide7.lv4Tag}</strong>
                    <span>{tut.slide7.lv4Desc}</span>
                  </div>
                  <span className="tut-s7-arrow">→</span>
                  <div className="tut-s7-step is-lv7">
                    <strong>{tut.slide7.lv7Tag}</strong>
                    <span>{tut.slide7.lv7Desc}</span>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Clean Footer Navigation */}
        <div className="tut-footer-nav">
          <button
            type="button"
            className="tut-nav-btn"
            disabled={isFirst}
            onClick={() => setSlideIndex((i) => Math.max(0, i - 1))}
          >
            {tut.prevBtn}
          </button>

          <div className="tut-dots-row" role="tablist" aria-label={tut.ariaLabel}>
            {slideMeta.map((slide, idx) => (
              <button
                key={slide.eyebrow}
                type="button"
                role="tab"
                aria-selected={idx === slideIndex}
                className={`tut-dot ${idx === slideIndex ? 'is-active' : ''}`}
                onClick={() => setSlideIndex(idx)}
                aria-label={tut.slideDotAria(idx + 1, slide.title)}
              />
            ))}
          </div>

          {isLast ? (
            <button type="button" className="tut-nav-btn is-primary" onClick={onClose}>
              {tut.playBtn}
            </button>
          ) : (
            <button
              type="button"
              className="tut-nav-btn is-primary"
              onClick={() => setSlideIndex((i) => Math.min(TOTAL_SLIDES - 1, i + 1))}
            >
              {tut.nextBtn}
            </button>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
