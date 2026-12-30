import { afterEach, describe, expect, it, vi } from 'vitest';
import { createFloor } from '../engine/gameEngine';
import type { GameEvent } from '../engine/types';
import { audioSystem } from '../engine/systems/audioSystem';
import { getGameplayEventSoundCues, getGameplayEventSounds } from './gameplayAudio';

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

  it('v0.14.15: routes personal coin_gain SFX on shop_sold, gold_collected, and gold-yielding actions with 90ms overlap delay', () => {
    const shopSoldRemote: GameEvent = {
      type: 'shop_sold',
      heroId: 'remote',
      itemId: 'health_potion',
      itemName: 'Health Potion',
      goldEarned: 7,
      totalGold: 27,
    };
    const shopSoldLocal: GameEvent = { ...shopSoldRemote, heroId: 'local' };
    expect(getGameplayEventSounds(shopSoldRemote, state, 'local')).toEqual([]);
    expect(getGameplayEventSoundCues(shopSoldLocal, state, 'local')).toEqual([
      { soundId: 'coin_gain', delayMs: 0 },
    ]);

    const goldRemote: GameEvent = {
      type: 'gold_collected',
      heroId: 'remote',
      at: { row: 0, col: 0 },
      amount: 12,
      totalGold: 32,
    };
    expect(getGameplayEventSounds(goldRemote, state, 'local')).toEqual([]);
    expect(getGameplayEventSoundCues({ ...goldRemote, heroId: 'local' }, state, 'local')).toEqual([
      { soundId: 'coin_gain', delayMs: 0 },
    ]);

    const combatNoGold: GameEvent = {
      type: 'combat_victory',
      heroId: 'local',
      from: { row: 0, col: 0 },
      at: { row: 0, col: 1 },
      monsterName: 'Slime',
      visualId: 'slime',
      tier: 1,
      xpGained: 10,
      goldGained: 0,
    };
    expect(getGameplayEventSoundCues(combatNoGold, state, 'local')).toEqual([
      { soundId: 'combat_win', delayMs: 0 },
    ]);
    expect(
      getGameplayEventSoundCues({ ...combatNoGold, goldGained: 6 }, state, 'local'),
    ).toEqual([
      { soundId: 'combat_win', delayMs: 0 },
      { soundId: 'coin_gain', delayMs: 90 },
    ]);

    const trapNoGold: GameEvent = {
      type: 'trap_disarmed',
      heroId: 'local',
      at: { row: 1, col: 0 },
      xpGained: 3,
      remainingLockpicks: 2,
    };
    expect(getGameplayEventSoundCues(trapNoGold, state, 'local')).toEqual([
      { soundId: 'disarm_success', delayMs: 0 },
    ]);
    expect(
      getGameplayEventSoundCues({ ...trapNoGold, goldGained: 4 }, state, 'local'),
    ).toEqual([
      { soundId: 'disarm_success', delayMs: 0 },
      { soundId: 'coin_gain', delayMs: 90 },
    ]);
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
