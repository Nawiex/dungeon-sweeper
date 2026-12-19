/**
 * HUD-Safe Static Background Scenery (Biome-Ready Architecture):
 * - Keeps ALL 4 HUD corners 100% clear (no crystals behind Patita de Gato or Hero HUD).
 * - Places low-saturation, low-opacity (~16%) decorative stone & crystal silhouettes strictly
 *   in the mid-left and mid-right lateral strips (`pointer-events: none`).
 * - Hidden automatically on compact / mobile landscape screens via CSS (flat biome gradient only).
 */
function LateralCavernSilhouette({ side }: { side: 'left' | 'right' }) {
  return (
    <svg
      className={`bg-lateral-scenery is-${side}`}
      viewBox="0 0 180 320"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Muted stone pillar / arch rib */}
      <path
        d={
          side === 'left'
            ? 'M0 24 L54 44 L48 164 L78 214 L62 296 L0 310 Z'
            : 'M180 24 L126 44 L132 164 L102 214 L118 296 L180 310 Z'
        }
        fill="#241c4d"
      />
      {/* Muted geometric crystal facets */}
      <polygon
        points={side === 'left' ? '36,92 64,122 52,204 20,204 16,128' : '144,92 116,122 128,204 160,204 164,128'}
        fill="#3a2f78"
      />
      <polygon
        points={side === 'left' ? '36,92 64,122 52,204 38,204' : '144,92 116,122 128,204 142,204'}
        fill="#4f4299"
      />
      <polygon
        points={side === 'left' ? '68,148 92,172 82,226 54,226' : '112,148 88,172 98,226 126,226'}
        fill="#2e4a7d"
      />
    </svg>
  );
}

export function BackgroundScene() {
  return (
    <div className="bg-scene" aria-hidden="true">
      <LateralCavernSilhouette side="left" />
      <LateralCavernSilhouette side="right" />
    </div>
  );
}
