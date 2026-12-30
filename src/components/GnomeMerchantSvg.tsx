/**
 * Lightweight Kurzgesagt-style Gnome Merchant SVG portrait with GPU-only hand-rubbing animation
 * (pure geometric vector fills, crisp #13122b outlines, zero SVG blur filters or heavy shadows).
 */
export function GnomeMerchantSvg({ size = 54 }: { size?: number }) {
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
        {/* Flat circular medallion backdrop */}
        <circle cx="56" cy="58" r="48" fill="#1b2448" stroke="#facc15" strokeWidth="3.5" />
        <circle cx="56" cy="58" r="41" fill="#121836" />

        {/* Leather apron torso & gold coin belt */}
        <path
          d="M26 96 C28 74 42 66 56 66 C70 66 84 74 86 96 Z"
          fill="#0f766e"
          stroke="#13122b"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <rect
          x="38"
          y="72"
          width="36"
          height="26"
          rx="6"
          fill="#92400e"
          stroke="#13122b"
          strokeWidth="2.8"
        />
        <rect x="40" y="76" width="32" height="5" fill="#451a03" />
        <rect x="51" y="75" width="10" height="7" rx="1.8" fill="#facc15" stroke="#13122b" strokeWidth="1.6" />

        {/* Side coin pouch */}
        <circle cx="78" cy="86" r="6.5" fill="#d97706" stroke="#13122b" strokeWidth="2.2" />
        <circle cx="78" cy="86" r="2.6" fill="#fde047" />

        {/* Rosy gnome ears */}
        <circle cx="30" cy="49" r="7.5" fill="#f5b895" stroke="#13122b" strokeWidth="2.6" />
        <circle cx="82" cy="49" r="7.5" fill="#f5b895" stroke="#13122b" strokeWidth="2.6" />

        {/* Round face */}
        <ellipse cx="56" cy="49" rx="23" ry="18" fill="#fbd0b0" stroke="#13122b" strokeWidth="2.8" />

        {/* Fluffy geometric beard (covering lower chin) */}
        <path
          d="M32 52 C30 68 41 80 56 82 C71 80 82 68 80 52 C74 56 67 54 62 58 C58 55 54 55 50 58 C45 54 38 56 32 52 Z"
          fill="#e2e8f0"
          stroke="#13122b"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <path
          d="M42 63 C46 72 51 76 56 77 C61 76 66 72 70 63"
          stroke="#cbd5e1"
          strokeWidth="3"
          strokeLinecap="round"
        />

        {/* Mischievous mustache */}
        <path
          d="M40 55 C45 51 52 53 56 57 C60 53 67 51 72 55 C67 60 61 59 56 57 C51 59 45 60 40 55 Z"
          fill="#f8fafc"
          stroke="#13122b"
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* Eyes & playful arched brows */}
        <path d="M41 42 Q45 38 50 42" stroke="#13122b" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M62 42 Q67 38 71 42" stroke="#13122b" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="46" cy="46" r="2.7" fill="#13122b" />
        <circle cx="66" cy="46" r="2.7" fill="#13122b" />
        <circle cx="47" cy="45" r="0.9" fill="#ffffff" />
        <circle cx="67" cy="45" r="0.9" fill="#ffffff" />

        {/* Big rosy nose */}
        <ellipse cx="56" cy="52" rx="7.2" ry="5.5" fill="#fb7185" stroke="#13122b" strokeWidth="2.4" />
        <circle cx="53.5" cy="50.5" r="1.5" fill="#ffe4e6" />

        {/* Pointy emerald merchant hat with golden band & coin clasp */}
        <path
          d="M27 38 L52 7 L68 15 L85 38 Z"
          fill="#10b981"
          stroke="#13122b"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path d="M52 7 L68 15 L77 36 L56 36 Z" fill="#059669" />
        <path
          d="M24 38 C24 33 88 33 88 38 C88 43 24 43 24 38 Z"
          fill="#047857"
          stroke="#13122b"
          strokeWidth="2.8"
        />
        <rect
          x="33"
          y="30"
          width="46"
          height="6.5"
          rx="3"
          fill="#facc15"
          stroke="#13122b"
          strokeWidth="2"
        />
        <circle cx="56" cy="33.2" r="4.8" fill="#fde047" stroke="#13122b" strokeWidth="1.9" />
        <circle cx="56" cy="33.2" r="1.8" fill="#b45309" />

        {/* Animated rubbing hands (GPU-only transform keyframes) */}
        <g className="gnome-hand-left">
          <path
            d="M36 86 Q44 82 51 86"
            stroke="#0f766e"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <circle cx="51" cy="86" r="6" fill="#fbd0b0" stroke="#13122b" strokeWidth="2.4" />
        </g>
        <g className="gnome-hand-right">
          <path
            d="M76 86 Q68 82 61 86"
            stroke="#0f766e"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <circle cx="61" cy="86" r="6" fill="#f5b895" stroke="#13122b" strokeWidth="2.4" />
        </g>
      </svg>
    </div>
  );
}
