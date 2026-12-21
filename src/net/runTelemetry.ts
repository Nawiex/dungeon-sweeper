import type { RunTelemetryPayload } from '../engine/netProtocol';

export function sendRunTelemetry(payload: RunTelemetryPayload): void {
  const url = import.meta.env.VITE_TELEMETRY_URL?.trim();
  if (!url) return;

  try {
    void fetch(url, {
      method: 'POST',
      mode: 'no-cors',
      keepalive: true,
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
    }).catch(() => undefined);
  } catch {
    // Telemetry must not affect gameplay, including when the browser is offline.
  }
}
