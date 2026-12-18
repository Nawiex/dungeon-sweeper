import { motion } from 'framer-motion';

/**
 * Mobile-only Portrait Orientation Blocker (NEVER rendered on PC).
 * Automatically disappears as soon as the mobile device rotates to landscape.
 */
export function PortraitRotateOverlay() {
  return (
    <motion.div
      className="portrait-blocker-overlay"
      role="alertdialog"
      aria-modal="true"
      aria-label="Gira tu dispositivo a horizontal para jugar"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
    >
      <div className="portrait-blocker-card">
        <div className="portrait-rotate-icon" aria-hidden="true">
          <svg viewBox="0 0 96 96" width="84" height="84" fill="none">
            <circle
              cx="48"
              cy="48"
              r="42"
              fill="rgba(56, 228, 255, 0.1)"
              stroke="rgba(56, 228, 255, 0.45)"
              strokeWidth="2"
              strokeDasharray="6 5"
            />
            <g className="portrait-phone-glyph">
              <rect
                x="33"
                y="22"
                width="30"
                height="52"
                rx="7"
                fill="#161b44"
                stroke="#38e4ff"
                strokeWidth="2.8"
              />
              <rect x="38" y="28" width="20" height="36" rx="3" fill="#0d112d" />
              <circle cx="48" cy="68.5" r="2.2" fill="#67e8f9" />
              <polygon points="48,37 54,46 48,55 42,46" fill="#a855f7" opacity="0.9" />
            </g>
            <path
              d="M72 34 A28 28 0 0 1 70 64"
              stroke="#fde047"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <polygon points="73,67 64,62 72,57" fill="#fde047" />
          </svg>
        </div>

        <span className="portrait-kicker">DUNGEON SWEEPER · MODO HORIZONTAL</span>
        <h2 className="portrait-title">Gira tu dispositivo a horizontal para jugar</h2>
        <p className="portrait-desc">
          El tablero táctico, la cruceta virtual y el clúster de habilidades están diseñados para pantalla horizontal.
        </p>
      </div>
    </motion.div>
  );
}
