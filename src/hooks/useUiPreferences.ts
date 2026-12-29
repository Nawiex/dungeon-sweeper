import { useCallback, useEffect, useState } from 'react';

export type HudSizePreset = 'sm' | 'md' | 'lg';

export const HUD_SIZE_MULTIPLIERS: Record<HudSizePreset, number> = {
  sm: 0.82,
  md: 1.0,
  lg: 1.15,
};

export const MAP_ZOOM_MIN = 0.55;
export const MAP_ZOOM_MAX = 1.40;
export const MAP_ZOOM_DEFAULT = 1.0;
export const MAP_ZOOM_STEP = 0.1;

const STORAGE_KEY = 'dungeon_sweeper_ui_prefs_v1';

interface StoredUiPrefs {
  hudSize: HudSizePreset;
  heroCardCompact: boolean;
  mapZoom: number;
}

const DEFAULT_UI_PREFS: StoredUiPrefs = {
  hudSize: 'md',
  heroCardCompact: false,
  mapZoom: MAP_ZOOM_DEFAULT,
};

export function clampMapZoom(value: number): number {
  const clamped = Math.max(MAP_ZOOM_MIN, Math.min(MAP_ZOOM_MAX, value));
  return Number(clamped.toFixed(2));
}

function isValidHudSize(value: unknown): value is HudSizePreset {
  return value === 'sm' || value === 'md' || value === 'lg';
}

function loadUiPrefs(): StoredUiPrefs {
  if (typeof window === 'undefined') return { ...DEFAULT_UI_PREFS };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_UI_PREFS };
    const parsed = JSON.parse(raw) as Partial<StoredUiPrefs>;
    return {
      hudSize: isValidHudSize(parsed.hudSize) ? parsed.hudSize : DEFAULT_UI_PREFS.hudSize,
      heroCardCompact:
        typeof parsed.heroCardCompact === 'boolean'
          ? parsed.heroCardCompact
          : DEFAULT_UI_PREFS.heroCardCompact,
      mapZoom:
        typeof parsed.mapZoom === 'number' && Number.isFinite(parsed.mapZoom)
          ? clampMapZoom(parsed.mapZoom)
          : DEFAULT_UI_PREFS.mapZoom,
    };
  } catch {
    return { ...DEFAULT_UI_PREFS };
  }
}

function saveUiPrefs(prefs: StoredUiPrefs): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export interface UseUiPreferencesResult {
  hudSize: HudSizePreset;
  heroCardCompact: boolean;
  mapZoom: number;
  setHudSize: (size: HudSizePreset) => void;
  setHeroCardCompact: (compact: boolean) => void;
  toggleHeroCardCompact: () => void;
  setMapZoom: (zoom: number) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  resetMapZoom: () => void;
}

/**
 * Persisted client-only UI preferences (localStorage):
 * - `hudSize`: S (0.82x) / M (1.0x) / L (1.15x) multiplier on `--hud-scale`
 * - `heroCardCompact`: Full vs Mini collapsible Hero Card
 * - `mapZoom`: GPU-scaled board perspective (`0.55x` – `1.40x`)
 */
export function useUiPreferences(): UseUiPreferencesResult {
  const [prefs, setPrefs] = useState<StoredUiPrefs>(() => loadUiPrefs());

  useEffect(() => {
    saveUiPrefs(prefs);
  }, [prefs]);

  const setHudSize = useCallback((hudSize: HudSizePreset) => {
    setPrefs((prev) => (prev.hudSize === hudSize ? prev : { ...prev, hudSize }));
  }, []);

  const setHeroCardCompact = useCallback((heroCardCompact: boolean) => {
    setPrefs((prev) =>
      prev.heroCardCompact === heroCardCompact ? prev : { ...prev, heroCardCompact },
    );
  }, []);

  const toggleHeroCardCompact = useCallback(() => {
    setPrefs((prev) => ({ ...prev, heroCardCompact: !prev.heroCardCompact }));
  }, []);

  const setMapZoom = useCallback((nextZoom: number) => {
    const clamped = clampMapZoom(nextZoom);
    setPrefs((prev) => (prev.mapZoom === clamped ? prev : { ...prev, mapZoom: clamped }));
  }, []);

  const zoomIn = useCallback(() => {
    setPrefs((prev) => ({
      ...prev,
      mapZoom: clampMapZoom(prev.mapZoom + MAP_ZOOM_STEP),
    }));
  }, []);

  const zoomOut = useCallback(() => {
    setPrefs((prev) => ({
      ...prev,
      mapZoom: clampMapZoom(prev.mapZoom - MAP_ZOOM_STEP),
    }));
  }, []);

  const resetMapZoom = useCallback(() => {
    setPrefs((prev) =>
      prev.mapZoom === MAP_ZOOM_DEFAULT ? prev : { ...prev, mapZoom: MAP_ZOOM_DEFAULT },
    );
  }, []);

  return {
    hudSize: prefs.hudSize,
    heroCardCompact: prefs.heroCardCompact,
    mapZoom: prefs.mapZoom,
    setHudSize,
    setHeroCardCompact,
    toggleHeroCardCompact,
    setMapZoom,
    zoomIn,
    zoomOut,
    resetMapZoom,
  };
}
