import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import type { Coord } from '../engine';
import { TILE_PITCH } from './DungeonTile2D';

export type FloorEventBannerTone =
  | 'secret'
  | 'seal'
  | 'portal'
  | 'boss'
  | 'loot'
  | 'power'
  | 'curse'
  | 'info';

export interface FloorEventBannerData {
  id: number;
  icon?: string;
  title: string;
  subtitle?: string;
  tone: FloorEventBannerTone;
  priority?: 'high' | 'normal';
}

export interface OffscreenEdgeHint {
  id: number;
  target: Coord;
  label: string;
  tone: 'secret' | 'portal';
}

interface FloorEventBannerProps {
  banner: FloorEventBannerData | null;
  edgeHint: OffscreenEdgeHint | null;
  visualHeroPosition: Coord;
  onDismiss?: (id: number) => void;
  offsetForTutorial?: boolean;
}

function BannerSvgIcon({ tone }: { tone: FloorEventBannerTone }) {
  if (tone === 'secret') {
    return (
      <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="#fde047" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="4" y="4" width="16" height="16" rx="3.5" />
        <polygon points="12,7 16,12 12,17 8,12" fill="rgba(253, 224, 71, 0.24)" />
      </svg>
    );
  }
  if (tone === 'seal') {
    return (
      <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="#fbbf24" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="5" y="11" width="14" height="10" rx="2.5" />
        <path d="M8 11V7.5a4 4 0 0 1 7.6-1.6" />
      </svg>
    );
  }
  if (tone === 'boss') {
    return (
      <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="#fde047" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 3l3 5 5-2-2 8H6L4 6l5 2z" fill="rgba(239, 68, 68, 0.35)" />
        <line x1="6" y1="18" x2="18" y2="18" stroke="#ff3b6b" />
      </svg>
    );
  }
  if (tone === 'portal') {
    return (
      <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="#2ceaa3" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="8.5" />
        <circle cx="12" cy="12" r="3.5" fill="rgba(44, 234, 163, 0.3)" />
      </svg>
    );
  }
  if (tone === 'loot') {
    return (
      <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="#ffd84d" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <polygon points="12,3 20,9 12,21 4,9" fill="rgba(255, 216, 77, 0.2)" />
        <polyline points="4,9 12,11 20,9" />
      </svg>
    );
  }
  if (tone === 'curse') {
    return (
      <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="#c084fc" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 3 21 19H3Z" fill="rgba(192, 132, 252, 0.2)" />
        <line x1="12" y1="9.5" x2="12" y2="13.5" />
        <circle cx="12" cy="16.2" r="0.6" fill="#c084fc" />
      </svg>
    );
  }
  if (tone === 'power') {
    return (
      <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="#38e4ff" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <polygon points="13,2 4.5,13 11.5,13 10.5,22 19.5,10.5 12.5,10.5" fill="rgba(56, 228, 255, 0.22)" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="#93c5fd" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" />
      <line x1="12" y1="10.5" x2="12" y2="16" />
      <circle cx="12" cy="7.5" r="0.7" fill="#93c5fd" />
    </svg>
  );
}

/**
 * Single centralized Top-Center Notification Slot (max 1 visible at a time,
 * tap-to-dismiss, zero outer glows/blur, pointer-events: none wrapper)
 * + Off-Screen Directional Edge Hint.
 */
export function FloorEventBanner({
  banner,
  edgeHint,
  visualHeroPosition,
  onDismiss,
  offsetForTutorial = false,
}: FloorEventBannerProps) {
  const [dismissedId, setDismissedId] = useState<number | null>(null);
  const visibleBanner = banner && banner.id !== dismissedId ? banner : null;

  let edgeStyle: { left: string; top: string; angleDeg: number } | null = null;

  if (edgeHint) {
    const dx = (edgeHint.target.col - visualHeroPosition.col) * TILE_PITCH;
    const dy = (edgeHint.target.row - visualHeroPosition.row) * TILE_PITCH;
    const isOffscreen = Math.abs(dx) > 410 || Math.abs(dy) > 230;

    if (isOffscreen && (dx !== 0 || dy !== 0)) {
      const halfW = 42;
      const halfH = 36;
      const scaleX = dx !== 0 ? halfW / Math.abs(dx) : Infinity;
      const scaleY = dy !== 0 ? halfH / Math.abs(dy) : Infinity;
      const s = Math.min(scaleX, scaleY);
      const px = Math.max(10, Math.min(90, 50 + dx * s));
      const py = Math.max(18, Math.min(82, 50 + dy * s));
      const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
      edgeStyle = {
        left: `${px.toFixed(1)}%`,
        top: `${py.toFixed(1)}%`,
        angleDeg,
      };
    }
  }

  return (
    <>
      <div
        className={`hud-notif-slot ${offsetForTutorial ? 'is-below-tutorial' : ''}`}
        aria-live="polite"
      >
        <AnimatePresence mode="wait">
          {visibleBanner && (
            <motion.button
              type="button"
              key={`hud-notif-${visibleBanner.id}`}
              className={`floor-event-banner is-tone-${visibleBanner.tone} is-dismissible`}
              role="status"
              onClick={() => {
                setDismissedId(visibleBanner.id);
                onDismiss?.(visibleBanner.id);
              }}
              initial={{ opacity: 0, y: -10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.96 }}
              transition={{ duration: 0.14, ease: 'easeOut' }}
            >
              <span className="feb-icon" aria-hidden="true">
                <BannerSvgIcon tone={visibleBanner.tone} />
              </span>
              <div className="feb-text">
                <strong className="feb-title">{visibleBanner.title}</strong>
                {visibleBanner.subtitle && (
                  <span className="feb-sub">{visibleBanner.subtitle}</span>
                )}
              </div>
              <span className="feb-close-x" aria-hidden="true">
                ×
              </span>
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {edgeHint && edgeStyle && (
          <motion.div
            key={`edge-hint-${edgeHint.id}`}
            className={`offscreen-edge-arrow is-tone-${edgeHint.tone}`}
            style={{ left: edgeStyle.left, top: edgeStyle.top }}
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.88 }}
            transition={{ duration: 0.16 }}
            aria-live="polite"
          >
            <span
              className="oea-chevron"
              style={{ transform: `rotate(${edgeStyle.angleDeg}deg)` }}
              aria-hidden="true"
            >
              ➜
            </span>
            <span className="oea-label">{edgeHint.label}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
