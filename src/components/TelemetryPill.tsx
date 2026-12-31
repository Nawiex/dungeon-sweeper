import { useI18n } from '../i18n/I18nProvider';

interface TelemetryPillProps {
  mapZoom: number;
  onResetMapZoom: () => void;
  isMultiplayer?: boolean;
  pingMs?: number | null;
}

/**
 * Discrete telemetry micro-pill rendered directly BELOW the unified Hero Frame
 * (well above the virtual D-Pad on mobile landscape).
 * - Shows zoom reset button (`123% ↺`) ONLY when zoom !== 100%.
 * - Shows network ping (`● 42 ms`) ONLY in Multiplayer.
 * - Completely hidden in Single Player at 100% zoom.
 */
export function TelemetryPill({
  mapZoom,
  onResetMapZoom,
  isMultiplayer = false,
  pingMs = null,
}: TelemetryPillProps) {
  const { t } = useI18n();
  const zoomPct = Math.round(mapZoom * 100);
  const showZoom = zoomPct !== 100;
  const showPing = isMultiplayer;

  if (!showZoom && !showPing) {
    return null;
  }

  const pingToneClass =
    pingMs === null
      ? 'is-pending'
      : pingMs < 100
        ? 'is-good'
        : pingMs < 190
          ? 'is-warn'
          : 'is-bad';

  return (
    <div className="hud-telemetry-pill is-under-hero" aria-live="off">
      {showZoom && (
        <button
          type="button"
          className="htp-zoom-btn"
          onClick={onResetMapZoom}
          title={t.inGame.hud.zoomResetTooltip}
          aria-label={`${zoomPct}% — ${t.inGame.hud.zoomResetTooltip}`}
        >
          <span>{zoomPct}%</span>
          <span aria-hidden="true">↺</span>
        </button>
      )}

      {showZoom && showPing && (
        <span className="htp-sep" aria-hidden="true">
          ·
        </span>
      )}

      {showPing && (
        <span
          className={`htp-ping ${pingToneClass}`}
          title={t.inGame.hud.pingTitle}
          aria-label={pingMs !== null ? `${pingMs} ms` : '-- ms'}
        >
          <span className="htp-ping-dot" aria-hidden="true" />
          <span>{pingMs !== null ? `${pingMs} ms` : '-- ms'}</span>
        </span>
      )}
    </div>
  );
}
