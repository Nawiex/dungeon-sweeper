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

/** High-contrast mini SVG icon for bottom-left trait/affix/guardian/boss badge (replaces tiny `-M`/`2×` text). */
function TraitMiniBadge({ kind, x }: { kind: MonsterTrait | 'GUARDIAN' | 'BOSS'; x: number }) {
  const palette =
    kind === 'BOSS'
      ? { bg: '#3b0718', stroke: '#fde047' }
      : kind === 'CHAMPION'
        ? { bg: '#451a03', stroke: '#fbbf24' }
        : kind === 'ELITE'
          ? { bg: '#083344', stroke: '#67e8f9' }
          : kind === 'COMMANDER'
            ? { bg: '#4c0519', stroke: '#fb7185' }
            : kind === 'AMBUSHER'
              ? { bg: '#1e1b4b', stroke: '#818cf8' }
              : kind === 'TRAPMASTER'
                ? { bg: '#431407', stroke: '#fb923c' }
                : kind === 'AVATAR'
                  ? { bg: '#042f2e', stroke: '#2dd4bf' }
                  : kind === 'GUARDIAN'
                    ? { bg: '#082f49', stroke: '#38e4ff' }
                    : kind === 'CURSED'
                      ? { bg: '#1c1033', stroke: '#4ade80' }
                      : kind === 'BLINDING'
                        ? { bg: '#2b1608', stroke: '#fb923c' }
                        : kind === 'MANA_DRAIN'
                          ? { bg: '#2e1065', stroke: '#c084fc' }
                          : kind === 'ARMORED'
                            ? { bg: '#1e293b', stroke: '#cbd5e1' }
                            : { bg: '#580a22', stroke: '#ff3366' };

  return (
    <g transform={`translate(${x}, 42)`}>
      <circle cx="7" cy="7" r="7.2" fill={palette.bg} stroke={palette.stroke} strokeWidth="1.5" />
      {kind === 'MANA_DRAIN' && (
        /* Split violet mana drop/crystal */
        <g>
          <polygon points="7,2.4 10.6,7.2 7,11.6 3.4,7.2" fill="#a855f7" stroke="#f3e8ff" strokeWidth="0.7" />
          <line x1="4.4" y1="9.6" x2="9.6" y2="4.4" stroke="#1e0b38" strokeWidth="1.4" strokeLinecap="round" />
        </g>
      )}
      {kind === 'ARMORED' && (
        /* Mini metallic steel shield */
        <path
          d="M7 2.8 L10.6 4.4 L10.2 8 C9.8 9.8 8.4 11 7 11.6 C5.6 11 4.2 9.8 3.8 8 L3.4 4.4 Z"
          fill="#94a3b8"
          stroke="#f1f5f9"
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
      )}
      {kind === 'BRUTAL' && (
        /* Twin crimson claw slashes */
        <g stroke="#ff4d79" strokeWidth="1.7" strokeLinecap="round">
          <line x1="4.2" y1="3.8" x2="8.2" y2="10.4" />
          <line x1="7.2" y1="3.4" x2="10.6" y2="9.4" stroke="#ffd1dc" strokeWidth="1.3" />
        </g>
      )}
      {kind === 'CURSED' && (
        /* Dark violet-emerald curse rune diamond */
        <g>
          <polygon
            points="7,2.4 11.2,7 7,11.6 2.8,7"
            fill="#581c87"
            stroke="#4ade80"
            strokeWidth="1.1"
            strokeLinejoin="round"
          />
          <circle cx="7" cy="7" r="1.7" fill="#c084fc" />
        </g>
      )}
      {kind === 'BLINDING' && (
        /* Slashed amber eye for Blinding trait */
        <g>
          <path
            d="M2.6 7 Q7 3.6 11.4 7 Q7 10.4 2.6 7 Z"
            fill="#431407"
            stroke="#fb923c"
            strokeWidth="1.1"
          />
          <circle cx="7" cy="7" r="1.5" fill="#fde047" />
          <line x1="3.2" y1="10.8" x2="10.8" y2="3.2" stroke="#fdba74" strokeWidth="1.4" strokeLinecap="round" />
        </g>
      )}
      {kind === 'ELITE' && (
        /* Crisp cyan-silver star diamond */
        <polygon
          points="7,2.4 8.5,5.4 11.6,7 8.5,8.6 7,11.6 5.5,8.6 2.4,7 5.5,5.4"
          fill="#67e8f9"
          stroke="#f8fafc"
          strokeWidth="0.7"
          strokeLinejoin="round"
        />
      )}
      {kind === 'CHAMPION' && (
        /* Crisp gold champion crown */
        <path
          d="M2.6 10 L3.6 4.2 L7 6.8 L10.4 4.2 L11.4 10 Z"
          fill="#fbbf24"
          stroke="#fef3c7"
          strokeWidth="0.75"
          strokeLinejoin="round"
        />
      )}
      {kind === 'COMMANDER' && (
        /* Upward crimson-gold command chevrons (+PWR aura) */
        <g stroke="#fda4af" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M3.6 7.4 L7 3.8 L10.4 7.4" />
          <path d="M4.2 10.4 L7 7.4 L9.8 10.4" stroke="#fde047" strokeWidth="1.35" />
        </g>
      )}
      {kind === 'AMBUSHER' && (
        /* Cloak shadow hood (+STEALTH aura) */
        <g>
          <path
            d="M3.2 10.4 C3.4 6, 4.8 3.2 7 3 C9.2 3.2 10.6 6 10.8 10.4 Z"
            fill="#4338ca"
            stroke="#c7d2fe"
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
          <circle cx="5.6" cy="7.2" r="1" fill="#e0e7ff" />
          <circle cx="8.4" cy="7.2" r="1" fill="#e0e7ff" />
        </g>
      )}
      {kind === 'TRAPMASTER' && (
        /* Gear spike trap icon (upgrades room traps) */
        <g>
          <polygon
            points="7,2.4 8.6,4.2 11,4.4 10.2,6.8 11.4,9 9,9.6 7,11.6 5,9.6 2.6,9 3.8,6.8 3,4.4 5.4,4.2"
            fill="#f97316"
            stroke="#ffedd5"
            strokeWidth="0.65"
            strokeLinejoin="round"
          />
          <circle cx="7" cy="7" r="1.6" fill="#431407" />
        </g>
      )}
      {kind === 'AVATAR' && (
        /* Linked teal unity ring (+PWR per room ally) */
        <g>
          <polygon
            points="7,2.6 10.8,5.6 9.4,10.4 4.6,10.4 3.2,5.6"
            fill="#0f766e"
            stroke="#99f6e4"
            strokeWidth="1"
            strokeLinejoin="round"
          />
          <circle cx="7" cy="7" r="1.8" fill="#5eead4" />
        </g>
      )}
      {kind === 'GUARDIAN' && (
        /* Blue crown / seal crest */
        <path
          d="M3.2 9.8 L4.2 4.6 L7 6.8 L9.8 4.6 L10.8 9.8 Z"
          fill="#38e4ff"
          stroke="#e0f2fe"
          strokeWidth="0.7"
          strokeLinejoin="round"
        />
      )}
      {kind === 'BOSS' && (
        /* Golden crimson boss crown */
        <path
          d="M2.8 10 L3.8 4.2 L7 6.6 L10.2 4.2 L11.2 10 Z"
          fill="#fde047"
          stroke="#ff3b6b"
          strokeWidth="0.8"
          strokeLinejoin="round"
        />
      )}
    </g>
  );
}

/**
 * Kurzgesagt monster renderer with lightweight two-layer SVG trait differentiation:
 * 1. Accent base ring under the sprite (Violet = Mana Drain, Steel = Armored, Crimson = Brutal, Blue = Guardian).
 * 2. Crisp high-contrast mini SVG icon badges in bottom-left corner (zero blur, zero tiny text labels).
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
  const isBoss = Boolean(monster.isBoss);
  const isGuardian = Boolean(monster.isGuardian);
  const isChampion = monster.abilities.includes('CHAMPION');
  const isElite = !isChampion && monster.abilities.includes('ELITE');
  const hasCursed = monster.abilities.includes('CURSED');
  const hasBlinding = monster.abilities.includes('BLINDING');
  const hasDrain = monster.abilities.includes('MANA_DRAIN');
  const hasArmor = monster.abilities.includes('ARMORED');
  const hasBrutal = monster.abilities.includes('BRUTAL');
  const isPowerBuffedByAffix =
    (monster.affixPowerBonus ?? 0) +
      (monster.commanderPowerBonus ?? 0) +
      (monster.avatarPowerBonus ?? 0) >
    0;

  if (monster.revealLevel === 'shadow') {
    return (
      <motion.g
        initial={{ scale: 0.45, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 420, damping: 22 }}
        pointerEvents="none"
      >
        {/* Electric-Blue Seal Guardian or Golden-Crimson Boss ring visible even in Shadow (?) state */}
        {isBoss && (
          <circle
            cx="30"
            cy="30"
            r="25.5"
            fill="rgba(136, 19, 55, 0.24)"
            stroke="#fde047"
            strokeWidth="2.4"
            strokeDasharray="7 3"
          />
        )}
        {!isBoss && isGuardian && (
          <circle
            cx="30"
            cy="30"
            r="24.5"
            fill="rgba(14, 165, 233, 0.2)"
            stroke="#38e4ff"
            strokeWidth="2.4"
            strokeDasharray="6 3"
          />
        )}

        <circle
          cx="30"
          cy="30"
          r="21"
          fill={
            isStunTarget
              ? 'rgba(253, 224, 71, 0.22)'
              : isCrushingTarget
                ? 'rgba(255, 59, 107, 0.22)'
                : isGuardian
                  ? 'rgba(14, 165, 233, 0.2)'
                  : 'rgba(88, 28, 135, 0.22)'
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
                    : 'rgba(168, 85, 247, 0.44)'
          }
          strokeWidth={isTargeted || isHovered || isGuardian ? '2.1' : '1.2'}
          strokeDasharray={isTargeted || isHovered ? '5 3' : undefined}
        />

        <ellipse
          cx="30"
          cy="49"
          rx="15"
          ry="4.2"
          fill="rgba(10, 6, 26, 0.56)"
          className="monster-shadow-float"
        />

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

        {isBoss && <TraitMiniBadge kind="BOSS" x={4} />}
        {!isBoss && isGuardian && <TraitMiniBadge kind="GUARDIAN" x={4} />}

        <g transform="translate(45, 13)">
          <rect
            x="-12"
            y="-10"
            width="24"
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
            fontWeight="700"
            fontSize="13.5"
            fill="#f3e8ff"
          >
            ?
          </text>
        </g>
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

  // Ordered bottom-left mini SVG badges (Boss/Guardian first if present, then active traits)
  const badgeKinds: Array<MonsterTrait | 'GUARDIAN' | 'BOSS'> = [
    ...(isBoss ? (['BOSS'] as const) : isGuardian ? (['GUARDIAN'] as const) : []),
    ...monster.abilities,
  ];

  // Primary & secondary ring accents under the sprite (no blur)
  const primaryRingColor = isBoss
    ? '#fde047'
    : isChampion
      ? '#fbbf24'
      : isElite
        ? '#67e8f9'
        : isGuardian
          ? '#38e4ff'
          : hasCursed
            ? '#4ade80'
            : hasBlinding
              ? '#fb923c'
              : hasBrutal
                ? '#ff3366'
                : hasDrain
                  ? '#a855f7'
                  : hasArmor
                    ? '#cbd5e1'
                    : null;

  const primaryRingFill = isBoss
    ? 'rgba(136, 19, 55, 0.34)'
    : isChampion
      ? 'rgba(120, 53, 15, 0.28)'
      : isElite
        ? 'rgba(8, 51, 68, 0.26)'
        : isGuardian
          ? 'rgba(14, 165, 233, 0.24)'
          : hasCursed
            ? 'rgba(46, 16, 101, 0.34)'
            : hasBlinding
              ? 'rgba(124, 45, 18, 0.3)'
              : hasBrutal
                ? 'rgba(255, 51, 102, 0.16)'
                : hasDrain
                  ? 'rgba(168, 85, 247, 0.2)'
                  : hasArmor
                    ? 'rgba(148, 163, 184, 0.18)'
                    : 'none';

  return (
    <motion.g
      initial={{ scale: 0.4, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 460, damping: 22 }}
      pointerEvents="none"
    >
      {/* Layer 1: Accent Base Ring(s) under sprite */}
      {isBoss && (
        <polygon
          points="30,3.5 52,13 56.5,31 50,51 30,57 10,51 3.5,31 8,13"
          fill="rgba(91, 12, 40, 0.26)"
          stroke="#ff3b6b"
          strokeWidth="2"
        />
      )}
      {primaryRingColor && (
        <circle
          cx="30"
          cy="31"
          r="23.5"
          fill={primaryRingFill}
          stroke={primaryRingColor}
          strokeWidth={isBoss || isGuardian ? '2.4' : '2'}
        />
      )}

      {/* Secondary dark green-violet curse ring when CURSED coexists with Guardian */}
      {hasCursed && isGuardian && (
        <circle
          cx="30"
          cy="31"
          r="20"
          fill="rgba(46, 16, 101, 0.24)"
          stroke="#4ade80"
          strokeWidth="1.7"
          strokeDasharray="5 3"
        />
      )}

      {/* Metallic steel inner trim when ARMORED (disappears automatically once armor breaks) */}
      {hasArmor && (
        <circle
          cx="30"
          cy="31"
          r={primaryRingColor && primaryRingColor !== '#cbd5e1' ? '20' : '23.5'}
          fill="none"
          stroke="#cbd5e1"
          strokeWidth="1.8"
          strokeDasharray="6 3"
        />
      )}

      {/* Secondary arcane violet accent if Mana Drain coexists with Brutal or Guardian */}
      {hasDrain && (isGuardian || hasBrutal) && (
        <circle
          cx="30"
          cy="31"
          r="19.5"
          fill="none"
          stroke="#c084fc"
          strokeWidth="1.5"
          strokeDasharray="4 3"
        />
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
          strokeWidth="2.4"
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
          strokeWidth="2.3"
          strokeDasharray="6 3"
        />
      )}

      {/* Ground shadow synced to monster nature */}
      <ellipse
        cx="30"
        cy="49"
        rx="15"
        ry="4.8"
        fill="rgba(12, 10, 34, 0.48)"
        className={shadowClass}
      />

      {/* Inner CSS-animated Sprite Layer */}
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

      {/* Top-left flat crown/star accent for CHAMPION (gold) / ELITE (cyan-silver) */}
      {!isBoss && isChampion && (
        <g transform="translate(3, 3)">
          <circle cx="8" cy="8" r="8" fill="#451a03" stroke="#fbbf24" strokeWidth="1.6" />
          <path
            d="M3.6 11 L4.6 5.2 L8 7.8 L11.4 5.2 L12.4 11 Z"
            fill="#fbbf24"
            stroke="#fef3c7"
            strokeWidth="0.7"
            strokeLinejoin="round"
          />
        </g>
      )}
      {!isBoss && isElite && (
        <g transform="translate(3, 3)">
          <circle cx="8" cy="8" r="7.5" fill="#083344" stroke="#67e8f9" strokeWidth="1.5" />
          <polygon
            points="8,3 9.5,6.2 12.8,8 9.5,9.8 8,13 6.5,9.8 3.2,8 6.5,6.2"
            fill="#67e8f9"
            stroke="#f8fafc"
            strokeWidth="0.65"
            strokeLinejoin="round"
          />
        </g>
      )}

      {/* Layer 2: High-contrast mini SVG icons in bottom-left corner (max 3 neatly packed) */}
      {!isStunTarget &&
        badgeKinds.length > 0 &&
        badgeKinds
          .filter((k) => k !== 'ELITE' && k !== 'CHAMPION')
          .slice(0, 3)
          .map((kind, idx) => (
            <TraitMiniBadge key={kind} kind={kind} x={3 + idx * 15.5} />
          ))}

      {/* Deterministic POWER badge (top-right; crisp gold fill/border when buffed by affixes/auras) */}
      <motion.g
        key={`pwr-${monster.power}`}
        initial={{ scale: 1.35 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 520, damping: 20 }}
        style={{ transformOrigin: '45px 13px' }}
      >
        <g transform="translate(45, 13)">
          <rect
            x="-12.5"
            y="-10"
            width="25"
            height="20"
            rx="7"
            fill={isPowerBuffedByAffix ? '#451a03' : canDefeat ? '#064e3b' : '#580a22'}
            stroke={isPowerBuffedByAffix ? '#fbbf24' : canDefeat ? '#2ceaa3' : '#ff3b6b'}
            strokeWidth="2"
          />
          <text
            x="0"
            y="4.5"
            textAnchor="middle"
            fontFamily="'JetBrains Mono', monospace"
            fontWeight="700"
            fontSize="12"
            fill={isPowerBuffedByAffix ? '#fde047' : canDefeat ? '#86efac' : '#ffd1dc'}
          >
            {monster.power}
          </text>
        </g>
      </motion.g>
    </motion.g>
  );
}
