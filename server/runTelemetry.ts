import type { RunTelemetryPayload } from '../src/engine/netProtocol';

export function sendRunTelemetry(payload: RunTelemetryPayload): void {
  const url = process.env.TELEMETRY_URL?.trim();
  if (!url) return;

  try {
    void fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
    }).catch(() => undefined);
  } catch {
    // Telemetry failures must never affect multiplayer gameplay.
  }
}
