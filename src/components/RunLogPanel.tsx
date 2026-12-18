import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { audioSystem } from '../engine';
import type { AudioSettings, LogCategory, RunLogEntry } from '../engine';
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

const CATEGORY_META: Record<LogCategory, { label: string; className: string }> = {
  combat: { label: 'Combate', className: 'is-combat' },
  perception: { label: 'Percepción', className: 'is-perception' },
  trap: { label: 'Trampa', className: 'is-trap' },
  loot: { label: 'Botín', className: 'is-loot' },
};

function LogBookIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 5.5 A2.5 2.5 0 0 1 6.5 3 H19 V21 H6.5 A2.5 2.5 0 0 1 4 18.5 Z" />
      <path d="M8 8 H15 M8 12 H15 M8 16 H12" />
    </svg>
  );
}

function ResetIcon() {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5" />
    </svg>
  );
}

function AudioSpeakerIcon({ muted }: { muted: boolean }) {
  if (muted) {
    return (
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
        <line x1="22" y1="9" x2="16" y2="15" />
        <line x1="16" y1="9" x2="22" y2="15" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7" />
      <path d="M19 5a10 10 0 0 1 0 14" />
    </svg>
  );
}

/** Top-right floating toolbar: Logs drawer toggle, Tutorial (?), Audio Mixer/Mute, and Restart. */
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
  const [audio, setAudio] = useState<AudioSettings>(() => audioSystem.getSettings());
  const [isAudioOpen, setIsAudioOpen] = useState(false);
  const [isAbandonConfirmOpen, setIsAbandonConfirmOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const abandonRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return audioSystem.subscribe(setAudio);
  }, []);

  useEffect(() => {
    if (!isAudioOpen && !isAbandonConfirmOpen) return undefined;
    const handleOutside = (event: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setIsAudioOpen(false);
      }
      if (abandonRef.current && !abandonRef.current.contains(event.target as Node)) {
        setIsAbandonConfirmOpen(false);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    return () => window.removeEventListener('mousedown', handleOutside);
  }, [isAudioOpen, isAbandonConfirmOpen]);

  const isAllMuted =
    (audio.musicMuted || audio.musicVolume <= 0) &&
    (audio.sfxMuted || audio.sfxVolume <= 0);

  return (
    <div className="top-right-toolbar" aria-label="Controles rápidos">
      <GameTooltip
        title="Bitácora de Expedición"
        category="action"
        badge={`${logCount} eventos`}
        description="Despliega u oculta el historial completo de combate, percepción, trampas y botín de esta run."
        placement="bottom"
      >
        <button
          type="button"
          className={`tr-btn is-log-toggle ${isLogOpen ? 'is-active' : ''}`}
          onClick={onToggleLog}
          aria-expanded={isLogOpen}
          aria-label="Desplegar u ocultar bitácora"
        >
          <LogBookIcon />
          <span className="tr-btn-label">Bitácora</span>
          <span className="tr-log-count">{logCount}</span>
        </button>
      </GameTooltip>

      {isRealMobile && onToggleFullscreen && (
        <button
          type="button"
          className={`tr-btn is-icon-only is-fullscreen-toggle ${isFullscreen ? 'is-active' : ''}`}
          onClick={onToggleFullscreen}
          aria-pressed={isFullscreen}
          aria-label={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa horizontal'}
          title={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
        >
          <span aria-hidden="true" style={{ fontSize: '0.96rem', lineHeight: 1 }}>
            ⛶
          </span>
        </button>
      )}

      {onToggleTouchMode && (
        <GameTooltip
          title="Modo Táctil (Móvil / Tablet)"
          category="action"
          badge={isTouchMode ? 'Activo' : 'PC'}
          description="Activa o desactiva la cruceta virtual (D-Pad), el clúster radial de habilidades y el inventario táctil."
          placement="bottom"
        >
          <button
            type="button"
            className={`tr-btn is-icon-only is-touch-toggle ${isTouchMode ? 'is-active' : ''}`}
            onClick={onToggleTouchMode}
            aria-pressed={isTouchMode}
            aria-label="Activar o desactivar modo táctil"
          >
            <span aria-hidden="true" style={{ fontSize: '0.96rem', lineHeight: 1 }}>
              📱
            </span>
          </button>
        </GameTooltip>
      )}

      <GameTooltip
        title="Cómo Jugar"
        category="action"
        badge="Tutorial"
        description="Abre la guía ilustrada de colores 3×3, controles, percepción y clases."
        placement="bottom"
      >
        <button
          type="button"
          className="tr-btn is-icon-only"
          onClick={onOpenTutorial}
          aria-label="Abrir tutorial"
        >
          <span className="tr-q-glyph">?</span>
        </button>
      </GameTooltip>

      {/* Audio Volume & Mute Control Popover */}
      <div className="audio-control-anchor" ref={popoverRef}>
        <GameTooltip
          title="Audio (Música y SFX)"
          category="action"
          badge={isAllMuted ? 'Silenciado' : `BGM ${Math.round(audio.musicVolume * 100)}%`}
          description="Ajusta el volumen o silencia por separado la música de exploración y los efectos de sonido."
          placement="bottom"
          disabled={isAudioOpen}
        >
          <button
            type="button"
            className={`tr-btn is-icon-only ${isAudioOpen ? 'is-active' : ''} ${
              isAllMuted ? 'is-muted' : ''
            }`}
            onClick={() => {
              audioSystem.unlockFromUserGesture();
              setIsAudioOpen((prev) => !prev);
            }}
            aria-expanded={isAudioOpen}
            aria-label="Controles de volumen y silencio"
          >
            <AudioSpeakerIcon muted={isAllMuted} />
          </button>
        </GameTooltip>

        <AnimatePresence>
          {isAudioOpen && (
            <motion.div
              className="audio-popover-card"
              role="dialog"
              aria-label="Mezclador de audio"
              initial={{ opacity: 0, y: -8, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.95 }}
              transition={{ duration: 0.14 }}
            >
              <div className="audio-pop-header">
                <span className="audio-pop-title">AUDIO</span>
                <button
                  type="button"
                  className="audio-mute-all-btn"
                  onClick={() => audioSystem.toggleAllMute()}
                >
                  {isAllMuted ? 'Activar todo' : 'Silenciar todo'}
                </button>
              </div>

              {/* Music Channel */}
              <div className="audio-channel-row">
                <div className="audio-ch-top">
                  <button
                    type="button"
                    className={`audio-ch-mute ${audio.musicMuted ? 'is-muted' : ''}`}
                    onClick={() => audioSystem.toggleMusicMute()}
                  >
                    {audio.musicMuted ? '🔇' : '🎵'} Música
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
                  aria-label="Volumen de música"
                />
              </div>

              {/* SFX Channel */}
              <div className="audio-channel-row">
                <div className="audio-ch-top">
                  <button
                    type="button"
                    className={`audio-ch-mute ${audio.sfxMuted ? 'is-muted' : ''}`}
                    onClick={() => audioSystem.toggleSfxMute()}
                  >
                    {audio.sfxMuted ? '🔇' : '🔊'} Efectos (SFX)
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
                  aria-label="Volumen de efectos de sonido"
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {isMultiplayer ? (
        <div className="audio-control-anchor" ref={abandonRef}>
          <GameTooltip
            title="Abandonar Partida"
            category="action"
            badge="Salir LAN"
            description="Te retira inmediatamente de la partida cooperativa (sin bloquear al equipo ni esperar 60s) y regresa al Menú Principal."
            placement="bottom"
            disabled={isAbandonConfirmOpen}
          >
            <button
              type="button"
              className={`tr-btn is-abandon ${isAbandonConfirmOpen ? 'is-active' : ''}`}
              onClick={() => setIsAbandonConfirmOpen((prev) => !prev)}
              aria-expanded={isAbandonConfirmOpen}
              aria-label="Abandonar partida cooperativa"
            >
              <span>Abandonar</span>
            </button>
          </GameTooltip>

          <AnimatePresence>
            {isAbandonConfirmOpen && (
              <motion.div
                className="abandon-confirm-popover"
                role="dialog"
                aria-label="Confirmar abandono de partida"
                initial={{ opacity: 0, y: -8, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.95 }}
                transition={{ duration: 0.14 }}
              >
                <strong>¿Abandonar la partida?</strong>
                <p>
                  Saldrás de inmediato, se liberará tu casilla y tu equipo podrá seguir explorando sin bloqueos.
                </p>
                <div className="abandon-confirm-actions">
                  <button
                    type="button"
                    className="abandon-cancel-btn"
                    onClick={() => setIsAbandonConfirmOpen(false)}
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    className="abandon-go-btn"
                    onClick={() => {
                      setIsAbandonConfirmOpen(false);
                      onRestart();
                    }}
                  >
                    Confirmar
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ) : (
        <GameTooltip
          title="Nueva Expedición"
          category="action"
          badge="Tecla R"
          description="Abandona la partida actual y abre el selector de Héroe y Job desde el Piso 01."
          placement="bottom"
        >
          <button
            type="button"
            className="tr-btn is-icon-only is-restart"
            onClick={onRestart}
            aria-label="Reiniciar expedición"
          >
            <ResetIcon />
          </button>
        </GameTooltip>
      )}
    </div>
  );
}

/** Slide-over overlay panel for the decoupled run log history (hidden by default). */
export function RunLogPanel({ isOpen, logs, onClose }: RunLogDrawerProps) {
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
          aria-label="Bitácora de la run"
          initial={{ x: 340, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 340, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 360, damping: 32 }}
        >
          <div className="log-panel-header">
            <div>
              <h2 className="log-panel-title">Bitácora</h2>
              <span className="log-panel-sub">Historial completo de la run</span>
            </div>
            <div className="log-header-right">
              <span className="log-count-pill">{logs.length}</span>
              <button
                type="button"
                className="log-close-btn"
                onClick={onClose}
                aria-label="Cerrar bitácora"
              >
                ✕
              </button>
            </div>
          </div>

          <div className="log-entries-scroll">
            {logs.map((entry) => {
              const meta = CATEGORY_META[entry.category];
              return (
                <div key={entry.id} className={`log-entry ${meta.className}`}>
                  <div className="log-entry-top">
                    <span className={`log-cat-tag ${meta.className}`}>{meta.label}</span>
                    <span className="log-meta-turn">
                      P{entry.floor} · T{entry.turn}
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
