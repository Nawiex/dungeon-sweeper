import { useId } from 'react';

/**
 * Lightweight Kurzgesagt-style Gnome Merchant SVG portrait harmonized with the 4 Hero portraits:
 * uniform #1E1B2E outlines, expressive eyes with sclera/iris, layered hat/beard/apron gradients,
 * GPU-only hand-rubbing animation, and zero SVG blur filters or heavy shadows.
 */
export function GnomeMerchantSvg({ size = 54 }: { size?: number }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const gBg = `${uid}-gm-bg`;
  const gHat = `${uid}-gm-hat`;
  const gBeard = `${uid}-gm-beard`;
  const gApron = `${uid}-gm-apron`;

  return (
    <div className="gnome-merchant-wrap" style={{ width: size, height: size }}>
      <svg
        viewBox="0 0 112 112"
        width={size}
        height={size}
        fill="none"
        className="gnome-merchant-svg"
        role="img"
        aria-label="Gnome Merchant"
      >
        <defs>
          <radialGradient id={gBg} cx="50%" cy="42%" r="54%">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#121836" stopOpacity="1" />
          </radialGradient>
          <linearGradient id={gHat} x1="28" y1="8" x2="80" y2="42" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#34d399" />
            <stop offset="52%" stopColor="#10b981" />
            <stop offset="100%" stopColor="#047857" />
          </linearGradient>
          <linearGradient id={gBeard} x1="56" y1="50" x2="56" y2="85" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#f8fafc" />
            <stop offset="65%" stopColor="#e2e8f0" />
            <stop offset="100%" stopColor="#94a3b8" />
          </linearGradient>
          <linearGradient id={gApron} x1="56" y1="70" x2="56" y2="98" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#b45309" />
            <stop offset="100%" stopColor="#78350f" />
          </linearGradient>
        </defs>

        {/* Circular medallion backdrop matching Hero portrait frame */}
        <circle cx="56" cy="58" r="48" fill="#1b2448" stroke="#facc15" strokeWidth="3.5" />
        <circle cx="56" cy="58" r="42" fill={`url(#${gBg})`} stroke="#1E1B2E" strokeWidth="2.4" />

        {/* Emerald tunic shoulders & shaded leather apron */}
        <path
          d="M25 96 C27 72 42 65 56 65 C70 65 85 72 87 96 Z"
          fill="#0f766e"
          stroke="#1E1B2E"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        <rect
          x="37"
          y="71"
          width="38"
          height="27"
          rx="6"
          fill={`url(#${gApron})`}
          stroke="#1E1B2E"
          strokeWidth="3"
        />
        {/* Leather shoulder straps */}
        <rect x="40" y="66" width="6" height="12" rx="2" fill="#92400e" stroke="#1E1B2E" strokeWidth="1.8" />
        <rect x="66" y="66" width="6" height="12" rx="2" fill="#92400e" stroke="#1E1B2E" strokeWidth="1.8" />
        {/* Belt & golden buckle */}
        <rect x="38.5" y="76" width="35" height="6" fill="#451a03" stroke="#1E1B2E" strokeWidth="1.8" />
        <rect x="50" y="74.5" width="12" height="9" rx="2" fill="#facc15" stroke="#1E1B2E" strokeWidth="2" />
        <rect x="53.5" y="77.2" width="5" height="3.6" rx="0.8" fill="#b45309" />

        {/* Side coin pouch with gold glint */}
        <circle cx="79" cy="86" r="7" fill="#d97706" stroke="#1E1B2E" strokeWidth="2.4" />
        <circle cx="79" cy="86" r="3" fill="#fde047" stroke="#92400e" strokeWidth="1" />

        {/* Rosy pointed gnome ears */}
        <path
          d="M34 45 L21 43 L28 56 L36 55 Z"
          fill="#f3c6a5"
          stroke="#1E1B2E"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <path
          d="M78 45 L91 43 L84 56 L76 55 Z"
          fill="#f3c6a5"
          stroke="#1E1B2E"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />

        {/* Warm round face matching Hero skin palette */}
        <ellipse cx="56" cy="49" rx="23" ry="18.5" fill="#f5d0b5" stroke="#1E1B2E" strokeWidth="3" />
        {/* Warm cheek blushes */}
        <ellipse cx="40" cy="53" rx="4.2" ry="2.4" fill="#fb7185" opacity="0.38" />
        <ellipse cx="72" cy="53" rx="4.2" ry="2.4" fill="#fb7185" opacity="0.38" />

        {/* Layered Fluffy Geometric Beard */}
        <path
          d="M31 52 C29 70 40 82 56 84 C72 82 83 70 81 52 C74 56 67 54 62 58 C58 55 54 55 50 58 C45 54 38 56 31 52 Z"
          fill={`url(#${gBeard})`}
          stroke="#1E1B2E"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path
          d="M40 62 C44 73 50 77 56 78 C62 77 68 73 72 62"
          stroke="#cbd5e1"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M48 64 L51 74 M64 64 L61 74"
          stroke="#94a3b8"
          strokeWidth="1.8"
          strokeLinecap="round"
        />

        {/* Bold curled mustache */}
        <path
          d="M38 55.5 C43.5 50.5 51.5 53 56 57.5 C60.5 53 68.5 50.5 74 55.5 C69 61.5 61.5 60.5 56 58 C50.5 60.5 43 61.5 38 55.5 Z"
          fill="#ffffff"
          stroke="#1E1B2E"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />

        {/* Expressive eyes with white sclera, emerald-amber iris & sly brows (matching Hero portraits) */}
        <path d="M39.5 41.2 Q45 37 51.2 40.8" stroke="#475569" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M60.8 40.8 Q67 37 72.5 41.2" stroke="#475569" strokeWidth="3.2" strokeLinecap="round" />
        <circle cx="46" cy="46.2" r="4.6" fill="#ffffff" stroke="#1E1B2E" strokeWidth="2" />
        <circle cx="66" cy="46.2" r="4.6" fill="#ffffff" stroke="#1E1B2E" strokeWidth="2" />
        <circle cx="46.8" cy="46.4" r="2.6" fill="#0f766e" />
        <circle cx="66.8" cy="46.4" r="2.6" fill="#0f766e" />
        <circle cx="46.8" cy="46.4" r="1.2" fill="#1E1B2E" />
        <circle cx="66.8" cy="46.4" r="1.2" fill="#1E1B2E" />
        <circle cx="47.8" cy="44.8" r="1.1" fill="#ffffff" />
        <circle cx="67.8" cy="44.8" r="1.1" fill="#ffffff" />

        {/* Big rosy merchant nose */}
        <ellipse cx="56" cy="52.4" rx="7.6" ry="5.6" fill="#fb7185" stroke="#1E1B2E" strokeWidth="2.6" />
        <ellipse cx="53.5" cy="50.5" rx="2.1" ry="1.3" fill="#ffe4e6" opacity="0.9" />

        {/* Sculpted Emerald Merchant Hat with Golden Band & Coin Clasp */}
        <path
          d="M25 38 L50 6 L72 13 L87 38 Z"
          fill={`url(#${gHat})`}
          stroke="#1E1B2E"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        <path d="M50 6 L72 13 L79 36 L58 36 Z" fill="#059669" opacity="0.65" />
        <path d="M36 33 L49 12" stroke="#6ee7b7" strokeWidth="2.4" strokeLinecap="round" opacity="0.6" />
        <path
          d="M22 38 C22 32.5 90 32.5 90 38 C90 43.5 22 43.5 22 38 Z"
          fill="#065f46"
          stroke="#1E1B2E"
          strokeWidth="3"
        />
        <rect
          x="32"
          y="29.5"
          width="48"
          height="7"
          rx="3"
          fill="#facc15"
          stroke="#1E1B2E"
          strokeWidth="2.4"
        />
        <circle cx="56" cy="33" r="5.2" fill="#fde047" stroke="#1E1B2E" strokeWidth="2.2" />
        <circle cx="56" cy="33" r="2" fill="#b45309" />

        {/* Animated rubbing hands (GPU-only transform keyframes preserved) */}
        <g className="gnome-hand-left">
          <path
            d="M35 86 Q43.5 81.5 51 86"
            stroke="#0f766e"
            strokeWidth="7.5"
            strokeLinecap="round"
          />
          <circle cx="51" cy="86" r="6.2" fill="#f5d0b5" stroke="#1E1B2E" strokeWidth="2.6" />
        </g>
        <g className="gnome-hand-right">
          <path
            d="M77 86 Q68.5 81.5 61 86"
            stroke="#0f766e"
            strokeWidth="7.5"
            strokeLinecap="round"
          />
          <circle cx="61" cy="86" r="6.2" fill="#e8b896" stroke="#1E1B2E" strokeWidth="2.6" />
        </g>
      </svg>
    </div>
  );
}
