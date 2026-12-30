import { AnimatePresence, motion } from 'framer-motion';
import { memo, useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import {
  FALLBACK_SPRITE_DATA_URI,
  MOVEMENT_BALANCE,
  getHeroSpritePath,
} from '../engine';
import type { Coord, HeroFacing, JobId, MonsterVisualId } from '../engine';
import { TILE_PITCH, TILE_SIZE } from './DungeonTile2D';

export type CombatPhase = 'attack' | 'resolve';

export interface ActiveCombatSequence {
  id: number;
  outcome: 'victory' | 'bounce';
  phase: CombatPhase;
  heroFrom: Coord;
  monsterAt: Coord;
  monsterVisualId: MonsterVisualId;
  monsterName: string;
  shieldBroken: boolean;
  durationMs: number;
}

export interface PowerCastPulse {
  id: number;
  job: JobId;
}

interface HeroAvatarProps {
  job: JobId;
  /** Visual grid coordinate. */
  visualPosition: Coord;
  facing: HeroFacing;
  hasShield: boolean;
  walkPulse: number;
  damagePulse: number;
  rollbackPulse?: number;
  shieldBreakPulse: number;
  powerCastPulse: PowerCastPulse | null;
  combatSequence: ActiveCombatSequence | null;
  isDefeated: boolean;
  isShadowCloaked?: boolean;
  /** Hito 6B: Spectral Ghost Mode visual (semi-transparent violet aura). */
  isGhost?: boolean;
  /** Hito 6B MP: Optional floating player name badge above sprite. */
  nameTag?: string;
  /** Hito 6B MP: Soft torchlight enabled only for local hero to keep board crisp. */
  showTorchlight?: boolean;
  /** v0.14.15: Renders the floating class-tinted chevron above the local player's hero. */
  isLocalHero?: boolean;
}

const JOB_AURA_COLOR: Record<
  JobId,
  { stroke: string; fill: string; rim: string; pedestalFill: string }
> = {
  WARRIOR: {
    stroke: '#ff4d79',
    fill: 'rgba(255, 59, 107, 0.25)',
    rim: '#FF8A8A',
    pedestalFill: 'rgba(255, 77, 121, 0.16)',
  },
  ROGUE: {
    stroke: '#2ceaa3',
    fill: 'rgba(44, 234, 163, 0.24)',
    rim: '#6EE7B7',
    pedestalFill: 'rgba(44, 234, 163, 0.16)',
  },
  MAGE: {
    stroke: '#c084fc',
    fill: 'rgba(168, 85, 247, 0.28)',
    rim: '#C4B5FD',
    pedestalFill: 'rgba(196, 181, 253, 0.18)',
  },
  CLERIC: {
    stroke: '#fde047',
    fill: 'rgba(253, 224, 71, 0.26)',
    rim: '#FDE68A',
    pedestalFill: 'rgba(253, 230, 138, 0.18)',
  },
};

/**
 * Pure geometric Sticker Rim silhouette drawn immediately behind `<image href={spriteHref} />`
 * using the exact 64×64 coordinate space (`54 / 64 = 0.84375`).
 * Zero SVG filters or blur (Hito 8D safe).
 */
function HeroStickerRim({ job, color }: { job: JobId; color: string }) {
  const rimProps = {
    fill: color,
    stroke: color,
    strokeWidth: 4.6,
    strokeLinejoin: 'round' as const,
    strokeLinecap: 'round' as const,
  };

  return (
    <g transform="translate(-27, -30) scale(0.84375)" pointerEvents="none" aria-hidden="true">
      {job === 'WARRIOR' && (
        <>
          <path d="M21 15 C20 9, 25 5, 32 5 C39 5, 44 9, 43 15 L44 25 L20 25 Z" {...rimProps} />
          <path d="M18 25 C8 22, 4 30, 8 42 L15 39 L12 54 L30 48 L36 52 L54 44 L48 26 Z" {...rimProps} />
          <path d="M14 35 L12 43 L19 45 L20 58 L29 59 L35 55 L35 59 L46 59 L44 45 L52 43 L50 35 Z" {...rimProps} />
          <g transform="rotate(-48 39 42)">
            <polygon points="36.2,6 39,2 41.8,6 41.5,38 36.5,38" {...rimProps} />
            <rect x="33" y="37" width="12" height="3.8" rx="1.2" {...rimProps} />
          </g>
        </>
      )}
      {job === 'ROGUE' && (
        <>
          <path d="M20 26 C18 16, 23 7, 32 5 C41 7, 46 16, 44 26 L39 29 L25 29 Z" {...rimProps} />
          <g transform="rotate(-32 21 18)">
            <rect x="18" y="6" width="6" height="14" rx="1.4" {...rimProps} />
          </g>
          <path d="M22 24 L14 54 L28 50 L36 53 L56 48 L48 24 Z" {...rimProps} />
          <path d="M21 28 L12 39 L17 44 L21 58 L29 58 L35 50 L36 58 L43 58 L46 43 L50 38 L43 28 Z" {...rimProps} />
          <g transform="rotate(36 11 45)">
            <polygon points="9,44 13,44 11,58" {...rimProps} />
          </g>
        </>
      )}
      {job === 'MAGE' && (
        <>
          <path d="M20 16 L27 6 L39 2 L35 8 L44 16 Z" {...rimProps} />
          <ellipse cx="32" cy="17.5" rx="20" ry="4.5" {...rimProps} />
          <path d="M35 13 C42 9, 46 5, 48 3 C45 7, 43 12, 37 15 Z" {...rimProps} />
          <circle cx="51" cy="16" r="6.2" {...rimProps} />
          <path d="M18 28 L8 42 L15 44 L11 53 L26 48 L42 52 L50 44 L44 28 Z" {...rimProps} />
          <path d="M21 54 L28 54 L27 59 L17 59 Z M36 54 L43 54 L47 59 L37 59 Z" {...rimProps} />
          <path d="M46 57 L52 19" {...rimProps} fill="none" strokeWidth={5.6} />
        </>
      )}
      {job === 'CLERIC' && (
        <>
          <path d="M21 26 C20 14, 24 7, 32 6 C40 7, 44 14, 43 26 L38 29 L26 29 Z" {...rimProps} />
          <path d="M18 26 L11 49 L23 47 L28 56 L36 56 L41 47 L53 49 L46 26 Z" {...rimProps} />
          <path d="M21 54 L29 54 L32 58 L35 54 L43 54 L43 58 L21 58 Z" {...rimProps} />
          <g transform="rotate(-14 11 28)">
            <polygon points="4,22 11,25 18,22 18,33 11,36 4,33" {...rimProps} />
          </g>
          <rect x="50.2" y="6" width="5.6" height="17" rx="1.2" {...rimProps} />
          <rect x="46" y="11" width="14" height="5.2" rx="1.2" {...rimProps} />
          <line x1="53" y1="58" x2="53" y2="16" {...rimProps} strokeWidth={5.6} />
        </>
      )}
    </g>
  );
}

const SHIELD_SHARDS = [
  { angle: 0, dist: 38 },
  { angle: 45, dist: 34 },
  { angle: 90, dist: 36 },
  { angle: 135, dist: 34 },
  { angle: 180, dist: 38 },
  { angle: 225, dist: 35 },
  { angle: 270, dist: 36 },
  { angle: 315, dist: 34 },
];

function getFacingRotation(facing: HeroFacing): number {
  switch (facing) {
    case 'UP':
      return -90;
    case 'RIGHT':
      return 0;
    case 'DOWN':
      return 90;
    case 'LEFT':
      return 180;
  }
}

/**
 * Top-down 2D Kurzgesagt Hero with strict separation of concerns:
 * 1. Outer `<motion.g animate={{ x, y }}>` owns ONLY grid X/Y positioning (`translate`).
 * 2. Inner `<g className="hero-anim-...">` owns pure CSS `@keyframes` animations:
 *    - Idle breathing/float (`.hero-anim-idle`)
 *    - Walking cycle with lateral sway & vertical bounce (`.hero-anim-walk`) synced to `stepCooldownMs`
 *    - In-place combat lunge strike (`.hero-anim-strike`) directed toward enemy tile
 *    - In-place hurt recoil & red flash (`.hero-anim-hurt`)
 */
function HeroAvatarInner({
  job,
  visualPosition,
  facing,
  hasShield,
  walkPulse,
  damagePulse,
  rollbackPulse = 0,
  shieldBreakPulse,
  powerCastPulse,
  combatSequence,
  isDefeated,
  isShadowCloaked = false,
  isGhost = false,
  nameTag,
  showTorchlight = true,
  isLocalHero = false,
}: HeroAvatarProps) {
  const [spriteHref, setSpriteHref] = useState<string>(() => getHeroSpritePath(job));
  const [isWalking, setIsWalking] = useState<boolean>(false);
  const [hurtFlash, setHurtFlash] = useState<boolean>(false);
  const [rollbackFlash, setRollbackFlash] = useState<boolean>(false);

  useEffect(() => {
    setSpriteHref(getHeroSpritePath(job));
  }, [job]);

  const cx = visualPosition.col * TILE_PITCH + TILE_SIZE / 2;
  const cy = visualPosition.row * TILE_PITCH + TILE_SIZE / 2;

  const lastHorizontalRef = useRef<'LEFT' | 'RIGHT'>('RIGHT');
  if (facing === 'LEFT' || facing === 'RIGHT') {
    lastHorizontalRef.current = facing;
  }
  const spriteScaleX = lastHorizontalRef.current === 'LEFT' ? -1 : 1;

  // Walk cycle state synced cleanly with MOVEMENT_BALANCE.stepCooldownMs
  const walkDurationMs = Math.max(220, MOVEMENT_BALANCE.stepCooldownMs + 95);
  useEffect(() => {
    if (walkPulse <= 0) return;
    setIsWalking(true);
    const timer = window.setTimeout(() => setIsWalking(false), walkDurationMs);
    return () => window.clearTimeout(timer);
  }, [walkPulse, walkDurationMs]);

  // Hurt flash state (triggered on trap hit or combat bounce Phase 2)
  useEffect(() => {
    if (damagePulse <= 0) return;
    setHurtFlash(true);
    const timer = window.setTimeout(() => setHurtFlash(false), 480);
    return () => window.clearTimeout(timer);
  }, [damagePulse]);

  // Hito 8D: Brief collision/rollback micro-shake + amber flash when server rejects a predicted step
  useEffect(() => {
    if (rollbackPulse <= 0) return;
    setRollbackFlash(true);
    const timer = window.setTimeout(() => setRollbackFlash(false), 240);
    return () => window.clearTimeout(timer);
  }, [rollbackPulse]);

  // Compute strike vector for Phase 1 in-place combat attack lunge
  let strikeX = 0;
  let strikeY = 0;
  if (combatSequence && combatSequence.phase === 'attack') {
    const dirCol = Math.sign(combatSequence.monsterAt.col - combatSequence.heroFrom.col);
    const dirRow = Math.sign(combatSequence.monsterAt.row - combatSequence.heroFrom.row);
    strikeX = dirCol * 24;
    strikeY = dirRow * 24;
  }

  const isStriking = combatSequence?.phase === 'attack';
  const isCombatHurt =
    combatSequence?.outcome === 'bounce' && combatSequence.phase === 'resolve';
  const isHurtAnim = hurtFlash || isCombatHurt;

  let animClass = 'hero-anim-idle';
  if (isGhost) {
    animClass = 'monster-anim-float';
  } else if (isDefeated) {
    animClass = 'hero-anim-defeated';
  } else if (isStriking) {
    animClass = 'hero-anim-strike';
  } else if (isHurtAnim) {
    animClass = 'hero-anim-hurt';
  } else if (rollbackFlash) {
    animClass = 'hero-anim-rollback';
  } else if (isWalking) {
    animClass = 'hero-anim-walk';
  }

  const animKey = isStriking
    ? `strike-${combatSequence.id}`
    : isHurtAnim
      ? `hurt-${damagePulse}-${combatSequence?.id ?? 0}`
      : rollbackFlash
        ? `rollback-${rollbackPulse}`
        : isWalking
          ? `walk-${walkPulse}`
          : 'idle';

  const animStyle = {
    '--walk-duration': `${walkDurationMs}ms`,
    '--strike-x': `${strikeX}px`,
    '--strike-y': `${strikeY}px`,
    '--strike-duration': `${Math.round((combatSequence?.durationMs ?? 1400) * 0.38)}ms`,
  } as CSSProperties;

  const jobAura = JOB_AURA_COLOR[job];

  return (
    /* Layer 1: GPU-accelerated Position Container ONLY (translate3d with crisp ~90ms transition) */
    <motion.g
      pointerEvents="none"
      initial={false}
      animate={{ x: cx, y: cy }}
      transformTemplate={({ x, y }) => `translate3d(${x ?? 0}, ${y ?? 0}, 0)`}
      style={{ willChange: 'transform', opacity: isShadowCloaked ? 0.82 : 1 }}
      transition={{
        duration: 0.09,
        ease: 'easeOut',
      }}
    >
      {/* Hito 8D: Subtle collision/rollback ring flash */}
      {rollbackFlash && (
        <circle
          cx="0"
          cy="0"
          r="24"
          fill="rgba(253, 224, 71, 0.2)"
          stroke="#fde047"
          strokeWidth="2.4"
        />
      )}
      {/* Soft radial torchlight illumination (local hero) */}
      {showTorchlight && !isGhost && (
        <circle cx="0" cy="0" r="145" fill="url(#heroLightGrad)" />
      )}

      {/* Ghost Mode Spectral Halo */}
      {isGhost && (
        <circle
          cx="0"
          cy="-2"
          r="25"
          fill="rgba(168, 85, 247, 0.2)"
          stroke="#c084fc"
          strokeWidth="1.8"
          strokeDasharray="5 4"
          className="monster-spirit-glow"
        />
      )}

      {isShadowCloaked && (
        <path
          d="M0 -34 L20 -23 L17 8 L0 22 L-17 8 L-20 -23 Z"
          fill="rgba(52, 211, 153, 0.12)"
          stroke="rgba(167, 243, 208, 0.72)"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      )}

      {/* Job-colored Power Cast Energy Wave */}
      <AnimatePresence>
        {powerCastPulse && (
          <g key={`cast-${powerCastPulse.id}`}>
            <motion.circle
              cx="0"
              cy="0"
              r="18"
              fill={jobAura.fill}
              stroke={jobAura.stroke}
              strokeWidth="3.2"
              initial={{ scale: 0.4, opacity: 0.95 }}
              animate={{ scale: 2.9, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.58, ease: 'easeOut' }}
            />
            <motion.circle
              cx="0"
              cy="0"
              r="14"
              fill="none"
              stroke="#ffffff"
              strokeWidth="2"
              initial={{ scale: 0.5, opacity: 0.9 }}
              animate={{ scale: 2.2, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.44, ease: 'easeOut' }}
            />
          </g>
        )}
      </AnimatePresence>

      {/* Shield Shatter Burst Effect when Shield absorbs damage */}
      <AnimatePresence>
        {shieldBreakPulse > 0 && (
          <g key={`shbreak-${shieldBreakPulse}`}>
            <motion.circle
              cx="0"
              cy="-2"
              r="25"
              fill="rgba(56, 228, 255, 0.25)"
              stroke="#7ae7ff"
              strokeWidth="3.5"
              initial={{ scale: 0.9, opacity: 1 }}
              animate={{ scale: 2.15, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.48, ease: 'easeOut' }}
            />
            {SHIELD_SHARDS.map((shard) => {
              const rad = (shard.angle * Math.PI) / 180;
              return (
                <motion.polygon
                  key={shard.angle}
                  points="0,-5 4,0 0,5 -4,0"
                  fill="#67e8f9"
                  stroke="#ffffff"
                  strokeWidth="0.9"
                  initial={{ x: 0, y: -2, scale: 1, opacity: 1, rotate: 0 }}
                  animate={{
                    x: Math.cos(rad) * shard.dist,
                    y: Math.sin(rad) * shard.dist - 2,
                    scale: 0.2,
                    opacity: 0,
                    rotate: 110,
                  }}
                  transition={{ duration: 0.46, ease: 'easeOut' }}
                />
              );
            })}
          </g>
        )}
      </AnimatePresence>

      {/* Subtle 4-directional facing chevron pointer */}
      {!isDefeated && (
        <motion.g
          initial={false}
          animate={{ rotate: getFacingRotation(facing) }}
          transition={{ type: 'spring', stiffness: 420, damping: 28 }}
        >
          <polygon
            points="27,0 21,-5 22.8,0 21,5"
            fill="#67e8f9"
            stroke="#082f49"
            strokeWidth="1"
            opacity="0.9"
          />
        </motion.g>
      )}

      {/* v0.14.15: Subtle current-tile inner border highlight (hidden in Ghost/Defeated) */}
      {!isGhost && !isDefeated && (
        <rect
          x={-TILE_SIZE / 2 + 2}
          y={-TILE_SIZE / 2 + 2}
          width={TILE_SIZE - 4}
          height={TILE_SIZE - 4}
          rx="8"
          fill="none"
          stroke={jobAura.rim}
          strokeWidth="1.5"
          opacity="0.68"
        />
      )}

      {/* Ground shadow (reacts to walking bounce) */}
      <ellipse
        cx="0"
        cy="18"
        rx="16"
        ry="6.5"
        fill="rgba(10, 11, 32, 0.48)"
        className={isWalking ? 'hero-shadow-walk' : ''}
        style={animStyle}
      />

      {/* v0.14.15: Tactical Double-Ring Hero Pedestal under feet (distinct from enemy trait rings, hidden in Ghost) */}
      {!isGhost && !isDefeated && (
        <g pointerEvents="none" aria-hidden="true">
          <ellipse
            cx="0"
            cy="17"
            rx="20.5"
            ry="8.6"
            fill={jobAura.pedestalFill}
            stroke={jobAura.stroke}
            strokeWidth="1.8"
          />
          <ellipse
            cx="0"
            cy="17"
            rx="15"
            ry="5.8"
            fill="none"
            stroke="rgba(255, 255, 255, 0.8)"
            strokeWidth="1.1"
          />
          {/* 4 crisp cardinal ticks */}
          <line x1="0" y1="7" x2="0" y2="10.2" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="0" y1="23.8" x2="0" y2="27" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="-22.2" y1="17" x2="-18.6" y2="17" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="18.6" y1="17" x2="22.2" y2="17" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" />
        </g>
      )}

      {/* Pulsing Blue Energy Barrier Aura when hero.shield > 0 (rendered above pedestal) */}
      <AnimatePresence>
        {hasShield && (
          <motion.g
            key="blue-shield-aura"
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 1.45, opacity: 0, transition: { duration: 0.22 } }}
          >
            <circle
              cx="0"
              cy="-2"
              r="26"
              fill="rgba(56, 189, 248, 0.16)"
              stroke="#38e4ff"
              strokeWidth="2.2"
              className="shield-barrier-pulse"
            />
            <circle
              cx="0"
              cy="-2"
              r="29"
              fill="none"
              stroke="#bae6fd"
              strokeWidth="1.4"
              strokeDasharray="8 6"
              className="shield-barrier-spin"
              opacity="0.72"
            />
          </motion.g>
        )}
      </AnimatePresence>

      {/* Layer 2: Dedicated CSS @keyframes Animation Container (isolated from grid translate) */}
      <g
        key={animKey}
        className={animClass}
        style={animStyle}
        opacity={isGhost ? 0.52 : 1}
      >
        <motion.g
          animate={{ scaleX: spriteScaleX }}
          transition={{ type: 'spring', stiffness: 420, damping: 26 }}
        >
          {/* v0.14.15: Crisp non-blur class-tinted Sticker Rim outside dark sprite outline (hidden in Ghost) */}
          {!isGhost && !isDefeated && <HeroStickerRim job={job} color={jobAura.rim} />}

          <image
            href={spriteHref}
            x="-27"
            y="-30"
            width="54"
            height="54"
            preserveAspectRatio="xMidYMid meet"
            onError={() => {
              if (spriteHref !== FALLBACK_SPRITE_DATA_URI) {
                setSpriteHref(FALLBACK_SPRITE_DATA_URI);
              }
            }}
          />

          {/* Red Damage Flash Overlay */}
          {isHurtAnim && (
            <motion.circle
              cx="0"
              cy="-2"
              r="22"
              fill="rgba(255, 46, 91, 0.45)"
              stroke="#ff4d79"
              strokeWidth="2.5"
              initial={{ opacity: 0.95, scale: 0.85 }}
              animate={{ opacity: 0, scale: 1.38 }}
              transition={{ duration: 0.42, ease: 'easeOut' }}
            />
          )}
        </motion.g>
      </g>

      {/* Multiplayer Floating Nameplate above hero/ally */}
      {nameTag && (
        <g transform="translate(0, -37)">
          <rect
            x={-Math.max(26, nameTag.length * 3.8 + 10)}
            y="-9"
            width={Math.max(52, nameTag.length * 7.6 + 20)}
            height="16"
            rx="8"
            fill={isGhost ? 'rgba(46, 16, 101, 0.86)' : 'rgba(11, 14, 38, 0.86)'}
            stroke={isGhost ? '#c084fc' : 'rgba(103, 232, 249, 0.65)'}
            strokeWidth="1.2"
          />
          <text
            x="0"
            y="2.5"
            textAnchor="middle"
            fontFamily="'Outfit', sans-serif"
            fontWeight="700"
            fontSize="9.5"
            fill={isGhost ? '#e9d5ff' : '#f8fafc'}
          >
            {isGhost ? `👻 ${nameTag}` : nameTag}
          </text>
        </g>
      )}

      {/* v0.14.15: Subtle bobbing chevron above local hero (hidden in Ghost/Defeated) */}
      {isLocalHero && !isGhost && !isDefeated && (
        <g transform={`translate(0, ${nameTag ? -53 : -35})`} pointerEvents="none" aria-hidden="true">
          <g className="hero-local-chevron">
            <polygon
              points="0,4 -5,-4 5,-4"
              fill={jobAura.rim}
              stroke="#1E1B2E"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
          </g>
        </g>
      )}
    </motion.g>
  );
}

export const HeroAvatar = memo(HeroAvatarInner);
