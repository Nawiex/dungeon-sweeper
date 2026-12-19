import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { audioSystem } from '../engine';
import type { AudioSettings, LogCategory, RunLogEntry } from '../engine';
import { useI18n } from '../i18n/I18nProvider';
import { GameTooltip } from './GameTooltip';

interface TopRightControlsProps {
  logCount: number;
  isLogOpen: boolean;
  isMultiplayer?: boolean;
  isTouchMode?: boolean;
  isRealMobile?: boolean;
  isFullscreen?: boolean;
  onToggleTouchMode?: () => void;
  onToggleFullscreen?: () => void;
  onToggleLog: () => void;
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
 * Top-right floating toolbar with unified monochrome linear SVG icons,
 * right-aligned tooltips (never clipped), subtle divider, and LogOut door button with confirmation.
 */
export function TopRightControls({
  logCount,
  isLogOpen,
  isMultiplayer = false,
  isTouchMode = false,
  isRealMobile = false,
  isFullscreen = false,
  onToggleTouchMode,
  onToggleFullscreen,
  onToggleLog,
  onOpenTutorial,
  onRestart,
}: TopRightControlsProps) {
  const { t } = useI18n();
  const tb = t.inGame.toolbar;
  const [audio, setAudio] = useState<AudioSettings>(() => audioSystem.getSettings());
  const [isAudioOpen, setIsAudioOpen] = useState(false);
  const [isExitConfirmOpen, setIsExitConfirmOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const exitRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return audioSystem.subscribe(setAudio);
  }, []);

  useEffect(() => {
    if (!isAudioOpen && !isExitConfirmOpen) return undefined;
    const handleOutside = (event: PointerEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setIsAudioOpen(false);
      }
      if (exitRef.current && !exitRef.current.contains(event.target as Node)) {
        setIsExitConfirmOpen(false);
      }
    };
    window.addEventListener('pointerdown', handleOutside);
    return () => window.removeEventListener('pointerdown', handleOutside);
  }, [isAudioOpen, isExitConfirmOpen]);

  const isAllMuted =
    (audio.musicMuted || audio.musicVolume <= 0) &&
    (audio.sfxMuted || audio.sfxVolume <= 0);

  return (
    <div className="top-right-toolbar" aria-label={tb.logTitle}>
      <GameTooltip
        title={tb.logTitle}
        category="action"
        badge={tb.eventsCount(logCount)}
        description={tb.logTooltipDesc}
        placement="bottom"
        alignRight
        disabled={isTouchMode}
      >
        <button
          type="button"
          className={`tr-btn is-log-toggle ${isLogOpen ? 'is-active' : ''}`}
          onClick={onToggleLog}
          aria-expanded={isLogOpen}
          aria-label={tb.logTitle}
        >
          <LogBookIcon />
          <span className="tr-btn-label">{tb.logBtn}</span>
          <span className="tr-log-count">{logCount}</span>
        </button>
      </GameTooltip>

      {isRealMobile && onToggleFullscreen && (
        <button
          type="button"
          className={`tr-btn is-icon-only is-fullscreen-toggle ${isFullscreen ? 'is-active' : ''}`}
          onClick={onToggleFullscreen}
          aria-pressed={isFullscreen}
          aria-label="Fullscreen"
        >
          <FullscreenLinearIcon active={isFullscreen} />
        </button>
      )}

      {onToggleTouchMode && (
        <GameTooltip
          title={tb.touchTitle}
          category="action"
          badge={isTouchMode ? tb.touchActive : tb.touchPc}
          description={tb.touchDesc}
          placement="bottom"
          alignRight
          disabled={isTouchMode}
        >
          <button
            type="button"
            className={`tr-btn is-icon-only is-touch-toggle ${isTouchMode ? 'is-active' : ''}`}
            onClick={onToggleTouchMode}
            aria-pressed={isTouchMode}
            aria-label={tb.touchTitle}
          >
            <TouchDeviceIcon />
          </button>
        </GameTooltip>
      )}

      <GameTooltip
        title={tb.tutorialTitle}
        category="action"
        badge={t.menu.tutorial}
        description={tb.tutorialDesc}
        placement="bottom"
        alignRight
        disabled={isTouchMode}
      >
        <button
          type="button"
          className="tr-btn is-icon-only"
          onClick={onOpenTutorial}
          aria-label={tb.tutorialTitle}
        >
          <span className="tr-q-glyph">?</span>
        </button>
      </GameTooltip>

      {/* Audio Volume & Mute Control Popover */}
      <div className="audio-control-anchor" ref={popoverRef}>
        <GameTooltip
          title={tb.audioTitle}
          category="action"
          badge={isAllMuted ? tb.audioMuted : `${Math.round(audio.musicVolume * 100)}%`}
          description={tb.audioDesc}
          placement="bottom"
          alignRight
          disabled={isAudioOpen || isTouchMode}
        >
          <button
            type="button"
            className={`tr-btn is-icon-only ${isAudioOpen ? 'is-active' : ''} ${
              isAllMuted ? 'is-muted' : ''
            }`}
            onClick={() => {
              audioSystem.unlockFromUserGesture();
              setIsExitConfirmOpen(false);
              setIsAudioOpen((prev) => !prev);
            }}
            aria-expanded={isAudioOpen}
            aria-label={tb.audioTitle}
          >
            <AudioSpeakerIcon muted={isAllMuted} />
          </button>
        </GameTooltip>

        <AnimatePresence>
          {isAudioOpen && (
            <motion.div
              className="audio-popover-card"
              role="dialog"
              aria-label={tb.audioTitle}
              initial={{ opacity: 0, y: -6, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.96 }}
              transition={{ duration: 0.13 }}
            >
              <div className="audio-pop-header">
                <span className="audio-pop-title">{tb.audioTitle.toUpperCase()}</span>
                <button
                  type="button"
                  className="audio-mute-all-btn"
                  onClick={() => audioSystem.toggleAllMute()}
                >
                  {isAllMuted ? tb.audioUnmuteAll : tb.audioMuteAll}
                </button>
              </div>

              <div className="audio-channel-row">
                <div className="audio-ch-top">
                  <button
                    type="button"
                    className={`audio-ch-mute ${audio.musicMuted ? 'is-muted' : ''}`}
                    onClick={() => audioSystem.toggleMusicMute()}
                  >
                    {tb.audioMusic}
                  </button>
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
                  className="audio-slider"
                  aria-label={tb.audioMusic}
                />
              </div>

              <div className="audio-channel-row">
                <div className="audio-ch-top">
                  <button
                    type="button"
                    className={`audio-ch-mute ${audio.sfxMuted ? 'is-muted' : ''}`}
                    onClick={() => audioSystem.toggleSfxMute()}
                  >
                    {tb.audioSfx}
                  </button>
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
                  className="audio-slider is-sfx"
                  aria-label={tb.audioSfx}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Subtle vertical divider separating harmless utilities from Exit Dungeon */}
      <span className="tr-divider" aria-hidden="true" />

      {/* Exit Dungeon Button (Door-with-Arrow SVG + red subtle border + confirmation popover) */}
      <div className="audio-control-anchor" ref={exitRef}>
        <GameTooltip
          title={isMultiplayer ? tb.exitTitleMp : tb.exitTitleSp}
          category="action"
          description={isMultiplayer ? tb.exitTooltipMp : tb.exitTooltipSp}
          placement="bottom"
          alignRight
          disabled={isExitConfirmOpen || isTouchMode}
        >
          <button
            type="button"
            className={`tr-btn is-icon-only is-exit-door ${isExitConfirmOpen ? 'is-active' : ''}`}
            onClick={() => {
              setIsAudioOpen(false);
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
