import { getAudioPath } from '../config/assetManifest';
import type { MusicTrackId, SoundEffectId } from '../config/assetManifest';

export interface AudioSettings {
  musicVolume: number;
  sfxVolume: number;
  musicMuted: boolean;
  sfxMuted: boolean;
  unlocked: boolean;
}

type AudioListener = (settings: AudioSettings) => void;

const STORAGE_KEY = 'dungeon_sweeper_audio_v1';
const SFX_COOLDOWN_MS = 70;

const DEFAULT_SETTINGS: AudioSettings = {
  musicVolume: 0.42,
  sfxVolume: 0.72,
  musicMuted: false,
  sfxMuted: false,
  unlocked: false,
};

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

/**
 * Decoupled Audio Engine (zero React dependencies).
 * - Loads all replaceable .wav files strictly through `assetManifest.ts`.
 * - Respects browser autoplay policies (BGM unlocks cleanly on first user gesture).
 * - Independent Music & SFX volume + mute controls with localStorage persistence.
 */
class DungeonAudioSystem {
  private settings: AudioSettings;
  private bgmAudio: HTMLAudioElement | null = null;
  private currentTrackId: MusicTrackId | null = null;
  private pendingTrackId: MusicTrackId | null = 'bgm_exploration';
  private sfxPool = new Map<SoundEffectId, HTMLAudioElement[]>();
  private lastSfxAt = new Map<SoundEffectId, number>();
  private listeners = new Set<AudioListener>();
  private gestureAttached = false;

  constructor() {
    this.settings = this.loadPersistedSettings();
    this.attachAutoplayUnlockListeners();
  }

  private loadPersistedSettings(): AudioSettings {
    if (typeof window === 'undefined') return { ...DEFAULT_SETTINGS };
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULT_SETTINGS };
      const parsed = JSON.parse(raw) as Partial<AudioSettings>;
      return {
        musicVolume:
          typeof parsed.musicVolume === 'number'
            ? clamp01(parsed.musicVolume)
            : DEFAULT_SETTINGS.musicVolume,
        sfxVolume:
          typeof parsed.sfxVolume === 'number'
            ? clamp01(parsed.sfxVolume)
            : DEFAULT_SETTINGS.sfxVolume,
        musicMuted: Boolean(parsed.musicMuted),
        sfxMuted: Boolean(parsed.sfxMuted),
        unlocked: false,
      };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  private persistSettings(): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          musicVolume: this.settings.musicVolume,
          sfxVolume: this.settings.sfxVolume,
          musicMuted: this.settings.musicMuted,
          sfxMuted: this.settings.sfxMuted,
        }),
      );
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }

  private notify(): void {
    const snapshot = this.getSettings();
    for (const listener of this.listeners) {
      listener(snapshot);
    }
  }

  private attachAutoplayUnlockListeners(): void {
    if (typeof window === 'undefined' || this.gestureAttached) return;
    this.gestureAttached = true;

    const unlock = () => {
      this.unlockFromUserGesture();
      window.removeEventListener('pointerdown', unlock, true);
      window.removeEventListener('keydown', unlock, true);
    };

    window.addEventListener('pointerdown', unlock, true);
    window.addEventListener('keydown', unlock, true);
  }

  public unlockFromUserGesture(): void {
    if (this.settings.unlocked) return;
    this.settings = { ...this.settings, unlocked: true };
    if (this.pendingTrackId) {
      this.playMusic(this.pendingTrackId);
    }
    this.notify();
  }

  public getSettings(): AudioSettings {
    return { ...this.settings };
  }

  public subscribe(listener: AudioListener): () => void {
    this.listeners.add(listener);
    listener(this.getSettings());
    return () => {
      this.listeners.delete(listener);
    };
  }

  public playMusic(trackId: MusicTrackId = 'bgm_exploration'): void {
    if (typeof Audio === 'undefined') return;
    this.pendingTrackId = trackId;

    if (!this.bgmAudio || this.currentTrackId !== trackId) {
      if (this.bgmAudio) {
        this.bgmAudio.pause();
      }
      const audio = new Audio(getAudioPath(trackId));
      audio.loop = true;
      audio.preload = 'auto';
      this.bgmAudio = audio;
      this.currentTrackId = trackId;
    }

    this.applyBgmVolume();

    if (!this.settings.unlocked) {
      return;
    }

    if (this.settings.musicMuted || this.settings.musicVolume <= 0) {
      this.bgmAudio.pause();
      return;
    }

    if (this.bgmAudio.paused) {
      void this.bgmAudio.play().catch(() => {
        // Autoplay still locked; will retry on next gesture
      });
    }
  }

  public playSfx(soundId: SoundEffectId, delayMs = 0): void {
    if (typeof Audio === 'undefined') return;
    if (delayMs > 0 && typeof window !== 'undefined') {
      window.setTimeout(() => this.playSfx(soundId, 0), delayMs);
      return;
    }
    if (this.settings.sfxMuted || this.settings.sfxVolume <= 0) return;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const lastPlayedAt = this.lastSfxAt.get(soundId);
    if (lastPlayedAt !== undefined && now - lastPlayedAt < SFX_COOLDOWN_MS) return;
    this.lastSfxAt.set(soundId, now);

    let pool = this.sfxPool.get(soundId);
    if (!pool) {
      pool = [];
      this.sfxPool.set(soundId, pool);
    }

    let instance = pool.find((el) => el.paused || el.ended);
    if (!instance) {
      if (pool.length < 4) {
        instance = new Audio(getAudioPath(soundId));
        instance.preload = 'auto';
        pool.push(instance);
      } else {
        instance = pool[0];
      }
    }

    instance.volume = this.settings.sfxVolume;
    try {
      instance.currentTime = 0;
    } catch {
      // Ignore if metadata not loaded yet
    }
    void instance.play().catch(() => {
      // Fail silently if missing file or blocked autoplay
    });
  }

  private applyBgmVolume(): void {
    if (!this.bgmAudio) return;
    this.bgmAudio.volume = this.settings.musicMuted ? 0 : this.settings.musicVolume;
  }

  public setMusicVolume(volume: number): void {
    const next = clamp01(volume);
    this.settings = {
      ...this.settings,
      musicVolume: next,
      musicMuted: next <= 0 ? true : this.settings.musicMuted,
    };
    this.applyBgmVolume();
    if (this.settings.unlocked && !this.settings.musicMuted && next > 0) {
      this.playMusic(this.pendingTrackId ?? 'bgm_exploration');
    } else if (next <= 0 && this.bgmAudio) {
      this.bgmAudio.pause();
    }
    this.persistSettings();
    this.notify();
  }

  public setSfxVolume(volume: number): void {
    const next = clamp01(volume);
    this.settings = {
      ...this.settings,
      sfxVolume: next,
      sfxMuted: next <= 0 ? true : this.settings.sfxMuted,
    };
    this.persistSettings();
    this.notify();
  }

  public toggleMusicMute(): void {
    const nextMuted = !this.settings.musicMuted;
    this.settings = {
      ...this.settings,
      musicMuted: nextMuted,
      musicVolume:
        !nextMuted && this.settings.musicVolume <= 0
          ? DEFAULT_SETTINGS.musicVolume
          : this.settings.musicVolume,
    };
    this.applyBgmVolume();
    if (nextMuted) {
      this.bgmAudio?.pause();
    } else if (this.settings.unlocked) {
      this.playMusic(this.pendingTrackId ?? 'bgm_exploration');
    }
    this.persistSettings();
    this.notify();
  }

  public toggleSfxMute(): void {
    const nextMuted = !this.settings.sfxMuted;
    this.settings = {
      ...this.settings,
      sfxMuted: nextMuted,
      sfxVolume:
        !nextMuted && this.settings.sfxVolume <= 0
          ? DEFAULT_SETTINGS.sfxVolume
          : this.settings.sfxVolume,
    };
    this.persistSettings();
    this.notify();
  }

  public toggleAllMute(): void {
    const currentlyMuted =
      (this.settings.musicMuted || this.settings.musicVolume <= 0) &&
      (this.settings.sfxMuted || this.settings.sfxVolume <= 0);
    this.settings = {
      ...this.settings,
      musicMuted: !currentlyMuted,
      sfxMuted: !currentlyMuted,
      musicVolume:
        currentlyMuted && this.settings.musicVolume <= 0
          ? DEFAULT_SETTINGS.musicVolume
          : this.settings.musicVolume,
      sfxVolume:
        currentlyMuted && this.settings.sfxVolume <= 0
          ? DEFAULT_SETTINGS.sfxVolume
          : this.settings.sfxVolume,
    };
    this.applyBgmVolume();
    if (!currentlyMuted) {
      this.bgmAudio?.pause();
    } else if (this.settings.unlocked) {
      this.playMusic(this.pendingTrackId ?? 'bgm_exploration');
    }
    this.persistSettings();
    this.notify();
  }
}

export const audioSystem = new DungeonAudioSystem();
