import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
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
  teleportPulseId?: number;
  isDefeated: boolean;
  /** Hito 6B: Spectral Ghost Mode visual (semi-transparent violet aura). */
  isGhost?: boolean;
  /** Hito 6B MP: Optional floating player name badge above sprite. */
  nameTag?: string;
  /** Hito 6B MP: Soft torchlight enabled only for local hero to keep board crisp. */
  showTorchlight?: boolean;
}

const JOB_AURA_COLOR: Record<JobId, { stroke: string; fill: string }> = {
  WARRIOR: { stroke: '#ff4d79', fill: 'rgba(255, 59, 107, 0.25)' },
  ROGUE: { stroke: '#2ceaa3', fill: 'rgba(44, 234, 163, 0.24)' },
  MAGE: { stroke: '#c084fc', fill: 'rgba(168, 85, 247, 0.28)' },
  CLERIC: { stroke: '#fde047', fill: 'rgba(253, 224, 71, 0.26)' },
};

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
export function HeroAvatar({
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
  teleportPulseId = 0,
  isDefeated,
  isGhost = false,
  nameTag,
  showTorchlight = true,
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
    /* Layer 1: GPU-accelerated Position Container ONLY (translate3d) */
    <motion.g
      pointerEvents="none"
      initial={false}
      animate={{ x: cx, y: cy }}
      transformTemplate={({ x, y }) => `translate3d(${x ?? 0}, ${y ?? 0}, 0)`}
      style={{ willChange: 'transform' }}
      transition={{
        type: 'spring',
        stiffness: MOVEMENT_BALANCE.heroSpringStiffness,
        damping: MOVEMENT_BALANCE.heroSpringDamping,
        mass: MOVEMENT_BALANCE.heroSpringMass,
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

      {/* Pulsing Blue Energy Barrier Aura when hero.shield > 0 */}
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
          key={`tp-pop-${teleportPulseId}`}
          initial={teleportPulseId > 0 ? { scale: 0.32, opacity: 0.35 } : false}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.34, ease: 'easeOut' }}
        >
          <motion.g
            animate={{ scaleX: spriteScaleX }}
            transition={{ type: 'spring', stiffness: 420, damping: 26 }}
          >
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
          </motion.g>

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
    </motion.g>
  );
}
