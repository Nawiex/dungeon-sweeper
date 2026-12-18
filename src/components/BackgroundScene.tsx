/**
 * Static low-cost vector backdrop (zero infinite animations, zero blur, zero GPU particle overhead).
 */
function CrystalCluster({ className }: { className: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 220 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <polygon points="88,20 124,62 110,192 64,192 52,78" fill="#472a94" />
      <polygon points="88,20 124,62 110,192 88,192" fill="#633bc4" />
      <polygon points="36,78 68,108 62,196 18,196 14,118" fill="#0d6999" />
      <polygon points="36,78 68,108 62,196 36,196" fill="#22a5d6" />
      <polygon points="154,66 184,102 174,196 122,196 118,108" fill="#7c1e91" />
      <polygon points="154,66 184,102 174,196 150,196" fill="#b44ed0" />
      <path d="M0 198 L24 168 L74 176 L112 162 L166 174 L214 198 Z" fill="#12102f" />
    </svg>
  );
}

export function BackgroundScene() {
  return (
    <div className="bg-scene" aria-hidden="true">
      <CrystalCluster className="bg-crystals-left" />
      <CrystalCluster className="bg-crystals-right" />
      <CrystalCluster className="bg-crystals-top" />
    </div>
  );
}
