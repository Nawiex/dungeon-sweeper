import { motion } from 'framer-motion';
import { memo, useEffect, useId, useState } from 'react';
import { FALLBACK_SPRITE_DATA_URI, getMonsterSpritePath } from '../engine';
import type { MonsterTrait, MonsterVisualId, TileMonsterInstance } from '../engine';
import { bumpDevPerfCounter } from '../utils/devPerfCounters';
import { areMonstersEqualForRender } from '../utils/gridStructuralSharing';

export type ColossalDragonVisualId = 'red_dragon' | 'crystal_dragon' | 'abyssal_dragon';
export type ColossalBossVisualId =
  | ColossalDragonVisualId
  | 'boss_ritual_lord'
  | 'boss_shadow_stalker'
  | 'boss_abyss_sovereign';

export function isColossalDragonVisual(visualId: MonsterVisualId): visualId is ColossalDragonVisualId {
  return (
    visualId === 'red_dragon' ||
    visualId === 'crystal_dragon' ||
    visualId === 'abyssal_dragon'
  );
}

export function isColossalBossVisual(visualId: MonsterVisualId): visualId is ColossalBossVisualId {
  return (
    isColossalDragonVisual(visualId) ||
    visualId === 'boss_ritual_lord' ||
    visualId === 'boss_shadow_stalker' ||
    visualId === 'boss_abyss_sovereign'
  );
}

interface ColossalBossSvgProps {
  visualId: ColossalBossVisualId;
  x?: number;
  y?: number;
  width: number;
  height: number;
  standalone?: boolean;
  opacity?: number;
}

/**
 * Fase B1 + B2 (v0.14.4 / v0.14.5): Full-body 3x3 Colossal Boss inline SVGs (3 Dragons + 3 Milestone Bosses)
 * with GPU-only CSS wing/cape/weapon/chain/energy animations (zero feGaussianBlur / drop-shadow / backdrop-blur).
 * Unique `useId()` gradient prefixes prevent ID collisions in galleries or multi-instance views.
 */
export const ColossalBossSvg = memo(function ColossalBossSvg({
  visualId,
  x,
  y,
  width,
  height,
  standalone = false,
  opacity = 1,
}: ColossalBossSvgProps) {
  bumpDevPerfCounter('bossSvgRenders');
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');

  const svgProps = standalone
    ? {
        xmlns: 'http://www.w3.org/2000/svg',
        viewBox: '0 0 180 180',
        width,
        height,
        fill: 'none',
        overflow: 'visible' as const,
        style: { opacity, overflow: 'visible' },
      }
    : {
        viewBox: '0 0 180 180',
        x,
        y,
        width,
        height,
        fill: 'none',
        overflow: 'visible' as const,
        opacity,
        preserveAspectRatio: 'xMidYMid meet',
      };

  if (visualId === 'red_dragon') {
    const gMemL = `${uid}-rd-mem-l`;
    const gMemR = `${uid}-rd-mem-r`;
    const gBody = `${uid}-rd-body`;
    const gBelly = `${uid}-rd-belly`;
    return (
      <svg {...svgProps} aria-hidden="true">
        <defs>
          <linearGradient id={gMemL} x1="12" y1="24" x2="72" y2="118" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#f97316" />
            <stop offset="55%" stopColor="#dc2626" />
            <stop offset="100%" stopColor="#7f1d1d" />
          </linearGradient>
          <linearGradient id={gMemR} x1="168" y1="24" x2="108" y2="118" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#f97316" />
            <stop offset="55%" stopColor="#dc2626" />
            <stop offset="100%" stopColor="#7f1d1d" />
          </linearGradient>
          <linearGradient id={gBody} x1="90" y1="54" x2="90" y2="156" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ef4444" />
            <stop offset="60%" stopColor="#b91c1c" />
            <stop offset="100%" stopColor="#7f1d1d" />
          </linearGradient>
          <linearGradient id={gBelly} x1="90" y1="88" x2="90" y2="150" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="55%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#ea580c" />
          </linearGradient>
        </defs>

        <g className="dragon-wing-left">
          <path d="M70 88 L46 38 L8 18 L18 68 L4 96 L28 96 L18 118 L48 110 L68 122 Z" fill={`url(#${gMemL})`} stroke="#1E1B2E" strokeWidth="3.6" strokeLinejoin="round" />
          <path d="M70 88 L46 38 L8 18" stroke="#7f1d1d" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M46 38 L18 68 M46 38 L28 96 M56 64 L48 110" stroke="#1E1B2E" strokeWidth="2.6" strokeLinecap="round" />
          <polygon points="46,38 38,24 53,33" fill="#1E1B2E" />
          <polygon points="8,18 2,8 14,14" fill="#1E1B2E" />
        </g>

        <g className="dragon-wing-right">
          <path d="M110 88 L134 38 L172 18 L162 68 L176 96 L152 96 L162 118 L132 110 L112 122 Z" fill={`url(#${gMemR})`} stroke="#1E1B2E" strokeWidth="3.6" strokeLinejoin="round" />
          <path d="M110 88 L134 38 L172 18" stroke="#7f1d1d" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M134 38 L162 68 M134 38 L152 96 M124 64 L132 110" stroke="#1E1B2E" strokeWidth="2.6" strokeLinecap="round" />
          <polygon points="134,38 142,24 127,33" fill="#1E1B2E" />
          <polygon points="172,18 178,8 166,14" fill="#1E1B2E" />
        </g>

        <path d="M112 136 Q152 138 164 156 Q170 166 156 168 Q138 164 114 150 Z" fill="#991b1b" stroke="#1E1B2E" strokeWidth="3.4" strokeLinejoin="round" />
        <polygon points="154,148 162,138 162,152" fill="#f97316" stroke="#1E1B2E" strokeWidth="2" strokeLinejoin="round" />
        <polygon points="160,162 175,164 166,175 154,169" fill="#f59e0b" stroke="#1E1B2E" strokeWidth="2.2" strokeLinejoin="round" />

        <path d="M56 102 C56 80, 70 72, 90 72 C110 72, 124 80, 124 102 L118 148 L90 158 L62 148 Z" fill={`url(#${gBody})`} stroke="#1E1B2E" strokeWidth="3.6" strokeLinejoin="round" />
        <path d="M70 92 L90 86 L110 92 L106 146 L90 155 L74 146 Z" fill={`url(#${gBelly})`} stroke="#1E1B2E" strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M72 104 L90 112 L108 104 M73 118 L90 126 L107 118 M75 132 L90 140 L105 132" stroke="#b45309" strokeWidth="2.6" strokeLinejoin="round" fill="none" />

        <path d="M62 132 L46 148 L48 165 L68 165 L74 146 Z" fill="#991b1b" stroke="#1E1B2E" strokeWidth="3.2" strokeLinejoin="round" />
        <path d="M118 132 L134 148 L132 165 L112 165 L106 146 Z" fill="#991b1b" stroke="#1E1B2E" strokeWidth="3.2" strokeLinejoin="round" />
        <polygon points="48,165 39,173 53,169" fill="#fef08a" stroke="#1E1B2E" strokeWidth="1.8" strokeLinejoin="round" />
        <polygon points="56,165 54,174 63,167" fill="#fef08a" stroke="#1E1B2E" strokeWidth="1.8" strokeLinejoin="round" />
        <polygon points="132,165 141,173 127,169" fill="#fef08a" stroke="#1E1B2E" strokeWidth="1.8" strokeLinejoin="round" />
        <polygon points="124,165 126,174 117,167" fill="#fef08a" stroke="#1E1B2E" strokeWidth="1.8" strokeLinejoin="round" />

        <path d="M60 100 L38 112 L34 128 L49 131 L62 118 Z" fill="#dc2626" stroke="#1E1B2E" strokeWidth="3" strokeLinejoin="round" />
        <path d="M120 100 L142 112 L146 128 L131 131 L118 118 Z" fill="#dc2626" stroke="#1E1B2E" strokeWidth="3" strokeLinejoin="round" />
        <polygon points="34,128 24,136 39,134" fill="#1E1B2E" />
        <polygon points="42,130 37,140 48,133" fill="#1E1B2E" />
        <polygon points="146,128 156,136 141,134" fill="#1E1B2E" />
        <polygon points="138,130 143,140 132,133" fill="#1E1B2E" />

        <path d="M72 86 C68 68, 74 58, 76 48 L104 48 C106 58, 112 68, 108 86 Z" fill="#b91c1c" stroke="#1E1B2E" strokeWidth="3.4" strokeLinejoin="round" />
        <polygon points="82,66 90,74 98,66 96,84 84,84" fill="#f59e0b" stroke="#1E1B2E" strokeWidth="2" strokeLinejoin="round" />

        <path d="M76 34 L50 8 L62 39 Z" fill="#1E1B2E" stroke="#1E1B2E" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M104 34 L130 8 L118 39 Z" fill="#1E1B2E" stroke="#1E1B2E" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M74 34 L56 14" stroke="#7f1d1d" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M106 34 L124 14" stroke="#7f1d1d" strokeWidth="2.2" strokeLinecap="round" />
        <polygon points="90,14 97,32 83,32" fill="#f97316" stroke="#1E1B2E" strokeWidth="2.4" strokeLinejoin="round" />

        <polygon points="62,42 90,24 118,42 114,68 90,78 66,68" fill="#dc2626" stroke="#1E1B2E" strokeWidth="3.6" strokeLinejoin="round" />
        <polygon points="66,43 90,28 114,43 90,52" fill="#ef4444" />
        <polygon points="69,46 84,52 72,56" fill="#fef08a" stroke="#1E1B2E" strokeWidth="1.6" strokeLinejoin="round" />
        <polygon points="111,46 96,52 108,56" fill="#fef08a" stroke="#1E1B2E" strokeWidth="1.6" strokeLinejoin="round" />
        <circle cx="77" cy="51" r="2.2" fill="#1E1B2E" />
        <circle cx="103" cy="51" r="2.2" fill="#1E1B2E" />
        <path d="M67 43 L85 50.5 M113 43 L95 50.5" stroke="#1E1B2E" strokeWidth="3.6" strokeLinecap="round" />
        <circle cx="84" cy="58.5" r="2" fill="#1E1B2E" />
        <circle cx="96" cy="58.5" r="2" fill="#1E1B2E" />

        <polygon points="72,62 90,66 108,62 104,76 90,82 76,76" fill="#2c060c" stroke="#1E1B2E" strokeWidth="2.4" strokeLinejoin="round" />
        <polygon points="76,63 81,72 85,65" fill="#fefce8" />
        <polygon points="104,63 99,72 95,65" fill="#fefce8" />
        <polygon points="84,77 86,71 89,78" fill="#fefce8" />
        <polygon points="96,77 94,71 91,78" fill="#fefce8" />

        <g className="dragon-breath-pulse">
          <polygon points="90,68 98,78 93,86 90,94 87,86 82,78" fill="#f97316" stroke="#1E1B2E" strokeWidth="2" strokeLinejoin="round" />
          <polygon points="90,71 94,78 90,87 86,78" fill="#fef08a" />
        </g>
      </svg>
    );
  }

  if (visualId === 'crystal_dragon') {
    const gWingL = `${uid}-cd-wing-l`;
    const gWingR = `${uid}-cd-wing-r`;
    const gSlate = `${uid}-cd-slate`;
    const gCore = `${uid}-cd-core`;
    return (
      <svg {...svgProps} aria-hidden="true">
        <defs>
          <linearGradient id={gWingL} x1="12" y1="20" x2="70" y2="112" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#f0f9ff" />
            <stop offset="45%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#334155" />
          </linearGradient>
          <linearGradient id={gWingR} x1="168" y1="20" x2="110" y2="112" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#f0f9ff" />
            <stop offset="45%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#334155" />
          </linearGradient>
          <linearGradient id={gSlate} x1="90" y1="54" x2="90" y2="160" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#475569" />
            <stop offset="55%" stopColor="#334155" />
            <stop offset="100%" stopColor="#1e293b" />
          </linearGradient>
          <linearGradient id={gCore} x1="90" y1="92" x2="90" y2="128" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#f472b6" />
            <stop offset="50%" stopColor="#ec4899" />
            <stop offset="100%" stopColor="#38bdf8" />
          </linearGradient>
        </defs>

        <g className="dragon-wing-left">
          <polygon points="72,88 42,40 8,16 20,66 48,96" fill={`url(#${gWingL})`} stroke="#1E1B2E" strokeWidth="3.4" strokeLinejoin="round" />
          <polygon points="62,92 22,58 4,94 34,98" fill="#7dd3fc" stroke="#1E1B2E" strokeWidth="2.8" strokeLinejoin="round" />
          <polygon points="58,100 28,96 14,122 48,116" fill="#475569" stroke="#1E1B2E" strokeWidth="2.8" strokeLinejoin="round" />
          <polygon points="42,40 16,24 26,62" fill="#e0f2fe" opacity="0.65" />
          <path d="M42 40 L20 66 M48 96 L22 58" stroke="#f8fafc" strokeWidth="1.8" strokeLinecap="round" />
        </g>

        <g className="dragon-wing-right">
          <polygon points="108,88 138,40 172,16 160,66 132,96" fill={`url(#${gWingR})`} stroke="#1E1B2E" strokeWidth="3.4" strokeLinejoin="round" />
          <polygon points="118,92 158,58 176,94 146,98" fill="#7dd3fc" stroke="#1E1B2E" strokeWidth="2.8" strokeLinejoin="round" />
          <polygon points="122,100 152,96 166,122 132,116" fill="#475569" stroke="#1E1B2E" strokeWidth="2.8" strokeLinejoin="round" />
          <polygon points="138,40 164,24 154,62" fill="#e0f2fe" opacity="0.65" />
          <path d="M138 40 L160 66 M132 96 L158 58" stroke="#f8fafc" strokeWidth="1.8" strokeLinecap="round" />
        </g>

        <polygon points="116,136 148,142 166,162 150,170 124,154" fill="#334155" stroke="#1E1B2E" strokeWidth="3.2" strokeLinejoin="round" />
        <polygon points="154,156 176,158 164,174" fill="#67e8f9" stroke="#1E1B2E" strokeWidth="2.2" strokeLinejoin="round" />
        <polygon points="146,142 156,132 154,148" fill="#e879f9" stroke="#1E1B2E" strokeWidth="1.8" strokeLinejoin="round" />

        <polygon points="90,72 122,90 128,128 112,158 68,158 52,128 58,90" fill={`url(#${gSlate})`} stroke="#1E1B2E" strokeWidth="3.6" strokeLinejoin="round" />
        <polygon points="90,72 58,90 74,114 90,94" fill="#64748b" />
        <polygon points="90,72 122,90 106,114 90,94" fill="#38bdf8" opacity="0.28" />
        <path d="M58 90 L74 114 L68 158 M122 90 L106 114 L112 158" stroke="#e0f2fe" strokeWidth="1.6" opacity="0.72" />

        <g className="dragon-core-pulse">
          <polygon points="90,88 109,108 90,132 71,108" fill="#0f172a" stroke="#e0f2fe" strokeWidth="2.4" strokeLinejoin="round" />
          <polygon points="90,92 104,108 90,127 76,108" fill={`url(#${gCore})`} />
          <polygon points="90,96 97,108 90,118 83,108" fill="#fdf4ff" />
        </g>

        <polygon points="56,126 38,142 40,164 64,166 72,146" fill="#475569" stroke="#1E1B2E" strokeWidth="3.2" strokeLinejoin="round" />
        <polygon points="124,126 142,142 140,164 116,166 108,146" fill="#475569" stroke="#1E1B2E" strokeWidth="3.2" strokeLinejoin="round" />
        <polygon points="40,164 31,172 47,169" fill="#bae6fd" stroke="#1E1B2E" strokeWidth="1.8" strokeLinejoin="round" />
        <polygon points="52,165 49,174 60,168" fill="#bae6fd" stroke="#1E1B2E" strokeWidth="1.8" strokeLinejoin="round" />
        <polygon points="140,164 149,172 133,169" fill="#bae6fd" stroke="#1E1B2E" strokeWidth="1.8" strokeLinejoin="round" />
        <polygon points="128,165 131,174 120,168" fill="#bae6fd" stroke="#1E1B2E" strokeWidth="1.8" strokeLinejoin="round" />
        <polygon points="58,92 40,78 52,102" fill="#38bdf8" stroke="#1E1B2E" strokeWidth="2.2" strokeLinejoin="round" />
        <polygon points="122,92 140,78 128,102" fill="#38bdf8" stroke="#1E1B2E" strokeWidth="2.2" strokeLinejoin="round" />

        <polygon points="76,48 104,48 110,82 90,90 70,82" fill="#334155" stroke="#1E1B2E" strokeWidth="3.4" strokeLinejoin="round" />
        <polygon points="84,56 96,56 90,82" fill="#94a3b8" />

        <polygon points="76,34 58,8 72,38" fill="#f472b6" stroke="#1E1B2E" strokeWidth="2.4" strokeLinejoin="round" />
        <polygon points="104,34 122,8 108,38" fill="#f472b6" stroke="#1E1B2E" strokeWidth="2.4" strokeLinejoin="round" />
        <polygon points="90,4 98,28 82,28" fill="#67e8f9" stroke="#1E1B2E" strokeWidth="2.4" strokeLinejoin="round" />
        <polygon points="79,28 70,12 84,26" fill="#38bdf8" stroke="#1E1B2E" strokeWidth="1.8" strokeLinejoin="round" />
        <polygon points="101,28 110,12 96,26" fill="#38bdf8" stroke="#1E1B2E" strokeWidth="1.8" strokeLinejoin="round" />

        <polygon points="62,40 90,22 118,40 112,68 90,78 68,68" fill="#475569" stroke="#1E1B2E" strokeWidth="3.6" strokeLinejoin="round" />
        <polygon points="66,40 90,26 114,40 90,52" fill="#7dd3fc" opacity="0.5" />
        <polygon points="70,45 84,50 72,54" fill="#fdf4ff" stroke="#1E1B2E" strokeWidth="1.5" strokeLinejoin="round" />
        <polygon points="110,45 96,50 108,54" fill="#fdf4ff" stroke="#1E1B2E" strokeWidth="1.5" strokeLinejoin="round" />
        <circle cx="77" cy="49.5" r="2.2" fill="#ec4899" />
        <circle cx="103" cy="49.5" r="2.2" fill="#ec4899" />
        <path d="M68 42 L85 49 M112 42 L95 49" stroke="#1E1B2E" strokeWidth="3.2" strokeLinecap="round" />

        <polygon points="72,60 90,64 108,60 103,75 90,81 77,75" fill="#0f172a" stroke="#1E1B2E" strokeWidth="2.2" strokeLinejoin="round" />
        <polygon points="76,61 81,70 85,63" fill="#e0f2fe" />
        <polygon points="104,61 99,70 95,63" fill="#e0f2fe" />
        <polygon points="87,64 90,69 93,64" fill="#67e8f9" />
        <polygon points="84,75 87,70 90,77 93,70 96,75" fill="#f0f9ff" />
      </svg>
    );
  }

  // abyssal_dragon
  if (visualId === 'abyssal_dragon') {
  const gNebL = `${uid}-ad-neb-l`;
  const gNebR = `${uid}-ad-neb-r`;
  const gAdBody = `${uid}-ad-body`;
  return (
    <svg {...svgProps} aria-hidden="true">
      <defs>
        <linearGradient id={gNebL} x1="8" y1="20" x2="76" y2="128" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#a855f7" />
          <stop offset="48%" stopColor="#6d28d9" />
          <stop offset="100%" stopColor="#1e1b4b" />
        </linearGradient>
        <linearGradient id={gNebR} x1="172" y1="20" x2="104" y2="128" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#a855f7" />
          <stop offset="48%" stopColor="#6d28d9" />
          <stop offset="100%" stopColor="#1e1b4b" />
        </linearGradient>
        <linearGradient id={gAdBody} x1="90" y1="36" x2="90" y2="164" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4c1d95" />
          <stop offset="55%" stopColor="#2e1065" />
          <stop offset="100%" stopColor="#0d0a1f" />
        </linearGradient>
      </defs>

      <g className="dragon-wing-cosmic-left">
        <path d="M74 82 C58 34, 34 10, 8 18 C20 34, 6 54, 16 74 C6 88, 10 112, 28 118 C18 134, 38 144, 56 128 C64 120, 72 110, 74 96 Z" fill="#0d0a1f" stroke="#1E1B2E" strokeWidth="3.6" strokeLinejoin="round" />
        <path d="M70 84 C54 42, 34 20, 18 28 C28 42, 16 58, 26 74 C16 86, 20 104, 36 108 C30 120, 44 126, 56 116 C64 108, 68 98, 70 84 Z" fill={`url(#${gNebL})`} />
        <polygon points="34,44 37,51 44,54 37,57 34,64 31,57 24,54 31,51" fill="#ffffff" />
        <polygon points="52,72 54,77 59,79 54,81 52,86 50,81 45,79 50,77" fill="#67e8f9" />
        <polygon points="28,90 30,94 34,96 30,98 28,102 26,98 22,96 26,94" fill="#e9d5ff" />
        <circle cx="48" cy="44" r="2" fill="#67e8f9" />
        <circle cx="42" cy="102" r="2.2" fill="#ffffff" />
      </g>

      <g className="dragon-wing-cosmic-right">
        <path d="M106 82 C122 34, 146 10, 172 18 C160 34, 174 54, 164 74 C174 88, 170 112, 152 118 C162 134, 142 144, 124 128 C116 120, 108 110, 106 96 Z" fill="#0d0a1f" stroke="#1E1B2E" strokeWidth="3.6" strokeLinejoin="round" />
        <path d="M110 84 C126 42, 146 20, 162 28 C152 42, 164 58, 154 74 C164 86, 160 104, 144 108 C150 120, 136 126, 124 116 C116 108, 112 98, 110 84 Z" fill={`url(#${gNebR})`} />
        <polygon points="146,44 149,51 156,54 149,57 146,64 143,57 136,54 143,51" fill="#ffffff" />
        <polygon points="128,72 130,77 135,79 130,81 128,86 126,81 121,79 126,77" fill="#67e8f9" />
        <polygon points="152,90 154,94 158,96 154,98 152,102 150,98 146,96 150,94" fill="#e9d5ff" />
        <circle cx="132" cy="44" r="2" fill="#67e8f9" />
        <circle cx="138" cy="102" r="2.2" fill="#ffffff" />
      </g>

      <g className="dragon-body-float">
        <path d="M84 128 C78 144, 104 152, 96 164 C90 172, 74 166, 68 172 C84 178, 112 172, 108 154 C106 144, 98 138, 96 128 Z" fill="#1e1b4b" stroke="#1E1B2E" strokeWidth="3" strokeLinejoin="round" />
        <polygon points="68,172 56,168 64,177" fill="#67e8f9" stroke="#1E1B2E" strokeWidth="1.8" strokeLinejoin="round" />

        <path d="M72 90 L48 102 L44 118 L56 120 L66 106 Z" fill="#2e1065" stroke="#1E1B2E" strokeWidth="2.8" strokeLinejoin="round" />
        <path d="M108 90 L132 102 L136 118 L124 120 L114 106 Z" fill="#2e1065" stroke="#1E1B2E" strokeWidth="2.8" strokeLinejoin="round" />
        <polygon points="44,118 35,126 49,123" fill="#e0e7ff" stroke="#1E1B2E" strokeWidth="1.5" strokeLinejoin="round" />
        <polygon points="50,119 46,129 56,122" fill="#c4b5fd" stroke="#1E1B2E" strokeWidth="1.5" strokeLinejoin="round" />
        <polygon points="136,118 145,126 131,123" fill="#e0e7ff" stroke="#1E1B2E" strokeWidth="1.5" strokeLinejoin="round" />
        <polygon points="130,119 134,129 124,122" fill="#c4b5fd" stroke="#1E1B2E" strokeWidth="1.5" strokeLinejoin="round" />

        <path d="M72 80 L90 72 L108 80 L102 132 L90 140 L78 132 Z" fill={`url(#${gAdBody})`} stroke="#1E1B2E" strokeWidth="3.2" strokeLinejoin="round" />
        <polygon points="90,82 102,100 90,122 78,100" fill="#0f172a" stroke="#67e8f9" strokeWidth="2.2" strokeLinejoin="round" />
        <polygon points="90,89 97,100 90,114 83,100" fill="#67e8f9" />
        <circle cx="90" cy="101" r="3" fill="#ffffff" />

        <path d="M78 48 L102 48 L105 80 L75 80 Z" fill="#1e1b4b" stroke="#1E1B2E" strokeWidth="3" strokeLinejoin="round" />
        <path d="M78 36 C60 28, 56 12, 68 4 C68 16, 74 26, 84 32 Z" fill="#e9d5ff" stroke="#1E1B2E" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M102 36 C120 28, 124 12, 112 4 C112 16, 106 26, 96 32 Z" fill="#e9d5ff" stroke="#1E1B2E" strokeWidth="2.2" strokeLinejoin="round" />
        <polygon points="90,10 95,28 85,28" fill="#67e8f9" stroke="#1E1B2E" strokeWidth="2" strokeLinejoin="round" />

        <polygon points="68,40 90,26 112,40 107,68 90,76 73,68" fill="#312e81" stroke="#1E1B2E" strokeWidth="3.4" strokeLinejoin="round" />
        <polygon points="73,45 86,50 75,54" fill="#ffffff" stroke="#1E1B2E" strokeWidth="1.3" strokeLinejoin="round" />
        <polygon points="107,45 94,50 105,54" fill="#ffffff" stroke="#1E1B2E" strokeWidth="1.3" strokeLinejoin="round" />
        <circle cx="79" cy="49.5" r="2" fill="#38bdf8" />
        <circle cx="101" cy="49.5" r="2" fill="#38bdf8" />
        <path d="M71 42 L86 48.5 M109 42 L94 48.5" stroke="#1E1B2E" strokeWidth="3.2" strokeLinecap="round" />

        <polygon points="76,60 90,64 104,60 100,72 90,78 80,72" fill="#0d0a1f" stroke="#1E1B2E" strokeWidth="2" strokeLinejoin="round" />
        <polygon points="79,61 83,68 86,62" fill="#e0f2fe" />
        <polygon points="101,61 97,68 94,62" fill="#e0f2fe" />
        <g className="dragon-breath-pulse">
          <polygon points="90,66 93,74 101,77 93,80 90,88 87,80 79,77 87,74" fill="#67e8f9" stroke="#1E1B2E" strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="90" cy="77" r="2.6" fill="#ffffff" />
        </g>
      </g>
    </svg>
  );
  }

  if (visualId === 'boss_ritual_lord') {
    const gCape = `${uid}-rl-cape`;
    const gArmor = `${uid}-rl-armor`;
    const gBlade = `${uid}-rl-blade`;
    return (
      <svg {...svgProps} aria-hidden="true">
        <defs>
          <linearGradient id={gCape} x1="90" y1="44" x2="90" y2="170" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#3b0712" />
            <stop offset="55%" stopColor="#1f121f" />
            <stop offset="100%" stopColor="#0e0914" />
          </linearGradient>
          <linearGradient id={gArmor} x1="90" y1="36" x2="90" y2="168" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#475569" />
            <stop offset="45%" stopColor="#2a2838" />
            <stop offset="100%" stopColor="#181624" />
          </linearGradient>
          <linearGradient id={gBlade} x1="16" y1="158" x2="150" y2="28" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#dc2626" />
            <stop offset="48%" stopColor="#fb7185" />
            <stop offset="100%" stopColor="#fff1f2" />
          </linearGradient>
        </defs>

        <g className="boss-cape-sway">
          <path d="M56 54 L24 68 L8 122 L18 118 L14 156 L36 144 L44 166 L64 150 L90 162 L116 150 L136 166 L144 144 L166 156 L162 118 L172 122 L156 68 L124 54 Z" fill={`url(#${gCape})`} stroke="#1E1B2E" strokeWidth="3.6" strokeLinejoin="round" />
          <path d="M52 68 L28 84 L20 144 L42 136 L52 152 L68 140 L112 140 L128 152 L138 136 L160 144 L152 84 L128 68 Z" fill="#881337" />
          <path d="M40 78 L34 134 M140 78 L146 134" stroke="#4c0519" strokeWidth="2.4" strokeLinecap="round" />
        </g>

        <polygon points="62,118 82,118 80,158 58,158" fill="#1e1b2e" stroke="#1E1B2E" strokeWidth="3.2" strokeLinejoin="round" />
        <polygon points="98,118 118,118 122,158 100,158" fill="#1e1b2e" stroke="#1E1B2E" strokeWidth="3.2" strokeLinejoin="round" />
        <polygon points="64,122 80,122 77,154 61,154" fill="#334155" stroke="#1E1B2E" strokeWidth="2.2" strokeLinejoin="round" />
        <polygon points="100,122 116,122 119,154 103,154" fill="#334155" stroke="#1E1B2E" strokeWidth="2.2" strokeLinejoin="round" />
        <polygon points="62,126 82,126 72,138" fill="#dc2626" stroke="#1E1B2E" strokeWidth="1.8" strokeLinejoin="round" />
        <polygon points="98,126 118,126 108,138" fill="#dc2626" stroke="#1E1B2E" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M58 156 L82 156 L84 169 L44 170 L46 160 Z" fill="#2a2838" stroke="#1E1B2E" strokeWidth="3" strokeLinejoin="round" />
        <path d="M122 156 L98 156 L96 169 L136 170 L134 160 Z" fill="#2a2838" stroke="#1E1B2E" strokeWidth="3" strokeLinejoin="round" />
        <polygon points="46,162 40,168 50,169" fill="#e11d48" stroke="#1E1B2E" strokeWidth="1.4" strokeLinejoin="round" />
        <polygon points="134,162 140,168 130,169" fill="#e11d48" stroke="#1E1B2E" strokeWidth="1.4" strokeLinejoin="round" />

        <polygon points="56,102 74,104 70,132 50,124" fill="#2a2838" stroke="#1E1B2E" strokeWidth="2.8" strokeLinejoin="round" />
        <polygon points="124,102 106,104 110,132 130,124" fill="#2a2838" stroke="#1E1B2E" strokeWidth="2.8" strokeLinejoin="round" />
        <path d="M53 122 L69 128 M127 122 L111 128" stroke="#e11d48" strokeWidth="2.8" strokeLinecap="round" />

        <polygon points="52,58 128,58 118,110 90,122 62,110" fill={`url(#${gArmor})`} stroke="#1E1B2E" strokeWidth="3.6" strokeLinejoin="round" />
        <polygon points="56,64 88,76 80,104 64,98" fill="#232032" stroke="#e11d48" strokeWidth="2" strokeLinejoin="round" />
        <polygon points="124,64 92,76 100,104 116,98" fill="#232032" stroke="#e11d48" strokeWidth="2" strokeLinejoin="round" />
        <polygon points="90,72 99,86 90,102 81,86" fill="#0f0a17" stroke="#fb7185" strokeWidth="2.2" strokeLinejoin="round" />
        <polygon points="90,78 95,86 90,95 85,86" fill="#ef4444" />
        <polygon points="90,82 92.5,86 90,90 87.5,86" fill="#fff1f2" />

        <path d="M56 54 L22 44 L14 70 L32 86 L58 80 Z" fill="#2a2838" stroke="#1E1B2E" strokeWidth="3.4" strokeLinejoin="round" />
        <polygon points="22,44 10,26 36,48" fill="#e11d48" stroke="#1E1B2E" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M18 66 L36 74 L56 70" stroke="#e11d48" strokeWidth="3.2" strokeLinecap="round" />

        <path d="M124 54 L158 44 L166 70 L148 86 L122 80 Z" fill="#2a2838" stroke="#1E1B2E" strokeWidth="3.4" strokeLinejoin="round" />
        <polygon points="158,44 170,26 144,48" fill="#e11d48" stroke="#1E1B2E" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M162 66 L144 74 L124 70" stroke="#e11d48" strokeWidth="3.2" strokeLinecap="round" />

        <path d="M36 78 L28 106 L52 118 L60 100 L48 82 Z" fill="#334155" stroke="#1E1B2E" strokeWidth="3" strokeLinejoin="round" />

        <path d="M74 34 L50 6 L66 40 Z" fill="#dc2626" stroke="#1E1B2E" strokeWidth="2.8" strokeLinejoin="round" />
        <path d="M106 34 L130 6 L114 40 Z" fill="#dc2626" stroke="#1E1B2E" strokeWidth="2.8" strokeLinejoin="round" />
        <path d="M70 30 L56 12" stroke="#fda4af" strokeWidth="2" strokeLinecap="round" />
        <path d="M110 30 L124 12" stroke="#fda4af" strokeWidth="2" strokeLinecap="round" />

        <polygon points="70,30 90,18 110,30 112,56 90,68 68,56" fill="#2a2838" stroke="#1E1B2E" strokeWidth="3.6" strokeLinejoin="round" />
        <polygon points="90,18 96,34 84,34" fill="#e11d48" stroke="#1E1B2E" strokeWidth="2" strokeLinejoin="round" />
        <polygon points="72,40 90,46 108,40 106,52 90,56 74,52" fill="#0d0814" stroke="#1E1B2E" strokeWidth="1.8" strokeLinejoin="round" />
        <polygon points="75,43 87,47 77,49.5" fill="#ff2e5b" />
        <polygon points="105,43 93,47 103,49.5" fill="#ff2e5b" />
        <circle cx="80" cy="46.6" r="1.4" fill="#fff1f2" />
        <circle cx="100" cy="46.6" r="1.4" fill="#fff1f2" />
        <path d="M81 51 L81 62 M90 52 L90 65 M99 51 L99 62" stroke="#64748b" strokeWidth="2.2" strokeLinecap="round" />

        <g className="boss-weapon-sway">
          <polygon points="130,104 34,26 14,18 22,38 118,116" fill={`url(#${gBlade})`} stroke="#1E1B2E" strokeWidth="3.2" strokeLinejoin="round" />
          <path d="M122 108 L26 28" stroke="#fff1f2" strokeWidth="3" strokeLinecap="round" />
          <g className="boss-energy-pulse">
            <path d="M104 92 L92 72 L86 78 L66 52 L60 58 L40 34" stroke="#fff1f2" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d="M114 102 L102 98 L94 82 L76 74 L68 60 L48 50" stroke="#fb7185" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </g>
          <polygon points="110,122 138,94 146,102 118,130" fill="#2a2838" stroke="#1E1B2E" strokeWidth="2.8" strokeLinejoin="round" />
          <polygon points="124,108 134,104 130,114" fill="#ff2e5b" stroke="#1E1B2E" strokeWidth="1.4" />
          <path d="M132 116 L154 138" stroke="#475569" strokeWidth="7.5" strokeLinecap="round" />
          <path d="M132 116 L154 138" stroke="#e11d48" strokeWidth="2.6" strokeDasharray="4 4" />
          <circle cx="157" cy="141" r="6" fill="#dc2626" stroke="#1E1B2E" strokeWidth="2.4" />
        </g>

        <path d="M144 78 L152 108 L138 124 L122 116 L126 100 L134 86 Z" fill="#334155" stroke="#1E1B2E" strokeWidth="3" strokeLinejoin="round" />
        <path d="M126 102 L140 112" stroke="#e11d48" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }

  if (visualId === 'boss_shadow_stalker') {
    const gCloak = `${uid}-ss-cloak`;
    const gSteel = `${uid}-ss-steel`;
    return (
      <svg {...svgProps} aria-hidden="true">
        <defs>
          <linearGradient id={gCloak} x1="90" y1="22" x2="90" y2="168" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#475569" />
            <stop offset="50%" stopColor="#273248" />
            <stop offset="100%" stopColor="#111629" />
          </linearGradient>
          <linearGradient id={gSteel} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f8fafc" />
            <stop offset="55%" stopColor="#94a3b8" />
            <stop offset="100%" stopColor="#38bdf8" />
          </linearGradient>
        </defs>

        <g className="boss-shadow-drift">
          <path d="M58 64 Q16 52 10 92 Q24 90 16 118 Q30 112 22 146 Q46 132 58 148 L66 106 Z" fill="#1e1b4b" stroke="#1E1B2E" strokeWidth="3" strokeLinejoin="round" />
          <path d="M122 64 Q164 52 170 92 Q156 90 164 118 Q150 112 158 146 Q134 132 122 148 L114 106 Z" fill="#1e1b4b" stroke="#1E1B2E" strokeWidth="3" strokeLinejoin="round" />
          <path d="M40 82 Q24 94 28 118 L48 106 Z" fill="#312e81" />
          <path d="M140 82 Q156 94 152 118 L132 106 Z" fill="#312e81" />
          <polygon points="18,64 26,72 16,78" fill="#38bdf8" opacity="0.65" />
          <polygon points="162,64 154,72 164,78" fill="#38bdf8" opacity="0.65" />
        </g>

        <path d="M60 60 L34 128 L52 122 L46 154 L76 136 L90 156 L104 136 L134 154 L128 122 L146 128 L120 60 Z" fill="#1e293b" stroke="#1E1B2E" strokeWidth="3.4" strokeLinejoin="round" />

        <polygon points="56,120 78,120 66,158 46,158" fill="#273248" stroke="#1E1B2E" strokeWidth="3.2" strokeLinejoin="round" />
        <polygon points="102,120 124,120 134,158 114,158" fill="#273248" stroke="#1E1B2E" strokeWidth="3.2" strokeLinejoin="round" />
        <path d="M46 156 L68 156 L64 169 L36 169 L38 160 Z" fill="#171b2d" stroke="#1E1B2E" strokeWidth="3" strokeLinejoin="round" />
        <path d="M134 156 L112 156 L116 169 L144 169 L142 160 Z" fill="#171b2d" stroke="#1E1B2E" strokeWidth="3" strokeLinejoin="round" />
        <path d="M52 134 L72 134 M108 134 L128 134" stroke="#67e8f9" strokeWidth="2" strokeLinecap="round" />

        <polygon points="62,62 118,62 112,124 90,132 68,124" fill={`url(#${gCloak})`} stroke="#1E1B2E" strokeWidth="3.4" strokeLinejoin="round" />
        <path d="M64 66 L114 114 M116 66 L66 114" stroke="#1E1B2E" strokeWidth="6" strokeLinecap="round" />
        <path d="M64 66 L114 114 M116 66 L66 114" stroke="#475569" strokeWidth="2.4" strokeLinecap="round" />
        <rect x="66" y="108" width="48" height="9" rx="3" fill="#0f172a" stroke="#1E1B2E" strokeWidth="2" />
        <polygon points="90,106 96,112.5 90,119 84,112.5" fill="#38bdf8" stroke="#1E1B2E" strokeWidth="1.6" />

        <g className="boss-blade-left">
          <path d="M66 66 L42 54 L30 72 L46 82 L64 78 Z" fill="#334155" stroke="#1E1B2E" strokeWidth="3" strokeLinejoin="round" />
          <path d="M36 62 C12 42, 12 18, 42 8 C26 24, 30 40, 48 56 Z" fill={`url(#${gSteel})`} stroke="#1E1B2E" strokeWidth="3" strokeLinejoin="round" />
          <path d="M36 56 C18 40, 18 22, 38 12" stroke="#67e8f9" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          <rect x="30" y="60" width="16" height="6" rx="2" transform="rotate(-38 38 63)" fill="#0f172a" stroke="#1E1B2E" strokeWidth="2" />
        </g>

        <path d="M60 66 C56 36, 70 16, 90 12 C110 16, 124 36, 120 66 L104 74 L76 74 Z" fill="#334155" stroke="#1E1B2E" strokeWidth="3.6" strokeLinejoin="round" />
        <path d="M66 62 C64 40, 74 22, 90 18 C106 22, 116 40, 114 62" stroke="#64748b" strokeWidth="2.2" fill="none" />
        <path d="M69 60 C68 42, 76 28, 90 26 C104 28, 112 42, 111 60 L90 70 Z" fill="#070a18" stroke="#1E1B2E" strokeWidth="2" />
        <polygon points="73,44 87,49 76,52.5" fill="#e0f2fe" />
        <polygon points="107,44 93,49 104,52.5" fill="#e0f2fe" />
        <circle cx="80" cy="48.5" r="2" fill="#38bdf8" />
        <circle cx="100" cy="48.5" r="2" fill="#38bdf8" />
        <path d="M72 41 L88 47.5 M108 41 L92 47.5" stroke="#070a18" strokeWidth="2.6" strokeLinecap="round" />

        <path d="M65 56 Q90 50 115 56 L118 76 Q90 88 62 76 Z" fill="#1e293b" stroke="#1E1B2E" strokeWidth="3" strokeLinejoin="round" />
        <path d="M66 64 Q90 58 114 64 M64 71 Q90 65 116 71" stroke="#475569" strokeWidth="2" strokeLinecap="round" fill="none" />
        <path d="M110 66 L142 54 L152 68 L138 72 L148 84 L118 76 Z" fill="#334155" stroke="#1E1B2E" strokeWidth="2.6" strokeLinejoin="round" />

        <g className="boss-blade-right">
          <path d="M114 70 L138 82 L144 102 L124 108 L110 92 Z" fill="#334155" stroke="#1E1B2E" strokeWidth="3" strokeLinejoin="round" />
          <path d="M132 96 C96 114, 56 120, 22 106 C50 132, 98 134, 140 108 Z" fill={`url(#${gSteel})`} stroke="#1E1B2E" strokeWidth="3" strokeLinejoin="round" />
          <path d="M130 104 C94 124, 56 126, 28 112" stroke="#67e8f9" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          <rect x="128" y="92" width="18" height="6.5" rx="2" transform="rotate(-24 137 95)" fill="#0f172a" stroke="#1E1B2E" strokeWidth="2" />
        </g>
      </svg>
    );
  }

  // boss_abyss_sovereign
  const gObsidian = `${uid}-as-obsidian`;
  const gNeon = `${uid}-as-neon`;
  return (
    <svg {...svgProps} aria-hidden="true">
      <defs>
        <linearGradient id={gObsidian} x1="90" y1="20" x2="90" y2="170" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#312e4a" />
          <stop offset="50%" stopColor="#1a162b" />
          <stop offset="100%" stopColor="#0b0816" />
        </linearGradient>
        <linearGradient id={gNeon} x1="90" y1="18" x2="90" y2="108" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f5d0fe" />
          <stop offset="45%" stopColor="#c084fc" />
          <stop offset="100%" stopColor="#7c3aed" />
        </linearGradient>
      </defs>

      <g className="boss-chain-left">
        <rect x="26" y="96" width="12" height="18" rx="6" fill="none" stroke="#1E1B2E" strokeWidth="5.5" />
        <rect x="26" y="96" width="12" height="18" rx="6" fill="none" stroke="#64748b" strokeWidth="2.2" />
        <rect x="24" y="112" width="12" height="18" rx="6" fill="none" stroke="#1E1B2E" strokeWidth="5.5" />
        <rect x="24" y="112" width="12" height="18" rx="6" fill="none" stroke="#475569" strokeWidth="2.2" />
        <rect x="22" y="128" width="12" height="18" rx="6" fill="none" stroke="#1E1B2E" strokeWidth="5.5" />
        <rect x="22" y="128" width="12" height="18" rx="6" fill="none" stroke="#64748b" strokeWidth="2.2" />
        <polygon points="28,144 36,158 28,166 20,158" fill="#1e1b2e" stroke="#a855f7" strokeWidth="2" />
      </g>

      <g className="boss-chain-right">
        <rect x="142" y="96" width="12" height="18" rx="6" fill="none" stroke="#1E1B2E" strokeWidth="5.5" />
        <rect x="142" y="96" width="12" height="18" rx="6" fill="none" stroke="#64748b" strokeWidth="2.2" />
        <rect x="144" y="112" width="12" height="18" rx="6" fill="none" stroke="#1E1B2E" strokeWidth="5.5" />
        <rect x="144" y="112" width="12" height="18" rx="6" fill="none" stroke="#475569" strokeWidth="2.2" />
        <rect x="146" y="128" width="12" height="18" rx="6" fill="none" stroke="#1E1B2E" strokeWidth="5.5" />
        <rect x="146" y="128" width="12" height="18" rx="6" fill="none" stroke="#64748b" strokeWidth="2.2" />
        <polygon points="152,144 160,158 152,166 144,158" fill="#1e1b2e" stroke="#a855f7" strokeWidth="2" />
      </g>

      <polygon points="62,118 82,118 80,158 56,158" fill={`url(#${gObsidian})`} stroke="#1E1B2E" strokeWidth="3.2" strokeLinejoin="round" />
      <polygon points="98,118 118,118 124,158 100,158" fill={`url(#${gObsidian})`} stroke="#1E1B2E" strokeWidth="3.2" strokeLinejoin="round" />
      <polygon points="56,130 46,136 60,144" fill="#1e1b2e" stroke="#a855f7" strokeWidth="1.6" strokeLinejoin="round" />
      <polygon points="124,130 134,136 120,144" fill="#1e1b2e" stroke="#a855f7" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M54 158 L80 158 L82 171 L44 172 L46 161 Z" fill="#130f22" stroke="#1E1B2E" strokeWidth="3" strokeLinejoin="round" />
      <path d="M126 158 L100 158 L98 171 L136 172 L134 161 Z" fill="#130f22" stroke="#1E1B2E" strokeWidth="3" strokeLinejoin="round" />

      <polygon points="74,104 106,104 102,154 90,164 78,154" fill="#1e1b33" stroke="#1E1B2E" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="90" cy="118" r="9.5" fill="#0d0818" stroke="#c084fc" strokeWidth="2.2" />
      <polygon points="90,111 96,118 90,125 84,118" fill="#a855f7" />
      <circle cx="90" cy="118" r="2.2" fill="#f5d0fe" />
      <path d="M90 128 L90 154" stroke="#7c3aed" strokeWidth="2" strokeLinecap="round" />

      <path d="M54 62 L24 72 L18 96 L36 102 L48 84 Z" fill={`url(#${gObsidian})`} stroke="#1E1B2E" strokeWidth="3.2" strokeLinejoin="round" />
      <path d="M126 62 L156 72 L162 96 L144 102 L132 84 Z" fill={`url(#${gObsidian})`} stroke="#1E1B2E" strokeWidth="3.2" strokeLinejoin="round" />
      <polygon points="20,96 10,108 24,104" fill="#c084fc" stroke="#1E1B2E" strokeWidth="1.6" strokeLinejoin="round" />
      <polygon points="28,100 24,114 34,104" fill="#e9d5ff" stroke="#1E1B2E" strokeWidth="1.6" strokeLinejoin="round" />
      <polygon points="160,96 170,108 156,104" fill="#c084fc" stroke="#1E1B2E" strokeWidth="1.6" strokeLinejoin="round" />
      <polygon points="152,100 156,114 146,104" fill="#e9d5ff" stroke="#1E1B2E" strokeWidth="1.6" strokeLinejoin="round" />

      <polygon points="50,56 130,56 116,110 90,118 64,110" fill={`url(#${gObsidian})`} stroke="#1E1B2E" strokeWidth="3.6" strokeLinejoin="round" />
      <path d="M56 64 L76 106 M124 64 L104 106" stroke="#7c3aed" strokeWidth="2.2" strokeLinecap="round" />

      <g className="boss-void-pulse-chest">
        <polygon points="90,68 106,84 90,104 74,84" fill="#0d0618" stroke="#c084fc" strokeWidth="2.4" strokeLinejoin="round" />
        <polygon points="90,73 100,84 90,99 80,84" fill={`url(#${gNeon})`} />
        <path d="M74 84 L64 78 M106 84 L116 78 M90 104 L90 112" stroke="#d8b4fe" strokeWidth="2" strokeLinecap="round" />
        <circle cx="90" cy="85" r="3.5" fill="#ffffff" />
      </g>

      <polygon points="54,54 24,36 16,66 36,78 58,72" fill="#1a162b" stroke="#1E1B2E" strokeWidth="3.4" strokeLinejoin="round" />
      <polygon points="24,36 10,18 36,38" fill="#312e4a" stroke="#1E1B2E" strokeWidth="2.4" strokeLinejoin="round" />
      <polygon points="36,44 30,24 46,42" fill="#a855f7" stroke="#1E1B2E" strokeWidth="2" strokeLinejoin="round" />

      <polygon points="126,54 156,36 164,66 144,78 122,72" fill="#1a162b" stroke="#1E1B2E" strokeWidth="3.4" strokeLinejoin="round" />
      <polygon points="156,36 170,18 144,38" fill="#312e4a" stroke="#1E1B2E" strokeWidth="2.4" strokeLinejoin="round" />
      <polygon points="144,44 150,24 134,42" fill="#a855f7" stroke="#1E1B2E" strokeWidth="2" strokeLinejoin="round" />

      <g className="boss-void-pulse-head">
        <polygon points="90,10 104,28 100,48 90,54 80,48 76,28" fill={`url(#${gNeon})`} stroke="#1E1B2E" strokeWidth="2.6" strokeLinejoin="round" />
        <polygon points="90,18 98,32 90,48 82,32" fill="#fae8ff" />
        <polygon points="78,34 86,38 80,41" fill="#ffffff" />
        <polygon points="102,34 94,38 100,41" fill="#ffffff" />
      </g>
      <path d="M68 54 L60 22 L76 44 L76 16 L86 42 L90 56 L94 42 L104 16 L104 44 L120 22 L112 54 L90 62 Z" fill="#1a162b" stroke="#1E1B2E" strokeWidth="3" strokeLinejoin="round" />
      <path d="M68 54 L90 62 L112 54" stroke="#c084fc" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
});

/** Backwards-compatible alias for `ColossalBossSvg` */
export const ColossalDragonSvg = ColossalBossSvg;

export type MiniBossVisualId =
  | 'giant_turtle'
  | 'guardian_tree'
  | 'giant'
  | 'crystal_hydra'
  | 'titan'
  | 'yeti'
  | 'fire_giant'
  | 'magma_colossus';

export function isMiniBossVisual(visualId: MonsterVisualId): visualId is MiniBossVisualId {
  return (
    visualId === 'giant_turtle' ||
    visualId === 'guardian_tree' ||
    visualId === 'giant' ||
    visualId === 'crystal_hydra' ||
    visualId === 'titan' ||
    visualId === 'yeti' ||
    visualId === 'fire_giant' ||
    visualId === 'magma_colossus'
  );
}

interface MiniBossSvgProps {
  visualId: MiniBossVisualId;
  x?: number;
  y?: number;
  width: number;
  height: number;
  standalone?: boolean;
  opacity?: number;
}

/**
 * Fase B4 (v0.14.9): Full-body frontal/3/4 2x2 Mini-Boss inline SVGs with GPU-only CSS animations
 * (zero feGaussianBlur / drop-shadow / backdrop-blur). Grounded at y=102..114 inside `120×120` viewBox.
 */
export const MiniBossSvg = memo(function MiniBossSvg({
  visualId,
  x,
  y,
  width,
  height,
  standalone = false,
  opacity = 1,
}: MiniBossSvgProps) {
  bumpDevPerfCounter('bossSvgRenders');
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');

  const svgProps = standalone
    ? {
        xmlns: 'http://www.w3.org/2000/svg',
        viewBox: '0 0 120 120',
        width,
        height,
        fill: 'none',
        overflow: 'visible' as const,
        style: { opacity, overflow: 'visible' },
      }
    : {
        viewBox: '0 0 120 120',
        x,
        y,
        width,
        height,
        fill: 'none',
        overflow: 'visible' as const,
        opacity,
        preserveAspectRatio: 'xMidYMid meet',
      };

  if (visualId === 'giant_turtle') {
    const gShell = `${uid}-gt-shell`;
    const gSkin = `${uid}-gt-skin`;
    const gBelly = `${uid}-gt-belly`;
    return (
      <svg {...svgProps} aria-hidden="true">
        <defs>
          <linearGradient id={gShell} x1="60" y1="12" x2="60" y2="86" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#14b8a6" />
            <stop offset="45%" stopColor="#0f766e" />
            <stop offset="100%" stopColor="#134e4a" />
          </linearGradient>
          <linearGradient id={gSkin} x1="60" y1="48" x2="60" y2="112" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#22c55e" />
            <stop offset="55%" stopColor="#15803d" />
            <stop offset="100%" stopColor="#14532d" />
          </linearGradient>
          <linearGradient id={gBelly} x1="60" y1="74" x2="60" y2="104" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fde047" />
            <stop offset="100%" stopColor="#ca8a04" />
          </linearGradient>
        </defs>

        <polygon points="60,6 68,26 52,26" fill="#cbd5e1" stroke="#1E1B2E" strokeWidth="2.6" strokeLinejoin="round" />
        <polygon points="36,15 47,30 30,34" fill="#94a3b8" stroke="#1E1B2E" strokeWidth="2.6" strokeLinejoin="round" />
        <polygon points="84,15 73,30 90,34" fill="#94a3b8" stroke="#1E1B2E" strokeWidth="2.6" strokeLinejoin="round" />
        <polygon points="18,36 30,44 16,54" fill="#cbd5e1" stroke="#1E1B2E" strokeWidth="2.4" strokeLinejoin="round" />
        <polygon points="102,36 90,44 104,54" fill="#cbd5e1" stroke="#1E1B2E" strokeWidth="2.4" strokeLinejoin="round" />

        <path d="M12 72 C12 34, 34 20, 60 20 C86 20, 108 34, 108 72 L100 84 L20 84 Z" fill={`url(#${gShell})`} stroke="#1E1B2E" strokeWidth="3.2" strokeLinejoin="round" />
        <polygon points="60,30 78,40 74,58 46,58 42,40" fill="#115e59" stroke="#1E1B2E" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M42 40 L24 46 M78 40 L96 46 M46 58 L24 72 M74 58 L96 72 M60 30 L60 20" stroke="#1E1B2E" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M11 72 Q60 88 109 72 L104 83 Q60 95 16 83 Z" fill="#1e293b" stroke="#1E1B2E" strokeWidth="2.6" strokeLinejoin="round" />

        <ellipse cx="22" cy="96" rx="11" ry="8" fill="#14532d" stroke="#1E1B2E" strokeWidth="2.4" />
        <ellipse cx="98" cy="96" rx="11" ry="8" fill="#14532d" stroke="#1E1B2E" strokeWidth="2.4" />

        <path d="M28 80 Q60 90 92 80 L86 102 Q60 107 34 102 Z" fill={`url(#${gBelly})`} stroke="#1E1B2E" strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M60 85 L60 104 M36 92 L84 92" stroke="#a16207" strokeWidth="2" strokeLinecap="round" />

        <path d="M16 74 L38 78 L36 109 L10 109 L10 92 Z" fill={`url(#${gSkin})`} stroke="#1E1B2E" strokeWidth="3" strokeLinejoin="round" />
        <path d="M104 74 L82 78 L84 109 L110 109 L110 92 Z" fill={`url(#${gSkin})`} stroke="#1E1B2E" strokeWidth="3" strokeLinejoin="round" />
        <polygon points="10,109 5,114 15,112" fill="#f5f5dc" stroke="#1E1B2E" strokeWidth="1.6" strokeLinejoin="round" />
        <polygon points="19,109 18,115 25,111" fill="#f5f5dc" stroke="#1E1B2E" strokeWidth="1.6" strokeLinejoin="round" />
        <polygon points="29,109 32,114 36,109" fill="#f5f5dc" stroke="#1E1B2E" strokeWidth="1.6" strokeLinejoin="round" />
        <polygon points="110,109 115,114 105,112" fill="#f5f5dc" stroke="#1E1B2E" strokeWidth="1.6" strokeLinejoin="round" />
        <polygon points="101,109 102,115 95,111" fill="#f5f5dc" stroke="#1E1B2E" strokeWidth="1.6" strokeLinejoin="round" />
        <polygon points="91,109 88,114 84,109" fill="#f5f5dc" stroke="#1E1B2E" strokeWidth="1.6" strokeLinejoin="round" />

        <g className="mb-turtle-head">
          <path d="M38 68 C38 54, 48 48, 60 48 C72 48, 82 54, 82 68 L78 88 L60 95 L42 88 Z" fill={`url(#${gSkin})`} stroke="#1E1B2E" strokeWidth="3.2" strokeLinejoin="round" />
          <polygon points="44,56 60,48 76,56 70,66 50,66" fill="#134e4a" stroke="#1E1B2E" strokeWidth="2" strokeLinejoin="round" />
          <polygon points="42,66 55,70 44,74" fill="#fef08a" stroke="#1E1B2E" strokeWidth="1.3" strokeLinejoin="round" />
          <polygon points="78,66 65,70 76,74" fill="#fef08a" stroke="#1E1B2E" strokeWidth="1.3" strokeLinejoin="round" />
          <circle cx="48.5" cy="70" r="1.9" fill="#b45309" />
          <circle cx="71.5" cy="70" r="1.9" fill="#b45309" />
          <path d="M40 62 L56 69 M80 62 L64 69" stroke="#1E1B2E" strokeWidth="3" strokeLinecap="round" />
          <path d="M45 79 Q60 75 75 79 L70 89 L60 93 L50 89 Z" fill="#1f2937" stroke="#1E1B2E" strokeWidth="2" strokeLinejoin="round" />
          <polygon points="50,79 55,86 60,79 65,86 70,79" fill="#eab308" />
          <path d="M52 88 L68 88" stroke="#fef08a" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      </svg>
    );
  }

  if (visualId === 'guardian_tree') {
    const gBark = `${uid}-tr-bark`;
    const gBarkDark = `${uid}-tr-barkd`;
    const gBeard = `${uid}-tr-beard`;
    return (
      <svg {...svgProps} aria-hidden="true">
        <defs>
          <linearGradient id={gBark} x1="60" y1="10" x2="60" y2="114" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#5a3925" />
            <stop offset="48%" stopColor="#352116" />
            <stop offset="100%" stopColor="#19100b" />
          </linearGradient>
          <linearGradient id={gBarkDark} x1="60" y1="20" x2="60" y2="112" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#3b2518" />
            <stop offset="100%" stopColor="#140c08" />
          </linearGradient>
          <linearGradient id={gBeard} x1="60" y1="42" x2="60" y2="82" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#6f482f" />
            <stop offset="55%" stopColor="#482d1d" />
            <stop offset="100%" stopColor="#22140d" />
          </linearGradient>
        </defs>

        <g className="mb-tree-arm-l">
          <path d="M40 44 L24 54 L16 74 L24 77 L32 60 L44 52 Z" fill={`url(#${gBark})`} stroke="#1E1B2E" strokeWidth="2.8" strokeLinejoin="round" />
          <path d="M22 68 L14 82 L18 90 L22 81 L24 91 L28 80 L30 88 L33 76 L26 68 Z" fill={`url(#${gBarkDark})`} stroke="#1E1B2E" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M24 54 L19 42 L26 50" fill="#4a2e1e" stroke="#1E1B2E" strokeWidth="2" strokeLinejoin="round" />
          <path d="M32 52 L22 68" stroke="#1a0f0a" strokeWidth="2" strokeLinecap="round" />
        </g>

        <g className="mb-tree-arm-r">
          <path d="M80 44 L96 54 L104 74 L96 77 L88 60 L76 52 Z" fill={`url(#${gBark})`} stroke="#1E1B2E" strokeWidth="2.8" strokeLinejoin="round" />
          <path d="M98 68 L106 82 L102 90 L98 81 L96 91 L92 80 L90 88 L87 76 L94 68 Z" fill={`url(#${gBarkDark})`} stroke="#1E1B2E" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M96 54 L101 42 L94 50" fill="#4a2e1e" stroke="#1E1B2E" strokeWidth="2" strokeLinejoin="round" />
          <path d="M88 52 L98 68" stroke="#1a0f0a" strokeWidth="2" strokeLinecap="round" />
        </g>

        <path d="M40 38 L24 22 L32 36 L20 34 L36 44 Z" fill={`url(#${gBarkDark})`} stroke="#1E1B2E" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M80 38 L96 22 L88 36 L100 34 L84 44 Z" fill={`url(#${gBarkDark})`} stroke="#1E1B2E" strokeWidth="2.4" strokeLinejoin="round" />

        <path d="M42 74 L54 78 L46 111 L24 113 L20 109 L30 104 L38 78 Z" fill={`url(#${gBark})`} stroke="#1E1B2E" strokeWidth="3" strokeLinejoin="round" />
        <path d="M78 74 L66 78 L74 111 L96 113 L100 109 L90 104 L82 78 Z" fill={`url(#${gBark})`} stroke="#1E1B2E" strokeWidth="3" strokeLinejoin="round" />
        <path d="M40 104 L32 114 L42 113 L46 105 Z" fill="#23150e" stroke="#1E1B2E" strokeWidth="2" strokeLinejoin="round" />
        <path d="M80 104 L88 114 L78 113 L74 105 Z" fill="#23150e" stroke="#1E1B2E" strokeWidth="2" strokeLinejoin="round" />
        <path d="M36 86 L32 104 M44 82 L41 106 M84 86 L88 104 M76 82 L79 106" stroke="#160d08" strokeWidth="2" strokeLinecap="round" />

        <path d="M38 36 L82 36 L78 78 L60 84 L42 78 Z" fill={`url(#${gBark})`} stroke="#1E1B2E" strokeWidth="3.2" strokeLinejoin="round" />
        <path d="M46 42 L48 76 M74 42 L72 76 M52 72 L60 82 L68 72" stroke="#1a0f0a" strokeWidth="2.2" strokeLinecap="round" />

        <path d="M34 40 Q42 36 46 42 L41 46 Q36 44 34 40 Z" fill="#3f6212" stroke="#1E1B2E" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M86 40 Q78 36 74 42 L79 46 Q84 44 86 40 Z" fill="#365314" stroke="#1E1B2E" strokeWidth="1.6" strokeLinejoin="round" />

        <path d="M44 26 L26 6 L38 14 L34 24 L42 18 L48 26 Z" fill={`url(#${gBarkDark})`} stroke="#1E1B2E" strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M76 26 L94 6 L82 14 L86 24 L78 18 L72 26 Z" fill={`url(#${gBarkDark})`} stroke="#1E1B2E" strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M52 24 L48 6 L57 18 L60 4 L63 18 L72 6 L68 24 Z" fill={`url(#${gBark})`} stroke="#1E1B2E" strokeWidth="2.6" strokeLinejoin="round" />

        <path d="M42 22 L78 22 L80 44 L68 54 L52 54 L40 44 Z" fill={`url(#${gBark})`} stroke="#1E1B2E" strokeWidth="3" strokeLinejoin="round" />
        <polygon points="44,30 57,34 46,39" fill="#120b07" stroke="#1E1B2E" strokeWidth="1.6" strokeLinejoin="round" />
        <polygon points="76,30 63,34 74,39" fill="#120b07" stroke="#1E1B2E" strokeWidth="1.6" strokeLinejoin="round" />
        <polygon points="47,32 55,34.5 48,37.2" fill="#f59e0b" />
        <polygon points="73,32 65,34.5 72,37.2" fill="#f59e0b" />
        <circle cx="50.5" cy="34.8" r="1.7" fill="#fef08a" />
        <circle cx="69.5" cy="34.8" r="1.7" fill="#fef08a" />
        <path d="M42 28 L58 34 M78 28 L62 34" stroke="#1E1B2E" strokeWidth="3.2" strokeLinecap="round" />
        <polygon points="57,34 63,34 62,45 58,45" fill="#4f3120" stroke="#1E1B2E" strokeWidth="2" strokeLinejoin="round" />

        <path d="M44 45 Q60 40 76 45 L74 66 L66 78 L62 68 L60 85 L56 70 L50 76 L46 62 Z" fill={`url(#${gBeard})`} stroke="#1E1B2E" strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M51 48 L51 70 M57 46 L58 76 M63 46 L62 72 M69 48 L68 68" stroke="#1f120b" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M51 47 Q60 43 69 47 L66 52 Q60 49 54 52 Z" fill="#120b07" stroke="#1E1B2E" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
    );
  }

  if (visualId === 'yeti') {
    const gFur = `${uid}-yt-fur`;
    const gFurShade = `${uid}-yt-furshade`;
    const gSkin = `${uid}-yt-skin`;
    return (
      <svg {...svgProps} aria-hidden="true">
        <defs>
          <linearGradient id={gFur} x1="60" y1="16" x2="60" y2="108" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#f8fafc" />
            <stop offset="52%" stopColor="#e2e8f0" />
            <stop offset="100%" stopColor="#94a3b8" />
          </linearGradient>
          <linearGradient id={gFurShade} x1="60" y1="20" x2="60" y2="104" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#cbd5e1" />
            <stop offset="100%" stopColor="#64748b" />
          </linearGradient>
          <linearGradient id={gSkin} x1="60" y1="16" x2="60" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#33334a" />
            <stop offset="100%" stopColor="#171724" />
          </linearGradient>
        </defs>

        <path d="M26 70 L50 74 L44 108 L20 108 L18 90 Z" fill={`url(#${gFurShade})`} stroke="#1E1B2E" strokeWidth="3" strokeLinejoin="round" />
        <path d="M68 74 L92 70 L98 92 L96 108 L72 108 Z" fill={`url(#${gFur})`} stroke="#1E1B2E" strokeWidth="3" strokeLinejoin="round" />
        <path d="M16 104 L42 104 L42 113 L12 113 L10 109 Z" fill={`url(#${gSkin})`} stroke="#1E1B2E" strokeWidth="2.6" strokeLinejoin="round" />
        <polygon points="12,113 8,115 16,113" fill="#e2e8f0" stroke="#1E1B2E" strokeWidth="1.2" />
        <polygon points="22,113 21,116 27,113" fill="#e2e8f0" stroke="#1E1B2E" strokeWidth="1.2" />
        <path d="M74 104 L100 104 L108 109 L106 113 L74 113 Z" fill={`url(#${gSkin})`} stroke="#1E1B2E" strokeWidth="2.6" strokeLinejoin="round" />
        <polygon points="94,113 96,116 100,113" fill="#e2e8f0" stroke="#1E1B2E" strokeWidth="1.2" />
        <polygon points="104,113 109,115 106,112" fill="#e2e8f0" stroke="#1E1B2E" strokeWidth="1.2" />

        <g className="mb-yeti-arm">
          <path d="M40 34 L22 28 L12 42 L20 50 L36 46 Z" fill={`url(#${gFur})`} stroke="#1E1B2E" strokeWidth="2.8" strokeLinejoin="round" />
          <path d="M22 30 L16 24 L26 28 M18 46 L14 54 L26 48" stroke="#64748b" strokeWidth="2" strokeLinecap="round" />
          <path d="M18 32 L6 22 L12 30 L4 32 L12 38 L5 45 L16 44 L22 40 Z" fill={`url(#${gSkin})`} stroke="#1E1B2E" strokeWidth="2.4" strokeLinejoin="round" />
        </g>

        <path d="M28 40 C26 24, 46 16, 70 18 C92 20, 102 36, 98 62 L88 86 L60 92 L34 80 L28 62 Z" fill={`url(#${gFur})`} stroke="#1E1B2E" strokeWidth="3.2" strokeLinejoin="round" />
        <polygon points="34,48 48,40 46,60 32,68" fill="#cbd5e1" stroke="#64748b" strokeWidth="1.4" strokeLinejoin="round" />
        <polygon points="48,54 66,48 64,74 44,78" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1.4" strokeLinejoin="round" />
        <polygon points="68,46 88,44 90,68 72,76" fill="#cbd5e1" stroke="#64748b" strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M40 76 L46 86 L56 80 L64 88 L74 78 L82 86" stroke="#475569" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />

        <path d="M84 42 L106 54 L106 78 L86 84 L74 72 L86 64 L80 54 Z" fill={`url(#${gFur})`} stroke="#1E1B2E" strokeWidth="3" strokeLinejoin="round" />
        <path d="M88 64 L76 72 L62 72 L66 78 L58 84 L70 84 L64 93 L78 88 L88 82 Z" fill={`url(#${gSkin})`} stroke="#1E1B2E" strokeWidth="2.6" strokeLinejoin="round" />

        <path d="M48 24 L62 12 L78 16 L90 26 L88 44 L72 56 L50 50 Z" fill={`url(#${gFur})`} stroke="#1E1B2E" strokeWidth="2.8" strokeLinejoin="round" />

        <path d="M58 24 C46 18, 44 6, 54 4 C52 12, 58 14, 66 20 Z" fill="#181826" stroke="#1E1B2E" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M80 24 C92 18, 96 6, 86 4 C88 12, 82 14, 74 20 Z" fill="#181826" stroke="#1E1B2E" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M52 16 L58 18 M88 16 L82 18" stroke="#475569" strokeWidth="1.8" strokeLinecap="round" />

        <path d="M52 28 C52 19, 60 16, 70 16 C80 16, 86 22, 86 32 L82 48 L68 54 L54 46 Z" fill={`url(#${gSkin})`} stroke="#1E1B2E" strokeWidth="2.8" strokeLinejoin="round" />
        <polygon points="52,30 42,26 52,36" fill="#1e1b2e" stroke="#1E1B2E" strokeWidth="2" strokeLinejoin="round" />
        <polygon points="86,30 96,26 86,36" fill="#1e1b2e" stroke="#1E1B2E" strokeWidth="2" strokeLinejoin="round" />
        <polygon points="56,28 66,31 58,34" fill="#38bdf8" stroke="#1E1B2E" strokeWidth="1" />
        <polygon points="82,28 72,31 80,34" fill="#38bdf8" stroke="#1E1B2E" strokeWidth="1" />
        <circle cx="60.5" cy="31.2" r="1.4" fill="#f0f9ff" />
        <circle cx="77.5" cy="31.2" r="1.4" fill="#f0f9ff" />
        <path d="M54 26 L67 30.5 M84 26 L71 30.5" stroke="#0f0f1a" strokeWidth="2.8" strokeLinecap="round" />
        <path d="M57 38 Q69 34 80 38 L78 50 L68 53 L59 49 Z" fill="#4c0519" stroke="#1E1B2E" strokeWidth="2" strokeLinejoin="round" />
        <polygon points="59,38 62,44 65,38" fill="#ffffff" />
        <polygon points="73,38 76,44 79,38" fill="#ffffff" />
        <polygon points="62,49 65,44 68,50" fill="#ffffff" />
        <polygon points="70,50 73,44 76,49" fill="#ffffff" />
      </svg>
    );
  }

  if (visualId === 'fire_giant') {
    const gSkin = `${uid}-fg-skin`;
    const gIron = `${uid}-fg-iron`;
    const gFlame = `${uid}-fg-flame`;
    return (
      <svg {...svgProps} aria-hidden="true">
        <defs>
          <linearGradient id={gSkin} x1="60" y1="22" x2="60" y2="96" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#9a3412" />
            <stop offset="52%" stopColor="#7c2d12" />
            <stop offset="100%" stopColor="#431407" />
          </linearGradient>
          <linearGradient id={gIron} x1="60" y1="24" x2="60" y2="112" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#475569" />
            <stop offset="50%" stopColor="#334155" />
            <stop offset="100%" stopColor="#1e293b" />
          </linearGradient>
          <linearGradient id={gFlame} x1="16" y1="40" x2="108" y2="6" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#f97316" />
            <stop offset="55%" stopColor="#fbbf24" />
            <stop offset="100%" stopColor="#fef08a" />
          </linearGradient>
        </defs>

        <g className="mb-firegiant-sword">
          <g className="mb-firegiant-flame">
            <path d="M24 38 L40 16 L60 18 L82 6 L102 8 L116 4 L106 24 L86 24 L62 32 L38 42 Z" fill="#ea580c" stroke="#1E1B2E" strokeWidth="2.4" strokeLinejoin="round" />
            <path d="M28 34 L46 20 L74 16 L106 10 L96 22 L66 26 L36 38 Z" fill={`url(#${gFlame})`} />
          </g>
          <path d="M22 44 L106 14 L112 18 L28 50 Z" fill="#334155" stroke="#1E1B2E" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M28 46 L102 18" stroke="#fef08a" strokeWidth="2" strokeLinecap="round" />
          <rect x="18" y="38" width="18" height="6" rx="2" transform="rotate(-68 27 41)" fill="#1e293b" stroke="#1E1B2E" strokeWidth="2" />
          <rect x="12" y="48" width="16" height="6" rx="2" transform="rotate(-20 20 51)" fill="#451a03" stroke="#1E1B2E" strokeWidth="2" />
        </g>

        <polygon points="34,76 54,76 52,110 30,110" fill={`url(#${gSkin})`} stroke="#1E1B2E" strokeWidth="3" strokeLinejoin="round" />
        <polygon points="66,76 86,76 90,110 68,110" fill={`url(#${gSkin})`} stroke="#1E1B2E" strokeWidth="3" strokeLinejoin="round" />
        <polygon points="30,90 52,90 52,108 28,108" fill={`url(#${gIron})`} stroke="#1E1B2E" strokeWidth="2.6" strokeLinejoin="round" />
        <polygon points="68,90 90,90 92,108 68,108" fill={`url(#${gIron})`} stroke="#1E1B2E" strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M24 108 L52 108 L52 114 L22 114 Z" fill="#0f172a" stroke="#1E1B2E" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M68 108 L96 108 L98 114 L68 114 Z" fill="#0f172a" stroke="#1E1B2E" strokeWidth="2.4" strokeLinejoin="round" />

        <path d="M26 36 L94 36 L86 78 L34 78 Z" fill={`url(#${gSkin})`} stroke="#1E1B2E" strokeWidth="3.2" strokeLinejoin="round" />
        <path d="M40 46 L54 54 L60 48 L66 56 L80 46 M54 54 L50 68 L62 62 L70 70" stroke="#fbbf24" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M44 50 L54 56 L66 58 L76 48" stroke="#fef08a" strokeWidth="1.2" strokeLinecap="round" />

        <path d="M32 38 L52 72 L40 72 L24 44 Z" fill="#1e293b" stroke="#1E1B2E" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M32 72 L88 72 L90 90 L70 86 L60 98 L50 86 L30 90 Z" fill="#1e293b" stroke="#1E1B2E" strokeWidth="2.8" strokeLinejoin="round" />
        <rect x="30" y="68" width="60" height="10" rx="2" fill="#0f172a" stroke="#1E1B2E" strokeWidth="2.4" />
        <polygon points="52,66 60,59 68,66 66,74 60,79 54,74" fill="#f97316" stroke="#1E1B2E" strokeWidth="1.8" strokeLinejoin="round" />
        <circle cx="60" cy="70" r="5.8" fill="#fef08a" stroke="#1E1B2E" strokeWidth="1.6" />
        <circle cx="58" cy="69.5" r="1.3" fill="#431407" />
        <circle cx="62" cy="69.5" r="1.3" fill="#431407" />
        <path d="M58 74 L62 74" stroke="#431407" strokeWidth="1.4" strokeLinecap="round" />

        <path d="M28 32 L8 42 L10 60 L30 56 Z" fill={`url(#${gIron})`} stroke="#1E1B2E" strokeWidth="2.8" strokeLinejoin="round" />
        <circle cx="16" cy="48" r="1.8" fill="#cbd5e1" />
        <circle cx="24" cy="44" r="1.8" fill="#cbd5e1" />
        <path d="M92 32 L112 42 L110 60 L90 56 Z" fill={`url(#${gIron})`} stroke="#1E1B2E" strokeWidth="2.8" strokeLinejoin="round" />
        <circle cx="104" cy="48" r="1.8" fill="#cbd5e1" />
        <circle cx="96" cy="44" r="1.8" fill="#cbd5e1" />

        <path d="M12 56 L26 52 L28 72 L14 74 Z" fill={`url(#${gIron})`} stroke="#1E1B2E" strokeWidth="2.6" strokeLinejoin="round" />
        <circle cx="22" cy="52" r="7" fill="#7c2d12" stroke="#1E1B2E" strokeWidth="2.4" />
        <path d="M94 56 L108 58 L106 82 L90 80 Z" fill={`url(#${gIron})`} stroke="#1E1B2E" strokeWidth="2.6" strokeLinejoin="round" />
        <circle cx="98" cy="84" r="7.5" fill="#7c2d12" stroke="#1E1B2E" strokeWidth="2.4" />

        <path d="M40 30 L38 14 L48 20 L54 8 L60 18 L66 8 L72 20 L82 14 L80 30 Z" fill="#fb923c" stroke="#1E1B2E" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M44 26 L48 16 L54 22 L60 12 L66 22 L72 16 L76 26 Z" fill="#fef08a" />

        <path d="M45 26 L75 26 L74 44 L60 50 L46 44 Z" fill={`url(#${gSkin})`} stroke="#1E1B2E" strokeWidth="2.8" strokeLinejoin="round" />
        <path d="M44 38 L52 44 L50 56 L60 60 L70 56 L68 44 L76 38 L78 52 L68 62 L60 66 L52 62 L42 52 Z" fill="#f97316" stroke="#1E1B2E" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M48 44 L56 54 L60 50 L64 54 L72 44 L66 58 L60 61 L54 58 Z" fill="#fde047" />
        <polygon points="48,30 57,33 49,35.5" fill="#fef08a" stroke="#1E1B2E" strokeWidth="1" />
        <polygon points="72,30 63,33 71,35.5" fill="#fef08a" stroke="#1E1B2E" strokeWidth="1" />
        <path d="M46 28 L58 32 M74 28 L62 32" stroke="#1E1B2E" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M54 40 L66 40 L64 47 L56 47 Z" fill="#2a0a06" stroke="#1E1B2E" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M56 41 L64 41" stroke="#fef08a" strokeWidth="1.8" strokeLinecap="round" />

        <path d="M43 26 L41 12 L50 20 L55 10 L60 19 L65 10 L70 20 L79 12 L77 26 Z" fill="#1e293b" stroke="#1E1B2E" strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M45 24 L75 24" stroke="#f97316" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }

  if (visualId === 'magma_colossus') {
    const gBasalt = `${uid}-mc-basalt`;
    const gLava = `${uid}-mc-lava`;
    return (
      <svg {...svgProps} aria-hidden="true">
        <defs>
          <linearGradient id={gBasalt} x1="60" y1="12" x2="60" y2="114" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4e3830" />
            <stop offset="50%" stopColor="#2b1e19" />
            <stop offset="100%" stopColor="#17100d" />
          </linearGradient>
          <linearGradient id={gLava} x1="60" y1="16" x2="60" y2="86" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="45%" stopColor="#f97316" />
            <stop offset="100%" stopColor="#dc2626" />
          </linearGradient>
        </defs>

        <path d="M22 28 L18 10 L32 22 L42 6 L50 24 Z" fill="#f97316" stroke="#1E1B2E" strokeWidth="2" strokeLinejoin="round" opacity="0.9" />
        <path d="M98 28 L102 10 L88 22 L78 6 L70 24 Z" fill="#f97316" stroke="#1E1B2E" strokeWidth="2" strokeLinejoin="round" opacity="0.9" />

        <polygon points="34,74 56,74 52,110 30,110" fill={`url(#${gBasalt})`} stroke="#1E1B2E" strokeWidth="3" strokeLinejoin="round" />
        <polygon points="64,74 86,74 90,110 68,110" fill={`url(#${gBasalt})`} stroke="#1E1B2E" strokeWidth="3" strokeLinejoin="round" />
        <path d="M38 86 L48 92 M82 86 L72 92" stroke="#f97316" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M26 108 L52 108 L52 114 L24 114 Z" fill="#140e0b" stroke="#1E1B2E" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M68 108 L94 108 L96 114 L68 114 Z" fill="#140e0b" stroke="#1E1B2E" strokeWidth="2.4" strokeLinejoin="round" />

        <g className="mb-magma-core">
          <polygon points="28,32 92,32 76,84 60,92 44,84" fill={`url(#${gLava})`} stroke="#1E1B2E" strokeWidth="2.4" strokeLinejoin="round" />
          <polygon points="18,46 36,42 32,68 16,66" fill={`url(#${gLava})`} stroke="#1E1B2E" strokeWidth="2.2" strokeLinejoin="round" />
          <polygon points="102,46 84,42 88,68 104,66" fill={`url(#${gLava})`} stroke="#1E1B2E" strokeWidth="2.2" strokeLinejoin="round" />
          <polygon points="60,40 72,54 60,72 48,54" fill="#fef08a" opacity="0.85" />
        </g>

        <polygon points="34,38 60,52 86,38 82,56 60,68 38,56" fill={`url(#${gBasalt})`} stroke="#1E1B2E" strokeWidth="3" strokeLinejoin="round" />
        <polygon points="40,62 60,74 80,62 74,80 60,88 46,80" fill={`url(#${gBasalt})`} stroke="#1E1B2E" strokeWidth="2.8" strokeLinejoin="round" />
        <path d="M44 48 L60 58 L76 48 M50 72 L60 79 L70 72" stroke="#f97316" strokeWidth="2" strokeLinecap="round" />

        <path d="M46 32 L18 14 L8 34 L14 52 L40 46 Z" fill={`url(#${gBasalt})`} stroke="#1E1B2E" strokeWidth="3.2" strokeLinejoin="round" />
        <path d="M74 32 L102 14 L112 34 L106 52 L80 46 Z" fill={`url(#${gBasalt})`} stroke="#1E1B2E" strokeWidth="3.2" strokeLinejoin="round" />
        <path d="M18 30 L34 38 M102 30 L86 38" stroke="#f97316" strokeWidth="2.2" strokeLinecap="round" />

        <path d="M10 60 L34 58 L38 84 L26 98 L8 94 L6 74 Z" fill={`url(#${gBasalt})`} stroke="#1E1B2E" strokeWidth="3.2" strokeLinejoin="round" />
        <path d="M14 68 L28 74 L22 86 M12 80 L28 84" stroke="#f97316" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M110 60 L86 58 L82 84 L94 98 L112 94 L114 74 Z" fill={`url(#${gBasalt})`} stroke="#1E1B2E" strokeWidth="3.2" strokeLinejoin="round" />
        <path d="M106 68 L92 74 L98 86 M108 80 L92 84" stroke="#f97316" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />

        <polygon points="48,20 53,12 60,16 67,12 72,20 74,34 60,42 46,34" fill={`url(#${gBasalt})`} stroke="#1E1B2E" strokeWidth="3" strokeLinejoin="round" />
        <polygon points="49,24 58,27 50,29" fill="#fef08a" stroke="#1E1B2E" strokeWidth="0.9" />
        <polygon points="71,24 62,27 70,29" fill="#fef08a" stroke="#1E1B2E" strokeWidth="0.9" />
        <polygon points="49,33 53,36 56,33 60,36.5 64,33 67,36 71,33 68,38.5 60,40.5 52,38.5" fill="#fef08a" stroke="#1E1B2E" strokeWidth="1.2" strokeLinejoin="round" />
      </svg>
    );
  }

  if (visualId === 'giant') {
    const gSkin = `${uid}-gi-skin`;
    const gClub = `${uid}-gi-club`;
    return (
      <svg {...svgProps} aria-hidden="true">
        <defs>
          <linearGradient id={gSkin} x1="60" y1="18" x2="60" y2="96" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#d4a373" />
            <stop offset="55%" stopColor="#b08968" />
            <stop offset="100%" stopColor="#7f5539" />
          </linearGradient>
          <linearGradient id={gClub} x1="88" y1="6" x2="108" y2="70" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#6b442a" />
            <stop offset="100%" stopColor="#3b2213" />
          </linearGradient>
        </defs>

        <g className="mb-giant-club">
          <path d="M90 66 L98 6 L114 10 L102 68 Z" fill={`url(#${gClub})`} stroke="#1E1B2E" strokeWidth="3" strokeLinejoin="round" />
          <path d="M97 22 L112 25 M95 36 L109 39" stroke="#64748b" strokeWidth="3.2" />
          <polygon points="100,14 91,10 99,20" fill="#cbd5e1" stroke="#1E1B2E" strokeWidth="1.5" />
          <polygon points="113,18 120,16 112,24" fill="#cbd5e1" stroke="#1E1B2E" strokeWidth="1.5" />
          <polygon points="96,30 88,28 95,36" fill="#cbd5e1" stroke="#1E1B2E" strokeWidth="1.5" />
        </g>

        <path d="M32 76 L54 76 L52 110 L28 110 Z" fill="#3f2e21" stroke="#1E1B2E" strokeWidth="3" strokeLinejoin="round" />
        <path d="M66 76 L88 76 L92 110 L68 110 Z" fill="#3f2e21" stroke="#1E1B2E" strokeWidth="3" strokeLinejoin="round" />
        <path d="M26 98 L54 98 L53 105 L26 105 Z" fill="#78716c" stroke="#1E1B2E" strokeWidth="2" />
        <path d="M66 98 L94 98 L94 105 L67 105 Z" fill="#78716c" stroke="#1E1B2E" strokeWidth="2" />
        <path d="M24 109 L52 109 L52 114 L22 114 Z" fill="#1e1b2e" stroke="#1E1B2E" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M68 109 L96 109 L98 114 L68 114 Z" fill="#1e1b2e" stroke="#1E1B2E" strokeWidth="2.2" strokeLinejoin="round" />

        <path d="M20 34 C20 26, 36 22, 60 22 C84 22, 100 26, 100 34 L94 82 L26 82 Z" fill={`url(#${gSkin})`} stroke="#1E1B2E" strokeWidth="3.2" strokeLinejoin="round" />
        <path d="M22 30 L50 56 L30 78 L20 62 Z" fill="#3f2e21" stroke="#1E1B2E" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M28 70 L92 70 L94 88 L72 86 L60 96 L48 86 L26 88 Z" fill="#291d16" stroke="#1E1B2E" strokeWidth="2.8" strokeLinejoin="round" />
        <rect x="28" y="68" width="64" height="10" rx="2.5" fill="#451a03" stroke="#1E1B2E" strokeWidth="2.4" />
        <rect x="52" y="66" width="16" height="14" rx="2.5" fill="#64748b" stroke="#1E1B2E" strokeWidth="2.2" />
        <rect x="56" y="70" width="8" height="6" rx="1" fill="#1e293b" />

        <path d="M24 24 L8 32 L10 52 L28 48 Z" fill="#78716c" stroke="#1E1B2E" strokeWidth="2.8" strokeLinejoin="round" />
        <polygon points="14,29 8,14 22,25" fill="#e7e5e4" stroke="#1E1B2E" strokeWidth="2" strokeLinejoin="round" />

        <path d="M18 46 L6 66 L12 86 L28 84 L28 54 Z" fill={`url(#${gSkin})`} stroke="#1E1B2E" strokeWidth="3" strokeLinejoin="round" />
        <rect x="8" y="72" width="20" height="14" rx="5" fill="#7f5539" stroke="#1E1B2E" strokeWidth="2.2" />
        <path d="M98 34 L108 58 L98 76 L84 68 L84 44 Z" fill={`url(#${gSkin})`} stroke="#1E1B2E" strokeWidth="3" strokeLinejoin="round" />
        <circle cx="92" cy="64" r="9.5" fill="#b08968" stroke="#1E1B2E" strokeWidth="2.6" />

        <path d="M44 26 C44 14, 51 10, 60 10 C69 10, 76 14, 76 26 L75 38 L60 44 L45 38 Z" fill={`url(#${gSkin})`} stroke="#1E1B2E" strokeWidth="3" strokeLinejoin="round" />
        <path d="M42 22 C42 10, 50 7, 60 7 C70 7, 78 10, 78 22 L73 19 C69 14, 51 14, 47 19 Z" fill="#291d16" stroke="#1E1B2E" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M42 30 L50 48 L60 52 L70 48 L78 30 L68 35 L60 32 L52 35 Z" fill="#291d16" stroke="#1E1B2E" strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M53 38 L56 46 M67 38 L64 46" stroke="#453328" strokeWidth="1.8" strokeLinecap="round" />
        <polygon points="47,22 56,25 48,27" fill="#fef08a" stroke="#1E1B2E" strokeWidth="1" />
        <polygon points="73,22 64,25 72,27" fill="#fef08a" stroke="#1E1B2E" strokeWidth="1" />
        <circle cx="51.5" cy="24.8" r="1.4" fill="#1E1B2E" />
        <circle cx="68.5" cy="24.8" r="1.4" fill="#1E1B2E" />
        <path d="M45 19.5 L57 24 M75 19.5 L63 24" stroke="#1E1B2E" strokeWidth="2.8" strokeLinecap="round" />
        <polygon points="57,26 63,26 61,32 59,32" fill="#9c6644" stroke="#1E1B2E" strokeWidth="1.3" />
        <path d="M54 36 L66 36" stroke="#f8fafc" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }

  if (visualId === 'crystal_hydra') {
    const gBody = `${uid}-ch-body`;
    return (
      <svg {...svgProps} aria-hidden="true">
        <defs>
          <linearGradient id={gBody} x1="60" y1="62" x2="60" y2="112" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="50%" stopColor="#334155" />
            <stop offset="100%" stopColor="#1e293b" />
          </linearGradient>
        </defs>

        <path d="M84 90 Q112 96 112 108 Q104 114 88 106 Z" fill="#334155" stroke="#1E1B2E" strokeWidth="2.6" strokeLinejoin="round" />
        <polygon points="108,104 118,98 114,112" fill="#67e8f9" stroke="#1E1B2E" strokeWidth="1.8" />

        <path d="M28 84 C28 66, 44 62, 60 62 C76 62, 92 66, 92 84 L88 106 L32 106 Z" fill={`url(#${gBody})`} stroke="#1E1B2E" strokeWidth="3.2" strokeLinejoin="round" />
        <path d="M44 76 L60 72 L76 76 L72 104 L48 104 Z" fill="#bae6fd" stroke="#1E1B2E" strokeWidth="2" />
        <path d="M46 86 Q60 92 74 86 M47 95 Q60 100 73 95" stroke="#0284c7" strokeWidth="2" />
        <path d="M26 94 L18 110 L42 110 L42 96 Z" fill="#334155" stroke="#1E1B2E" strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M94 94 L102 110 L78 110 L78 96 Z" fill="#334155" stroke="#1E1B2E" strokeWidth="2.6" strokeLinejoin="round" />
        <polygon points="18,110 13,115 24,113" fill="#e0f2fe" stroke="#1E1B2E" strokeWidth="1.4" />
        <polygon points="102,110 107,115 96,113" fill="#e0f2fe" stroke="#1E1B2E" strokeWidth="1.4" />

        <g className="mb-hydra-head-l">
          <path d="M44 74 C30 68, 18 54, 24 38 L36 42 C32 52, 42 60, 52 68 Z" fill="#334155" stroke="#1E1B2E" strokeWidth="2.8" strokeLinejoin="round" />
          <polygon points="30,36 46,16 38,40" fill="#a855f7" stroke="#1E1B2E" strokeWidth="2" strokeLinejoin="round" />
          <polygon points="24,38 28,16 34,36" fill="#38e4ff" stroke="#1E1B2E" strokeWidth="2" strokeLinejoin="round" />
          <polygon points="6,44 26,30 38,38 30,52 10,54" fill="#475569" stroke="#1E1B2E" strokeWidth="2.6" strokeLinejoin="round" />
          <polygon points="16,40 26,40 19,44" fill="#67e8f9" />
          <path d="M8 48 L26 46 L22 54 L10 53 Z" fill="#0f172a" />
          <polygon points="12,48 15,52 18,47" fill="#ffffff" />
          <polygon points="21,47 23,51 25,46" fill="#ffffff" />
        </g>

        <g className="mb-hydra-head-r">
          <path d="M76 74 C90 68, 102 54, 96 38 L84 42 C88 52, 78 60, 68 68 Z" fill="#334155" stroke="#1E1B2E" strokeWidth="2.8" strokeLinejoin="round" />
          <polygon points="90,36 74,16 82,40" fill="#a855f7" stroke="#1E1B2E" strokeWidth="2" strokeLinejoin="round" />
          <polygon points="96,38 92,16 86,36" fill="#38e4ff" stroke="#1E1B2E" strokeWidth="2" strokeLinejoin="round" />
          <polygon points="114,44 94,30 82,38 90,52 110,54" fill="#475569" stroke="#1E1B2E" strokeWidth="2.6" strokeLinejoin="round" />
          <polygon points="104,40 94,40 101,44" fill="#67e8f9" />
          <path d="M112 48 L94 46 L98 54 L110 53 Z" fill="#0f172a" />
          <polygon points="108,48 105,52 102,47" fill="#ffffff" />
          <polygon points="99,47 97,51 95,46" fill="#ffffff" />
        </g>

        <g className="mb-hydra-head-c">
          <path d="M51 70 C48 56, 52 44, 53 32 L67 32 C68 44, 72 56, 69 70 Z" fill="#334155" stroke="#1E1B2E" strokeWidth="2.8" strokeLinejoin="round" />
          <polygon points="60,2 67,20 53,20" fill="#38e4ff" stroke="#1E1B2E" strokeWidth="2.2" strokeLinejoin="round" />
          <polygon points="50,22 40,8 56,22" fill="#e879f9" stroke="#1E1B2E" strokeWidth="2" strokeLinejoin="round" />
          <polygon points="70,22 80,8 64,22" fill="#e879f9" stroke="#1E1B2E" strokeWidth="2" strokeLinejoin="round" />
          <polygon points="42,26 60,15 78,26 74,46 60,52 46,46" fill="#475569" stroke="#1E1B2E" strokeWidth="2.8" strokeLinejoin="round" />
          <polygon points="46,28 56,33 48,36" fill="#fdf4ff" stroke="#1E1B2E" strokeWidth="1" />
          <polygon points="74,28 64,33 72,36" fill="#fdf4ff" stroke="#1E1B2E" strokeWidth="1" />
          <circle cx="51" cy="32" r="1.6" fill="#ec4899" />
          <circle cx="69" cy="32" r="1.6" fill="#ec4899" />
          <path d="M44 26 L57 32 M76 26 L63 32" stroke="#1E1B2E" strokeWidth="2.4" strokeLinecap="round" />
          <polygon points="49,38 60,40 71,38 68,49 60,52 52,49" fill="#0f172a" stroke="#1E1B2E" strokeWidth="1.8" strokeLinejoin="round" />
          <polygon points="52,39 55,45 58,40" fill="#ffffff" />
          <polygon points="68,39 65,45 62,40" fill="#ffffff" />
          <polygon points="57,49 60,44 63,49" fill="#e0f2fe" />
        </g>
      </svg>
    );
  }

  // titan (eclipse_titan)
  const gArmor = `${uid}-et-armor`;
  const gCorona = `${uid}-et-corona`;
  return (
    <svg {...svgProps} aria-hidden="true">
      <defs>
        <linearGradient id={gArmor} x1="60" y1="26" x2="60" y2="112" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#312c46" />
          <stop offset="50%" stopColor="#1a1728" />
          <stop offset="100%" stopColor="#0b0814" />
        </linearGradient>
        <linearGradient id={gCorona} x1="38" y1="4" x2="82" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="48%" stopColor="#f97316" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
      </defs>

      <polygon points="10,20 14,26 10,32 6,26" fill="#fbbf24" stroke="#1E1B2E" strokeWidth="1.4" />
      <polygon points="110,20 114,26 110,32 106,26" fill="#fbbf24" stroke="#1E1B2E" strokeWidth="1.4" />

      <polygon points="36,78 54,78 52,110 32,110" fill={`url(#${gArmor})`} stroke="#1E1B2E" strokeWidth="3" strokeLinejoin="round" />
      <polygon points="66,78 84,78 88,110 68,110" fill={`url(#${gArmor})`} stroke="#1E1B2E" strokeWidth="3" strokeLinejoin="round" />
      <path d="M36 90 L52 90 M68 90 L84 90" stroke="#f59e0b" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M28 109 L52 109 L52 114 L26 114 Z" fill="#181526" stroke="#1E1B2E" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M68 109 L92 109 L94 114 L68 114 Z" fill="#181526" stroke="#1E1B2E" strokeWidth="2.2" strokeLinejoin="round" />

      <polygon points="48,76 72,76 68,100 60,106 52,100" fill="#1a1728" stroke="#d97706" strokeWidth="2.2" strokeLinejoin="round" />

      <polygon points="28,38 92,38 82,78 60,84 38,78" fill={`url(#${gArmor})`} stroke="#1E1B2E" strokeWidth="3.2" strokeLinejoin="round" />
      <path d="M32 42 L88 42 M40 74 L60 80 L80 74" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" />

      <g className="mb-eclipse-core">
        <circle cx="60" cy="58" r="12" fill={`url(#${gCorona})`} stroke="#1E1B2E" strokeWidth="2" />
        <circle cx="60" cy="58" r="8.2" fill="#090612" />
        <path d="M53 58 Q60 53 67 58 Q60 63 53 58 Z" fill="#fde047" />
      </g>

      <path d="M32 34 C18 28, 8 38, 8 54 L28 56 Z" fill="#2c2640" stroke="#1E1B2E" strokeWidth="3" strokeLinejoin="round" />
      <path d="M12 48 C14 38, 22 34, 30 38" stroke="#fbbf24" strokeWidth="2.4" strokeLinecap="round" fill="none" />
      <path d="M88 34 C102 28, 112 38, 112 54 L92 56 Z" fill="#2c2640" stroke="#1E1B2E" strokeWidth="3" strokeLinejoin="round" />
      <path d="M108 48 C106 38, 98 34, 90 38" stroke="#fbbf24" strokeWidth="2.4" strokeLinecap="round" fill="none" />

      <path d="M10 56 L26 56 L28 84 L8 84 Z" fill={`url(#${gArmor})`} stroke="#1E1B2E" strokeWidth="2.8" strokeLinejoin="round" />
      <polygon points="18,64 23,71 18,78 13,71" fill="#090612" stroke="#fbbf24" strokeWidth="1.5" />
      <path d="M110 56 L94 56 L92 84 L112 84 Z" fill={`url(#${gArmor})`} stroke="#1E1B2E" strokeWidth="2.8" strokeLinejoin="round" />
      <polygon points="102,64 107,71 102,78 97,71" fill="#090612" stroke="#fbbf24" strokeWidth="1.5" />

      <g className="mb-eclipse-halo">
        <circle cx="60" cy="24" r="18.5" fill={`url(#${gCorona})`} stroke="#1E1B2E" strokeWidth="2.6" />
        <polygon points="60,2 64,8 56,8" fill="#fef08a" stroke="#1E1B2E" strokeWidth="1.4" />
        <polygon points="36,24 43,20 43,28" fill="#fb923c" stroke="#1E1B2E" strokeWidth="1.4" />
        <polygon points="84,24 77,20 77,28" fill="#fb923c" stroke="#1E1B2E" strokeWidth="1.4" />
        <circle cx="60" cy="24" r="13.5" fill="#090612" stroke="#1E1B2E" strokeWidth="1.6" />
        <path d="M49 24 Q60 17 71 24 Q60 31 49 24 Z" fill="#f97316" />
        <path d="M52 24 Q60 20 68 24 Q60 28 52 24 Z" fill="#fef08a" />
        <rect x="58.6" y="19.5" width="2.8" height="9" rx="1.4" fill="#090612" />
      </g>
    </svg>
  );
});

interface MonsterSpriteProps {
  monster: TileMonsterInstance;
  heroPower: number;
  isHovered?: boolean;
  hasMana?: boolean;
  isCrushingTarget?: boolean;
  isStunTarget?: boolean;
  isOffscreen?: boolean;
  lowPerfMode?: boolean;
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
function MonsterSpriteInner({
  monster,
  heroPower,
  isHovered = false,
  hasMana = false,
  isCrushingTarget = false,
  isStunTarget = false,
  isOffscreen = false,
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
        className={isOffscreen ? undefined : shadowClass}
      />

      {/* Inner CSS-animated Sprite Layer (paused ONLY when clearly offscreen on mobile) */}
      <g className={isOffscreen ? `${animClass} is-offscreen-paused` : animClass}>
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

export const MonsterSprite = memo(MonsterSpriteInner, (prev, next) => {
  return (
    prev.heroPower === next.heroPower &&
    prev.isHovered === next.isHovered &&
    prev.hasMana === next.hasMana &&
    prev.isCrushingTarget === next.isCrushingTarget &&
    prev.isStunTarget === next.isStunTarget &&
    prev.isOffscreen === next.isOffscreen &&
    prev.lowPerfMode === next.lowPerfMode &&
    areMonstersEqualForRender(prev.monster, next.monster)
  );
});
