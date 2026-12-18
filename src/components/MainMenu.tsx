import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import type { RoomSummary } from '../net/protocol';

interface MainMenuProps {
  onSinglePlayer: () => void;
  onMultiplayer: () => void;
  onOpenTutorial: () => void;
  reconnectableRoom?: RoomSummary | null;
  onReconnectRoom?: (roomId: string) => void;
}

/** Stylized Kurzgesagt Dungeon Crest SVG for the main title screen. */
function DungeonCrestIllustration() {
  return (
    <svg viewBox="0 0 220 140" className="menu-crest-svg" aria-hidden="true">
      <defs>
        <radialGradient id="menuPortalGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="45%" stopColor="#38e4ff" stopOpacity="0.82" />
          <stop offset="100%" stopColor="#0284c7" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="menuTileLight" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#5b6cb3" />
          <stop offset="100%" stopColor="#2c3568" />
        </linearGradient>
      </defs>

      <circle cx="110" cy="70" r="64" fill="url(#menuPortalGlow)" opacity="0.22" />

      <g transform="translate(36, 36)">
        <rect x="0" y="0" width="44" height="40" rx="9" fill="#1d2248" stroke="#4f5f9e" strokeWidth="1.6" />
        <polygon points="22,11 31,20 22,29 13,20" fill="none" stroke="#a855f7" strokeWidth="2" />

        <rect x="52" y="-10" width="44" height="40" rx="9" fill="#d9d2c5" stroke="#ffffff" strokeWidth="1.5" />
        <text
          x="74"
          y="18"
          textAnchor="middle"
          fontFamily="'Outfit', sans-serif"
          fontWeight="800"
          fontSize="22"
          fill="#ff3366"
        >
          2
        </text>

        <rect x="104" y="0" width="44" height="40" rx="9" fill="#133d63" stroke="#38e4ff" strokeWidth="1.8" />
        <circle cx="126" cy="20" r="13" fill="url(#menuPortalGlow)" />
        <circle cx="126" cy="20" r="5" fill="#ffffff" />

        <rect x="0" y="48" width="44" height="40" rx="9" fill="#e6decb" stroke="#ffd84d" strokeWidth="1.6" />
        <polygon points="22,57 31,68 22,79 13,68" fill="#ffd84d" stroke="#854d0e" strokeWidth="1.5" />

        <rect x="52" y="38" width="44" height="40" rx="9" fill="url(#menuTileLight)" stroke="#67e8f9" strokeWidth="2" />
        <circle cx="74" cy="58" r="12" fill="#38e4ff" opacity="0.25" />
        <circle cx="74" cy="57" r="9.5" fill="#e0f2fe" stroke="#0f172a" strokeWidth="1.6" />
        <rect x="68" y="53" width="12" height="5" rx="2.5" fill="#0f172a" />
        <circle cx="71.5" cy="55.5" r="1.4" fill="#38e4ff" />
        <circle cx="76.5" cy="55.5" r="1.4" fill="#38e4ff" />

        <rect x="104" y="48" width="44" height="40" rx="9" fill="#2c193f" stroke="#c084fc" strokeWidth="1.6" />
        <circle cx="126" cy="68" r="11" fill="#0f0b24" stroke="#a855f7" strokeWidth="1.6" />
        <circle cx="122" cy="66" r="2.2" fill="#ff3b6b" />
        <circle cx="130" cy="66" r="2.2" fill="#ff3b6b" />
      </g>
    </svg>
  );
}

export function MainMenu({
  onSinglePlayer,
  onMultiplayer,
  onOpenTutorial,
  reconnectableRoom = null,
  onReconnectRoom,
}: MainMenuProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!reconnectableRoom?.reconnectExpiresAt) return undefined;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [reconnectableRoom?.reconnectExpiresAt]);

  const remainingSec = reconnectableRoom?.reconnectExpiresAt
    ? Math.max(0, Math.ceil((reconnectableRoom.reconnectExpiresAt - nowMs) / 1000))
    : null;

  return (
    <motion.div
      className="main-menu-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
    >
      <motion.section
        className="main-menu-card"
        initial={{ scale: 0.92, y: 20, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.94, y: -12, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 320, damping: 26 }}
        aria-label="Menú Principal de Dungeon Sweeper"
      >
        <div className="menu-layout-grid">
          <div className="menu-brand-col">
            <div className="menu-kicker-row">
              <span className="menu-kicker-dot" />
              <span>ROGUELIKE TÁCTICO · EXPLORACIÓN 3×3</span>
              <span className="menu-kicker-dot" />
            </div>

            <DungeonCrestIllustration />

            <h1 className="menu-title">DUNGEON SWEEPER</h1>
            <p className="menu-subtitle">
              Descifra señales de color, gestiona tu Maná y Ganzúas, y alcanza el portal{' '}
              <strong className="accent-cyan">EXIT</strong> en cada piso sin caer en la oscuridad.
            </p>

            <div className="menu-pillars">
              <div className="menu-pillar-chip">
                <span className="mp-dot is-red" />
                <span>Peligros y Monstruos</span>
              </div>
              <div className="menu-pillar-chip">
                <span className="mp-dot is-blue" />
                <span>Portal de Salida</span>
              </div>
              <div className="menu-pillar-chip">
                <span className="mp-dot is-gold" />
                <span>Botín y 4 Clases</span>
              </div>
            </div>
          </div>

          <div className="menu-actions-col">
            {/* Hito 6.1: Prominent Reconnect CTA when an active LAN seat is waiting */}
            {reconnectableRoom && onReconnectRoom && (
              <motion.button
                type="button"
                className="menu-reconnect-banner-btn"
                whileHover={{ y: -2, scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onReconnectRoom(reconnectableRoom.id)}
              >
                <span className="menu-reconnect-kicker">
                  ⚡ PARTIDA ACTIVA EN LAN{remainingSec !== null ? ` · ${remainingSec}s` : ''}
                </span>
                <strong>Reconectar a {reconnectableRoom.name}</strong>
              </motion.button>
            )}

            {/* Strictly 3 main options: Single Player, Multiplayer (LAN), Tutorial */}
            <div className="menu-cta-stack">
              <motion.button
                type="button"
                className="primary-cta is-portal menu-main-btn"
                whileHover={{ y: -2, scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                onClick={onSinglePlayer}
              >
                Single Player
              </motion.button>

              <motion.button
                type="button"
                className="menu-lan-btn"
                whileHover={{ y: -2, scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                onClick={onMultiplayer}
              >
                <span className="menu-lan-pill">LAN</span>
                <span>Multiplayer (LAN)</span>
              </motion.button>

              <motion.button
                type="button"
                className="menu-secondary-btn"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.98 }}
                onClick={onOpenTutorial}
              >
                <span className="menu-q-badge">?</span>
                <span>Tutorial</span>
              </motion.button>
            </div>
          </div>
        </div>
      </motion.section>
    </motion.div>
  );
}
