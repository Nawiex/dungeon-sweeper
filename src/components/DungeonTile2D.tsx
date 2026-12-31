import { motion } from 'framer-motion';
import { memo } from 'react';
import type { MouseEvent } from 'react';
import { getMonsterSpritePath, isTileLivingMonster } from '../engine';
import type {
  BiomeId,
  ConsumableItemId,
  Coord,
  MagicWellState,
  MirrorDirection,
  MonsterVisualId,
  PowerupPayload,
  SpecialFeatureState,
  Tile,
  TileSignals,
  TrapVariant,
} from '../engine';
import type { ArmedActionId } from './ActionDock';
import { MonsterSprite } from './MonsterSprite';
import { SIGNAL_PALETTE } from './signalPalette';
import { bumpDevPerfCounter } from '../utils/devPerfCounters';

export const TILE_SIZE = 60;
export const TILE_GAP = 5;
export const TILE_PITCH = TILE_SIZE + TILE_GAP;

export interface BiomeTilePalette {
  evenFace: string;
  evenLip: string;
  evenStroke: string;
  oddFace: string;
  oddLip: string;
  oddStroke: string;
  hiddenFace: string;
  hiddenLip: string;
  hiddenStroke: string;
  hiddenHover: string;
}

export const BIOME_TILE_PALETTE: Record<BiomeId, BiomeTilePalette> = {
  CATACOMBS: {
    evenFace: '#d8ceb8',
    evenLip: '#8c806a',
    evenStroke: '#e8e0ce',
    oddFace: '#bcc7cc',
    oddLip: '#6a7c85',
    oddStroke: '#d2dce0',
    hiddenFace: '#293059',
    hiddenLip: '#141835',
    hiddenStroke: '#4a558c',
    hiddenHover: '#333d6e',
  },
  ENCHANTED_FOREST: {
    evenFace: '#ccd8c2',
    evenLip: '#6c8061',
    evenStroke: '#e1ebd9',
    oddFace: '#b6cab8',
    oddLip: '#566f5a',
    oddStroke: '#cdded0',
    hiddenFace: '#1c3a2d',
    hiddenLip: '#0d1f18',
    hiddenStroke: '#386852',
    hiddenHover: '#264d3c',
  },
  SPORE_SWAMP: {
    evenFace: '#d1cdb2',
    evenLip: '#787352',
    evenStroke: '#e4e1cc',
    oddFace: '#bfb9cb',
    oddLip: '#68607a',
    oddStroke: '#d4cfe0',
    hiddenFace: '#2e2540',
    hiddenLip: '#171223',
    hiddenStroke: '#5a4a78',
    hiddenHover: '#3c3054',
  },
  FROZEN_PEAK: {
    evenFace: '#d6e7f0',
    evenLip: '#6e90a4',
    evenStroke: '#eaf4fa',
    oddFace: '#bfd7e6',
    oddLip: '#55778c',
    oddStroke: '#d7eaf5',
    hiddenFace: '#1b354d',
    hiddenLip: '#0c1b2c',
    hiddenStroke: '#3e6d92',
    hiddenHover: '#244766',
  },
  VOLCANIC_ABYSS: {
    evenFace: '#cfc2bd',
    evenLip: '#705c56',
    evenStroke: '#e3d8d3',
    oddFace: '#bdb3b4',
    oddLip: '#615456',
    oddStroke: '#d4cbcc',
    hiddenFace: '#2e1d24',
    hiddenLip: '#170d11',
    hiddenStroke: '#663642',
    hiddenHover: '#402630',
  },
};

/**
 * v0.14.16: Kurzgesagt full-tile volcanic magma hazard (zero "LAVA" text, zero SVG filters/blur).
 * Concentric flat magma pools (#DC2626 -> #F97316 -> #FACC15) framed by irregular dark basalt (#241B29).
 */
function LavaTile2D({
  isRadarHint = false,
}: {
  isRadarHint?: boolean;
}) {
  return (
    <g pointerEvents="none" opacity={isRadarHint ? 0.92 : 1}>
      {/* Irregular dark basalt rim covering the tile face */}
      <rect
        x="1.5"
        y="1.5"
        width={TILE_SIZE - 3}
        height={TILE_SIZE - 8}
        rx="9"
        fill="#241B29"
        stroke="#0f0a12"
        strokeWidth="1.2"
      />
      {/* Outer crimson magma crust fractures */}
      <path
        d="M6 12 L14 6 L28 9 L42 5 L54 11 L52 24 L56 36 L47 46 L34 44 L22 49 L9 44 L5 31 Z"
        fill="#DC2626"
      />
      {/* Secondary basalt corner boulders encroaching into pool */}
      <polygon points="2,2 17,2 11,11 2,14" fill="#241B29" />
      <polygon points="58,2 44,2 49,10 58,12" fill="#241B29" />
      <polygon points="2,53 16,53 10,44 2,40" fill="#241B29" />
      <polygon points="58,53 43,53 48,43 58,39" fill="#241B29" />
      {/* Mid volcanic orange magma flow */}
      <path
        d="M11 19 C15 11, 27 10, 36 13 C45 10, 50 18, 48 28 C51 36, 42 42, 31 41 C20 44, 10 38, 12 28 Z"
        fill="#F97316"
      />
      {/* Small side fissure glow */}
      <path
        d="M8 28 L16 26 M44 25 L52 27 M29 9 L30 15"
        stroke="#F97316"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {/* Inner incandescent yellow core (GPU transform+opacity pulse kept alive on mobile!) */}
      <g
        className="lava-core-pulse"
        style={{ transformOrigin: '30px 27px' }}
      >
        <path
          d="M18 24 C20 17, 30 16, 39 20 C44 25, 42 34, 33 36 C23 38, 15 33, 18 24 Z"
          fill="#FACC15"
        />
        {/* Crisp geometric magma bubbles & ripples */}
        <ellipse cx="26" cy="25" rx="4.2" ry="2.8" fill="#FEF08A" />
        <circle cx="36" cy="30" r="2.6" fill="#FEF08A" />
        <circle cx="29" cy="32.5" r="1.4" fill="#FFFBEB" />
      </g>
      {isRadarHint && (
        <rect
          x="2.5"
          y="2.5"
          width={TILE_SIZE - 5}
          height={TILE_SIZE - 10}
          rx="8"
          fill="none"
          stroke="#fb923c"
          strokeWidth="1.6"
          strokeDasharray="5 3"
        />
      )}
    </g>
  );
}

interface DungeonTile2DProps {
  tile: Tile;
  heroPower: number;
  biomeId?: BiomeId;
  isDarkened?: boolean;
  isSporeFogged?: boolean;
  isOvergrowth?: boolean;
  isSilenceZone?: boolean;
  isToxicMiasma?: boolean;
  isMirrorActive?: boolean;
  /** v0.14.3: Flipped translucent monster/shadow illusion reflected from adjacent revealed neighbor (distance = 1). */
  mirrorReflectedMonster?: { visualId: MonsterVisualId; isShadow: boolean } | null;
  /** v0.14.3: Reflected radar clue from adjacent revealed non-monster neighbor (distance = 1). */
  mirrorReflectedSignals?: TileSignals | null;
  /** True ONLY when Cleric Heal is armed and this is the caster's tile (decoupled from normal walking). */
  isClericSelfTarget?: boolean;
  isDisarmable: boolean;
  isCrushingTarget: boolean;
  isStunTarget: boolean;
  isTeleportTarget: boolean;
  isDispelTarget: boolean;
  isVenomTarget?: boolean;
  isRuneTarget: boolean;
  isClericHealTarget: boolean;
  armedAction: ArmedActionId | null;
  hasLockpicks: boolean;
  hasMana: boolean;
  isHovered: boolean;
  isSealedBlocked: boolean;
  portalSealed?: boolean;
  lowPerfMode?: boolean;
  isOffscreen?: boolean;
  onHoverStart: (tileId: string) => void;
  onHoverEnd: (tileId: string) => void;
  onLeftClick: (coord: Coord) => void;
  onRightClick: (coord: Coord) => void;
}

/** Subtle geometric Kurzgesagt runes carved into dark fog stone tiles. */
function StoneFogRune({ variant, highlighted }: { variant: number; highlighted: boolean }) {
  const stroke = highlighted ? '#6bf4ff' : variant % 2 === 0 ? '#5fd4ea' : '#b77dff';
  const opacity = highlighted ? 0.88 : 0.42;

  return (
    <g
      transform="translate(30, 28)"
      stroke={stroke}
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
      opacity={opacity}
      pointerEvents="none"
    >
      {variant === 0 && (
        <>
          <polygon points="0,-11 11,0 0,11 -11,0" />
          <circle cx="0" cy="0" r="2.2" fill={stroke} stroke="none" />
        </>
      )}
      {variant === 1 && (
        <>
          <path d="M-9 -8 L9 -8 L-9 8 L9 8" />
          <path d="M0 -11 L0 11" opacity="0.65" />
        </>
      )}
      {variant === 2 && (
        <>
          <polygon points="0,-11 11,9 -11,9" />
          <path d="M-5 3 L5 3" />
        </>
      )}
      {variant === 3 && (
        <>
          <circle cx="0" cy="0" r="7.5" />
          <path d="M0 -12 L0 -9 M0 9 L0 12 M-12 0 L-9 0 M9 0 L12 0" />
        </>
      )}
      {variant === 4 && (
        <>
          <path d="M-9 -4 L0 -11 L9 -4" />
          <path d="M0 -11 L0 11 M-7 5 L7 5" />
        </>
      )}
      {variant === 5 && (
        <>
          <path d="M-9 -9 L9 9 M9 -9 L-9 9" />
          <circle cx="0" cy="0" r="3" />
        </>
      )}
      {variant === 6 && (
        <>
          <path d="M-8 -8 L8 -8 M-11 0 L11 0 M-6 8 L6 8 M0 -8 L0 8" />
        </>
      )}
      {variant === 7 && (
        <>
          <path d="M-8 9 L-8 -9 L8 -9 L8 1 L-2 1" />
          <circle cx="7" cy="8" r="2.2" fill={stroke} stroke="none" />
        </>
      )}
    </g>
  );
}

/** Subtle stone hairline cracks etched into revealed floor slabs. */
function StoneCracks({ variant }: { variant: number }) {
  return (
    <g
      stroke="rgba(42, 46, 68, 0.2)"
      strokeWidth="1.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
      pointerEvents="none"
    >
      {variant === 0 && <path d="M8 10 L15 16 L12 22" />}
      {variant === 1 && <path d="M49 9 L43 15 L47 21" />}
      {variant === 2 && <path d="M10 43 L18 39 L23 44" />}
      {variant === 3 && <path d="M44 42 L39 36 L46 32" />}
      {variant === 4 && (
        <>
          <path d="M11 13 L17 17" />
          <path d="M44 41 L49 36" />
        </>
      )}
      {variant === 5 && <path d="M14 46 L19 41" />}
    </g>
  );
}

/** Sello Rúnico (right-click): geometric crimson rune seal. */
function RuneSeal2D({ pulse, lowPerfMode }: { pulse: boolean; lowPerfMode: boolean }) {
  return (
    <motion.g
      initial={{ scale: 0.3, opacity: 0 }}
      animate={pulse ? { scale: [1, 1.22, 0.94, 1], opacity: 1 } : { scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 480, damping: 20 }}
      transform="translate(30, 28)"
      pointerEvents="none"
    >
      <circle
        cx="0"
        cy="0"
        r="16"
        fill="rgba(255, 43, 89, 0.2)"
        stroke="#ff3366"
        strokeWidth="2.8"
        filter={lowPerfMode ? undefined : 'url(#redGlow)'}
      />
      <polygon
        points="0,-11 11,0 0,11 -11,0"
        fill="rgba(255, 62, 108, 0.25)"
        stroke="#ff85a2"
        strokeWidth="1.9"
      />
      <path d="M-5 -5 L5 5 M5 -5 L-5 5" stroke="#fff0f4" strokeWidth="2.4" strokeLinecap="round" />
    </motion.g>
  );
}

/** Pergamino de Radar / Runa / Sweep overlay on hidden DANGER tile: reveals TRAP (+ variant) vs MONSTER without triggering! */
function RadarDangerSignature({
  subtype,
  trapVariant = 'NORMAL',
}: {
  subtype: 'TRAP' | 'MONSTER';
  trapVariant?: TrapVariant;
}) {
  const isTrap = subtype === 'TRAP';
  const isDeadly = isTrap && trapVariant === 'DEADLY';
  const isDrain = isTrap && trapVariant === 'DRAIN';
  const isCursed = isTrap && trapVariant === 'CURSED';
  const isBlinding = isTrap && trapVariant === 'BLINDING';

  const bgFill = !isTrap
    ? 'rgba(255, 46, 91, 0.16)'
    : isDeadly
      ? 'rgba(136, 19, 55, 0.34)'
      : isDrain
        ? 'rgba(76, 29, 149, 0.34)'
        : isCursed
          ? 'rgba(59, 7, 100, 0.36)'
          : isBlinding
            ? 'rgba(124, 45, 18, 0.36)'
            : 'rgba(255, 190, 59, 0.14)';

  const borderStroke = !isTrap
    ? '#ff4778'
    : isDeadly
      ? '#ff3b6b'
      : isDrain
        ? '#c084fc'
        : isCursed
          ? '#4ade80'
          : isBlinding
            ? '#fb923c'
            : '#fbbf24';

  const spikeFill = isDeadly
    ? '#ff4d79'
    : isDrain
      ? '#c084fc'
      : isCursed
        ? '#c084fc'
        : isBlinding
          ? '#fb923c'
          : '#fbbf24';

  const labelFill = !isTrap
    ? '#ff99b3'
    : isDeadly
      ? '#fda4af'
      : isDrain
        ? '#e9d5ff'
        : isCursed
          ? '#86efac'
          : isBlinding
            ? '#fed7aa'
            : '#fde047';

  const labelText = !isTrap
    ? 'MONSTRUO'
    : isDeadly
      ? 'LETAL'
      : isDrain
        ? 'DRENAJE'
        : isCursed
          ? 'MALDITA'
          : isBlinding
            ? 'CEGADORA'
            : 'TRAMPA';

  return (
    <motion.g
      initial={{ scale: 0.5, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 420, damping: 22 }}
      pointerEvents="none"
    >
      <rect
        x="4"
        y="4"
        width="52"
        height="48"
        rx="8"
        fill={bgFill}
        stroke={borderStroke}
        strokeWidth="1.8"
        strokeDasharray="4 3"
      />
      {isTrap ? (
        <g transform="translate(30, 23)">
          {(isDeadly || isDrain || isCursed || isBlinding) && (
            <circle
              cx="0"
              cy="0"
              r="12"
              fill={
                isDeadly
                  ? 'rgba(136, 19, 55, 0.44)'
                  : isDrain
                    ? 'rgba(59, 7, 100, 0.44)'
                    : isBlinding
                      ? 'rgba(124, 45, 18, 0.44)'
                      : 'rgba(46, 16, 101, 0.44)'
              }
              stroke={borderStroke}
              strokeWidth="1.4"
            />
          )}
          <polygon
            points="0,-10 2.8,-3.5 9.5,-5.5 4.5,0 8.5,6 2.5,3.5 0,10 -2.5,3.5 -8.5,6 -4.5,0 -9.5,-5.5 -2.8,-3.5"
            fill={spikeFill}
          />
          <circle cx="0" cy="0" r="3" fill="#1e1b4b" />
        </g>
      ) : (
        <g transform="translate(30, 23)">
          {/* Horned monster radar silhouette */}
          <path d="M-8 -4 L-11 -10 L-4 -7 M8 -4 L11 -10 L4 -7" stroke="#ff5c82" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          <circle cx="0" cy="1" r="8" fill="#ff4778" />
          <circle cx="-3" cy="0" r="1.7" fill="#1e1b4b" />
          <circle cx="3" cy="0" r="1.7" fill="#1e1b4b" />
        </g>
      )}

      {/* Bottom-left crisp mini SVG variant badges on special revealed traps */}
      {isDeadly && (
        <g transform="translate(4, 37)">
          <circle cx="7" cy="7" r="6.8" fill="#2a0916" stroke="#ff3b6b" strokeWidth="1.4" />
          {/* Twin crimson claws */}
          <path
            d="M4.2 3.8 Q6.2 6.8 6.4 10.6 M8.1 3.4 Q10 6.5 9.8 10.2"
            fill="none"
            stroke="#ff5c82"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M4.2 3.8 L5.3 5.2 M8.1 3.4 L9.2 4.8"
            fill="none"
            stroke="#ffe4e6"
            strokeWidth="1"
            strokeLinecap="round"
          />
        </g>
      )}
      {isDrain && (
        <g transform="translate(4, 37)">
          <circle cx="7" cy="7" r="6.8" fill="#1b0e36" stroke="#c084fc" strokeWidth="1.4" />
          {/* Split violet mana droplet */}
          <path d="M6.4 2.8 C4.2 5.4, 3.6 7.5, 4.4 9.5 C5 10.6, 6 11, 6.4 10.8 Z" fill="#a855f7" />
          <path d="M7.8 2.8 C10 5.4, 10.6 7.5, 9.8 9.5 C9.2 10.6, 8.2 11, 7.8 10.8 Z" fill="#e9d5ff" />
          <path d="M7.1 2.4 L7.1 11.4" stroke="#1b0e36" strokeWidth="1.1" />
        </g>
      )}
      {isCursed && (
        <g transform="translate(4, 37)">
          <circle cx="7" cy="7" r="6.8" fill="#1c1033" stroke="#4ade80" strokeWidth="1.4" />
          {/* Dark green-violet curse rune */}
          <polygon points="7,2.8 10.8,7 7,11.2 3.2,7" fill="#581c87" stroke="#4ade80" strokeWidth="1" />
          <circle cx="7" cy="7" r="1.6" fill="#c084fc" />
        </g>
      )}
      {isBlinding && (
        <g transform="translate(4, 37)">
          <circle cx="7" cy="7" r="6.8" fill="#2b1608" stroke="#fb923c" strokeWidth="1.4" />
          {/* Slashed amber eye */}
          <path d="M2.8 7 Q7 3.8 11.2 7 Q7 10.2 2.8 7 Z" fill="#431407" stroke="#fb923c" strokeWidth="1" />
          <circle cx="7" cy="7" r="1.4" fill="#fde047" />
          <line x1="3.4" y1="10.6" x2="10.6" y2="3.4" stroke="#fdba74" strokeWidth="1.3" strokeLinecap="round" />
        </g>
      )}

      <text
        x="30"
        y="46"
        textAnchor="middle"
        fontFamily="'Plus Jakarta Sans', sans-serif"
        fontWeight="800"
        fontSize="7.4"
        letterSpacing="0.04em"
        fill={labelFill}
      >
        {labelText}
      </text>
    </motion.g>
  );
}

/** Hover lockpick indicator on orthogonally adjacent hidden tiles. */
function DisarmHoverCue({ hasLockpicks }: { hasLockpicks: boolean }) {
  const color = hasLockpicks ? '#38e4ff' : '#ff4d6d';
  return (
    <g pointerEvents="none">
      <rect
        x="3"
        y="3"
        width="54"
        height="50"
        rx="9"
        fill={hasLockpicks ? 'rgba(56, 228, 255, 0.14)' : 'rgba(255, 77, 109, 0.14)'}
        stroke={color}
        strokeWidth="2.2"
        strokeDasharray="6 4"
      />
      <g transform="translate(30, 12)">
        <rect x="-13" y="-8" width="26" height="15" rx="7.5" fill="#111535" stroke={color} strokeWidth="1.5" />
        {hasLockpicks ? (
          <g transform="translate(-5, -0.5)">
            <circle cx="2" cy="0" r="2.4" fill="none" stroke="#fde047" strokeWidth="1.6" />
            <path d="M4.4 0 L10 0 M8 0 L8 2.4 M10 0 L10 2" stroke="#fde047" strokeWidth="1.6" strokeLinecap="round" />
          </g>
        ) : (
          <path d="M-3 -3 L3 3 M3 -3 L-3 3" stroke="#ff5c7c" strokeWidth="2" strokeLinecap="round" />
        )}
      </g>
    </g>
  );
}

/** Radiant Electric Blue EXIT Portal in top-down view (with golden/crimson rune seal lock when sealed). */
function ExitPortal2D({
  lowPerfMode,
  portalSealed = false,
}: {
  lowPerfMode: boolean;
  portalSealed?: boolean;
}) {
  return (
    <g transform="translate(30, 29)" pointerEvents="none">
      <circle
        cx="0"
        cy="0"
        r="22"
        fill="url(#exitPortalGrad)"
        opacity={portalSealed ? 0.62 : 1}
        filter={lowPerfMode ? undefined : 'url(#blueGlow)'}
      />
      {lowPerfMode ? (
        <path
          d="M0 -16 C10 -16, 15 -7, 11 4 C8 12, -4 14, -10 7 C-14 1, -10 -10, -1 -10 C5 -10, 7 -3, 2 1"
          fill="none"
          stroke={portalSealed ? '#93c5fd' : '#cffafe'}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      ) : (
        <motion.g
          animate={{ rotate: portalSealed ? 0 : 360 }}
          transition={{ duration: 5.5, repeat: Infinity, ease: 'linear' }}
        >
          <path
            d="M0 -16 C10 -16, 15 -7, 11 4 C8 12, -4 14, -10 7 C-14 1, -10 -10, -1 -10 C5 -10, 7 -3, 2 1"
            fill="none"
            stroke={portalSealed ? '#93c5fd' : '#cffafe'}
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        </motion.g>
      )}
      <circle cx="0" cy="0" r="4.5" fill="#ffffff" />

      {/* Hito 9A: Geometric rune chains + padlock badge when EXIT is sealed */}
      {portalSealed && (
        <g>
          <path
            d="M-16 -12 L16 12 M16 -12 L-16 12"
            stroke="#fbbf24"
            strokeWidth="2.4"
            strokeDasharray="4 2.5"
            strokeLinecap="round"
          />
          <circle
            cx="0"
            cy="0"
            r="17"
            fill="none"
            stroke="#ff4d79"
            strokeWidth="2"
            strokeDasharray="5 3"
          />
          <rect
            x="-7"
            y="-1"
            width="14"
            height="11"
            rx="3"
            fill="#1e1b4b"
            stroke="#fde047"
            strokeWidth="1.8"
          />
          <path
            d="M-4 -1 V-5 C-4 -8.2, 4 -8.2, 4 -5 V-1"
            fill="none"
            stroke="#fde047"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="0" cy="4.2" r="1.6" fill="#fde047" />
        </g>
      )}
    </g>
  );
}

/** Hito 9A: Kurzgesagt Magic Well (Yellow channel resource: glowing arcane basin when active, dry stone when used). */
function MagicWell2D({
  well,
  lowPerfMode,
}: {
  well: MagicWellState;
  lowPerfMode: boolean;
}) {
  if (well.used) {
    return (
      <g transform="translate(30, 30)" opacity="0.46" pointerEvents="none">
        <ellipse cx="0" cy="2" rx="15" ry="11" fill="#1e293b" stroke="#64748b" strokeWidth="1.6" />
        <ellipse cx="0" cy="2" rx="9.5" ry="6.2" fill="#0f172a" stroke="#475569" strokeWidth="1.1" />
        <path d="M-4.5 2 L4 -1 M-2 5 L4.5 3" stroke="#64748b" strokeWidth="1.2" strokeLinecap="round" />
      </g>
    );
  }

  return (
    <g transform="translate(30, 29)" pointerEvents="none">
      <circle
        cx="0"
        cy="0"
        r="18"
        fill="rgba(253, 224, 71, 0.2)"
        stroke="#fde047"
        strokeWidth="1.6"
        filter={lowPerfMode ? undefined : 'url(#goldGlow)'}
      />
      <ellipse cx="0" cy="3" rx="15.5" ry="11" fill="#1e293b" stroke="#fbbf24" strokeWidth="2" />
      <ellipse cx="0" cy="2" rx="11" ry="7" fill="#06b6d4" stroke="#a5f3fc" strokeWidth="1.4" />
      <ellipse cx="-2" cy="0.5" rx="5" ry="2.6" fill="#67e8f9" opacity="0.85" />
      <circle cx="5" cy="4" r="1.7" fill="#fef08a" />
      <rect
        x="-18"
        y="12"
        width="36"
        height="12"
        rx="6"
        fill="#13163c"
        stroke="#fde047"
        strokeWidth="1.2"
      />
      <text
        x="0"
        y="20.6"
        textAnchor="middle"
        fontFamily="'JetBrains Mono', monospace"
        fontWeight="700"
        fontSize="7.8"
        fill="#fef08a"
      >
        +{well.hp}/+{well.mana}
      </text>
    </g>
  );
}

/** Parche 9A.1: Kurzgesagt Blue-channel Floor Mechanisms (dimmed ~46% slate once activated so radar badge pops cleanly). */
function SpecialFeature2D({
  feature,
  lowPerfMode,
}: {
  feature: SpecialFeatureState;
  lowPerfMode: boolean;
}) {
  if (feature.kind === 'portal_seal_altar') {
    const active = !feature.activated;
    return (
      <g transform="translate(30, 29)" opacity={active ? 1 : 0.46} pointerEvents="none">
        <circle
          cx="0"
          cy="0"
          r="17.5"
          fill={active ? 'rgba(14, 165, 233, 0.26)' : 'rgba(30, 41, 59, 0.4)'}
          stroke={active ? '#38e4ff' : '#64748b'}
          strokeWidth={active ? '2' : '1.4'}
          filter={active && !lowPerfMode ? 'url(#blueGlow)' : undefined}
        />
        <rect
          x="-11"
          y="3"
          width="22"
          height="9"
          rx="3"
          fill={active ? '#0c4a6e' : '#1e293b'}
          stroke={active ? '#7dd3fc' : '#475569'}
          strokeWidth="1.6"
        />
        <polygon
          points="0,-13 8.5,-3 0,6 -8.5,-3"
          fill={active ? '#38e4ff' : '#334155'}
          stroke={active ? '#fde047' : '#64748b'}
          strokeWidth="1.8"
        />
        {active && <circle cx="0" cy="-3" r="2.6" fill="#ffffff" />}
      </g>
    );
  }

  if (feature.kind === 'portal_obelisk') {
    const active = !feature.activated;
    return (
      <g transform="translate(30, 29)" opacity={active ? 1 : 0.46} pointerEvents="none">
        <circle
          cx="0"
          cy="0"
          r="17.5"
          fill={active ? 'rgba(14, 165, 233, 0.26)' : 'rgba(30, 41, 59, 0.4)'}
          stroke={active ? '#38e4ff' : '#64748b'}
          strokeWidth={active ? '2' : '1.4'}
          filter={active && !lowPerfMode ? 'url(#blueGlow)' : undefined}
        />
        <polygon
          points="0,-15 8,10 -8,10"
          fill={active ? '#0284c7' : '#1e293b'}
          stroke={active ? '#e0f2fe' : '#64748b'}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <circle cx="0" cy="-2" r="3.2" fill={active ? '#fde047' : '#64748b'} />
      </g>
    );
  }

  if (feature.kind === 'ritual_altar') {
    const active = !feature.activated;
    const isStrength = feature.altarKind === 'strength';
    const isVeil = feature.altarKind === 'veil';
    const accent = isStrength ? '#ff4d79' : isVeil ? '#c084fc' : '#4ade80';
    const coreFill = isStrength ? '#9f1239' : isVeil ? '#581c87' : '#14532d';

    return (
      <g transform="translate(30, 29)" opacity={active ? 1 : 0.42} pointerEvents="none">
        {/* Outer Blue-channel Ritual Ring */}
        <circle
          cx="0"
          cy="0"
          r="19"
          fill={active ? 'rgba(14, 165, 233, 0.24)' : 'rgba(30, 41, 59, 0.38)'}
          stroke={active ? '#38e4ff' : '#64748b'}
          strokeWidth={active ? '2.1' : '1.4'}
          strokeDasharray={active ? '6 3' : undefined}
        />
        {/* Stone Pedestal */}
        <rect
          x="-12"
          y="4"
          width="24"
          height="9"
          rx="3"
          fill={active ? '#162447' : '#1e293b'}
          stroke={active ? '#7dd3fc' : '#475569'}
          strokeWidth="1.6"
        />
        {/* Ritual Crystal Obelisk */}
        <polygon
          points="0,-15 9,-2 6,5 -6,5 -9,-2"
          fill={active ? coreFill : '#334155'}
          stroke={active ? accent : '#64748b'}
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        {/* Kind-specific geometric emblem */}
        {active && isStrength && (
          <polygon points="0,-10 3.5,-2 0,2 -3.5,-2" fill="#fde047" />
        )}
        {active && isVeil && (
          <>
            <path d="M-5 -2 Q0 -6.5 5 -2 Q0 2.5 -5 -2 Z" fill="#1e1b4b" stroke="#e9d5ff" strokeWidth="1" />
            <circle cx="0" cy="-2" r="1.6" fill="#38e4ff" />
          </>
        )}
        {active && !isStrength && !isVeil && (
          <circle cx="0" cy="-3" r="3" fill="#4ade80" stroke="#ecfdf5" strokeWidth="1" />
        )}
        {!active && (
          <path d="M-5 -6 L5 4 M5 -6 L-5 4" stroke="#94a3b8" strokeWidth="1.6" strokeLinecap="round" />
        )}
      </g>
    );
  }

  // biome_altar (Hito 10C Blue-channel room switch / altar; v0.14.1 persistent lit brazier & purified landmark)
  if (feature.kind === 'biome_altar') {
    const active = !feature.activated;
    const isLight = feature.effect === 'DARKNESS';
    const isSpore = feature.effect === 'SPORE_FOG';
    const isMirror = feature.effect === 'CRYSTAL_MIRROR';

    if (isLight) {
      if (!active) {
        // Lit flaming Brazier — stays brightly visible as a lit landmark (zero blur / zero heavy glow!)
        return (
          <g transform="translate(30, 30)" pointerEvents="none">
            <circle cx="0" cy="-6" r="20" fill="rgba(251, 191, 36, 0.2)" />
            <circle cx="0" cy="-6" r="13" fill="rgba(249, 115, 22, 0.22)" />
            {/* Dark iron brazier pedestal */}
            <rect x="-8" y="10" width="16" height="5" rx="2" fill="#334155" stroke="#0f172a" strokeWidth="1.4" />
            <path d="M-12 0 L12 0 L8 10 L-8 10 Z" fill="#475569" stroke="#0f172a" strokeWidth="1.6" strokeLinejoin="round" />
            <rect x="-13" y="-2" width="26" height="4" rx="2" fill="#64748b" stroke="#0f172a" strokeWidth="1.2" />
            {/* 3-layer flat geometric Kurzgesagt flame */}
            <path d="M0 -20 C6 -13 10 -8 8 -2 C6 2 -6 2 -8 -2 C-10 -8 -6 -13 0 -20 Z" fill="#f97316" stroke="#7c2d12" strokeWidth="1.1" />
            <path d="M0 -14 C4 -9 6 -6 4 -1 C3 1 -3 1 -4 -1 C-6 -6 -4 -9 0 -14 Z" fill="#fbbf24" />
            <path d="M0 -9 C2 -6 3 -4 2 -1 L-2 -1 C-3 -4 -2 -6 0 -9 Z" fill="#fef9c3" />
          </g>
        );
      }
      // Unlit Brazier awaiting activation (blue-gold runic signal)
      return (
        <g transform="translate(30, 30)" pointerEvents="none">
          <rect x="-8" y="10" width="16" height="5" rx="2" fill="#1e293b" stroke="#0f172a" strokeWidth="1.4" />
          <path d="M-12 0 L12 0 L8 10 L-8 10 Z" fill="#0c4a6e" stroke="#38e4ff" strokeWidth="1.6" strokeLinejoin="round" />
          <rect x="-13" y="-2" width="26" height="4" rx="2" fill="#0e3758" stroke="#38e4ff" strokeWidth="1.2" />
          <polygon points="0,-16 7,-6 0,-1 -7,-6" fill="#fde047" stroke="#0c4a6e" strokeWidth="1.3" strokeLinejoin="round" />
          <circle cx="0" cy="-7" r="2.2" fill="#ffffff" />
        </g>
      );
    }

    const core = isSpore
      ? '#4ade80'
      : isMirror
        ? '#67e8f9'
        : '#38e4ff';
    return (
      <g transform="translate(30, 30)" opacity={active ? 1 : 0.92} pointerEvents="none">
        {!active && (
          <circle cx="0" cy="-3" r="15" fill="rgba(52, 211, 153, 0.16)" />
        )}
        <rect
          x="-13"
          y="3"
          width="26"
          height="10"
          rx="3"
          fill={active ? '#0c4a6e' : '#064e3b'}
          stroke={active ? '#38e4ff' : '#34d399'}
          strokeWidth="1.6"
        />
        <polygon
          points="0,-15 10,-2 6,4 -6,4 -10,-2"
          fill={active ? '#0e3758' : '#065f46'}
          stroke={active ? core : '#6ee7b7'}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {active ? (
          <circle cx="0" cy="-4" r="4" fill={core} />
        ) : (
          <path d="M-4 -4 L-1 -1 L5 -7" fill="none" stroke="#d1fae5" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        )}
      </g>
    );
  }

  // secret_switch
  const active = !feature.activated;
  return (
    <g transform="translate(30, 29)" opacity={active ? 1 : 0.46} pointerEvents="none">
      <rect
        x="-14"
        y="-14"
        width="28"
        height="28"
        rx="7"
        fill={active ? '#0c4a6e' : '#1e293b'}
        stroke={active ? '#38e4ff' : '#64748b'}
        strokeWidth={active ? '2' : '1.4'}
        filter={active && !lowPerfMode ? 'url(#blueGlow)' : undefined}
      />
      <polygon
        points="0,-8 8,0 0,8 -8,0"
        fill={active ? '#38e4ff' : '#475569'}
        stroke={active ? '#e0f2fe' : '#64748b'}
        strokeWidth="1.4"
      />
      <circle cx="0" cy="0" r="2.6" fill={active ? '#ffffff' : '#1e293b'} />
    </g>
  );
}

/** Revealed uncollected POWERUP icon (lockpicks, passive relic, or consumable). */
function PowerupIcon2D({
  payload,
  lowPerfMode,
}: {
  payload: PowerupPayload;
  lowPerfMode: boolean;
}) {
  const inner = (
    <>
      <circle cx="0" cy="0" r="16" fill="rgba(250, 204, 21, 0.24)" stroke="#fde047" strokeWidth="1.8" />
      {payload.kind === 'lockpicks' && (
        <g transform="translate(-8, 0)">
          <circle cx="4" cy="0" r="4" fill="#fbbf24" stroke="#713f12" strokeWidth="1.4" />
          <path d="M8 0 L17 0 M13 0 L13 4 M16 0 L16 3" stroke="#fef08a" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      )}
      {payload.kind === 'gold' && (
        <g>
          <circle cx="0" cy="0" r="10.5" fill="#f59e0b" stroke="#fef08a" strokeWidth="2" />
          <circle cx="0" cy="0" r="6.5" fill="none" stroke="#b45309" strokeWidth="1.5" />
          <path d="M0 -4.5 V4.5 M-2.6 -1.8 C-2.6 -3.5 2.6 -3.5 2.6 -1.6 C2.6 0 -2.6 0 -2.6 1.8 C-2.6 3.5 2.6 3.5 2.6 1.8" stroke="#fef9c3" strokeWidth="1.7" strokeLinecap="round" />
        </g>
      )}
      {payload.kind === 'passive' && payload.itemId === 'arcane_shield' && (
        <path d="M0 -10 L9 -6 L8 3 C7 7, 3.5 9.5, 0 11 C-3.5 9.5, -7 7, -8 3 L-9 -6 Z" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="1.8" />
      )}
      {payload.kind === 'passive' && payload.itemId === 'magic_pouch' && (
        <g>
          <rect x="-8" y="-4" width="16" height="13" rx="5" fill="#d97706" stroke="#fef08a" strokeWidth="1.8" />
          <path d="M-5 -4 L-3 -9 L3 -9 L5 -4" fill="#f59e0b" stroke="#fef08a" strokeWidth="1.5" />
        </g>
      )}
      {payload.kind === 'consumable' && payload.itemId === 'power_elixir' && (
        <g>
          <rect x="-3" y="-11" width="6" height="4" rx="1.5" fill="#fde047" />
          <polygon
            points="0,-7 9,4.5 6,11 -6,11 -9,4.5"
            fill="#e11d48"
            stroke="#fde047"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <polygon points="0,-4.5 2,0 1.4,4.4 -1.4,4.4 -2,0" fill="#fffbeb" stroke="#7c2d12" strokeWidth="0.7" strokeLinejoin="round" />
          <rect x="-3.4" y="4.2" width="6.8" height="1.8" rx="0.8" fill="#fde047" stroke="#7c2d12" strokeWidth="0.6" />
          <rect x="-0.9" y="6" width="1.8" height="2.4" rx="0.5" fill="#fef08a" />
        </g>
      )}
      {payload.kind === 'consumable' && payload.itemId === 'clarity_elixir' && (
        <g>
          <rect x="-3" y="-11" width="6" height="4" rx="1.5" fill="#bae6fd" />
          <circle cx="0" cy="2" r="8.5" fill="#0e7490" stroke="#67e8f9" strokeWidth="1.8" />
          <path d="M-5.5 2 Q0 -2.8 5.5 2 Q0 6.8 -5.5 2 Z" fill="#0f172a" stroke="#67e8f9" strokeWidth="1.1" />
          <circle cx="0" cy="2" r="1.8" fill="#38e4ff" />
        </g>
      )}
      {payload.kind === 'consumable' && payload.itemId === 'cleanse_elixir' && (
        <g>
          <rect x="-3" y="-11" width="6" height="4" rx="1.5" fill="#fde047" />
          <path
            d="M-3.5 -7 L3.5 -7 L8.5 3 C9 7, 6.2 10.5, 2.8 10.5 L-2.8 10.5 C-6.2 10.5, -9 7, -8.5 3 Z"
            fill="#0c4a6e"
            stroke="#38e4ff"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M0 -3.5 L1.4 0.4 L5.2 1.8 L1.4 3.2 L0 7 L-1.4 3.2 L-5.2 1.8 L-1.4 0.4 Z"
            fill="#fef08a"
          />
        </g>
      )}
      {payload.kind === 'consumable' && payload.itemId === 'health_potion' && (
        <g>
          <rect x="-3" y="-10" width="6" height="4" rx="1.5" fill="#e2e8f0" />
          <circle cx="0" cy="2" r="8.5" fill="#ff3b6b" stroke="#ffd6e0" strokeWidth="1.8" />
          <circle cx="-2.5" cy="0" r="2" fill="#ffffff" opacity="0.7" />
        </g>
      )}
      {payload.kind === 'consumable' && payload.itemId === 'mana_potion' && (
        <g>
          <rect x="-3" y="-11" width="6" height="4" rx="1.5" fill="#e2e8f0" />
          <polygon
            points="0,-6 9,3 0,12 -9,3"
            fill="#8b5cf6"
            stroke="#67e8f9"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <circle cx="-2" cy="1.5" r="1.8" fill="#e0f2fe" opacity="0.85" />
        </g>
      )}
      {payload.kind === 'consumable' && payload.itemId === 'radar_scroll' && (
        <g>
          <rect x="-8" y="-9" width="16" height="18" rx="3" fill="#fef3c7" stroke="#f59e0b" strokeWidth="1.8" />
          <circle cx="0" cy="0" r="4.5" fill="none" stroke="#0284c7" strokeWidth="1.8" />
          <path d="M0 -6 L0 6 M-6 0 L6 0" stroke="#0284c7" strokeWidth="1.4" />
        </g>
      )}
      {payload.kind === 'consumable' && payload.itemId === 'venom_vial' && (
        <g>
          <rect x="-3" y="-11" width="6" height="4" rx="1.4" fill="#d97706" />
          <path
            d="M-3.5 -7 L3.5 -7 L8.5 3 C9 7, 6.2 10.5, 2.8 10.5 L-2.8 10.5 C-6.2 10.5, -9 7, -8.5 3 Z"
            fill="#14532d"
            stroke="#4ade80"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M-6 2.5 L6 2.5 L6.5 4.8 C6.1 7.2, 4.4 8.6, 2.2 8.6 L-2.2 8.6 C-4.4 8.6, -6.1 7.2, -6.5 4.8 Z"
            fill="#22c55e"
          />
          <circle cx="-2.2" cy="5.2" r="1.4" fill="#bbf7d0" />
          <circle cx="2.4" cy="0" r="1.3" fill="#4ade80" />
        </g>
      )}
      {payload.kind === 'consumable' && payload.itemId === 'shield_scroll' && (
        <g>
          <rect x="-8.5" y="-9.5" width="17" height="19" rx="3.8" fill="#fef3c7" stroke="#38e4ff" strokeWidth="2" />
          <path
            d="M0 -5.5 L5.2 -3.3 L4.5 1.5 C4 3.8, 2 5.4, 0 6.2 C-2 5.4, -4 3.8, -4.5 1.5 L-5.2 -3.3 Z"
            fill="#0284c7"
            stroke="#7dd3fc"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          <path d="M0 -2.4 V3 M-2.4 0.3 H2.4" stroke="#e0f2fe" strokeWidth="1.5" strokeLinecap="round" />
        </g>
      )}
      {payload.kind === 'consumable' && payload.itemId === 'phoenix_feather' && (
        <g>
          <path
            d="M8.5 -9.5 C3 -9.5, -2.5 -6.2, -6 -1 L-3.6 0 L-7.2 2 C-8.2 4, -8.4 6.2, -7.6 8 C-5.4 8.6, -2.6 8, 0 6.2 L-0.7 3.8 L2.2 4.4 C6.6 0.8, 9.2 -4.2, 8.5 -9.5 Z"
            fill="#f97316"
            stroke="#fef08a"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M7.3 -8.2 C3.1 -7.6, -0.8 -4.8, -3.5 -0.4 C-1.4 1.6, 2.2 1.4, 5.2 -1.8 C6.8 -3.7, 7.6 -6, 7.3 -8.2 Z"
            fill="#facc15"
          />
          <path d="M7.6 -8.5 C3.6 -4.5, -1.8 1.2, -9.2 9.4" stroke="#fffbeb" strokeWidth="1.9" strokeLinecap="round" />
        </g>
      )}
      {payload.kind === 'consumable' && payload.itemId === 'gem_power' && (
        <g>
          <polygon points="-10,-5.5 0,-9.5 10,-5.5 7,3 0,10.5 -7,3" fill="#e11d48" stroke="#ffe4e6" strokeWidth="1.7" strokeLinejoin="round" />
          <polygon points="0,-9.5 6,-4 0,10.5 -6,-4" fill="#ff4d79" />
          <polygon points="-6.5,-4.5 -0.5,-7.5 -3,-0.5" fill="#ffffff" opacity="0.68" />
        </g>
      )}
      {payload.kind === 'consumable' && payload.itemId === 'gem_perception' && (
        <g>
          <polygon points="-12,0 -4.5,-6.5 4.5,-6.5 12,0 4.5,6.5 -4.5,6.5" fill="#0284c7" stroke="#e0f2fe" strokeWidth="1.7" strokeLinejoin="round" />
          <polygon points="-8,0 0,-4.5 8,0 0,4.5" fill="#38e4ff" />
          <polygon points="0,-2.8 4,0 0,2.8 -4,0" fill="#e0f2fe" />
        </g>
      )}
      {payload.kind === 'consumable' && payload.itemId === 'gem_vitality' && (
        <g>
          <polygon points="-5,-9.5 5,-9.5 9.5,-5 9.5,5 5,9.5 -5,9.5 -9.5,5 -9.5,-5" fill="#059669" stroke="#d1fae5" strokeWidth="1.7" strokeLinejoin="round" />
          <polygon points="-3,-6.2 3,-6.2 6.2,-3 6.2,3 3,6.2 -3,6.2 -6.2,3 -6.2,-3" fill="#2ceaa3" />
          <polygon points="-6.2,-3 -3,-6.2 3,-6.2 0,0 -6.2,0" fill="#ffffff" opacity="0.42" />
        </g>
      )}
      {payload.kind === 'consumable' && payload.itemId === 'gem_mana' && (
        <g>
          <polygon points="0,-11 7.5,-3.5 6.2,6.5 0,11 -6.2,6.5 -7.5,-3.5" fill="#7e22ce" stroke="#f3e8ff" strokeWidth="1.7" strokeLinejoin="round" />
          <polygon points="0,-11 4.2,-2.5 0,11 -4.2,-2.5" fill="#c084fc" />
          <polygon points="0,-11 -4.2,-2.5 0,-2.5" fill="#ffffff" opacity="0.7" />
        </g>
      )}
      {payload.kind === 'consumable' && payload.itemId === 'kings_gem' && (
        <g>
          <path d="M-5 -10 L-2.5 -7 L0 -12 L2.5 -7 L5 -10 L4 -6 H-4 Z" fill="#fde047" />
          <polygon points="0,-6.5 9.5,0 0,10.5 -9.5,0" fill="#f59e0b" stroke="#fef08a" strokeWidth="1.8" strokeLinejoin="round" />
          <polygon points="0,-6.5 4.8,0 0,10.5 -4.8,0" fill="#fde047" />
        </g>
      )}
      {payload.kind === 'consumable' &&
        (payload.itemId === 'recovery_potion' ||
          payload.itemId === 'dispel_scroll' ||
          payload.itemId === 'banish_scroll' ||
          payload.itemId === 'runic_sword' ||
          payload.itemId === 'arcane_lenses' ||
          payload.itemId === 'runic_armor' ||
          payload.itemId === 'magic_crown') && (
          <g>
            {payload.itemId === 'recovery_potion' && (
              <>
                <circle cx="0" cy="1.5" r="8.5" fill="#0f172a" stroke="#fde047" strokeWidth="1.8" />
                <path d="M0 -7 A8.5 8.5 0 0 0 0 10 Z" fill="#ff3b6b" />
                <path d="M0 -7 A8.5 8.5 0 0 1 0 10 Z" fill="#38bdf8" />
                <path d="M0 -2.5 V5.5 M-4 1.5 H4" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" />
              </>
            )}
            {payload.itemId === 'dispel_scroll' && (
              <>
                <rect x="-8" y="-9.5" width="16" height="19" rx="3.5" fill="#fef3c7" stroke="#c084fc" strokeWidth="2" />
                <path d="M0 -5 L2 -1 L6 0.5 L2 2 L0 6 L-2 2 L-6 0.5 L-2 -1 Z" fill="#9333ea" />
              </>
            )}
            {payload.itemId === 'banish_scroll' && (
              <>
                <rect x="-8" y="-9.5" width="16" height="19" rx="3.5" fill="#fef3c7" stroke="#f97316" strokeWidth="2" />
                <path d="M-3.5 3.5 L3.5 -3.5 M-1 -3.5 H3.5 V1" stroke="#c2410c" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
              </>
            )}
            {payload.itemId === 'runic_sword' && (
              <>
                <path d="M6 -9 L9.5 -9 L9.5 -5.5 L-1 5 L-4.5 1.5 Z" fill="#ff4d79" stroke="#ffe4e6" strokeWidth="1.4" />
                <path d="M-6 -0.5 L1.5 7 M-3 3.5 L-8 8.5" stroke="#fde047" strokeWidth="2.4" strokeLinecap="round" />
              </>
            )}
            {payload.itemId === 'arcane_lenses' && (
              <>
                <circle cx="-5" cy="1" r="4.8" fill="rgba(56,228,255,0.28)" stroke="#38e4ff" strokeWidth="2" />
                <circle cx="5" cy="1" r="4.8" fill="rgba(56,228,255,0.28)" stroke="#38e4ff" strokeWidth="2" />
                <path d="M-10 0 L-7 -5 M10 0 L7 -5" stroke="#fde047" strokeWidth="1.7" strokeLinecap="round" />
              </>
            )}
            {payload.itemId === 'runic_armor' && (
              <>
                <path d="M-6 -8 H6 L9 -3 L6 -1 V9 H-6 V-1 L-9 -3 Z" fill="#059669" stroke="#6ee7b7" strokeWidth="1.7" />
                <polygon points="0,-3 3,1 0,5 -3,1" fill="#2ceaa3" />
              </>
            )}
            {payload.itemId === 'magic_crown' && (
              <>
                <path d="M-9 5 L-7 -6 L-2 -1.5 L0 -8 L2 -1.5 L7 -6 L9 5 Z" fill="#9333ea" stroke="#fde047" strokeWidth="1.7" strokeLinejoin="round" />
                <rect x="-8" y="5" width="16" height="3.2" rx="1.2" fill="#f59e0b" />
              </>
            )}
          </g>
        )}
    </>
  );

  if (lowPerfMode) {
    return (
      <g transform="translate(30, 28)" pointerEvents="none">
        {inner}
      </g>
    );
  }

  return (
    <motion.g
      animate={{ y: [0, -3, 0] }}
      transition={{ duration: 1.9, repeat: Infinity, ease: 'easeInOut' }}
      transform="translate(30, 28)"
      filter="url(#goldGlow)"
      pointerEvents="none"
    >
      {inner}
    </motion.g>
  );
}

/** Player-dropped consumable resting on a revealed tile (distinct cyan-white ring; not counted by yellow radar). */
function DroppedItemIcon2D({ itemId }: { itemId: ConsumableItemId }) {
  return (
    <g transform="translate(30, 30)" pointerEvents="none">
      <circle
        cx="0"
        cy="0"
        r="14.5"
        fill="rgba(15, 23, 56, 0.72)"
        stroke="#67e8f9"
        strokeWidth="1.6"
        strokeDasharray="4 2"
      />
      <g transform="scale(0.84)">
        {itemId === 'health_potion' && (
          <g>
            <rect x="-3" y="-10" width="6" height="4" rx="1.5" fill="#e2e8f0" />
            <circle cx="0" cy="2" r="8.5" fill="#ff3b6b" stroke="#ffd6e0" strokeWidth="1.8" />
          </g>
        )}
        {itemId === 'mana_potion' && (
          <g>
            <rect x="-3" y="-11" width="6" height="4" rx="1.5" fill="#e2e8f0" />
            <polygon points="0,-6 9,3 0,12 -9,3" fill="#8b5cf6" stroke="#67e8f9" strokeWidth="1.8" />
          </g>
        )}
        {itemId === 'radar_scroll' && (
          <g>
            <rect x="-8" y="-9" width="16" height="18" rx="3" fill="#fef3c7" stroke="#f59e0b" strokeWidth="1.8" />
            <circle cx="0" cy="0" r="4.5" fill="none" stroke="#0284c7" strokeWidth="1.8" />
          </g>
        )}
        {itemId === 'power_elixir' && (
          <g>
            <rect x="-3" y="-11" width="6" height="4" rx="1.5" fill="#fde047" />
            <polygon points="0,-7 9,4.5 6,11 -6,11 -9,4.5" fill="#e11d48" stroke="#fde047" strokeWidth="1.8" strokeLinejoin="round" />
            <polygon points="0,-4.5 2,0 1.4,4.4 -1.4,4.4 -2,0" fill="#fffbeb" stroke="#7c2d12" strokeWidth="0.7" strokeLinejoin="round" />
            <rect x="-3.4" y="4.2" width="6.8" height="1.8" rx="0.8" fill="#fde047" />
          </g>
        )}
        {itemId === 'clarity_elixir' && (
          <g>
            <rect x="-3" y="-11" width="6" height="4" rx="1.5" fill="#bae6fd" />
            <circle cx="0" cy="2" r="8.5" fill="#0e7490" stroke="#67e8f9" strokeWidth="1.8" />
            <circle cx="0" cy="2" r="2.2" fill="#38e4ff" />
          </g>
        )}
        {itemId === 'cleanse_elixir' && (
          <g>
            <rect x="-3" y="-11" width="6" height="4" rx="1.5" fill="#fde047" />
            <path
              d="M-3.5 -7 L3.5 -7 L8.5 3 C9 7, 6.2 10.5, 2.8 10.5 L-2.8 10.5 C-6.2 10.5, -9 7, -8.5 3 Z"
              fill="#0c4a6e"
              stroke="#38e4ff"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path
              d="M0 -3.5 L1.4 0.4 L5.2 1.8 L1.4 3.2 L0 7 L-1.4 3.2 L-5.2 1.8 L-1.4 0.4 Z"
              fill="#fef08a"
            />
          </g>
        )}
        {itemId === 'venom_vial' && (
          <g>
            <rect x="-3" y="-11" width="6" height="4" rx="1.4" fill="#d97706" />
            <path
              d="M-3.5 -7 L3.5 -7 L8.5 3 C9 7, 6.2 10.5, 2.8 10.5 L-2.8 10.5 C-6.2 10.5, -9 7, -8.5 3 Z"
              fill="#14532d"
              stroke="#4ade80"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <circle cx="0" cy="4.2" r="2.6" fill="#22c55e" />
          </g>
        )}
        {itemId === 'shield_scroll' && (
          <g>
            <rect x="-8.5" y="-9.5" width="17" height="19" rx="3.8" fill="#fef3c7" stroke="#38e4ff" strokeWidth="2" />
            <path
              d="M0 -5.5 L5.2 -3.3 L4.5 1.5 C4 3.8, 2 5.4, 0 6.2 C-2 5.4, -4 3.8, -4.5 1.5 L-5.2 -3.3 Z"
              fill="#0284c7"
              stroke="#7dd3fc"
              strokeWidth="1.3"
            />
          </g>
        )}
        {itemId === 'phoenix_feather' && (
          <g>
            <path
              d="M8.5 -9.5 C3 -9.5, -2.5 -6.2, -6 -1 L-3.6 0 L-7.2 2 C-8.2 4, -8.4 6.2, -7.6 8 C-5.4 8.6, -2.6 8, 0 6.2 L-0.7 3.8 L2.2 4.4 C6.6 0.8, 9.2 -4.2, 8.5 -9.5 Z"
              fill="#f97316"
              stroke="#fef08a"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path d="M7.6 -8.5 C3.6 -4.5, -1.8 1.2, -9.2 9.4" stroke="#fffbeb" strokeWidth="1.9" strokeLinecap="round" />
          </g>
        )}
        {itemId === 'gem_power' && (
          <polygon points="-10,-5.5 0,-9.5 10,-5.5 7,3 0,10.5 -7,3" fill="#e11d48" stroke="#ffe4e6" strokeWidth="1.7" strokeLinejoin="round" />
        )}
        {itemId === 'gem_perception' && (
          <polygon points="-12,0 -4.5,-6.5 4.5,-6.5 12,0 4.5,6.5 -4.5,6.5" fill="#0284c7" stroke="#e0f2fe" strokeWidth="1.7" strokeLinejoin="round" />
        )}
        {itemId === 'gem_vitality' && (
          <polygon points="-5,-9.5 5,-9.5 9.5,-5 9.5,5 5,9.5 -5,9.5 -9.5,5 -9.5,-5" fill="#059669" stroke="#d1fae5" strokeWidth="1.7" strokeLinejoin="round" />
        )}
        {itemId === 'gem_mana' && (
          <polygon points="0,-11 7.5,-3.5 6.2,6.5 0,11 -6.2,6.5 -7.5,-3.5" fill="#7e22ce" stroke="#f3e8ff" strokeWidth="1.7" strokeLinejoin="round" />
        )}
      </g>
    </g>
  );
}

function MirrorDirectionEdge({ dir }: { dir: MirrorDirection }) {
  if (dir === 'N') {
    return (
      <g pointerEvents="none">
        <line x1="9" y1="2" x2="51" y2="2" stroke="#f0f9ff" strokeWidth="3.2" strokeLinecap="round" />
        <polygon points="30,1 25,8 35,8" fill="#67e8f9" stroke="#083344" strokeWidth="1.2" strokeLinejoin="round" />
      </g>
    );
  }
  if (dir === 'S') {
    return (
      <g pointerEvents="none">
        <line x1="9" y1="53" x2="51" y2="53" stroke="#f0f9ff" strokeWidth="3.2" strokeLinecap="round" />
        <polygon points="30,54 25,47 35,47" fill="#67e8f9" stroke="#083344" strokeWidth="1.2" strokeLinejoin="round" />
      </g>
    );
  }
  if (dir === 'W') {
    return (
      <g pointerEvents="none">
        <line x1="2" y1="9" x2="2" y2="46" stroke="#f0f9ff" strokeWidth="3.2" strokeLinecap="round" />
        <polygon points="1,27.5 8,22.5 8,32.5" fill="#67e8f9" stroke="#083344" strokeWidth="1.2" strokeLinejoin="round" />
      </g>
    );
  }
  return (
    <g pointerEvents="none">
      <line x1="58" y1="9" x2="58" y2="46" stroke="#f0f9ff" strokeWidth="3.2" strokeLinecap="round" />
      <polygon points="59,27.5 52,22.5 52,32.5" fill="#67e8f9" stroke="#083344" strokeWidth="1.2" strokeLinejoin="round" />
    </g>
  );
}

function DungeonTile2DInner({
  tile,
  heroPower,
  biomeId = 'CATACOMBS',
  isDarkened = false,
  isSporeFogged = false,
  isOvergrowth = false,
  isSilenceZone = false,
  isToxicMiasma = false,
  isMirrorActive = false,
  mirrorReflectedMonster = null,
  mirrorReflectedSignals = null,
  isClericSelfTarget = false,
  isDisarmable,
  isCrushingTarget,
  isStunTarget,
  isTeleportTarget,
  isDispelTarget,
  isVenomTarget = false,
  isRuneTarget,
  isClericHealTarget,
  armedAction,
  hasLockpicks,
  hasMana,
  isHovered,
  isSealedBlocked,
  portalSealed = false,
  lowPerfMode = false,
  isOffscreen = false,
  onHoverStart,
  onHoverEnd,
  onLeftClick,
  onRightClick,
}: DungeonTile2DProps) {
  bumpDevPerfCounter('tileRenders');
  const x = tile.col * TILE_PITCH;
  const y = tile.row * TILE_PITCH;
  const isHidden = tile.visibility === 'hidden';
  const isCheckerEven = (tile.row + tile.col) % 2 === 0;

  const isRevealedExit = !isHidden && tile.category === 'EXIT' && !tile.portalHidden;
  const isRevealedMagicWell =
    !isHidden && tile.category === 'MAGIC_WELL' && tile.magicWell !== undefined;
  const isRevealedSpecial =
    !isHidden && tile.category === 'SPECIAL' && tile.specialFeature !== undefined;
  const isRevealedPowerup =
    !isHidden && tile.category === 'POWERUP' && !tile.collected && tile.powerup !== undefined;
  const isRevealedMonster = !isHidden && isTileLivingMonster(tile) && tile.monster !== undefined;
  const isShadowMonster = isRevealedMonster && tile.monster?.revealLevel === 'shadow';
  const isRevealedActiveTrap =
    !isHidden &&
    tile.category === 'DANGER' &&
    tile.dangerSubtype === 'TRAP' &&
    !tile.disarmed &&
    !tile.destroyed;
  const isRevealedLava =
    !isHidden && tile.category === 'DANGER' && tile.dangerSubtype === 'LAVA';
  const isBrokenIce = Boolean(tile.brokenIce);
  const hasFragileIce = !isBrokenIce && (tile.iceDurability ?? 0) > 0;
  const showMirrorFrame = !isHidden && Boolean(tile.isMirrorTile) && isMirrorActive;
  const hasMirrorMonster = showMirrorFrame && Boolean(mirrorReflectedMonster);
  const mirrorSignal = showMirrorFrame && !hasMirrorMonster && mirrorReflectedSignals && mirrorReflectedSignals.total > 0
    ? mirrorReflectedSignals
    : null;

  const showRadarSignature =
    isHidden &&
    tile.radarScanned &&
    tile.category === 'DANGER' &&
    tile.dangerSubtype !== undefined &&
    !tile.disarmed &&
    !tile.destroyed &&
    !(tile.monster?.defeated);

  // Biome-aware beveled stone palette (preserves high contrast for all 7 radar colors)
  const palette = BIOME_TILE_PALETTE[biomeId] ?? BIOME_TILE_PALETTE.CATACOMBS;
  let faceFill = isCheckerEven ? palette.evenFace : palette.oddFace;
  let lipFill = isCheckerEven ? palette.evenLip : palette.oddLip;
  let strokeColor = isCheckerEven ? palette.evenStroke : palette.oddStroke;

  if (isBrokenIce) {
    faceFill = '#0a1628';
    lipFill = '#050c17';
    strokeColor = '#1e3a5f';
  } else if (isHidden) {
    faceFill = isHovered
      ? isDisarmable
        ? '#3e4d88'
        : palette.hiddenHover
      : palette.hiddenFace;
    lipFill = palette.hiddenLip;
    strokeColor = palette.hiddenStroke;
  } else if (isRevealedLava) {
    faceFill = '#241B29';
    lipFill = '#120b14';
    strokeColor = '#7f1d1d';
  } else if (isRevealedActiveTrap) {
    faceFill = '#6b1a3b';
    lipFill = '#3b0b20';
    strokeColor = '#ff4d79';
  } else if (isRevealedExit) {
    faceFill = '#15476b';
    lipFill = '#0b2840';
    strokeColor = '#38e4ff';
  } else if (hasFragileIce) {
    faceFill = '#b7e6fa';
    lipFill = '#4b9ec2';
    strokeColor = '#e0f7ff';
  }

  const signalColor = tile.signals.color;
  const hasFloorElement =
    isRevealedExit ||
    isRevealedPowerup ||
    isRevealedMagicWell ||
    isRevealedSpecial ||
    Boolean(tile.droppedItem) ||
    tile.disarmed ||
    tile.destroyed ||
    hasFragileIce ||
    showMirrorFrame;

  const canShowRadar =
    !isHidden &&
    !isBrokenIce &&
    !hasMirrorMonster &&
    (showMirrorFrame ? Boolean(mirrorSignal) : tile.signals.total > 0 && signalColor !== 'none') &&
    !isRevealedMonster &&
    !isRevealedActiveTrap &&
    !isRevealedLava;

  // Center radar number on clean floor tiles; top-right circular radar badge on tiles with any floor element!
  const showCenteredSignalNumber = canShowRadar && !hasFloorElement && !tile.multiTileRef;
  const showCornerSignalBadge = canShowRadar && hasFloorElement && !tile.multiTileRef;

  const displayedSignals = mirrorSignal ?? tile.signals;
  const displayedSignalColor = displayedSignals.color;
  const signalStyle =
    displayedSignalColor !== 'none'
      ? isSporeFogged
        ? { fill: '#e2e8f0', stroke: '#1e293b' }
        : SIGNAL_PALETTE[displayedSignalColor]
      : null;

  const handleContextMenu = (event: MouseEvent<SVGGElement>) => {
    event.preventDefault();
    event.stopPropagation();
    onRightClick({ row: tile.row, col: tile.col });
  };

  const handleClick = (event: MouseEvent<SVGGElement>) => {
    event.preventDefault();
    onLeftClick({ row: tile.row, col: tile.col });
  };

  const handleMouseEnter = () => onHoverStart(tile.id);
  const handleMouseLeave = () => onHoverEnd(tile.id);

  const canShowDisarmCue = (isHidden || isRevealedActiveTrap) && isDisarmable;
  const isShadowHandsTarget = canShowDisarmCue && armedAction === 'shadow_hands';
  const isDisarmModeTarget = canShowDisarmCue && armedAction === 'disable_device';
  const isRuneSealTarget = armedAction === 'rune_seal' && isRuneTarget;

  const tileInnerContent = (
    <>
        {/* 3D Bottom Thickness Lip */}
        <rect
          x="0"
          y="4"
          width={TILE_SIZE}
          height={TILE_SIZE - 1}
          rx="11"
          fill={lipFill}
          stroke="#0c0f24"
          strokeWidth="1.2"
        />

        {/* Top Beveled Stone Face */}
        <rect
          x="0"
          y="0"
          width={TILE_SIZE}
          height={TILE_SIZE - 5}
          rx="10"
          fill={faceFill}
          stroke={strokeColor}
          strokeWidth={1.25}
        />

        {/* Subtle Inner Chamfer Rim */}
        <rect
          x="3"
          y="3"
          width={TILE_SIZE - 6}
          height={TILE_SIZE - 11}
          rx="7"
          fill="none"
          stroke={isHidden ? 'rgba(255, 255, 255, 0.08)' : 'rgba(255, 255, 255, 0.28)'}
          strokeWidth="1"
          pointerEvents="none"
        />

        {/* Parche 9A.1: Persistent cyan-gold highlight glow on newly unlocked secret passage / room tiles */}
        {tile.justUnlocked && (
          <rect
            x="1.5"
            y="1.5"
            width={TILE_SIZE - 3}
            height={TILE_SIZE - 8}
            rx="9"
            fill={isHidden ? 'rgba(56, 228, 255, 0.16)' : 'rgba(253, 224, 71, 0.18)'}
            stroke={isHidden ? '#38e4ff' : '#fde047'}
            strokeWidth="2.4"
            strokeDasharray={isHidden ? '6 3' : undefined}
            className="secret-unlocked-glow"
            pointerEvents="none"
          />
        )}

        {/* v0.14.16: Single-node subtle biome SVG pattern texture on revealed floor tiles */}
        {!isHidden &&
          !isRevealedExit &&
          !isBrokenIce &&
          !isRevealedLava &&
          !isRevealedActiveTrap && (
            <rect
              x="2"
              y="2"
              width={TILE_SIZE - 4}
              height={TILE_SIZE - 9}
              rx="8"
              fill={`url(#biome-tex-${biomeId})`}
              pointerEvents="none"
            />
          )}

        {/* Revealed floor stone hairline cracks */}
        {!isHidden &&
          !isRevealedExit &&
          !isBrokenIce &&
          !isRevealedLava && <StoneCracks variant={tile.crackVariant} />}

        {/* Hito 10C: Fragile Ice cracks & remaining uses badge (3 -> 2 -> 1) */}
        {!isHidden && hasFragileIce && (
          <g pointerEvents="none">
            <rect
              x="2.5"
              y="2.5"
              width={TILE_SIZE - 5}
              height={TILE_SIZE - 10}
              rx="8"
              fill="none"
              stroke="#38bdf8"
              strokeWidth="1.9"
            />
            <g stroke="#0369a1" strokeWidth="1.6" strokeLinecap="round" fill="none">
              <path d="M12 10 L24 22 L18 32" />
              {(tile.iceDurability ?? 3) <= 2 && <path d="M24 22 L38 18 L46 28" />}
              {(tile.iceDurability ?? 3) <= 1 && (
                <>
                  <path d="M18 32 L34 40 L48 36" />
                  <path d="M32 10 L38 18 L34 40" />
                </>
              )}
            </g>
            <g transform="translate(12, 43)">
              <rect x="-8" y="-7.5" width="16" height="15" rx="5" fill="#082f49" stroke="#38bdf8" strokeWidth="1.3" />
              <text
                x="0"
                y="3.8"
                textAnchor="middle"
                fontFamily="'JetBrains Mono', monospace"
                fontWeight="700"
                fontSize="10"
                fill="#e0f2fe"
              >
                {tile.iceDurability}
              </text>
            </g>
          </g>
        )}

        {/* Hito 10C: Broken Ice chasm (impassable) */}
        {isBrokenIce && (
          <g pointerEvents="none">
            <polygon points="8,8 28,16 48,10 52,32 34,46 10,40" fill="#040914" stroke="#38bdf8" strokeWidth="1.2" opacity="0.9" />
            <path d="M14 14 L28 28 L44 16 M28 28 L18 38 M28 28 L44 38" stroke="#1e3a5f" strokeWidth="1.8" strokeLinecap="round" />
          </g>
        )}

        {/* v0.14.2: Crisp flat biome room effect overlays (disappear immediately when room altar is activated) */}
        {isSporeFogged && (
          <g pointerEvents="none">
            <rect x="2" y="2" width={TILE_SIZE - 4} height={TILE_SIZE - 9} rx="8" fill="rgba(104, 68, 148, 0.22)" />
            <circle cx="10" cy="11" r="2.1" fill="rgba(196, 181, 253, 0.55)" />
            <circle cx="49" cy="13" r="1.6" fill="rgba(163, 230, 53, 0.52)" />
            <circle cx="13" cy="43" r="1.8" fill="rgba(163, 230, 53, 0.45)" />
            <circle cx="46" cy="41" r="2.3" fill="rgba(196, 181, 253, 0.45)" />
          </g>
        )}

        {isOvergrowth && (
          <g pointerEvents="none">
            <path d="M2 16 Q8 8 16 2 M4 22 Q10 14 14 10" stroke="#16a34a" strokeWidth="2.1" strokeLinecap="round" fill="none" opacity="0.82" />
            <ellipse cx="11" cy="7" rx="4" ry="2.2" transform="rotate(-35 11 7)" fill="#22c55e" opacity="0.85" />
            <path d="M58 38 Q52 46 44 51" stroke="#15803d" strokeWidth="2.1" strokeLinecap="round" fill="none" opacity="0.78" />
            <ellipse cx="50" cy="46" rx="3.8" ry="2" transform="rotate(-25 50 46)" fill="#4ade80" opacity="0.76" />
          </g>
        )}

        {isSilenceZone && (
          <g pointerEvents="none">
            <rect x="2" y="2" width={TILE_SIZE - 4} height={TILE_SIZE - 9} rx="8" fill="rgba(79, 70, 229, 0.17)" />
            <path d="M7 7 L14 7 M7 7 L7 14 M53 45 L46 45 M53 45 L53 38" stroke="#a5b4fc" strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
            <path d="M9 12 L13 8" stroke="#fb7185" strokeWidth="1.2" strokeLinecap="round" opacity="0.6" />
          </g>
        )}

        {isToxicMiasma && (
          <g pointerEvents="none">
            <ellipse cx="14" cy="42" rx="7" ry="3.2" fill="rgba(132, 204, 22, 0.28)" stroke="rgba(163, 230, 53, 0.55)" strokeWidth="1" />
            <circle cx="11" cy="37" r="1.8" fill="rgba(163, 230, 53, 0.65)" />
            <circle cx="48" cy="14" r="2.2" fill="rgba(192, 132, 252, 0.48)" />
          </g>
        )}

        {/* Hito 10C / v0.14.3: Crystal Mirror reflection (flipped harmless monster illusion + diagonal sheen + directional chevron) */}
        {showMirrorFrame && (
          <g pointerEvents="none">
            <rect
              x="2"
              y="2"
              width={TILE_SIZE - 4}
              height={TILE_SIZE - 9}
              rx="8.5"
              fill="rgba(103, 232, 249, 0.24)"
              stroke="#67e8f9"
              strokeWidth="2.4"
            />
            {mirrorReflectedMonster && (
              <g transform="translate(60, 0) scale(-1, 1)" opacity={0.58}>
                {mirrorReflectedMonster.isShadow ? (
                  <g transform="translate(30, 27)">
                    <ellipse cx="0" cy="4" rx="14" ry="13" fill="#0f172a" />
                    <path d="M-11 -4 L-14 -13 L-4 -9 M11 -4 L14 -13 L4 -9" fill="#0f172a" />
                    <circle cx="-5" cy="-1" r="2.2" fill="#67e8f9" />
                    <circle cx="5" cy="-1" r="2.2" fill="#67e8f9" />
                    <text
                      x="0"
                      y="10.5"
                      textAnchor="middle"
                      fontFamily="'Fredoka', 'Plus Jakarta Sans', sans-serif"
                      fontWeight="700"
                      fontSize="12"
                      fill="#bae6fd"
                    >
                      ?
                    </text>
                  </g>
                ) : (
                  <image
                    href={getMonsterSpritePath(mirrorReflectedMonster.visualId)}
                    x={8}
                    y={6}
                    width={44}
                    height={44}
                    preserveAspectRatio="xMidYMid meet"
                  />
                )}
              </g>
            )}
            <polygon points="10,4 23,4 8,31 4,24" fill="rgba(255,255,255,0.46)" />
            <polygon points="28,4 37,4 12,48 6,48" fill="rgba(224,242,254,0.28)" />
            <path d="M5 13 L5 5 L13 5 M47 5 L55 5 L55 13 M5 40 L5 48 L13 48 M47 48 L55 48 L55 40" stroke="#e0f2fe" strokeWidth="1.8" strokeLinecap="round" fill="none" />
            {tile.mirrorDir && <MirrorDirectionEdge dir={tile.mirrorDir} />}
            {hasMirrorMonster && (
              <g transform="translate(47, 41)">
                <polygon
                  points="0,-6.5 6.5,0 0,6.5 -6.5,0"
                  fill="#083344"
                  stroke="#67e8f9"
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                />
                <polygon points="0,-3 3,0 0,3 -3,0" fill="#e0f2fe" />
              </g>
            )}
          </g>
        )}

        {/* Hidden fog etched rune */}
        {isHidden && !tile.sealed && !showRadarSignature && (
          <StoneFogRune variant={tile.runeVariant} highlighted={isDisarmable && isHovered} />
        )}

        {/* Radar-scanned / Sello-revealed hidden danger type signature */}
        {showRadarSignature && tile.dangerSubtype && (
          tile.dangerSubtype === 'LAVA' ? (
            <LavaTile2D isRadarHint={true} />
          ) : (
            <RadarDangerSignature
              subtype={tile.dangerSubtype}
              trapVariant={tile.trapVariant ?? 'NORMAL'}
            />
          )
        )}

        {/* Sello Rúnico (right-click): compact corner lock badge when trap is already revealed, full center seal otherwise */}
        {isHidden && tile.sealed && !showRadarSignature && (
          <RuneSeal2D pulse={isSealedBlocked} lowPerfMode={lowPerfMode} />
        )}
        {isHidden && tile.sealed && showRadarSignature && (
          <motion.g
            initial={{ scale: 0.4, opacity: 0 }}
            animate={
              isSealedBlocked
                ? { scale: [1, 1.3, 0.95, 1], opacity: 1 }
                : { scale: 1, opacity: 1 }
            }
            transform="translate(47, 11)"
            pointerEvents="none"
          >
            <circle cx="0" cy="0" r="8" fill="#580a22" stroke="#ff3366" strokeWidth="1.8" />
            <path
              d="M-3 -3 L3 3 M3 -3 L-3 3"
              stroke="#fff0f4"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </motion.g>
        )}

        {/* Armed Runa de Exploración target highlight in 3x3 */}
        {isRuneSealTarget && (
          <rect
            x="2.5"
            y="2.5"
            width="55"
            height="51"
            rx="9"
            fill={isHovered ? 'rgba(168, 85, 247, 0.34)' : 'rgba(168, 85, 247, 0.16)'}
            stroke={isHovered ? '#e9d5ff' : '#c084fc'}
            strokeWidth={isHovered ? '2.5' : '1.9'}
            strokeDasharray={isHovered ? undefined : '5 3'}
            pointerEvents="none"
          />
        )}

        {/* Hover reticle for adjacent Disable Device or armed Shadow Hands */}
        {isShadowHandsTarget && (
          <rect
            x="3"
            y="3"
            width="54"
            height="50"
            rx="9"
            fill="rgba(168, 85, 247, 0.22)"
            stroke="#c084fc"
            strokeWidth="2.4"
            strokeDasharray="6 3"
            pointerEvents="none"
          />
        )}
        {isDisarmModeTarget && (
          <g pointerEvents="none">
            <rect
              x="2.5"
              y="2.5"
              width="55"
              height="51"
              rx="9"
              fill="rgba(255, 216, 77, 0.24)"
              stroke="#ffd84d"
              strokeWidth="2.5"
              strokeDasharray="6 3"
            />
            <DisarmHoverCue hasLockpicks={hasLockpicks} />
          </g>
        )}
        {canShowDisarmCue &&
          isHovered &&
          !isDisarmModeTarget &&
          !isShadowHandsTarget &&
          !isRuneSealTarget &&
          !isTeleportTarget &&
          !isDispelTarget &&
          !isVenomTarget &&
          !isClericHealTarget && <DisarmHoverCue hasLockpicks={hasLockpicks} />}

        {/* Venom Vial 5x5 toxic green target highlight */}
        {isVenomTarget && (
          <g pointerEvents="none">
            <rect
              x="2.5"
              y="2.5"
              width="55"
              height="51"
              rx="9"
              fill={isHovered ? 'rgba(34, 197, 94, 0.34)' : 'rgba(34, 197, 94, 0.16)'}
              stroke={isHovered ? '#bbf7d0' : '#4ade80'}
              strokeWidth={isHovered ? '2.6' : '2.1'}
              strokeDasharray={isHovered ? undefined : '5 3'}
            />
          </g>
        )}

        {/* Mage Lv 2 Dispel 5x5 target highlight */}
        {isDispelTarget && (
          <g pointerEvents="none">
            <rect
              x="2.5"
              y="2.5"
              width="55"
              height="51"
              rx="9"
              fill={isHovered ? 'rgba(74, 222, 128, 0.28)' : 'rgba(56, 228, 255, 0.16)'}
              stroke={isHovered ? '#ffffff' : '#4ade80'}
              strokeWidth={isHovered ? '2.5' : '2'}
              strokeDasharray={isHovered ? undefined : '5 3'}
            />
            {isHovered && (
              <g transform="translate(30, 28)">
                <polygon
                  points="0,-10 10,0 0,10 -10,0"
                  fill="rgba(17, 20, 54, 0.88)"
                  stroke="#4ade80"
                  strokeWidth="2"
                />
                <path d="M-4 -4 L4 4 M4 -4 L-4 4" stroke="#e9d5ff" strokeWidth="2" strokeLinecap="round" />
              </g>
            )}
          </g>
        )}

        {/* Cleric Lv 3 Heal 3x3 highlight (including self) */}
        {isClericHealTarget && (
          <g pointerEvents="none">
            <rect
              x="2.5"
              y="2.5"
              width="55"
              height="51"
              rx="9"
              fill={
                isClericSelfTarget
                  ? isHovered
                    ? 'rgba(44, 234, 163, 0.36)'
                    : 'rgba(44, 234, 163, 0.22)'
                  : 'rgba(44, 234, 163, 0.1)'
              }
              stroke={isClericSelfTarget ? '#2ceaa3' : 'rgba(44, 234, 163, 0.5)'}
              strokeWidth={isClericSelfTarget ? '2.6' : '1.6'}
              strokeDasharray={isClericSelfTarget ? undefined : '5 3'}
            />
          </g>
        )}

        {/* Mage 5x5 Teleport valid destination highlight */}
        {isTeleportTarget && (
          <g pointerEvents="none">
            <rect
              x="2.5"
              y="2.5"
              width="55"
              height="51"
              rx="9"
              fill={isHovered ? 'rgba(139, 92, 246, 0.34)' : 'rgba(56, 228, 255, 0.16)'}
              stroke={isHovered ? '#e9d5ff' : '#38e4ff'}
              strokeWidth={isHovered ? '2.6' : '2'}
              strokeDasharray={isHovered ? undefined : '6 3'}
            />
            {isHovered && (
              <g transform="translate(30, 28)">
                <polygon
                  points="0,-12 12,0 0,12 -12,0"
                  fill="rgba(168, 85, 247, 0.35)"
                  stroke="#ffffff"
                  strokeWidth="1.8"
                />
                <circle cx="0" cy="0" r="3" fill="#67e8f9" />
              </g>
            )}
          </g>
        )}

        {/* Disarmed / Destroyed trap subtle floor markings (dimmed so radar badge pops cleanly) */}
        {!isHidden && tile.disarmed && (
          <g transform="translate(30, 29)" opacity="0.48" pointerEvents="none">
            <circle cx="0" cy="0" r="10" fill="none" stroke="#64748b" strokeWidth="2" strokeDasharray="4 3" />
            <path d="M-4 0.5 L-1 3.8 L5 -3.2" fill="none" stroke="#64748b" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )}

        {!isHidden && tile.destroyed && (
          <g transform="translate(30, 29)" opacity="0.5" pointerEvents="none">
            <polygon
              points="0,-11 3.5,-4 11,-6 5,0 10,7 2.5,4 0,11 -2.5,4 -10,7 -5,0 -11,-6 -3.5,-4"
              fill="#334155"
              stroke="#64748b"
              strokeWidth="1.2"
            />
            <circle cx="0" cy="0" r="3.5" fill="#0f172a" />
          </g>
        )}

        {/* Centered Radar Number (clean revealed tiles without floor elements; masked cleanly by hero overlay when occupied) */}
        {showCenteredSignalNumber && signalStyle && (
          <motion.g
            key={`sig-${tile.id}-${tile.signals.total}-${signalColor}`}
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 520, damping: 24 }}
            pointerEvents="none"
          >
            {signalColor === 'white' && (
              <circle cx={30} cy={28} r={14} fill="rgba(22, 24, 68, 0.72)" />
            )}
            <text
              x={30}
              y={36}
              textAnchor="middle"
              fontFamily="'Fredoka', 'Plus Jakarta Sans', sans-serif"
              fontWeight="700"
              fontSize="26"
              fill={signalStyle.fill}
              stroke={signalStyle.stroke}
              strokeWidth="4.5"
              paintOrder="stroke fill"
            >
              {tile.signals.total}
            </text>
          </motion.g>
        )}

        {/* Revealed Living Monster (Shadow '?' or Full Sprite + POWER & Trait badges; skipped for multi-tile bosses rendered by MultiTileBossLayer) */}
        {isRevealedMonster && tile.monster && !tile.multiTileRef && (
          <MonsterSprite
            monster={tile.monster}
            heroPower={heroPower}
            isHovered={isHovered}
            hasMana={hasMana}
            isCrushingTarget={isCrushingTarget}
            isStunTarget={isStunTarget}
            isOffscreen={isOffscreen}
            lowPerfMode={lowPerfMode}
          />
        )}

        {/* Revealed active Lava tile (v0.14.16: Kurzgesagt fluid magma pool, zero "LAVA" text) */}
        {isRevealedLava && <LavaTile2D />}

        {/* Revealed active trap (from Rogue Cloak of Shadows or post-mortem reveal) */}
        {isRevealedActiveTrap && (
          <RadarDangerSignature
            subtype="TRAP"
            trapVariant={tile.trapVariant ?? 'NORMAL'}
          />
        )}

        {/* Revealed Uncollected POWERUP (including Secret Room Permanent Stat Scrolls) */}
        {isRevealedPowerup && tile.powerup && (
          <PowerupIcon2D payload={tile.powerup} lowPerfMode={lowPerfMode} />
        )}

        {/* Hito 9A: Revealed Magic Well (active or dry) */}
        {isRevealedMagicWell && tile.magicWell && (
          <MagicWell2D well={tile.magicWell} lowPerfMode={lowPerfMode} />
        )}

        {/* Hito 9A: Revealed Blue-channel Progress / Secret Entity */}
        {isRevealedSpecial && tile.specialFeature && (
          <SpecialFeature2D feature={tile.specialFeature} lowPerfMode={lowPerfMode} />
        )}

        {/* Player-Dropped Consumable Item on Floor (Hito 6B) */}
        {!isHidden && tile.droppedItem && <DroppedItemIcon2D itemId={tile.droppedItem} />}

        {/* Revealed EXIT Portal (with rune seal lock overlay when sealed) */}
        {isRevealedExit && (
          <ExitPortal2D lowPerfMode={lowPerfMode} portalSealed={portalSealed} />
        )}

        {/* Top-Right Circular Radar Badge ALWAYS visible above floor mechanisms, wells, items, disarmed traps & portal */}
        {showCornerSignalBadge && signalStyle && (() => {
          const isTwoDigits = displayedSignals.total >= 10;
          const pillW = isTwoDigits ? 25 : 21;
          const pillH = 21;
          const badgeStroke = showMirrorFrame ? '#67e8f9' : signalStyle.fill;
          return (
            <g transform="translate(50, 10)" pointerEvents="none">
              <rect
                x={-pillW / 2 - 1.5}
                y={-pillH / 2 - 1.5}
                width={pillW + 3}
                height={pillH + 3}
                rx={12}
                fill={showMirrorFrame ? 'rgba(8, 51, 68, 0.94)' : 'rgba(5, 7, 22, 0.9)'}
              />
              <rect
                x={-pillW / 2}
                y={-pillH / 2}
                width={pillW}
                height={pillH}
                rx={10.5}
                fill={showMirrorFrame ? '#082f49' : '#0c102e'}
                stroke={badgeStroke}
                strokeWidth="2.2"
              />
              <text
                x="0"
                y="4.8"
                textAnchor="middle"
                fontFamily="'Fredoka', 'Plus Jakarta Sans', sans-serif"
                fontWeight="700"
                fontSize="13.5"
                fill={signalStyle.fill}
                stroke="#070a1c"
                strokeWidth="2"
                paintOrder="stroke fill"
              >
                {displayedSignals.total}
              </text>
            </g>
          );
        })()}

        {/* Hito 10C: Flat Darkness Shroud (Catacombs DARKNESS outside 5×5 around hero) */}
        {isDarkened && (
          <rect
            x="0"
            y="0"
            width={TILE_SIZE}
            height={TILE_SIZE - 1}
            rx="10"
            fill="rgba(7, 9, 24, 0.88)"
            stroke="rgba(30, 36, 72, 0.72)"
            strokeWidth="1"
            pointerEvents="none"
          />
        )}
    </>
  );

  return (
    <g
      className={isOffscreen ? 'dungeon-tile-group is-offscreen-paused' : 'dungeon-tile-group'}
      transform={`translate(${x}, ${y})`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onClick={handleClick}
      onContextMenu={handleContextMenu}
      style={{
        cursor:
          isTeleportTarget || isDispelTarget || isVenomTarget || isClericHealTarget || isRuneSealTarget
            ? 'pointer'
            : isCrushingTarget || isStunTarget
              ? 'crosshair'
              : canShowDisarmCue
                ? 'pointer'
                : isShadowMonster
                  ? 'context-menu'
                  : 'default',
      }}
    >
      {lowPerfMode ? (
        <g>{tileInnerContent}</g>
      ) : (
        <motion.g
          initial={false}
          animate={{ y: isHidden && isHovered ? -2.5 : 0 }}
          transition={{ type: 'spring', stiffness: 450, damping: 28 }}
        >
          {tileInnerContent}
        </motion.g>
      )}
    </g>
  );
}

function arePowerupsEqual(a?: PowerupPayload, b?: PowerupPayload): boolean {
  if (a === b) return true;
  if (!a || !b || a.kind !== b.kind) return false;
  if (a.kind === 'lockpicks' && b.kind === 'lockpicks') return a.amount === b.amount;
  if (a.kind === 'gold' && b.kind === 'gold') return a.amount === b.amount;
  if (a.kind === 'passive' && b.kind === 'passive') return a.itemId === b.itemId;
  if (a.kind === 'consumable' && b.kind === 'consumable') return a.itemId === b.itemId;
  return false;
}

function areMagicWellsEqual(a?: MagicWellState, b?: MagicWellState): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return a.hp === b.hp && a.mana === b.mana && a.used === b.used;
}

function areSpecialFeaturesEqual(a?: SpecialFeatureState, b?: SpecialFeatureState): boolean {
  if (a === b) return true;
  if (!a || !b || a.kind !== b.kind) return false;
  if (a.kind === 'ritual_altar' && b.kind === 'ritual_altar') {
    return a.activated === b.activated && a.altarKind === b.altarKind;
  }
  return a.activated === b.activated;
}

/**
 * Hito 7.1 Strict Tile Memoization Comparator:
 * Prevents unaffected board tiles from re-rendering when a hero steps or when server
 * snapshots arrive, re-rendering only tiles whose coordinates, visibility, radar signal,
 * entity, or highlight flags actually changed.
 */
function areTilePropsEqual(
  prev: Readonly<DungeonTile2DProps>,
  next: Readonly<DungeonTile2DProps>,
): boolean {
  if (
    prev.biomeId !== next.biomeId ||
    prev.isDarkened !== next.isDarkened ||
    prev.isSporeFogged !== next.isSporeFogged ||
    prev.isOvergrowth !== next.isOvergrowth ||
    prev.isSilenceZone !== next.isSilenceZone ||
    prev.isToxicMiasma !== next.isToxicMiasma ||
    prev.isMirrorActive !== next.isMirrorActive ||
    prev.mirrorReflectedMonster?.visualId !== next.mirrorReflectedMonster?.visualId ||
    prev.mirrorReflectedMonster?.isShadow !== next.mirrorReflectedMonster?.isShadow ||
    prev.mirrorReflectedSignals?.total !== next.mirrorReflectedSignals?.total ||
    prev.mirrorReflectedSignals?.color !== next.mirrorReflectedSignals?.color ||
    prev.isClericSelfTarget !== next.isClericSelfTarget ||
    prev.isDisarmable !== next.isDisarmable ||
    prev.isCrushingTarget !== next.isCrushingTarget ||
    prev.isStunTarget !== next.isStunTarget ||
    prev.isTeleportTarget !== next.isTeleportTarget ||
    prev.isDispelTarget !== next.isDispelTarget ||
    prev.isVenomTarget !== next.isVenomTarget ||
    prev.isRuneTarget !== next.isRuneTarget ||
    prev.isClericHealTarget !== next.isClericHealTarget ||
    prev.isHovered !== next.isHovered ||
    prev.isSealedBlocked !== next.isSealedBlocked ||
    prev.lowPerfMode !== next.lowPerfMode ||
    prev.isOffscreen !== next.isOffscreen ||
    prev.armedAction !== next.armedAction ||
    prev.hasLockpicks !== next.hasLockpicks ||
    prev.hasMana !== next.hasMana ||
    prev.onLeftClick !== next.onLeftClick ||
    prev.onRightClick !== next.onRightClick ||
    prev.onHoverStart !== next.onHoverStart ||
    prev.onHoverEnd !== next.onHoverEnd
  ) {
    return false;
  }

  const a = prev.tile;
  const b = next.tile;
  if (a !== b) {
    if (
      a.row !== b.row ||
      a.col !== b.col ||
      a.visibility !== b.visibility ||
      a.category !== b.category ||
      a.dangerSubtype !== b.dangerSubtype ||
      a.trapVariant !== b.trapVariant ||
      a.iceDurability !== b.iceDurability ||
      a.brokenIce !== b.brokenIce ||
      a.isMirrorTile !== b.isMirrorTile ||
      a.mirrorDir !== b.mirrorDir ||
      a.sealed !== b.sealed ||
      a.disarmed !== b.disarmed ||
      a.destroyed !== b.destroyed ||
      a.collected !== b.collected ||
      a.radarScanned !== b.radarScanned ||
      a.droppedItem !== b.droppedItem ||
      a.portalHidden !== b.portalHidden ||
      a.justUnlocked !== b.justUnlocked ||
      a.signals.color !== b.signals.color ||
      a.signals.total !== b.signals.total ||
      !arePowerupsEqual(a.powerup, b.powerup) ||
      !areMagicWellsEqual(a.magicWell, b.magicWell) ||
      !areSpecialFeaturesEqual(a.specialFeature, b.specialFeature)
    ) {
      return false;
    }

    const ma = a.monster;
    const mb = b.monster;
    if (ma !== mb) {
      if (
        !ma ||
        !mb ||
        ma.definitionId !== mb.definitionId ||
        ma.revealLevel !== mb.revealLevel ||
        ma.power !== mb.power ||
        ma.stealth !== mb.stealth ||
        ma.defeated !== mb.defeated ||
        ma.visualId !== mb.visualId ||
        ma.isGuardian !== mb.isGuardian ||
        ma.holdsSeal !== mb.holdsSeal ||
        ma.isBoss !== mb.isBoss ||
        ma.bossBasePower !== mb.bossBasePower ||
        ma.bossAltarPowerBonus !== mb.bossAltarPowerBonus ||
        ma.bossAltarPowerCount !== mb.bossAltarPowerCount ||
        ma.bossAltarStealthBonus !== mb.bossAltarStealthBonus ||
        ma.abilities.length !== mb.abilities.length
      ) {
        return false;
      }
    }
  }

  if (b.category === 'EXIT' && prev.portalSealed !== next.portalSealed) {
    return false;
  }

  // `heroPower` only affects tiles that currently display a revealed living monster
  const hasVisibleMonster =
    b.visibility === 'revealed' &&
    b.category === 'DANGER' &&
    b.dangerSubtype === 'MONSTER' &&
    Boolean(b.monster && !b.monster.defeated);
  if (hasVisibleMonster && prev.heroPower !== next.heroPower) {
    return false;
  }

  return true;
}

export const DungeonTile2D = memo(DungeonTile2DInner, areTilePropsEqual);
