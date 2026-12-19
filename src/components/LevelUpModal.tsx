import { motion } from 'framer-motion';
import {
  LEVEL_UP_HP_RECOVER,
  LEVEL_UP_MANA_RECOVER,
  getJobDefinition,
  getNextStatCapRaiseLevel,
  isPermanentStatAtCap,
} from '../engine';
import type { HeroState, LevelUpChoice } from '../engine';
import { useI18n } from '../i18n/I18nProvider';
import { AbilityIcon } from './ActionDock';

interface LevelUpModalProps {
  hero: HeroState;
  isTouchMode?: boolean;
  onChoose: (choice: LevelUpChoice) => void;
  onClose?: () => void;
}

export function LevelUpModal({
  hero,
  isTouchMode = false,
  onChoose,
  onClose,
}: LevelUpModalProps) {
  const { t } = useI18n();
  const lu = t.inGame.levelUp;
  const displayLevel = hero.pendingLevelUpLevels[0] ?? hero.level;
  const jobDef = getJobDefinition(hero.job);
  const jobCopy = t.jobs[hero.job];
  const unlockedIdx = jobDef.abilities.findIndex(
    (ability) => ability.unlockLevel === displayLevel,
  );
  const unlockedAbility = unlockedIdx >= 0 ? jobDef.abilities[unlockedIdx] : undefined;
  const unlockedCopy = unlockedAbility ? jobCopy.abilities[unlockedAbility.id] : undefined;
  const unlockedHotkey = unlockedIdx === 0 ? 'Q' : unlockedIdx === 2 ? 'E' : null;

  const powerRawCap = isPermanentStatAtCap(hero, 'power', hero.level);
  const perceptionRawCap = isPermanentStatAtCap(hero, 'perception', hero.level);
  const vitalityRawCap = isPermanentStatAtCap(hero, 'vitality', hero.level);
  const manaRawCap = isPermanentStatAtCap(hero, 'mana', hero.level);
  const allCapped = powerRawCap && perceptionRawCap && vitalityRawCap && manaRawCap;
  const powerCapped = powerRawCap && !allCapped;
  const perceptionCapped = perceptionRawCap && !allCapped;
  const vitalityCapped = vitalityRawCap && !allCapped;
  const manaCapped = manaRawCap && !allCapped;
  const nextRaiseLvl = getNextStatCapRaiseLevel(hero.level);

  return (
    <motion.div
      className="overlay-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      onClick={onClose}
    >
      <motion.div
        className="levelup-modal is-four-col is-clean-levelup"
        initial={{ scale: 0.94, y: 12, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.96, opacity: 0 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
        role="dialog"
        aria-modal="true"
        aria-label={lu.title}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="levelup-top-bar">
          <span />
          <span className="levelup-plain-eyebrow">
            {lu.levelTag(displayLevel)}
            {hero.pendingLevelUps > 1 ? ` · ${lu.pendingTag(hero.pendingLevelUps)}` : ''}
          </span>
          {onClose ? (
            <button
              type="button"
              className="tut-close-btn"
              onClick={onClose}
              aria-label={t.mp.closeNoticeAria}
            >
              ✕
            </button>
          ) : (
            <span />
          )}
        </div>

        <h2 className="levelup-title">{lu.title}</h2>
        <div className={`levelup-recovery-line ${hero.isGhost ? 'is-ghost' : ''}`}>
          {hero.isGhost
            ? lu.ghostLine
            : lu.recoveryLine(LEVEL_UP_HP_RECOVER, LEVEL_UP_MANA_RECOVER)}
        </div>

        {/* Compact Flat Skill Unlock Card (Lv 2, 4, 7 — zero shimmer loop, zero blur) */}
        {unlockedAbility && unlockedCopy && (
          <div className="power-unlock-banner is-compact-flat">
            <div className="unlock-icon-badge">
              <AbilityIcon abilityId={unlockedAbility.id} size={30} />
            </div>

            <div className="unlock-content">
              <div className="unlock-top-row">
                <span className="unlock-kicker">{lu.newSkillKicker}</span>
                <div className="unlock-pills-group">
                  {!isTouchMode && unlockedHotkey && (
                    <kbd className="unlock-keycap">{unlockedHotkey}</kbd>
                  )}
                  <span
                    className={`unlock-type-pill ${
                      unlockedAbility.kind === 'active' ? 'is-active' : 'is-passive'
                    }`}
                  >
                    {unlockedAbility.kind === 'active'
                      ? lu.activeCost(unlockedAbility.manaCost)
                      : lu.passiveLabel}
                  </span>
                </div>
              </div>
              <div className="unlock-name-row">
                <strong>{unlockedCopy.name}</strong>
                <span className="unlock-job-label">
                  {jobCopy.name} · {t.levelPrefix} {displayLevel}
                </span>
              </div>
              <p className="unlock-desc">{unlockedCopy.shortDesc}</p>
            </div>
          </div>
        )}

        {/* 4 Noise-Free Stat Cards with Permanent Stat Cap Enforcement */}
        <div className="levelup-cards-grid is-four">
          <button
            type="button"
            className={`upgrade-card is-power is-clean-upgrade ${powerCapped ? 'is-stat-capped' : ''}`}
            disabled={powerCapped}
            onClick={() => onChoose('power')}
          >
            <div className="card-icon-ring is-power">
              <svg viewBox="0 0 36 36" width="28" height="28" fill="none" aria-hidden="true">
                <path
                  d="M8 28 L25 11 M19 9 L27 9 L27 17 M12 20 L16 24"
                  stroke="#ff7597"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <h3>{lu.statPower}</h3>
            {powerCapped ? (
              <>
                <span className="upgrade-progression is-capped-val">{hero.power}</span>
                <span className="upgrade-cap-pill">{lu.capReachedLine(nextRaiseLvl)}</span>
              </>
            ) : (
              <span className="upgrade-progression">
                {hero.power} → <strong>{hero.power + 1}</strong>
              </span>
            )}
          </button>

          <button
            type="button"
            className={`upgrade-card is-perception is-clean-upgrade ${
              perceptionCapped ? 'is-stat-capped' : ''
            }`}
            disabled={perceptionCapped}
            onClick={() => onChoose('perception')}
          >
            <div className="card-icon-ring is-perception">
              <svg viewBox="0 0 36 36" width="28" height="28" fill="none" aria-hidden="true">
                <path
                  d="M4 18 Q18 7 32 18 Q18 29 4 18 Z"
                  stroke="#67e8f9"
                  strokeWidth="2.8"
                  fill="rgba(56, 228, 255, 0.16)"
                />
                <circle cx="18" cy="18" r="5" fill="#38e4ff" />
              </svg>
            </div>
            <h3>{lu.statPerception}</h3>
            {perceptionCapped ? (
              <>
                <span className="upgrade-progression is-capped-val">{hero.perception}</span>
                <span className="upgrade-cap-pill">{lu.capReachedLine(nextRaiseLvl)}</span>
              </>
            ) : (
              <span className="upgrade-progression">
                {hero.perception} → <strong>{hero.perception + 1}</strong>
              </span>
            )}
          </button>

          <button
            type="button"
            className={`upgrade-card is-vitality is-clean-upgrade ${
              vitalityCapped ? 'is-stat-capped' : ''
            }`}
            disabled={vitalityCapped}
            onClick={() => onChoose('vitality')}
          >
            <div className="card-icon-ring is-vitality">
              <svg viewBox="0 0 36 36" width="28" height="28" fill="none" aria-hidden="true">
                <path
                  d="M18 30 C18 30 5 22 5 13.5 C5 9.2 8.4 6 12.5 6 C15 6 17 7.4 18 9.2 C19 7.4 21 6 23.5 6 C27.6 6 31 9.2 31 13.5 C31 22 18 30 18 30 Z"
                  fill="#2ceaa3"
                  stroke="#ffffff"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <h3>{lu.statVitality}</h3>
            {vitalityCapped ? (
              <>
                <span className="upgrade-progression is-capped-val">{hero.maxHp}</span>
                <span className="upgrade-cap-pill">{lu.capReachedLine(nextRaiseLvl)}</span>
              </>
            ) : (
              <>
                <span className="upgrade-progression">
                  {hero.maxHp} → <strong>{hero.maxHp + 1}</strong>
                </span>
                <span className="upgrade-sub-note">{lu.maxLine(hero.maxHp, hero.maxHp + 1)}</span>
              </>
            )}
          </button>

          <button
            type="button"
            className={`upgrade-card is-mana is-clean-upgrade ${manaCapped ? 'is-stat-capped' : ''}`}
            disabled={manaCapped}
            onClick={() => onChoose('mana')}
          >
            <div className="card-icon-ring is-mana">
              <svg viewBox="0 0 36 36" width="28" height="28" fill="none" aria-hidden="true">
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
            <h3>{lu.statMana}</h3>
            {manaCapped ? (
              <>
                <span className="upgrade-progression is-capped-val">{hero.maxMana}</span>
                <span className="upgrade-cap-pill">{lu.capReachedLine(nextRaiseLvl)}</span>
              </>
            ) : (
              <>
                <span className="upgrade-progression">
                  {hero.maxMana} → <strong>{hero.maxMana + 1}</strong>
                </span>
                <span className="upgrade-sub-note">{lu.maxLine(hero.maxMana, hero.maxMana + 1)}</span>
              </>
            )}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
