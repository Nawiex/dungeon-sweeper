import { motion } from 'framer-motion';
import {
  FALLBACK_SPRITE_DATA_URI,
  PHOENIX_BALANCE,
  getHeroPortraitPath,
  getJobDefinition,
} from '../engine';
import type { HeroState } from '../engine';

interface PhoenixTargetModalProps {
  fallenAllies: readonly HeroState[];
  onReviveAlly: (allyId: string) => void;
  onCancel: () => void;
}

/**
 * Quick fallen-ally picker modal when using a rare Phoenix Scroll in Multiplayer.
 */
export function PhoenixTargetModal({
  fallenAllies,
  onReviveAlly,
  onCancel,
}: PhoenixTargetModalProps) {
  return (
    <motion.div
      className="overlay-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onCancel}
    >
      <motion.div
        className="phoenix-modal-card"
        role="dialog"
        aria-modal="true"
        aria-label="Elegir aliado para revivir con Pergamino de Fénix"
        initial={{ scale: 0.9, y: 14, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.94, opacity: 0 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="overlay-kicker" style={{ color: '#fdba74' }}>
          🔥 PERGAMINO DE FÉNIX
        </div>
        <h2 className="overlay-title" style={{ color: '#fde047', fontSize: '1.3rem' }}>
          ¿A qué aliado deseas revivir?
        </h2>
        <p className="overlay-subtitle">
          Revivirá con <strong>{PHOENIX_BALANCE.reviveHp} HP</strong> y{' '}
          <strong>{PHOENIX_BALANCE.reviveMana} Maná</strong> en la casilla libre más cercana a ti.
        </p>

        <div className="phoenix-ally-list">
          {fallenAllies.map((ally) => {
            const jobDef = getJobDefinition(ally.job);
            return (
              <button
                key={ally.id}
                type="button"
                className="phoenix-ally-btn"
                onClick={() => onReviveAlly(ally.id)}
              >
                <img
                  src={getHeroPortraitPath(ally.job)}
                  alt={jobDef.name}
                  width={38}
                  height={38}
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = FALLBACK_SPRITE_DATA_URI;
                  }}
                />
                <div className="phoenix-ally-info">
                  <strong>{ally.name}</strong>
                  <span>{jobDef.name} · NV {ally.level}</span>
                </div>
                <span className="phoenix-revive-cta">Revivir 🔥</span>
              </button>
            );
          })}
        </div>

        <button type="button" className="menu-secondary-btn" onClick={onCancel}>
          Cancelar
        </button>
      </motion.div>
    </motion.div>
  );
}
