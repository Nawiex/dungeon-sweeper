import type { BiomeId } from '../engine';

/**
 * v0.14.16: HUD-Safe Biome Background Scenery (Kurzgesagt flat vector silhouettes):
 * - Keeps ALL 4 HUD corners 100% clear (mid-left and mid-right lateral strips only).
 * - Low-saturation, low-opacity (~18%–22%) decorative silhouettes with zero blur/filters.
 * - Hidden automatically on mobile / compact / touch viewports via CSS (flat biome gradient only).
 * - Subtle GPU-only ambient particles (fireflies, spores, snow, embers) run strictly on Desktop.
 */
function BiomeLateralSvg({ biomeId, side }: { biomeId: BiomeId; side: 'left' | 'right' }) {
  const isRight = side === 'right';
  const flipStyle = isRight ? { transform: 'translateY(-50%) scaleX(-1)' } : undefined;

  return (
    <svg
      className={`bg-lateral-scenery is-${side} is-biome-${biomeId.toLowerCase()}`}
      style={flipStyle}
      viewBox="0 0 180 340"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {biomeId === 'CATACOMBS' && (
        <g>
          {/* Gothic stone pillar & pointed arch rib */}
          <path d="M0 10 L62 18 L54 118 L76 168 L58 330 L0 330 Z" fill="#25204d" />
          <path d="M0 64 Q76 74 96 154 L80 158 Q62 94 0 84 Z" fill="#3a3173" />
          <rect x="18" y="34" width="22" height="278" rx="4" fill="#312961" />
          <polygon points="48,148 76,178 66,246 34,246 28,184" fill="#463b8a" />
          {/* Hanging geometric chains */}
          <g stroke="#64748b" strokeWidth="3.5" fill="none">
            <rect x="92" y="18" width="9" height="15" rx="4.5" />
            <rect x="92" y="31" width="9" height="15" rx="4.5" />
            <rect x="92" y="44" width="9" height="15" rx="4.5" />
            <rect x="122" y="42" width="8" height="13" rx="4" />
            <rect x="122" y="54" width="8" height="13" rx="4" />
          </g>
        </g>
      )}

      {biomeId === 'ENCHANTED_FOREST' && (
        <g>
          {/* Layered ancient geometric pine / forest silhouettes */}
          <polygon points="0,330 0,68 48,158 24,158 64,232 34,232 76,330" fill="#184734" />
          <polygon points="28,330 78,128 112,216 90,216 124,296 96,296 108,330" fill="#225e44" />
          <rect x="64" y="294" width="14" height="36" fill="#123023" />
          <polygon points="0,330 0,204 42,272 20,272 52,330" fill="#2e7856" />
          {/* 5 golden fireflies with slow vertical GPU drift */}
          <circle cx="88" cy="112" r="3.4" fill="#fde047" className="biome-particle-float p-d1" />
          <circle cx="132" cy="156" r="2.8" fill="#fef08a" className="biome-particle-float p-d2" />
          <circle cx="62" cy="198" r="2.6" fill="#facc15" className="biome-particle-float p-d3" />
          <circle cx="144" cy="242" r="3.2" fill="#fde047" className="biome-particle-float p-d4" />
          <circle cx="106" cy="276" r="2.5" fill="#fef08a" className="biome-particle-float p-d5" />
        </g>
      )}

      {biomeId === 'SPORE_SWAMP' && (
        <g>
          {/* Curved reeds */}
          <path d="M12 330 Q34 236 62 190 M28 330 Q58 258 88 228 M56 330 Q74 274 106 254" stroke="#365314" strokeWidth="5" strokeLinecap="round" fill="none" />
          {/* Giant geometric swamp mushrooms */}
          <rect x="24" y="176" width="18" height="154" rx="6" fill="#4c3568" />
          <path d="M-4 184 C-2 126, 78 122, 82 184 Z" fill="#6b3fa0" />
          <circle cx="24" cy="156" r="8" fill="#c084fc" />
          <circle cx="52" cy="166" r="6" fill="#a3e635" />
          <rect x="86" y="238" width="13" height="92" rx="4" fill="#3a5230" />
          <path d="M62 246 C64 206, 122 204, 124 246 Z" fill="#4d7c0f" />
          <circle cx="88" cy="226" r="5" fill="#d9f99d" />
          {/* 5 ascending violet/lime spores */}
          <circle cx="54" cy="118" r="3.6" fill="#c084fc" className="biome-particle-up p-d1" />
          <circle cx="118" cy="148" r="3" fill="#a3e635" className="biome-particle-up p-d2" />
          <circle cx="94" cy="196" r="2.8" fill="#d8b4fe" className="biome-particle-up p-d3" />
          <circle cx="142" cy="228" r="3.4" fill="#a3e635" className="biome-particle-up p-d4" />
          <circle cx="72" cy="264" r="2.6" fill="#c084fc" className="biome-particle-up p-d5" />
        </g>
      )}

      {biomeId === 'FROZEN_PEAK' && (
        <g>
          {/* Faceted alpine mountain peaks */}
          <polygon points="0,330 0,88 74,218 112,330" fill="#1d4463" />
          <polygon points="0,88 42,162 22,226 0,210" fill="#2c6087" />
          <polygon points="28,330 92,166 154,330" fill="#16354f" />
          {/* Sharp cyan crystal spires */}
          <polygon points="44,126 70,156 54,238 24,238 20,164" fill="#0ea5e9" />
          <polygon points="44,126 70,156 54,238 42,238" fill="#67e8f9" />
          <polygon points="88,186 112,214 102,272 74,272" fill="#38bdf8" />
          {/* 5 slowly falling snow diamonds */}
          <polygon points="104,76 108,82 104,88 100,82" fill="#e0f2fe" className="biome-particle-down p-d1" />
          <polygon points="138,118 142,124 138,130 134,124" fill="#bae6fd" className="biome-particle-down p-d2" />
          <polygon points="78,154 81,159 78,164 75,159" fill="#ffffff" className="biome-particle-down p-d3" />
          <polygon points="124,206 128,212 124,218 120,212" fill="#e0f2fe" className="biome-particle-down p-d4" />
          <polygon points="150,248 153,253 150,258 147,253" fill="#bae6fd" className="biome-particle-down p-d5" />
        </g>
      )}

      {biomeId === 'VOLCANIC_ABYSS' && (
        <g>
          {/* Angular obsidian cliffs */}
          <path d="M0 16 L66 56 L48 126 L88 192 L62 266 L96 330 L0 330 Z" fill="#24161e" />
          <path d="M0 98 L54 128 L38 228 L72 330 L0 330 Z" fill="#381d24" />
          {/* Fine crimson magma veins carved into rock */}
          <path d="M18 46 L44 96 L30 144 L60 198 L44 268" stroke="#dc2626" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M44 96 L62 110 M30 144 L14 176 M60 198 L76 218" stroke="#f97316" strokeWidth="2" strokeLinecap="round" fill="none" />
          {/* 5 rising diamond embers */}
          <polygon points="94,104 98,111 94,118 90,111" fill="#facc15" className="biome-particle-up p-fast p-d1" />
          <polygon points="132,148 136,154 132,160 128,154" fill="#f97316" className="biome-particle-up p-fast p-d2" />
          <polygon points="108,202 111,207 108,212 105,207" fill="#fbbf24" className="biome-particle-up p-fast p-d3" />
          <polygon points="146,244 150,250 146,256 142,250" fill="#ef4444" className="biome-particle-up p-fast p-d4" />
          <polygon points="88,284 92,290 88,296 84,290" fill="#f97316" className="biome-particle-up p-fast p-d5" />
        </g>
      )}
    </svg>
  );
}

/** Mounted inside `.stage-frame` behind `.stage-svg` so active biome scenery frames both SP and MP boards. */
export function BiomeSceneryLayer({ biomeId }: { biomeId: BiomeId }) {
  return (
    <div className="biome-scenery-layer" data-biome={biomeId} aria-hidden="true">
      <BiomeLateralSvg biomeId={biomeId} side="left" />
      <BiomeLateralSvg biomeId={biomeId} side="right" />
    </div>
  );
}

export function BackgroundScene({ biomeId = 'CATACOMBS' }: { biomeId?: BiomeId }) {
  return (
    <div className="bg-scene" aria-hidden="true">
      <BiomeLateralSvg biomeId={biomeId} side="left" />
      <BiomeLateralSvg biomeId={biomeId} side="right" />
    </div>
  );
}
