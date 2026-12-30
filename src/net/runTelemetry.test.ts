import { afterEach, describe, expect, it, vi } from 'vitest';
import type { RunTelemetryPayload } from '../engine/netProtocol';
import { sendRunTelemetry as sendClientRunTelemetry } from './runTelemetry';
import { sendRunTelemetry as sendServerRunTelemetry } from '../../server/runTelemetry';

const payload: RunTelemetryPayload = {
  appVersion: '0.14.16',
  mode: 'SP',
  expedition_length: 'SHORT',
  player_count: 1,
  classes: ['MAGE'],
  players: [{ nick: 'Test', job: 'MAGE' }],
  floor_reached: 1,
  level_reached: 1,
  outcome: 'ABANDONED',
  death_cause: null,
  duration_sec: 0,
  device: 'desktop',
};

describe('run telemetry', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('does not make a network request when either webhook URL is unset', () => {
    vi.stubEnv('VITE_TELEMETRY_URL', '');
    vi.stubEnv('TELEMETRY_URL', '');
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    expect(() => {
      sendClientRunTelemetry(payload);
      sendServerRunTelemetry(payload);
    }).not.toThrow();
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
