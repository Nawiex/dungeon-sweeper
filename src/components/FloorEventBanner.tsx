import { AnimatePresence, motion } from 'framer-motion';
import type { Coord } from '../engine';
import { TILE_PITCH } from './DungeonTile2D';

export type FloorEventBannerTone = 'secret' | 'seal' | 'portal';

export interface FloorEventBannerData {
  id: number;
  icon: string;
  title: string;
  subtitle: string;
  tone: FloorEventBannerTone;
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
}

/**
 * Parche 9A.1: Clear floor-mechanism feedback WITHOUT snapping the player's camera:
 * 1. Prominent Floor Event Banner (~3.2s) above the board for opened secret rooms, broken seals, or revealed portals.
 * 2. Off-Screen Directional Edge Arrow (5.5s) whenever the newly opened passage or revealed portal lies outside the viewport.
 */
export function FloorEventBanner({
  banner,
  edgeHint,
  visualHeroPosition,
}: FloorEventBannerProps) {
  // Compute vector from hero (viewport center) to edgeHint target in SVG pixel space (viewBox is 1120x640 -> ±560 x ±320)
  let edgeStyle: { left: string; top: string; angleDeg: number } | null = null;

  if (edgeHint) {
    const dx = (edgeHint.target.col - visualHeroPosition.col) * TILE_PITCH;
    const dy = (edgeHint.target.row - visualHeroPosition.row) * TILE_PITCH;
    const isOffscreen = Math.abs(dx) > 410 || Math.abs(dy) > 230;

    if (isOffscreen && (dx !== 0 || dy !== 0)) {
      const halfW = 42; // % from center horizontally
      const halfH = 36; // % from center vertically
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
      <AnimatePresence>
        {banner && (
          <motion.div
            key={`floor-banner-${banner.id}`}
            className={`floor-event-banner is-tone-${banner.tone}`}
            role="status"
            aria-live="assertive"
            initial={{ opacity: 0, y: -18, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 420, damping: 26 }}
          >
            <span className="feb-icon" aria-hidden="true">
              {banner.icon}
            </span>
            <div className="feb-text">
              <strong className="feb-title">{banner.title}</strong>
              <span className="feb-sub">{banner.subtitle}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {edgeHint && edgeStyle && (
          <motion.div
            key={`edge-hint-${edgeHint.id}`}
            className={`offscreen-edge-arrow is-tone-${edgeHint.tone}`}
            style={{ left: edgeStyle.left, top: edgeStyle.top }}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.85 }}
            transition={{ duration: 0.22 }}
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
