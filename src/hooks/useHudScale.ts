import { useEffect, useState } from 'react';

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
 * Hito 8C Global HUD Auto-Scaling Hook:
 * Dynamically updates CSS custom property `--hud-scale` on `:root` according to viewport size.
 * Scales ONLY HUD overlays (Hero Card, Top Bar, Inventory, Patita de Gato) without deforming
 * the 2D dungeon board canvas/SVG.
 */
export function useHudScale(): number {
  const [hudScale, setHudScale] = useState<number>(() => computeHudScale());

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return undefined;

    const applyScale = () => {
      const next = computeHudScale();
      setHudScale(next);
      document.documentElement.style.setProperty('--hud-scale', String(next));
    };

    applyScale();
    window.addEventListener('resize', applyScale);
    window.addEventListener('orientationchange', applyScale);
    return () => {
      window.removeEventListener('resize', applyScale);
      window.removeEventListener('orientationchange', applyScale);
    };
  }, []);

  return hudScale;
}
