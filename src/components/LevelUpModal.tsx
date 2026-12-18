import { motion } from 'framer-motion';
import {
  LEVEL_UP_HP_RECOVER,
  LEVEL_UP_MANA_RECOVER,
  getJobDefinition,
} from '../engine';
import type { AbilityId, HeroState, LevelUpChoice } from '../engine';

interface LevelUpModalProps {
  hero: HeroState;
  isTouchMode?: boolean;
  onChoose: (choice: LevelUpChoice) => void;
  onClose?: () => void;
}

function AbilityUnlockIcon({ abilityId }: { abilityId: AbilityId }) {
  switch (abilityId) {
    case 'crushing_blow':
      return (
        <svg viewBox="0 0 36 36" width="32" height="32" fill="none" aria-hidden="true">
          <path d="M8 28 L25 11 M19 9 L27 9 L27 17" stroke="#ff7597" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M12 10 L17 15 M21 19 L26 24" stroke="#fde047" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'warrior_vigor':
    case 'cleric_heal':
      return (
        <svg viewBox="0 0 36 36" width="32" height="32" fill="none" aria-hidden="true">
          <circle cx="18" cy="18" r="13" fill="rgba(44, 234, 163, 0.2)" stroke="#2ceaa3" strokeWidth="2.2" />
          <path d="M18 10 L18 26 M10 18 L26 18" stroke="#6effc8" strokeWidth="3.4" strokeLinecap="round" />
        </svg>
      );
    case 'warrior_stun':
      return (
        <svg viewBox="0 0 36 36" width="32" height="32" fill="none" aria-hidden="true">
          <circle cx="18" cy="18" r="13" fill="rgba(253, 224, 71, 0.16)" stroke="#fde047" strokeWidth="2" strokeDasharray="5 3" />
          <polygon
            points="18,6 21.2,14.2 30,14.2 23,19.5 25.6,28 18,23 10.4,28 13,19.5 6,14.2 14.8,14.2"
            fill="#fde047"
            stroke="#ff4d79"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'shadow_hands':
    case 'trap_master':
      return (
        <svg viewBox="0 0 36 36" width="32" height="32" fill="none" aria-hidden="true">
          <circle cx="12" cy="18" r="5" fill="#fbbf24" stroke="#fef08a" strokeWidth="2" />
          <path d="M17 18 L29 18 M23 18 L23 23 M27 18 L27 21.5" stroke="#fde047" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );
    case 'rogue_sweep':
    case 'mage_clairvoyance':
      return (
        <svg viewBox="0 0 36 36" width="32" height="32" fill="none" aria-hidden="true">
          <path d="M4 18 Q18 6 32 18 Q18 30 4 18 Z" fill="rgba(56, 228, 255, 0.18)" stroke="#67e8f9" strokeWidth="2.4" />
          <circle cx="18" cy="18" r="5" fill="#38e4ff" />
          <circle cx="18" cy="18" r="2" fill="#ffffff" />
        </svg>
      );
    case 'arcane_siphon':
    case 'mage_teleport':
      return (
        <svg viewBox="0 0 36 36" width="32" height="32" fill="none" aria-hidden="true">
          <polygon points="18,4 30,18 18,32 6,18" fill="#8b5cf6" stroke="#67e8f9" strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="18" cy="18" r="4" fill="#ffffff" />
        </svg>
      );
    case 'blessing_of_luck':
    case 'power_infusion':
      return (
        <svg viewBox="0 0 36 36" width="32" height="32" fill="none" aria-hidden="true">
          <polygon
            points="18,4 21.8,13.2 31.5,14 24,20.4 26.4,30 18,24.8 9.6,30 12,20.4 4.5,14 14.2,13.2"
            fill="#fbbf24"
            stroke="#fef08a"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
}

export function LevelUpModal({
  hero,
  isTouchMode = false,
  onChoose,
  onClose,
}: LevelUpModalProps) {
  // Exact level represented by this modal (supports multi-level queues accurately)
  const displayLevel = hero.pendingLevelUpLevels[0] ?? hero.level;
  const jobDef = getJobDefinition(hero.job);
  const unlockedIdx = jobDef.abilities.findIndex(
    (ability) => ability.unlockLevel === displayLevel,
  );
  const unlockedAbility = unlockedIdx >= 0 ? jobDef.abilities[unlockedIdx] : undefined;
  const unlockedHotkey = unlockedIdx === 0 ? 'Q' : unlockedIdx === 2 ? 'E' : null;

  return (
    <motion.div
      className="overlay-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onClick={onClose}
    >
      <motion.div
        className="levelup-modal is-four-col"
        initial={{ scale: 0.86, y: 20, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.92, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 380, damping: 26 }}
        role="dialog"
        aria-modal="true"
        aria-label="Subida de nivel"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="levelup-top-bar">
          <span />
          <div className="levelup-kicker">
            ¡SUBIDA DE NIVEL · NV {displayLevel}!
            {hero.pendingLevelUps > 1 ? ` (${hero.pendingLevelUps} pendientes)` : ''}
          </div>
          {onClose ? (
            <button
              type="button"
              className="tut-close-btn"
              onClick={onClose}
              aria-label="Cerrar por ahora"
              title="Elegir más tarde"
            >
              ✕
            </button>
          ) : (
            <span />
          )}
        </div>
        <h2 className="levelup-title">Elige tu Mejora (1:1)</h2>
        <div className={`levelup-recovery-pill ${hero.isGhost ? 'is-ghost' : ''}`}>
          {hero.isGhost ? (
            <span>👻 Modo Fantasma: obtienes el stat elegido (sin recuperación de HP hasta revivir)</span>
          ) : (
            <span>
              ✦ Beneficio de nivel: recupera <strong>+{LEVEL_UP_HP_RECOVER} HP</strong> y{' '}
              <strong>+{LEVEL_UP_MANA_RECOVER} Maná</strong> al reclamar
            </span>
          )}
        </div>

        {/* Highlighted Kurzgesagt Celebratory Skill Unlock Banner (Levels 2, 4, 7 — read from JOB_BALANCE) */}
        {unlockedAbility && (
          <motion.div
            key={`unlock-${unlockedAbility.id}`}
            className="power-unlock-banner is-celebration"
            initial={{ scale: 0.88, opacity: 0, y: -10 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 420, damping: 22 }}
          >
            <div className="unlock-shimmer-sweep" aria-hidden="true" />
            <div className="unlock-icon-badge is-large">
              <AbilityUnlockIcon abilityId={unlockedAbility.id} />
            </div>

            <div className="unlock-content">
              <div className="unlock-top-row">
                <span className="unlock-kicker">★ ¡NUEVA HABILIDAD DESBLOQUEADA!</span>
                <div className="unlock-pills-group">
                  {!isTouchMode && unlockedHotkey && (
                    <span className="unlock-hotkey-pill">Tecla [{unlockedHotkey}]</span>
                  )}
                  <span
                    className={`unlock-type-pill ${
                      unlockedAbility.kind === 'active' ? 'is-active' : 'is-passive'
                    }`}
                  >
                    {unlockedAbility.kind === 'active'
                      ? `Activo · ${unlockedAbility.manaCost} Maná`
                      : 'Pasivo'}
                  </span>
                </div>
              </div>
              <div className="unlock-name-row">
                <strong>{unlockedAbility.name}</strong>
                <span className="unlock-job-label">{jobDef.name} · Nv {displayLevel}</span>
              </div>
              <p className="unlock-desc">{unlockedAbility.description}</p>
            </div>
          </motion.div>
        )}

        <div className="levelup-cards-grid is-four">
          {/* [1] POWER */}
          <motion.button
            type="button"
            className="upgrade-card is-power"
            whileHover={{ y: -4 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => onChoose('power')}
          >
            <span className="card-key">[1]</span>
            <div className="card-icon-ring is-power">
              <svg viewBox="0 0 36 36" width="30" height="30" fill="none" aria-hidden="true">
                <path
                  d="M8 28 L25 11 M19 9 L27 9 L27 17 M12 20 L16 24"
                  stroke="#ff7597"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <h3>POWER</h3>
            <p className="card-highlight">+1 Power</p>
            <span className="card-desc">
              {hero.power} → <strong>{hero.power + 1}</strong>
            </span>
          </motion.button>

          {/* [2] PERCEPTION */}
          <motion.button
            type="button"
            className="upgrade-card is-perception"
            whileHover={{ y: -4 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => onChoose('perception')}
          >
            <span className="card-key">[2]</span>
            <div className="card-icon-ring is-perception">
              <svg viewBox="0 0 36 36" width="30" height="30" fill="none" aria-hidden="true">
                <path
                  d="M4 18 Q18 7 32 18 Q18 29 4 18 Z"
                  stroke="#c4b5fd"
                  strokeWidth="2.8"
                  fill="rgba(167, 139, 250, 0.2)"
                />
                <circle cx="18" cy="18" r="5" fill="#38e4ff" />
              </svg>
            </div>
            <h3>PERCEPCIÓN</h3>
            <p className="card-highlight">+1 Percepción</p>
            <span className="card-desc">
              {hero.perception} → <strong>{hero.perception + 1}</strong>
            </span>
          </motion.button>

          {/* [3] VITALITY */}
          <motion.button
            type="button"
            className="upgrade-card is-vitality"
            whileHover={{ y: -4 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => onChoose('vitality')}
          >
            <span className="card-key">[3]</span>
            <div className="card-icon-ring is-vitality">
              <svg viewBox="0 0 36 36" width="30" height="30" fill="none" aria-hidden="true">
                <path
                  d="M18 30 C18 30 5 22 5 13.5 C5 9.2 8.4 6 12.5 6 C15 6 17 7.4 18 9.2 C19 7.4 21 6 23.5 6 C27.6 6 31 9.2 31 13.5 C31 22 18 30 18 30 Z"
                  fill="#2ceaa3"
                  stroke="#ffffff"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <h3>VITALIDAD</h3>
            <p className="card-highlight">+1 HP Máx · +1 HP</p>
            <span className="card-desc">
              HP Máx: {hero.maxHp} → <strong>{hero.maxHp + 1}</strong>
            </span>
          </motion.button>

          {/* [4] MANA */}
          <motion.button
            type="button"
            className="upgrade-card is-mana"
            whileHover={{ y: -4 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => onChoose('mana')}
          >
            <span className="card-key">[4]</span>
            <div className="card-icon-ring is-mana">
              <svg viewBox="0 0 36 36" width="30" height="30" fill="none" aria-hidden="true">
                <polygon
                  points="18,4 29,18 18,32 7,18"
                  fill="#8b5cf6"
                  stroke="#67e8f9"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />
                <polygon points="18,8 24,18 18,18" fill="#e9d5ff" opacity="0.7" />
              </svg>
            </div>
            <h3>MANÁ</h3>
            <p className="card-highlight">+1 MP Máx · +1 MP</p>
            <span className="card-desc">
              Maná Máx: {hero.maxMana} → <strong>{hero.maxMana + 1}</strong>
            </span>
          </motion.button>
        </div>
      </motion.div>
    </motion.div>
  );
}
