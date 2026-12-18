import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { FALLBACK_SPRITE_DATA_URI, getMonsterSpritePath } from '../engine';
import type { MonsterTrait, TileMonsterInstance } from '../engine';

interface MonsterSpriteProps {
  monster: TileMonsterInstance;
  heroPower: number;
  isHovered?: boolean;
  hasMana?: boolean;
  isCrushingTarget?: boolean;
  isStunTarget?: boolean;
}

const TRAIT_BADGE_STYLE: Record<
  MonsterTrait,
  { bg: string; stroke: string; text: string; short: string }
> = {
  BRUTAL: { bg: '#690c26', stroke: '#ff4778', text: '#ffd1dc', short: '2×' },
  ARMORED: { bg: '#1e3a5f', stroke: '#93c5fd', text: '#e0f2fe', short: '🛡' },
  MANA_DRAIN: { bg: '#3b0764', stroke: '#c084fc', text: '#f3e8ff', short: '-M' },
};

/**
 * Kurzgesagt monster renderer powered by replaceable SVGs from `/public/assets/sprites/monsters/`.
 * Position (`translate`) lives strictly on the parent tile `<g>` in `DungeonTile2D`,
 * while inner `<g>` applies pure CSS `@keyframes` classes (`bounce`, `float`, `breathe`, `sway`)
 * so idle animations are always clearly visible and never overwritten by grid positioning.
 */
export function MonsterSprite({
  monster,
  heroPower,
  isHovered = false,
  hasMana = false,
  isCrushingTarget = false,
  isStunTarget = false,
}: MonsterSpriteProps) {
  const [spriteHref, setSpriteHref] = useState<string>(() =>
    getMonsterSpritePath(monster.visualId),
  );

  useEffect(() => {
    setSpriteHref(getMonsterSpritePath(monster.visualId));
  }, [monster.visualId]);

  const isTargeted = isCrushingTarget || isStunTarget;
  const isGuardian = Boolean(monster.isGuardian);

  if (monster.revealLevel === 'shadow') {
    return (
      <motion.g
        initial={{ scale: 0.4, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 420, damping: 22 }}
        pointerEvents="none"
      >
        {/* Parche 9A.1: Electric-Blue Seal Guardian Aura visible even in Shadow (?) state! */}
        {isGuardian && (
          <circle
            cx="30"
            cy="30"
            r="25"
            fill="rgba(14, 165, 233, 0.22)"
            stroke="#38e4ff"
            strokeWidth="2.4"
            strokeDasharray="6 3"
          />
        )}

        <circle
          cx="30"
          cy="30"
          r="22"
          fill={
            isStunTarget
              ? 'rgba(253, 224, 71, 0.24)'
              : isCrushingTarget
                ? 'rgba(255, 59, 107, 0.25)'
                : isGuardian
                  ? 'rgba(14, 165, 233, 0.24)'
                  : 'rgba(88, 28, 135, 0.24)'
          }
          stroke={
            isStunTarget
              ? '#fde047'
              : isCrushingTarget
                ? '#ff4778'
                : isGuardian
                  ? '#38e4ff'
                  : isHovered
                    ? hasMana
                      ? '#c084fc'
                      : '#ff4d6d'
                    : 'rgba(168, 85, 247, 0.42)'
          }
          strokeWidth={isTargeted || isHovered || isGuardian ? '2.2' : '1.2'}
          strokeDasharray={isTargeted || isHovered ? '5 3' : undefined}
        />

        <ellipse cx="30" cy="49" rx="16" ry="4.5" fill="rgba(10, 6, 26, 0.6)" className="monster-shadow-float" />

        {/* Dedicated CSS float animation layer (decoupled from tile translate) */}
        <g className="monster-anim-float">
          <path
            d="M15 44 C13 30, 18 15, 30 14 C42 15, 47 30, 45 44 L40 41 L35 46 L30 41 L25 46 L20 41 Z"
            fill="#14102b"
            stroke={isGuardian ? '#38e4ff' : '#581c87'}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M20 28 C21 20, 25 17, 30 17 C35 17, 39 20, 40 28 Z"
            fill={isGuardian ? '#0c4a6e' : '#27174d'}
            opacity="0.7"
          />
          <g className="monster-spirit-glow">
            <ellipse cx="24" cy="29" rx="3.2" ry="2.2" fill={isGuardian ? '#38e4ff' : '#e879f9'} />
            <ellipse cx="36" cy="29" rx="3.2" ry="2.2" fill={isGuardian ? '#38e4ff' : '#e879f9'} />
            <circle cx="24" cy="29" r="1.2" fill="#ffffff" />
            <circle cx="36" cy="29" r="1.2" fill="#ffffff" />
          </g>
        </g>

        {isGuardian && (
          <g transform="translate(12, 12)">
            <circle cx="0" cy="0" r="8" fill="#0c4a6e" stroke="#38e4ff" strokeWidth="1.8" />
            <polygon points="0,-4.5 4.2,0 0,4.5 -4.2,0" fill="#fde047" />
          </g>
        )}

        <g transform="translate(44, 13)">
          <rect
            x="-13"
            y="-10"
            width="26"
            height="20"
            rx="7"
            fill="#2e1065"
            stroke="#c084fc"
            strokeWidth="2"
          />
          <text
            x="0"
            y="4.5"
            textAnchor="middle"
            fontFamily="'JetBrains Mono', monospace"
            fontWeight="800"
            fontSize="13.5"
            fill="#f3e8ff"
          >
            ?
          </text>
        </g>

        {isStunTarget && (
          <g transform="translate(30, 51)">
            <rect x="-24" y="-8" width="48" height="14" rx="7" fill="#422c07" stroke="#fde047" strokeWidth="1.4" />
            <text x="0" y="2" textAnchor="middle" fontFamily="'JetBrains Mono', monospace" fontWeight="800" fontSize="7.4" fill="#fef08a">
              ★ STUN
            </text>
          </g>
        )}

        {!isStunTarget && isCrushingTarget && (
          <g transform="translate(30, 51)">
            <rect x="-22" y="-8" width="44" height="14" rx="7" fill="#580a22" stroke="#ff7597" strokeWidth="1.2" />
            <text x="0" y="2" textAnchor="middle" fontFamily="'JetBrains Mono', monospace" fontWeight="800" fontSize="7.4" fill="#ffd1dc">
              -1 PWR
            </text>
          </g>
        )}

        {!isTargeted && isHovered && (
          <g transform="translate(30, 52)">
            <rect
              x="-24"
              y="-8"
              width="48"
              height="14"
              rx="7"
              fill="#14102b"
              stroke={hasMana ? '#c084fc' : '#ff4d6d'}
              strokeWidth="1.2"
            />
            <text
              x="0"
              y="2"
              textAnchor="middle"
              fontFamily="'JetBrains Mono', monospace"
              fontWeight="800"
              fontSize="7.2"
              fill={hasMana ? '#e9d5ff' : '#ff99b3'}
            >
              {hasMana ? '+4 PER (-1M)' : 'SIN MANÁ'}
            </text>
          </g>
        )}
      </motion.g>
    );
  }

  const canDefeat = heroPower >= monster.power;
  const animClass = `monster-anim-${monster.animationType}`;
  const shadowClass =
    monster.animationType === 'bounce'
      ? 'monster-shadow-bounce'
      : monster.animationType === 'float'
        ? 'monster-shadow-float'
        : '';

  return (
    <motion.g
      initial={{ scale: 0.35, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 460, damping: 22 }}
      pointerEvents="none"
    >
      {/* Parche 9A.1: Intense Electric-Blue Seal Guardian Aura & Seal Crest when fully revealed */}
      {isGuardian && (
        <g>
          <circle
            cx="30"
            cy="30"
            r="25"
            fill="rgba(14, 165, 233, 0.28)"
            stroke="#38e4ff"
            strokeWidth="2.6"
          />
          <circle
            cx="30"
            cy="30"
            r="21"
            fill="none"
            stroke="#bae6fd"
            strokeWidth="1.2"
            strokeDasharray="4 3"
          />
          <g transform="translate(11, 11)">
            <circle cx="0" cy="0" r="8.5" fill="#082f49" stroke="#38e4ff" strokeWidth="1.9" />
            <polygon points="0,-5 4.6,0 0,5 -4.6,0" fill="#fde047" stroke="#082f49" strokeWidth="0.6" />
          </g>
        </g>
      )}

      {/* Warrior Golpe Demoledor / Stun targeting highlight */}
      {isStunTarget && (
        <rect
          x="3"
          y="3"
          width="54"
          height="50"
          rx="9"
          fill="rgba(253, 224, 71, 0.2)"
          stroke="#fde047"
          strokeWidth="2.5"
          strokeDasharray="6 3"
        />
      )}
      {!isStunTarget && isCrushingTarget && (
        <rect
          x="3"
          y="3"
          width="54"
          height="50"
          rx="9"
          fill="rgba(255, 46, 91, 0.18)"
          stroke="#ff4778"
          strokeWidth="2.4"
          strokeDasharray="6 3"
        />
      )}

      {/* Spirit ethereal pulsing glow (pure CSS @keyframes) */}
      {monster.animationType === 'float' && (
        <circle
          cx="30"
          cy="30"
          r="21"
          fill="rgba(168, 85, 247, 0.22)"
          className="monster-spirit-glow"
        />
      )}

      {/* Ground shadow synced to monster nature */}
      <ellipse
        cx="30"
        cy="49"
        rx="16"
        ry="5"
        fill="rgba(12, 10, 34, 0.5)"
        className={shadowClass}
      />

      {/* Inner CSS-animated Sprite Layer (100% isolated from grid positioning) */}
      <g className={animClass}>
        <image
          href={spriteHref}
          x="0"
          y="0"
          width="60"
          height="60"
          preserveAspectRatio="xMidYMid meet"
          onError={() => {
            if (spriteHref !== FALLBACK_SPRITE_DATA_URI) {
              setSpriteHref(FALLBACK_SPRITE_DATA_URI);
            }
          }}
        />
      </g>

      {/* Stun target tag */}
      {isStunTarget && (
        <g transform="translate(30, 51)">
          <rect x="-24" y="-8" width="48" height="14" rx="7" fill="#422c07" stroke="#fde047" strokeWidth="1.4" />
          <text x="0" y="2" textAnchor="middle" fontFamily="'JetBrains Mono', monospace" fontWeight="800" fontSize="7.4" fill="#fef08a">
            ★ STUN
          </text>
        </g>
      )}

      {/* Active Monster Trait Pips (bottom-left) */}
      {!isStunTarget && monster.abilities.length > 0 && (
        <g transform="translate(4, 41)">
          {monster.abilities.map((trait, idx) => {
            const st = TRAIT_BADGE_STYLE[trait];
            return (
              <g key={trait} transform={`translate(${idx * 19}, 0)`}>
                <rect
                  x="0"
                  y="0"
                  width="17"
                  height="13"
                  rx="4.5"
                  fill={st.bg}
                  stroke={st.stroke}
                  strokeWidth="1.2"
                />
                <text
                  x="8.5"
                  y="9.5"
                  textAnchor="middle"
                  fontFamily="'JetBrains Mono', monospace"
                  fontWeight="800"
                  fontSize="7.4"
                  fill={st.text}
                >
                  {st.short}
                </text>
              </g>
            );
          })}
        </g>
      )}

      {/* Bold deterministic POWER badge — pops when weakened */}
      <motion.g
        key={`pwr-${monster.power}`}
        initial={{ scale: 1.45 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 520, damping: 20 }}
        style={{ transformOrigin: '44px 13px' }}
      >
        <g transform="translate(44, 13)">
          <rect
            x="-13"
            y="-10"
            width="26"
            height="20"
            rx="7"
            fill={canDefeat ? '#064e3b' : '#580a22'}
            stroke={canDefeat ? '#2ceaa3' : '#ff3b6b'}
            strokeWidth="2"
          />
          <text
            x="0"
            y="4.5"
            textAnchor="middle"
            fontFamily="'JetBrains Mono', monospace"
            fontWeight="800"
            fontSize="12"
            fill={canDefeat ? '#86efac' : '#ffd1dc'}
          >
            {monster.power}
          </text>
        </g>
      </motion.g>
    </motion.g>
  );
}
