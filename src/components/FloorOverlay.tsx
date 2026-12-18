import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { getJobDefinition } from '../engine';
import type { CampfireSupplyId, GameState } from '../engine';

interface FloorOverlayProps {
  state: GameState;
  isMultiplayer?: boolean;
  isHost?: boolean;
  onChooseStartingSupply: (supplyId: CampfireSupplyId) => void;
  onChooseCampfire: (supplyId: CampfireSupplyId) => void;
  onMinimizeDeath?: () => void;
  onRestartRun: () => void;
}

export function FloorOverlay({
  state,
  isMultiplayer = false,
  isHost = true,
  onChooseStartingSupply,
  onChooseCampfire,
  onMinimizeDeath,
  onRestartRun,
}: FloorOverlayProps) {
  const isStartingSupply = state.status === 'starting_supply';
  const isCleared = state.status === 'floor_cleared';
  const jobDef = getJobDefinition(state.hero.job);

  // Hito 8F Anti-Accident Selection: clicking/tapping a card selects it; explicit "Elegir" button confirms!
  const [selectedSupplyId, setSelectedSupplyId] = useState<CampfireSupplyId | null>(null);

  const choicesKey = state.campfireChoices.map((c) => c.id).join('|');
  useEffect(() => {
    setSelectedSupplyId(null);
  }, [state.status, state.floor, choicesKey]);

  const onPick = isStartingSupply ? onChooseStartingSupply : onChooseCampfire;
  const alreadyPickedMp = isMultiplayer && isCleared && state.hero.campfirePicked;

  // Keyboard support: 1-3 select card, Enter confirms selected card
  useEffect(() => {
    if ((!isStartingSupply && !isCleared) || alreadyPickedMp) return undefined;
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      const idx = Number(event.key) - 1;
      if (idx >= 0 && idx < state.campfireChoices.length) {
        event.preventDefault();
        setSelectedSupplyId(state.campfireChoices[idx].id);
        return;
      }
      if (event.key === 'Enter' && selectedSupplyId) {
        event.preventDefault();
        onPick(selectedSupplyId);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [alreadyPickedMp, isCleared, isStartingSupply, onPick, selectedSupplyId, state.campfireChoices]);

  if (isStartingSupply || isCleared) {
    const selectedOption = state.campfireChoices.find((c) => c.id === selectedSupplyId) ?? null;

    return (
      <motion.div
        className="overlay-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.22 }}
      >
        <motion.div
          className="campfire-modal"
          initial={{ scale: 0.86, y: 18, opacity: 0 }}
          animate={{ scale: 1, y: 0, opacity: 1 }}
          exit={{ scale: 0.92, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 360, damping: 26 }}
          role="dialog"
          aria-modal="true"
          aria-label={isStartingSupply ? 'Suministro inicial' : 'Descanso entre pisos'}
        >
          <div className="overlay-kicker is-blue">
            {isStartingSupply
              ? `INICIO DE EXPEDICIÓN · PISO 01 · ${jobDef.name.toUpperCase()}`
              : `PISO ${String(state.floor).padStart(2, '0')} COMPLETADO · HOGUERA`}
          </div>

          <h2 className="overlay-title" style={{ color: '#fde047' }}>
            {isStartingSupply
              ? 'Elige tu Suministro Inicial'
              : `Descanso Antes del Piso ${String(state.floor + 1).padStart(2, '0')}`}
          </h2>

          {isCleared && state.lastFloorClearXp > 0 && (
            <div className="floor-xp-reward-pill">
              ★ Recompensa de piso{isMultiplayer ? ' (equipo)' : ''}:{' '}
              <strong>+{state.lastFloorClearXp} XP</strong>
            </div>
          )}

          {alreadyPickedMp ? (
            <div className="mp-campfire-wait-box">
              <strong>✓ Suministro elegido · Esperando a tus compañeros...</strong>
              <div className="mp-campfire-status-row">
                {state.party.map((m) => (
                  <span
                    key={m.id}
                    className={`mp-ready-pill ${m.campfirePicked ? 'is-ready' : 'is-waiting'}`}
                  >
                    {m.name}: {m.campfirePicked ? '✓ Listo' : 'Eligiendo...'}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <>
              <p className="overlay-subtitle">
                {isStartingSupply ? (
                  <>
                    Toca una tarjeta para seleccionarla y pulsa <strong>Elegir</strong> para comenzar el Piso 01:
                  </>
                ) : (
                  <>
                    Selecciona <strong>1 de 3 suministros</strong> y confirma con <strong>Elegir</strong> (los buffs temporales se reinician al descender):
                  </>
                )}
              </p>

              <div className="campfire-grid">
                {state.campfireChoices.map((supply, idx) => {
                  const isSelected = selectedSupplyId === supply.id;
                  return (
                    <motion.button
                      key={supply.id}
                      type="button"
                      className={`campfire-card ${
                        supply.id === 'give_phoenix_scroll' ? 'is-phoenix-supply' : ''
                      } ${isSelected ? 'is-selected' : ''}`}
                      whileHover={{ y: -3 }}
                      whileTap={{ scale: 0.97 }}
                      aria-pressed={isSelected}
                      onClick={() => setSelectedSupplyId(supply.id)}
                    >
                      <span className="card-key">[{idx + 1}]</span>
                      {isSelected && <span className="campfire-selected-check">✓</span>}
                      <span className="campfire-tag">{supply.shortTag}</span>
                      <h3>{supply.name}</h3>
                      <p>{supply.description}</p>
                    </motion.button>
                  );
                })}
              </div>

              <div className="campfire-confirm-bar">
                <button
                  type="button"
                  className="primary-cta is-portal campfire-confirm-btn"
                  disabled={!selectedOption}
                  onClick={() => {
                    if (selectedOption) onPick(selectedOption.id);
                  }}
                >
                  {selectedOption ? `Elegir: ${selectedOption.name}` : 'Elegir'}
                </button>
              </div>
            </>
          )}
        </motion.div>
      </motion.div>
    );
  }

  return (
    <motion.div
      className="overlay-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.22 }}
    >
      <motion.div
        className="overlay-card is-lost is-summary"
        initial={{ scale: 0.84, y: 18, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 380, damping: 26 }}
        role="dialog"
        aria-modal="true"
        aria-label="Expedición Fallida"
      >
        <div className="overlay-kicker is-red">PERMADEATH · EXPEDICIÓN FALLIDA</div>

        <h2 className="overlay-title" style={{ color: '#ff5c82' }}>
          {isMultiplayer ? `Equipo Caído (${state.party.length}P)` : `${state.hero.name} (${jobDef.name})`}
        </h2>

        {state.runStats.deathCause && (
          <div className="death-cause-box">
            <span>Causa de muerte</span>
            <strong>{state.runStats.deathCause}</strong>
          </div>
        )}

        <div className="summary-stats-grid">
          <div className="overlay-stat-box">
            <strong>Piso {String(state.floor).padStart(2, '0')}</strong>
            <span>Piso alcanzado</span>
          </div>
          <div className="overlay-stat-box">
            <strong>NV {state.hero.level}</strong>
            <span>Nivel final</span>
          </div>
          <div className="overlay-stat-box">
            <strong>{state.runStats.monstersDefeated}</strong>
            <span>Monstruos</span>
          </div>
          <div className="overlay-stat-box">
            <strong>{state.runStats.trapsDisarmed}</strong>
            <span>Trampas</span>
          </div>
        </div>

        <div className="death-actions-stack">
          {onMinimizeDeath && (
            <button
              type="button"
              className="menu-secondary-btn"
              onClick={onMinimizeDeath}
            >
              👻 Minimizar / Ver Mapa (Modo Fantasma)
            </button>
          )}

          {(!isMultiplayer || isHost) ? (
            <button type="button" className="primary-cta is-retry" onClick={onRestartRun}>
              {isMultiplayer
                ? 'Volver al Lobby (Host)'
                : 'Volver a iniciar (Piso 01)'}
            </button>
          ) : (
            <p className="mp-subtitle" style={{ textAlign: 'center' }}>
              Esperando a que el Host vuelva al Lobby o cierre la sala...
            </p>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
