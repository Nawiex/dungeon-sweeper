import { afterEach, describe, expect, it, vi } from 'vitest';
import { createFloor } from '../engine/gameEngine';
import type { GameEvent } from '../engine/types';
import { audioSystem } from '../engine/systems/audioSystem';
import { getGameplayEventSounds } from './gameplayAudio';

describe('gameplay audio routing', () => {
  const state = createFloor({ floor: 1, seed: 1, job: 'MAGE' });

  it('keeps personal pickup sounds local while Fortuna is global', () => {
    const remotePickup: GameEvent = {
      type: 'consumable_collected',
      heroId: 'remote',
      at: { row: 0, col: 0 },
      itemId: 'health_potion',
      itemName: 'Health Potion',
    };
    const localPickup = { ...remotePickup, heroId: 'local' };
    const remoteFortuna: GameEvent = {
      type: 'cleric_luck_triggered',
      heroId: 'remote',
      at: { row: 0, col: 0 },
      bonusDetail: 'bonus',
    };
    const remoteKey: GameEvent = {
      type: 'portal_seal_broken',
      at: { row: 0, col: 0 },
      heroId: 'remote',
      heroName: 'Ally',
      source: 'altar',
      sourceName: 'Ritual Altar',
      sealsBroken: 1,
      sealsTotal: 2,
      portalUnlocked: false,
    };

    expect(getGameplayEventSounds(remotePickup, state, 'local')).toEqual([]);
    expect(getGameplayEventSounds(localPickup, state, 'local')).toEqual(['loot_common']);
    expect(getGameplayEventSounds(remoteFortuna, state, 'local')).toEqual(['loot_rare']);
    expect(getGameplayEventSounds(remoteKey, state, 'local')).toEqual(['objective_complete']);
  });

  it('plays Dispel cleansing locally without leaking it to other players', () => {
    const remoteDispel: GameEvent = {
      type: 'ability_used',
      heroId: 'remote',
      abilityId: 'mage_dispel',
      abilityName: 'Dispel',
      at: { row: 0, col: 0 },
      detail: 'Trap purified',
      dispelTarget: 'trap',
    };

    expect(getGameplayEventSounds(remoteDispel, state, 'local')).toEqual([]);
    expect(getGameplayEventSounds({ ...remoteDispel, heroId: 'local' }, state, 'local')).toEqual([
      'power_cast',
      'cleanse',
    ]);
  });

  it('limits repeated playback of the same SFX to one per 70 ms', () => {
    class FakeAudio {
      static instances: FakeAudio[] = [];
      paused = true;
      ended = false;
      volume = 1;
      currentTime = 0;
      preload = '';
      playCount = 0;

      constructor(_src: string) {
        FakeAudio.instances.push(this);
      }

      play(): Promise<void> {
        this.playCount += 1;
        this.paused = false;
        return Promise.resolve();
      }
    }

    vi.stubGlobal('Audio', FakeAudio);
    const clock = vi.spyOn(performance, 'now').mockReturnValue(1000);
    audioSystem.playSfx('action_blocked');
    audioSystem.playSfx('action_blocked');
    expect(FakeAudio.instances).toHaveLength(1);
    expect(FakeAudio.instances[0].playCount).toBe(1);

    clock.mockReturnValue(1070);
    audioSystem.playSfx('action_blocked');
    expect(FakeAudio.instances).toHaveLength(2);
    expect(FakeAudio.instances[1].playCount).toBe(1);

    const wasMuted = audioSystem.getSettings().sfxMuted;
    try {
      if (!wasMuted) audioSystem.toggleSfxMute();
      audioSystem.playSfx('objective_complete');
      expect(FakeAudio.instances).toHaveLength(2);
    } finally {
      if (!wasMuted) audioSystem.toggleSfxMute();
    }
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
