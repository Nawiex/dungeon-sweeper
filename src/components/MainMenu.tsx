import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { APP_VERSION } from '../engine';
import { useI18n } from '../i18n/I18nProvider';
import type { RoomSummary } from '../net/protocol';
import { QuickMuteButton } from './RunLogPanel';
import { WhatsNewModal } from './WhatsNewModal';

interface MainMenuProps {
  onSinglePlayer: () => void;
  onMultiplayer: () => void;
  onOpenTutorial: () => void;
  reconnectableRoom?: RoomSummary | null;
  onReconnectRoom?: (roomId: string) => void;
}

/**
 * Static zero-GPU-cost SVG dungeon silhouettes matching the Kurzgesagt reference composition
 * (stone arches, tiled floor blocks, crystal clusters, subtle masonry — no blur, no animations).
 */
function StaticDungeonBackdropSvg() {
  return (
    <svg
      className="menu-static-bg-svg"
      viewBox="0 0 1280 720"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      aria-hidden="true"
    >
      {/* Left Archway */}
      <g opacity="0.48">
        <path
          d="M78 310 V182 C78 118 122 86 172 86 C222 86 266 118 266 182 V310 H232 V186 C232 142 204 120 172 120 C140 120 112 142 112 186 V310 Z"
          fill="#261f4d"
          stroke="#130e2c"
          strokeWidth="4"
        />
        <path
          d="M112 310 V186 C112 142 140 120 172 120 C204 120 232 142 232 186 V310 Z"
          fill="#0b071e"
        />
        {/* Arch keystone lines */}
        <line x1="172" y1="86" x2="172" y2="120" stroke="#130e2c" strokeWidth="4" />
        <line x1="126" y1="98" x2="142" y2="128" stroke="#130e2c" strokeWidth="4" />
        <line x1="218" y1="98" x2="202" y2="128" stroke="#130e2c" strokeWidth="4" />
        <line x1="78" y1="196" x2="112" y2="196" stroke="#130e2c" strokeWidth="4" />
        <line x1="232" y1="196" x2="266" y2="196" stroke="#130e2c" strokeWidth="4" />
        <line x1="78" y1="252" x2="112" y2="252" stroke="#130e2c" strokeWidth="4" />
        <line x1="232" y1="252" x2="266" y2="252" stroke="#130e2c" strokeWidth="4" />
        {/* Left platform blocks */}
        <rect x="44" y="310" width="256" height="58" rx="6" fill="#221b46" stroke="#110c27" strokeWidth="4" />
        <line x1="112" y1="310" x2="112" y2="368" stroke="#110c27" strokeWidth="4" />
        <line x1="184" y1="310" x2="184" y2="368" stroke="#110c27" strokeWidth="4" />
        <line x1="246" y1="310" x2="246" y2="368" stroke="#110c27" strokeWidth="4" />
      </g>

      {/* Right Archway */}
      <g opacity="0.48">
        <path
          d="M1006 310 V182 C1006 118 1050 86 1100 86 C1150 86 1194 118 1194 182 V310 H1160 V186 C1160 142 1132 120 1100 120 C1068 120 1040 142 1040 186 V310 Z"
          fill="#261f4d"
          stroke="#130e2c"
          strokeWidth="4"
        />
        <path
          d="M1040 310 V186 C1040 142 1068 120 1100 120 C1132 120 1160 142 1160 186 V310 Z"
          fill="#0b071e"
        />
        <line x1="1100" y1="86" x2="1100" y2="120" stroke="#130e2c" strokeWidth="4" />
        <line x1="1054" y1="98" x2="1070" y2="128" stroke="#130e2c" strokeWidth="4" />
        <line x1="1146" y1="98" x2="1130" y2="128" stroke="#130e2c" strokeWidth="4" />
        <line x1="1006" y1="196" x2="1040" y2="196" stroke="#130e2c" strokeWidth="4" />
        <line x1="1160" y1="196" x2="1194" y2="196" stroke="#130e2c" strokeWidth="4" />
        <line x1="1006" y1="252" x2="1040" y2="252" stroke="#130e2c" strokeWidth="4" />
        <line x1="1160" y1="252" x2="1194" y2="252" stroke="#130e2c" strokeWidth="4" />
        {/* Right platform + descending steps */}
        <rect x="974" y="310" width="260" height="54" rx="6" fill="#221b46" stroke="#110c27" strokeWidth="4" />
        <line x1="1038" y1="310" x2="1038" y2="364" stroke="#110c27" strokeWidth="4" />
        <line x1="1110" y1="310" x2="1110" y2="364" stroke="#110c27" strokeWidth="4" />
        <line x1="1176" y1="310" x2="1176" y2="364" stroke="#110c27" strokeWidth="4" />
        <rect x="990" y="380" width="120" height="16" rx="4" fill="#1e1740" />
        <rect x="980" y="406" width="128" height="16" rx="4" fill="#1c153c" />
        <rect x="972" y="432" width="134" height="16" rx="4" fill="#1a1438" />
      </g>

      {/* Subtle masonry brick lines */}
      <g stroke="#292054" strokeWidth="3" opacity="0.4">
        <path d="M300 130 H384 M332 130 V158 M366 130 V158 M306 158 H392" />
        <path d="M876 112 H968 M910 112 V140 M944 112 V140 M886 140 H962" />
        <path d="M22 214 H56 M39 214 V242 M22 242 H56" />
      </g>

      {/* Left lower dungeon floor grid + crystal cluster */}
      <g opacity="0.52">
        {/* Crystals */}
        <polygon points="104,412 118,438 112,512 84,512 88,444" fill="#322761" />
        <polygon points="104,412 118,438 112,512 102,512" fill="#463780" />
        <polygon points="128,442 146,462 138,512 114,512" fill="#2c2257" />
        <polygon points="74,452 88,472 86,512 64,512" fill="#291f52" />

        {/* Tiled grid blocks bottom-left */}
        <rect x="28" y="512" width="66" height="66" rx="10" fill="#231c4a" stroke="#110c28" strokeWidth="4" />
        <rect x="102" y="512" width="66" height="66" rx="10" fill="#261f50" stroke="#110c28" strokeWidth="4" />
        <rect x="176" y="512" width="66" height="66" rx="10" fill="#221b47" stroke="#110c28" strokeWidth="4" />
        <rect x="250" y="512" width="66" height="66" rx="10" fill="#1d173e" stroke="#110c28" strokeWidth="4" />

        <rect x="64" y="586" width="66" height="66" rx="10" fill="#1e1840" stroke="#110c28" strokeWidth="4" />
        <rect x="138" y="586" width="66" height="66" rx="10" fill="#241d4b" stroke="#110c28" strokeWidth="4" />
        <rect x="212" y="586" width="66" height="66" rx="10" fill="#201944" stroke="#110c28" strokeWidth="4" />
        <rect x="286" y="586" width="66" height="66" rx="10" fill="#1a1438" stroke="#110c28" strokeWidth="4" />

        <rect x="110" y="660" width="66" height="60" rx="10" fill="#181234" stroke="#110c28" strokeWidth="4" />
        <rect x="184" y="660" width="66" height="60" rx="10" fill="#1b153a" stroke="#110c28" strokeWidth="4" />
        <rect x="258" y="660" width="66" height="60" rx="10" fill="#171232" stroke="#110c28" strokeWidth="4" />
      </g>

      {/* Right lower dungeon floor grid + crystal cluster */}
      <g opacity="0.52">
        <polygon points="1162,402 1178,434 1170,512 1140,512 1146,442" fill="#322761" />
        <polygon points="1162,402 1178,434 1170,512 1160,512" fill="#463780" />
        <polygon points="1190,444 1206,466 1198,512 1174,512" fill="#2b2156" />

        <rect x="904" y="512" width="66" height="66" rx="10" fill="#1d173e" stroke="#110c28" strokeWidth="4" />
        <rect x="978" y="512" width="66" height="66" rx="10" fill="#221b47" stroke="#110c28" strokeWidth="4" />
        <rect x="1052" y="512" width="66" height="66" rx="10" fill="#261f50" stroke="#110c28" strokeWidth="4" />
        <rect x="1126" y="512" width="66" height="66" rx="10" fill="#221b47" stroke="#110c28" strokeWidth="4" />

        <rect x="896" y="586" width="66" height="66" rx="10" fill="#1b153a" stroke="#110c28" strokeWidth="4" />
        <rect x="970" y="586" width="66" height="66" rx="10" fill="#201944" stroke="#110c28" strokeWidth="4" />
        <rect x="1044" y="586" width="66" height="66" rx="10" fill="#241d4b" stroke="#110c28" strokeWidth="4" />
        <rect x="1118" y="586" width="66" height="66" rx="10" fill="#1e1840" stroke="#110c28" strokeWidth="4" />

        <rect x="942" y="660" width="66" height="60" rx="10" fill="#181234" stroke="#110c28" strokeWidth="4" />
        <rect x="1016" y="660" width="66" height="60" rx="10" fill="#1b153a" stroke="#110c28" strokeWidth="4" />
        <rect x="1090" y="660" width="66" height="60" rx="10" fill="#171232" stroke="#110c28" strokeWidth="4" />
      </g>
    </svg>
  );
}

/**
 * Compact Kurzgesagt-style stone shield emblem with cyan-crimson geometric trap rune
 * and twin flanking crystals (flat vector fills, zero diffuse SVG blur).
 */
function DungeonSweeperEmblem() {
  return (
    <svg viewBox="0 0 180 128" className="menu-emblem-svg" aria-hidden="true">
      {/* Stone plinth blocks behind shield */}
      <rect x="20" y="76" width="140" height="34" rx="7" fill="#35395d" stroke="#13122b" strokeWidth="4" />
      <rect x="34" y="56" width="112" height="36" rx="6" fill="#434873" stroke="#13122b" strokeWidth="4" />
      <rect x="26" y="96" width="128" height="14" rx="4" fill="#252845" />

      {/* Left Cyan Crystal */}
      <g>
        <polygon points="32,74 44,86 40,108 24,108 20,88" fill="#0ea5e9" stroke="#13122b" strokeWidth="3.5" strokeLinejoin="round" />
        <polygon points="32,74 44,86 40,108 32,108" fill="#38e4ff" />
        <polygon points="32,74 36,88 32,104 25,90" fill="#bef8ff" opacity="0.7" />
      </g>

      {/* Right Crimson Crystal */}
      <g>
        <polygon points="148,74 160,88 156,108 140,108 136,86" fill="#be123c" stroke="#13122b" strokeWidth="3.5" strokeLinejoin="round" />
        <polygon points="148,74 160,88 156,108 148,108" fill="#ff3b6b" />
        <polygon points="148,74 152,88 148,104 142,88" fill="#fda4af" opacity="0.65" />
      </g>

      {/* Main Beveled Stone Shield */}
      <path
        d="M90 10 L134 26 L130 74 C128 95 110 109 90 119 C70 109 52 95 50 74 L46 26 Z"
        fill="#474d78"
        stroke="#13122b"
        strokeWidth="4.5"
        strokeLinejoin="round"
      />
      {/* Shield right facet shading */}
      <path
        d="M90 10 L134 26 L130 74 C128 95 110 109 90 119 Z"
        fill="#393e66"
      />
      {/* Inner dark recessed tablet */}
      <path
        d="M90 22 L122 34 L119 72 C117 88 104 99 90 106 C76 99 63 88 61 72 L58 34 Z"
        fill="#1e1c3f"
        stroke="#2c3158"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />

      {/* Geometric Cyan Rune-Trap Emblem */}
      <path
        d="M90 36 L109 58 L90 80 L71 58 Z"
        fill="none"
        stroke="#38e4ff"
        strokeWidth="6"
        strokeLinejoin="round"
      />
      <line x1="90" y1="80" x2="90" y2="95" stroke="#38e4ff" strokeWidth="6" strokeLinecap="round" />

      {/* Crimson Core Diamond & 4 Corner Sparks */}
      <polygon points="90,48 99,58 90,68 81,58" fill="#ff3b6b" />
      <polygon points="90,48 99,58 90,58" fill="#ff85a2" />
      <rect x="72" y="38" width="6" height="6" rx="1.5" transform="rotate(45 75 41)" fill="#ff3b6b" />
      <rect x="102" y="38" width="6" height="6" rx="1.5" transform="rotate(45 105 41)" fill="#ff3b6b" />
      <rect x="72" y="72" width="6" height="6" rx="1.5" transform="rotate(45 75 75)" fill="#ff3b6b" />
      <rect x="102" y="72" width="6" height="6" rx="1.5" transform="rotate(45 105 75)" fill="#ff3b6b" />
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
  const { lang, setLang, t } = useI18n();
  const [nowMs, setNowMs] = useState(() => Date.now());

  const [isWhatsNewOpen, setIsWhatsNewOpen] = useState(false);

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
      className="main-menu-screen"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      role="region"
      aria-label={t.menu.ariaLabel}
    >
      <StaticDungeonBackdropSvg />

      {/* Top-Right Controls: Compact Segmented Language Selector (ES | EN) + 1-Tap Mute/Unmute */}
      <div className="menu-top-right-controls">
        <QuickMuteButton variant="menu" />
        <div className="lang-switcher" role="group" aria-label="Language selector">
          <button
            type="button"
            className={`lang-pill-btn ${lang === 'es' ? 'is-active' : ''}`}
            aria-pressed={lang === 'es'}
            onClick={() => setLang('es')}
          >
            ES
          </button>
          <span className="lang-divider" aria-hidden="true" />
          <button
            type="button"
            className={`lang-pill-btn ${lang === 'en' ? 'is-active' : ''}`}
            aria-pressed={lang === 'en'}
            onClick={() => setLang('en')}
          >
            EN
          </button>
        </div>
      </div>

      {/* Centered Full-Screen Content (No Modal Card Container) */}
      <motion.div
        className="menu-center-stage"
        initial={{ y: 12, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: -8, opacity: 0 }}
        transition={{ duration: 0.24, ease: 'easeOut' }}
      >
        <div className="menu-hero-lockup">
          <DungeonSweeperEmblem />
          <h1 className="menu-wordmark" aria-label="Dungeon Sweeper">
            <span>DUNGEON</span>
            <span>SWEEPER</span>
          </h1>
        </div>

        <div className="menu-btn-column">
          {reconnectableRoom && onReconnectRoom && (
            <button
              type="button"
              className="menu-reconnect-pill-btn"
              onClick={() => onReconnectRoom(reconnectableRoom.id)}
            >
              <span className="menu-reconnect-kicker">
                {t.menu.activeMatchKicker}
                {remainingSec !== null ? ` · ${remainingSec}s` : ''}
              </span>
              <strong>
                {t.menu.reconnectTo} {reconnectableRoom.name}
              </strong>
            </button>
          )}

          <button
            type="button"
            className="menu-pill-cta is-primary-cyan"
            onClick={onSinglePlayer}
          >
            {t.menu.singlePlayer}
          </button>

          <button
            type="button"
            className="menu-pill-cta is-secondary-purple"
            onClick={onMultiplayer}
          >
            {t.menu.multiplayer}
          </button>

          <button
            type="button"
            className="menu-pill-cta is-tertiary-ghost"
            onClick={onOpenTutorial}
          >
            {t.menu.tutorial}
          </button>
        </div>
      </motion.div>

      <footer className="menu-footer-signature">{t.menu.signature}</footer>

      <button
        type="button"
        className="menu-version-btn"
        onClick={() => setIsWhatsNewOpen(true)}
        aria-label={`${t.menu.whatsNewAria} (v${APP_VERSION})`}
      >
        v{APP_VERSION}
      </button>

      <WhatsNewModal
        isOpen={isWhatsNewOpen}
        onClose={() => setIsWhatsNewOpen(false)}
      />
    </motion.div>
  );
}
