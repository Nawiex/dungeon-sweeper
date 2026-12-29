import { useCallback, useEffect, useState } from 'react';

interface FullscreenDocument extends Document {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
}

interface FullscreenElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

interface LockableOrientation {
  lock?: (orientation: string) => Promise<void>;
}

/**
 * Strictly detects a real mobile/tablet touch device (including Chrome DevTools mobile emulation)
 * while NEVER triggering on desktop PC browsers (1920x1080, 1366x768, etc.).
 */
export function detectRealMobileDevice(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    const hoverNone = window.matchMedia?.('(hover: none)').matches ?? false;
    if (coarse && hoverNone) {
      return true;
    }
    const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
    const isMobileUa = /Android|iPhone|iPad|iPod|IEMobile|Opera Mini|Mobile/i.test(ua);
    const hasTouch =
      'ontouchstart' in window || (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0);
    return isMobileUa && hasTouch;
  } catch {
    return false;
  }
}

function detectPortrait(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerHeight > window.innerWidth;
}

function detectFullscreen(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as FullscreenDocument;
  return Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
}

export interface MobileDisplayState {
  isRealMobile: boolean;
  isPortrait: boolean;
  shouldBlockPortrait: boolean;
  isFullscreen: boolean;
  requestMobileFullscreenAndLandscape: () => void;
  toggleMobileFullscreen: () => void;
  toggleFullscreen: () => void;
}

/**
 * Hito 8B Mobile-Only Display Controller:
 * - Never activates fullscreen or portrait blocking on desktop PC.
 * - On real mobile devices (and mobile DevTools emulation):
 *   - Requests Fullscreen + Landscape orientation lock safely (silent try/catch for iOS/Safari).
 *   - Tracks portrait orientation to display the "Gira tu dispositivo a horizontal" overlay.
 */
export function useMobileDisplay(): MobileDisplayState {
  const [isRealMobile, setIsRealMobile] = useState<boolean>(() => detectRealMobileDevice());
  const [isPortrait, setIsPortrait] = useState<boolean>(() => detectPortrait());
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() => detectFullscreen());

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const syncMetrics = () => {
      setIsRealMobile(detectRealMobileDevice());
      setIsPortrait(detectPortrait());
    };

    const syncFullscreen = () => {
      setIsFullscreen(detectFullscreen());
    };

    const coarseMq = window.matchMedia?.('(pointer: coarse)');
    const hoverMq = window.matchMedia?.('(hover: none)');

    window.addEventListener('resize', syncMetrics);
    window.addEventListener('orientationchange', syncMetrics);
    document.addEventListener('fullscreenchange', syncFullscreen);
    document.addEventListener('webkitfullscreenchange', syncFullscreen);
    coarseMq?.addEventListener?.('change', syncMetrics);
    hoverMq?.addEventListener?.('change', syncMetrics);

    return () => {
      window.removeEventListener('resize', syncMetrics);
      window.removeEventListener('orientationchange', syncMetrics);
      document.removeEventListener('fullscreenchange', syncFullscreen);
      document.removeEventListener('webkitfullscreenchange', syncFullscreen);
      coarseMq?.removeEventListener?.('change', syncMetrics);
      hoverMq?.removeEventListener?.('change', syncMetrics);
    };
  }, []);

  const requestMobileFullscreenAndLandscape = useCallback(() => {
    if (!detectRealMobileDevice() || typeof document === 'undefined') {
      return;
    }

    const rootEl = document.documentElement as FullscreenElement;
    const lockLandscape = () => {
      try {
        const orientation = (window.screen as Screen & { orientation?: LockableOrientation })
          ?.orientation;
        if (orientation?.lock) {
          void orientation.lock('landscape').catch(() => {
            // Silently ignored on iOS Safari or browsers restricting orientation lock
          });
        }
      } catch {
        // Silently ignored
      }
    };

    try {
      if (!detectFullscreen()) {
        const req = rootEl.requestFullscreen
          ? rootEl.requestFullscreen()
          : rootEl.webkitRequestFullscreen
            ? rootEl.webkitRequestFullscreen()
            : null;
        if (req && typeof (req as Promise<void>).then === 'function') {
          void (req as Promise<void>)
            .then(() => lockLandscape())
            .catch(() => {
              // Silently ignored if browser denies fullscreen gesture
              lockLandscape();
            });
          return;
        }
      }
    } catch {
      // Silently ignored
    }

    lockLandscape();
  }, []);

  const toggleMobileFullscreen = useCallback(() => {
    if (!detectRealMobileDevice() || typeof document === 'undefined') {
      return;
    }

    if (detectFullscreen()) {
      const doc = document as FullscreenDocument;
      try {
        if (doc.exitFullscreen) {
          void doc.exitFullscreen().catch(() => {});
        } else if (doc.webkitExitFullscreen) {
          void doc.webkitExitFullscreen();
        }
      } catch {
        // Silently ignored
      }
      return;
    }

    requestMobileFullscreenAndLandscape();
  }, [requestMobileFullscreenAndLandscape]);

  const toggleFullscreen = useCallback(() => {
    if (typeof document === 'undefined') return;

    if (detectFullscreen()) {
      const doc = document as FullscreenDocument;
      try {
        if (doc.exitFullscreen) {
          void doc.exitFullscreen().catch(() => {});
        } else if (doc.webkitExitFullscreen) {
          void doc.webkitExitFullscreen();
        }
      } catch {
        // Silently ignored
      }
      return;
    }

    if (detectRealMobileDevice()) {
      requestMobileFullscreenAndLandscape();
      return;
    }

    const rootEl = document.documentElement as FullscreenElement;
    try {
      const req = rootEl.requestFullscreen
        ? rootEl.requestFullscreen()
        : rootEl.webkitRequestFullscreen
          ? rootEl.webkitRequestFullscreen()
          : null;
      if (req && typeof (req as Promise<void>).catch === 'function') {
        void (req as Promise<void>).catch(() => {});
      }
    } catch {
      // Silently ignored
    }
  }, [requestMobileFullscreenAndLandscape]);

  return {
    isRealMobile,
    isPortrait,
    shouldBlockPortrait: isRealMobile && isPortrait,
    isFullscreen,
    requestMobileFullscreenAndLandscape,
    toggleMobileFullscreen,
    toggleFullscreen,
  };
}
