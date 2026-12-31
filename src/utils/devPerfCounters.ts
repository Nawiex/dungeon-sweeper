export interface DsPerfCounters {
  tilesLayerRenders: number;
  tileRenders: number;
  bossLayerRenders: number;
  bossSvgRenders: number;
  wallLayerRenders: number;
}

declare global {
  interface Window {
    __DS_PERF__?: DsPerfCounters;
  }
}

export function bumpDevPerfCounter(key: keyof DsPerfCounters): void {
  if (!import.meta.env.DEV || typeof window === 'undefined') return;
  if (!window.__DS_PERF__) {
    window.__DS_PERF__ = {
      tilesLayerRenders: 0,
      tileRenders: 0,
      bossLayerRenders: 0,
      bossSvgRenders: 0,
      wallLayerRenders: 0,
    };
  }
  window.__DS_PERF__[key] += 1;
}
