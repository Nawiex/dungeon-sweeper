import { useEffect, useState } from 'react';
import { HUD_SIZE_MULTIPLIERS } from './useUiPreferences';
import type { HudSizePreset } from './useUiPreferences';

function computeHudScale(): number {
  if (typeof window === 'undefined') return 1;
  const w = window.innerWidth;
  const h = window.innerHeight;

  // Mobile landscape low-height screens: compact proportional range
  if (h <= 520) {
    const mobileRaw = Math.min(w / 920, h / 440);
    return Number(Math.max(0.68, Math.min(0.84, mobileRaw)).toFixed(3));
  }

  // Desktop / laptop / ultrawide:
  // - 1366x768  -> ~0.94
  // - 1920x1080 -> ~1.18
  // - 2560x1440 -> ~1.36
  const desktopRaw = Math.min(w / 1540, h / 860);
  const adjusted = desktopRaw <= 1 ? 0.88 + (desktopRaw - 0.82) * 0.55 : 1 + (desktopRaw - 1) * 0.72;
  return Number(Math.max(0.82, Math.min(1.36, adjusted)).toFixed(3));
}

/**
 * Hito 8C + Hito 9C Global HUD Auto-Scaling Hook:
 * Dynamically updates CSS custom properties on `:root` according to viewport size
 * multiplied by the user-configured HUD size preset (`S: 0.82x`, `M: 1.0x`, `L: 1.15x`).
 * Scales ONLY HUD overlays without deforming the 2D dungeon board canvas/SVG.
 */
export function useHudScale(hudSize: HudSizePreset = 'md'): number {
  const [hudScale, setHudScale] = useState<number>(() =>
    Number((computeHudScale() * HUD_SIZE_MULTIPLIERS[hudSize]).toFixed(3)),
  );

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return undefined;

    const applyScale = () => {
      const autoScale = computeHudScale();
      const userScale = HUD_SIZE_MULTIPLIERS[hudSize];
      const next = Number((autoScale * userScale).toFixed(3));
      setHudScale(next);
      document.documentElement.style.setProperty('--hud-auto-scale', String(autoScale));
      document.documentElement.style.setProperty('--hud-user-scale', String(userScale));
      document.documentElement.style.setProperty('--hud-scale', String(next));
    };

    applyScale();
    window.addEventListener('resize', applyScale);
    window.addEventListener('orientationchange', applyScale);
    return () => {
      window.removeEventListener('resize', applyScale);
      window.removeEventListener('orientationchange', applyScale);
    };
  }, [hudSize]);

  return hudScale;
}
