import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { APP_VERSION, audioSystem } from '../engine';
import type { AudioSettings, LogCategory, RunLogEntry } from '../engine';
import { MAP_ZOOM_MAX, MAP_ZOOM_MIN } from '../hooks/useUiPreferences';
import type { HudSizePreset } from '../hooks/useUiPreferences';
import { useI18n } from '../i18n/I18nProvider';
import { GameTooltip } from './GameTooltip';
import { GoldCoinIcon } from './InventoryBar';
import { SIGNAL_PALETTE } from './signalPalette';

interface TopRightControlsProps {
  logCount: number;
  gold?: number;
  isLogOpen: boolean;
  isMultiplayer?: boolean;
  isTouchMode?: boolean;
  isFullscreen?: boolean;
  hudSize: HudSizePreset;
  heroCardCompact: boolean;
  mapZoom: number;
  onChangeHudSize: (size: HudSizePreset) => void;
  onChangeHeroCardCompact: (compact: boolean) => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetMapZoom: () => void;
  onToggleTouchMode?: () => void;
  onToggleFullscreen?: () => void;
  onToggleLog: () => void;
  onCloseLog?: () => void;
  onOpenTutorial: () => void;
  onRestart: () => void;
}

interface RunLogDrawerProps {
  isOpen: boolean;
  logs: readonly RunLogEntry[];
  onClose: () => void;
}

function LogBookIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 5.5 A2.5 2.5 0 0 1 6.5 3 H19 V21 H6.5 A2.5 2.5 0 0 1 4 18.5 Z" />
      <path d="M8 8 H15 M8 12 H15 M8 16 H12" />
    </svg>
  );
}

/** Monochrome linear SVG smartphone icon matching the toolbar stroke weight (replaces raw emoji 📱). */
function TouchDeviceIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="6.5" y="2.5" width="11" height="19" rx="2.5" />
      <line x1="10.5" y1="18" x2="13.5" y2="18" />
    </svg>
  );
}

function FullscreenLinearIcon({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {active ? (
        <>
          <path d="M8 3v3a2 2 0 0 1-2 2H3" />
          <path d="M21 8h-3a2 2 0 0 1-2-2V3" />
          <path d="M3 16h3a2 2 0 0 1 2 2v3" />
          <path d="M16 21v-3a2 2 0 0 1 2-2h3" />
        </>
      ) : (
        <>
          <path d="M3 8V5a2 2 0 0 1 2-2h3" />
          <path d="M16 3h3a2 2 0 0 1 2 2v3" />
          <path d="M21 16v3a2 2 0 0 1-2 2h-3" />
          <path d="M8 21H5a2 2 0 0 1-2-2v-3" />
        </>
      )}
    </svg>
  );
}

/** Linear SVG Door-with-Arrow LogOut icon replacing ambiguous ↻ reset symbol. */
function LogOutDoorIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  );
}

function AudioSpeakerIcon({ muted }: { muted: boolean }) {
  if (muted) {
    return (
      <svg
        viewBox="0 0 24 24"
        width="16"
        height="16"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
        <line x1="22" y1="9" x2="16" y2="15" />
        <line x1="16" y1="9" x2="22" y2="15" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7" />
      <path d="M19 5a10 10 0 0 1 0 14" />
    </svg>
  );
}

/**
 * Reusable 1-tap global Mute / Unmute button (persists via `audioSystem` / localStorage).
 * Used in HUD (`TopRightControls`), Main Menu, and Multiplayer Lobby.
 */
export function QuickMuteButton({
  variant = 'hud',
  className = '',
  disabledTooltip = false,
}: {
  variant?: 'hud' | 'menu';
  className?: string;
  disabledTooltip?: boolean;
}) {
  const { t } = useI18n();
  const tb = t.inGame.toolbar;
  const [audio, setAudio] = useState<AudioSettings>(() => audioSystem.getSettings());

  useEffect(() => {
    return audioSystem.subscribe(setAudio);
  }, []);

  const isAllMuted =
    (audio.musicMuted || audio.musicVolume <= 0) &&
    (audio.sfxMuted || audio.sfxVolume <= 0);
  const label = isAllMuted ? tb.audioUnmuteLabel : tb.audioMuteLabel;

  const buttonEl = (
    <button
      type="button"
      className={`${variant === 'hud' ? 'tr-btn is-icon-only' : 'quick-mute-btn'} ${
        isAllMuted ? 'is-muted' : ''
      } ${className}`.trim()}
      onClick={() => {
        audioSystem.unlockFromUserGesture();
        audioSystem.toggleAllMute();
      }}
      aria-pressed={isAllMuted}
      aria-label={label}
      title={label}
    >
      <AudioSpeakerIcon muted={isAllMuted} />
    </button>
  );

  if (variant === 'menu') {
    return buttonEl;
  }

  return (
    <GameTooltip
      title={label}
      category="action"
      badge={isAllMuted ? tb.audioMuted : 'ON'}
      description={tb.audioDesc}
      placement="bottom"
      alignRight
      disabled={disabledTooltip}
    >
      {buttonEl}
    </GameTooltip>
  );
}

function SettingsGearIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.05"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="3.2" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
    </svg>
  );
}

/**
 * Clean 4-button top-right floating toolbar:
 * 1. Bitácora (+ count)  2. 1-Tap Mute/Unmute  3. Ajustes (⚙)  |  4. Salir (🚪)
 */
export function TopRightControls({
  logCount,
  gold,
  isLogOpen,
  isMultiplayer = false,
  isTouchMode = false,
  isFullscreen = false,
  hudSize,
  heroCardCompact,
  mapZoom,
  onChangeHudSize,
  onChangeHeroCardCompact,
  onZoomIn,
  onZoomOut,
  onResetMapZoom,
  onToggleTouchMode,
  onToggleFullscreen,
  onToggleLog,
  onCloseLog,
  onOpenTutorial,
  onRestart,
}: TopRightControlsProps) {
  const { lang, setLang, t } = useI18n();
  const tb = t.inGame.toolbar;
  const st = t.inGame.settings;
  const h = t.inGame.hud;
  const [audio, setAudio] = useState<AudioSettings>(() => audioSystem.getSettings());
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isExitConfirmOpen, setIsExitConfirmOpen] = useState(false);
  const settingsRef = useRef<HTMLDivElement | null>(null);
  const exitRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return audioSystem.subscribe(setAudio);
  }, []);

  useEffect(() => {
    if (!isSettingsOpen && !isExitConfirmOpen) return undefined;
    const handleOutside = (event: PointerEvent) => {
      if (settingsRef.current && !settingsRef.current.contains(event.target as Node)) {
        setIsSettingsOpen(false);
      }
      if (exitRef.current && !exitRef.current.contains(event.target as Node)) {
        setIsExitConfirmOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsSettingsOpen(false);
        setIsExitConfirmOpen(false);
      }
    };
    window.addEventListener('pointerdown', handleOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('pointerdown', handleOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isExitConfirmOpen, isSettingsOpen]);

  const zoomPct = Math.round(mapZoom * 100);
  const canZoomOut = mapZoom > MAP_ZOOM_MIN + 0.005;
  const canZoomIn = mapZoom < MAP_ZOOM_MAX - 0.005;

  return (
    <div className="top-right-toolbar" aria-label={tb.logTitle}>
      {/* 0. Compact Gold badge (Mobile / Touch mode — shown just left of Bitácora) */}
      {gold !== undefined && (
        <div
          className={`tr-gold-pill ${isTouchMode ? 'is-touch-visible' : ''}`}
          aria-label={`${t.inGame.heroHud.goldTitle}: ${gold}`}
        >
          <GoldCoinIcon size={15} />
          <span className="tr-gold-val">{gold}</span>
        </div>
      )}

      {/* 1. Bitácora (+ event counter) */}
      <GameTooltip
        title={tb.logTitle}
        category="action"
        badge={tb.eventsCount(logCount)}
        description={tb.logTooltipDesc}
        placement="bottom"
        alignRight
        disabled={isTouchMode || isSettingsOpen}
      >
        <button
          type="button"
          className={`tr-btn is-log-toggle ${isLogOpen ? 'is-active' : ''}`}
          onClick={() => {
            setIsSettingsOpen(false);
            setIsExitConfirmOpen(false);
            onToggleLog();
          }}
          aria-expanded={isLogOpen}
          aria-label={tb.logTitle}
        >
          <LogBookIcon />
          <span className="tr-btn-label">{tb.logBtn}</span>
          <span className="tr-log-count">{logCount}</span>
        </button>
      </GameTooltip>

      {/* 2. 1-Tap Global Mute / Unmute Toggle (persists in localStorage) */}
      <QuickMuteButton variant="hud" disabledTooltip={isTouchMode || isSettingsOpen} />

      {/* 3. Settings Popover (⚙) */}
      <div className="audio-control-anchor" ref={settingsRef}>
        <GameTooltip
          title={st.btnTitle}
          category="action"
          description={st.btnDesc}
          placement="bottom"
          alignRight
          disabled={isSettingsOpen || isTouchMode}
        >
          <button
            type="button"
            className={`tr-btn is-icon-only is-settings-toggle ${isSettingsOpen ? 'is-active' : ''}`}
            onClick={() => {
              setIsExitConfirmOpen(false);
              setIsSettingsOpen((prev) => {
                const next = !prev;
                if (next) onCloseLog?.();
                return next;
              });
            }}
            aria-expanded={isSettingsOpen}
            aria-label={st.btnTitle}
          >
            <SettingsGearIcon />
          </button>
        </GameTooltip>

        <AnimatePresence>
          {isSettingsOpen && (
            <motion.div
              className="settings-popover-card"
              role="dialog"
              aria-label={st.title}
              initial={{ opacity: 0, y: -6, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.96 }}
              transition={{ duration: 0.13 }}
            >
              <div className="settings-popover-head">
                <span className="settings-popover-title">{st.title}</span>
                <button
                  type="button"
                  className="log-close-btn"
                  onClick={() => setIsSettingsOpen(false)}
                  aria-label={tb.cancel}
                >
                  ✕
                </button>
              </div>

              <div className="settings-popover-body">
                {/* Column 1: View & HUD + Audio */}
                <div className="settings-col-main">
                  <div className="settings-block">
                    <span className="settings-section-label">{st.sectionViewHud}</span>

                    <div className="settings-row">
                      <span className="settings-row-label">{st.hudSizeLabel}</span>
                      <div className="settings-segmented" role="group" aria-label={st.hudSizeLabel}>
                        {(['sm', 'md', 'lg'] as const).map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            className={`settings-seg-btn ${hudSize === preset ? 'is-active' : ''}`}
                            aria-pressed={hudSize === preset}
                            onClick={() => onChangeHudSize(preset)}
                          >
                            {preset === 'sm' ? 'S' : preset === 'md' ? 'M' : 'L'}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="settings-row">
                      <span className="settings-row-label">{st.mapZoomLabel}</span>
                      <div className="settings-zoom-controls">
                        <button
                          type="button"
                          className="settings-step-btn"
                          onClick={onZoomOut}
                          disabled={!canZoomOut}
                          aria-label="Zoom out"
                        >
                          −
                        </button>
                        <span className="settings-zoom-val">{zoomPct}%</span>
                        <button
                          type="button"
                          className="settings-step-btn"
                          onClick={onZoomIn}
                          disabled={!canZoomIn}
                          aria-label="Zoom in"
                        >
                          +
                        </button>
                        <button
                          type="button"
                          className="settings-reset-btn"
                          onClick={onResetMapZoom}
                          disabled={zoomPct === 100}
                        >
                          {st.resetBtn}
                        </button>
                      </div>
                    </div>

                    <div className="settings-row">
                      <span className="settings-row-label">{st.heroCardLabel}</span>
                      <div className="settings-segmented" role="group" aria-label={st.heroCardLabel}>
                        <button
                          type="button"
                          className={`settings-seg-btn ${!heroCardCompact ? 'is-active' : ''}`}
                          aria-pressed={!heroCardCompact}
                          onClick={() => onChangeHeroCardCompact(false)}
                        >
                          {st.heroCardFull}
                        </button>
                        <button
                          type="button"
                          className={`settings-seg-btn ${heroCardCompact ? 'is-active' : ''}`}
                          aria-pressed={heroCardCompact}
                          onClick={() => onChangeHeroCardCompact(true)}
                        >
                          {st.heroCardMini}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="settings-block">
                    <span className="settings-section-label">{st.sectionAudio}</span>

                    <div className="settings-audio-row">
                      <div className="settings-audio-top">
                        <span className="settings-row-label">{tb.audioMusic}</span>
                        <span className="audio-ch-pct">
                          {audio.musicMuted ? '0%' : `${Math.round(audio.musicVolume * 100)}%`}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={audio.musicMuted ? 0 : Math.round(audio.musicVolume * 100)}
                        onChange={(e) => {
                          const v = Number(e.target.value) / 100;
                          if (audio.musicMuted && v > 0) audioSystem.toggleMusicMute();
                          audioSystem.setMusicVolume(v);
                        }}
                        className="audio-slider settings-slider"
                        aria-label={tb.audioMusic}
                      />
                    </div>

                    <div className="settings-audio-row">
                      <div className="settings-audio-top">
                        <span className="settings-row-label">{tb.audioSfx}</span>
                        <span className="audio-ch-pct">
                          {audio.sfxMuted ? '0%' : `${Math.round(audio.sfxVolume * 100)}%`}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={audio.sfxMuted ? 0 : Math.round(audio.sfxVolume * 100)}
                        onChange={(e) => {
                          const v = Number(e.target.value) / 100;
                          if (audio.sfxMuted && v > 0) audioSystem.toggleSfxMute();
                          audioSystem.setSfxVolume(v);
                        }}
                        onMouseUp={() => audioSystem.playSfx('power_cast')}
                        className="audio-slider is-sfx settings-slider"
                        aria-label={tb.audioSfx}
                      />
                    </div>
                  </div>
                </div>

                {/* Column 2: Controls, Language & Help */}
                <div className="settings-col-side">
                  <div className="settings-block">
                    <span className="settings-section-label">{st.sectionControls}</span>

                    <div className="settings-row">
                      <span className="settings-row-label">{st.languageLabel}</span>
                      <div className="settings-segmented" role="group" aria-label={st.languageLabel}>
                        <button
                          type="button"
                          className={`settings-seg-btn ${lang === 'es' ? 'is-active' : ''}`}
                          aria-pressed={lang === 'es'}
                          onClick={() => setLang('es')}
                        >
                          ES
                        </button>
                        <button
                          type="button"
                          className={`settings-seg-btn ${lang === 'en' ? 'is-active' : ''}`}
                          aria-pressed={lang === 'en'}
                          onClick={() => setLang('en')}
                        >
                          EN
                        </button>
                      </div>
                    </div>

                    {onToggleTouchMode && (
                      <button
                        type="button"
                        className={`settings-toggle-btn ${isTouchMode ? 'is-active' : ''}`}
                        aria-pressed={isTouchMode}
                        onClick={onToggleTouchMode}
                      >
                        <span className="settings-toggle-left">
                          <TouchDeviceIcon />
                          <span>{st.touchModeLabel}</span>
                        </span>
                        <span className="settings-state-pill">
                          {isTouchMode ? st.stateOn : st.stateOff}
                        </span>
                      </button>
                    )}

                    {onToggleFullscreen && (
                      <button
                        type="button"
                        className={`settings-toggle-btn ${isFullscreen ? 'is-active' : ''}`}
                        aria-pressed={isFullscreen}
                        onClick={onToggleFullscreen}
                      >
                        <span className="settings-toggle-left">
                          <FullscreenLinearIcon active={isFullscreen} />
                          <span>{st.fullscreenLabel}</span>
                        </span>
                        <span className="settings-state-pill">
                          {isFullscreen ? st.stateOn : st.stateOff}
                        </span>
                      </button>
                    )}

                    <button
                      type="button"
                      className="settings-tutorial-btn"
                      onClick={() => {
                        setIsSettingsOpen(false);
                        onOpenTutorial();
                      }}
                    >
                      <span className="settings-q-badge" aria-hidden="true">?</span>
                      <span>{st.tutorialBtn}</span>
                    </button>
                  </div>

                  {/* Radar Color Reference (moved out of active HUD) */}
                  <div className="settings-block is-radar-ref">
                    <span className="settings-section-label">{st.sectionRadar}</span>
                    <div className="settings-radar-primaries">
                      <span className="srr-chip">
                        <span className="srr-dot" style={{ backgroundColor: SIGNAL_PALETTE.red.fill }} />
                        <span>{h.legendMobile.red}</span>
                      </span>
                      <span className="srr-chip">
                        <span className="srr-dot" style={{ backgroundColor: SIGNAL_PALETTE.yellow.fill }} />
                        <span>{h.legendMobile.yellow}</span>
                      </span>
                      <span className="srr-chip">
                        <span className="srr-dot" style={{ backgroundColor: SIGNAL_PALETTE.blue.fill }} />
                        <span>{h.legendMobile.blue}</span>
                      </span>
                    </div>
                    <div className="settings-radar-mixes">
                      <div className="srr-mix-row">
                        <span className="srr-dot" style={{ backgroundColor: SIGNAL_PALETTE.orange.fill }} />
                        <span>{h.mixOrange}</span>
                      </div>
                      <div className="srr-mix-row">
                        <span className="srr-dot" style={{ backgroundColor: SIGNAL_PALETTE.purple.fill }} />
                        <span>{h.mixPurple}</span>
                      </div>
                      <div className="srr-mix-row">
                        <span className="srr-dot" style={{ backgroundColor: SIGNAL_PALETTE.green.fill }} />
                        <span>{h.mixGreen}</span>
                      </div>
                      <div className="srr-mix-row">
                        <span className="srr-dot is-white" style={{ backgroundColor: SIGNAL_PALETTE.white.fill }} />
                        <span>{h.mixWhite}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="settings-version-footer">
                Dungeon Sweeper · v{APP_VERSION}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Subtle vertical divider separating utilities from Exit Dungeon */}
      <span className="tr-divider" aria-hidden="true" />

      {/* 4. Exit Dungeon Button (Door-with-Arrow SVG + red subtle border + confirmation popover) */}
      <div className="audio-control-anchor" ref={exitRef}>
        <GameTooltip
          title={isMultiplayer ? tb.exitTitleMp : tb.exitTitleSp}
          category="action"
          description={isMultiplayer ? tb.exitTooltipMp : tb.exitTooltipSp}
          placement="bottom"
          alignRight
          disabled={isExitConfirmOpen || isTouchMode || isSettingsOpen}
        >
          <button
            type="button"
            className={`tr-btn is-icon-only is-exit-door ${isExitConfirmOpen ? 'is-active' : ''}`}
            onClick={() => {
              setIsSettingsOpen(false);
              setIsExitConfirmOpen((prev) => !prev);
            }}
            aria-expanded={isExitConfirmOpen}
            aria-label={isMultiplayer ? tb.exitTitleMp : tb.exitTitleSp}
          >
            <LogOutDoorIcon />
          </button>
        </GameTooltip>

        <AnimatePresence>
          {isExitConfirmOpen && (
            <motion.div
              className="abandon-confirm-popover"
              role="dialog"
              aria-label={tb.exitConfirmTitle}
              initial={{ opacity: 0, y: -6, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.96 }}
              transition={{ duration: 0.13 }}
            >
              <strong>{tb.exitConfirmTitle}</strong>
              <p>{isMultiplayer ? tb.exitConfirmDescMp : tb.exitConfirmDescSp}</p>
              <div className="abandon-confirm-actions">
                <button
                  type="button"
                  className="abandon-cancel-btn"
                  onClick={() => setIsExitConfirmOpen(false)}
                >
                  {tb.cancel}
                </button>
                <button
                  type="button"
                  className="abandon-go-btn"
                  onClick={() => {
                    setIsExitConfirmOpen(false);
                    onRestart();
                  }}
                >
                  {tb.confirmExit}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

const CATEGORY_CLASS: Record<LogCategory, string> = {
  combat: 'is-combat',
  perception: 'is-perception',
  trap: 'is-trap',
  loot: 'is-loot',
};

/** Slide-over overlay panel for the decoupled run log history (hidden by default). */
export function RunLogPanel({ isOpen, logs, onClose }: RunLogDrawerProps) {
  const { t } = useI18n();
  const tb = t.inGame.toolbar;
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [logs.length, isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.aside
          className="log-drawer-overlay"
          aria-label={tb.logTitle}
          initial={{ x: 340, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 340, opacity: 0 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
        >
          <div className="log-panel-header">
            <div>
              <h2 className="log-panel-title">{tb.logTitle}</h2>
              <span className="log-panel-sub">{tb.logSub}</span>
            </div>
            <div className="log-header-right">
              <span className="log-count-pill">{logs.length}</span>
              <button
                type="button"
                className="log-close-btn"
                onClick={onClose}
                aria-label={t.mp.closeNoticeAria}
              >
                ✕
              </button>
            </div>
          </div>

          <div className="log-entries-scroll">
            {logs.map((entry) => {
              const catClass = CATEGORY_CLASS[entry.category];
              const catLabel = tb.logCategories[entry.category];
              return (
                <div key={entry.id} className={`log-entry ${catClass}`}>
                  <div className="log-entry-top">
                    <span className={`log-cat-tag ${catClass}`}>{catLabel}</span>
                    <span className="log-meta-turn">
                      {t.inGame.hud.floorWord[0]}
                      {entry.floor} · T{entry.turn}
                    </span>
                  </div>
                  <p className="log-entry-msg">{entry.message}</p>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
