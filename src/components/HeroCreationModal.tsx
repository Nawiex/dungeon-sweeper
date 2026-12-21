import { motion } from 'framer-motion';
import { useState } from 'react';
import type { FormEvent } from 'react';
import {
  DEFAULT_EXPEDITION_LENGTH,
  FALLBACK_SPRITE_DATA_URI,
  JOB_LIST,
  getHeroPortraitPath,
} from '../engine';
import type { ExpeditionLength, JobId } from '../engine';
import { useI18n } from '../i18n/I18nProvider';
import { getOrInitHeroName, rollRandomHeroName, saveHeroName } from '../utils/playerNameStorage';
import { AbilityIcon } from './ActionDock';

interface HeroCreationModalProps {
  initialName: string;
  initialJob: JobId;
  initialExpeditionLength?: ExpeditionLength;
  isTouchMode?: boolean;
  onStart: (heroName: string, job: JobId, expeditionLength: ExpeditionLength) => void;
  onBack?: () => void;
}

const EXPEDITION_LENGTH_OPTIONS: readonly ExpeditionLength[] = ['SHORT', 'MEDIUM', 'LONG'];

export function HeroCreationModal({
  initialName,
  initialJob,
  initialExpeditionLength = DEFAULT_EXPEDITION_LENGTH,
  isTouchMode = false,
  onStart,
  onBack,
}: HeroCreationModalProps) {
  const { t } = useI18n();
  const [name, setName] = useState<string>(() => {
    const clean = initialName.trim();
    return clean.length > 0 && clean.toLowerCase() !== 'kaelen' ? clean : getOrInitHeroName();
  });
  const [selectedJob, setSelectedJob] = useState<JobId>(initialJob);
  const [expeditionLength, setExpeditionLength] = useState<ExpeditionLength>(
    initialExpeditionLength,
  );

  const handleNameChange = (next: string) => {
    setName(next);
    if (next.trim().length > 0) {
      saveHeroName(next);
    }
  };

  const handleRollRandom = () => {
    const picked = rollRandomHeroName(name);
    setName(picked);
    saveHeroName(picked);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const finalName = saveHeroName(name) || getOrInitHeroName();
    onStart(finalName, selectedJob, expeditionLength);
  };

  const selectedJobDef = JOB_LIST.find((j) => j.id === selectedJob) ?? JOB_LIST[0];
  const selectedCopy = t.jobs[selectedJob];

  return (
    <motion.div
      className="modal-fullscreen-backdrop is-menu-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
    >
      <motion.form
        className="hero-creation-card is-wide is-flat-panel"
        onSubmit={handleSubmit}
        initial={{ scale: 0.96, y: 12, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.96, opacity: 0 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        role="dialog"
        aria-modal="true"
        aria-label={t.setup.ariaLabel}
      >
        {/* Clean 1-row Header: Back button left + Centered Title */}
        <header className="screen-header-row">
          {onBack ? (
            <button type="button" className="screen-back-btn" onClick={onBack}>
              {t.setup.backToMenu}
            </button>
          ) : (
            <span className="screen-header-spacer" />
          )}
          <h1 className="screen-header-title">{t.setup.title}</h1>
          <span className="screen-header-spacer" />
        </header>

        {/* Hero Name Input */}
        <div className="creation-field">
          <label htmlFor="hero-name-input" className="creation-label">
            {t.setup.heroNameLabel}
          </label>
          <div className="creation-input-row">
            <input
              id="hero-name-input"
              type="text"
              className="creation-input"
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              maxLength={20}
              placeholder={t.setup.heroNamePlaceholder}
              autoFocus={!isTouchMode}
            />
            <button
              type="button"
              className="random-name-btn"
              onClick={handleRollRandom}
              title={t.setup.randomBtnTitle}
            >
              🎲 {t.setup.randomBtn}
            </button>
          </div>
        </div>

        {/* 4 Class Cards with Real Hero SVG Portraits */}
        <div className="creation-field">
          <span className="creation-label">{t.setup.chooseClassLabel}</span>
          <div className="job-select-grid">
            {JOB_LIST.map((job) => {
              const isSelected = selectedJob === job.id;
              const jobCopy = t.jobs[job.id];
              return (
                <button
                  key={job.id}
                  type="button"
                  aria-pressed={isSelected}
                  className={`job-card is-${job.id.toLowerCase()} ${
                    isSelected ? 'is-selected' : 'is-dimmed'
                  }`}
                  onClick={() => setSelectedJob(job.id)}
                >
                  <div className="job-portrait-box">
                    <img
                      src={getHeroPortraitPath(job.id)}
                      alt={jobCopy.name}
                      width={46}
                      height={46}
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = FALLBACK_SPRITE_DATA_URI;
                      }}
                    />
                  </div>
                  <div className="job-identity-row">
                    <strong>{jobCopy.name}</strong>
                    <span className="job-bonus-inline">{jobCopy.bonusShort}</span>
                  </div>
                  <div className="job-powers-preview">
                    {job.abilities.map((ab) => (
                      <div key={ab.id} className="job-power-line">
                        <span className="jp-lvl">
                          {t.levelPrefix} {ab.unlockLevel}
                        </span>
                        <span className="jp-name">{jobCopy.abilities[ab.id].name}</span>
                      </div>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Clean 3-Column Selected Class Ability Breakdown (1 column per skill: Lv 3, Lv 5, Lv 7) */}
        <div className={`job-summary-grid is-${selectedJob.toLowerCase()}`}>
          {selectedJobDef.abilities.map((ab) => {
            const copy = selectedCopy.abilities[ab.id];
            return (
              <div key={ab.id} className="job-summary-col">
                <div className="job-summary-col-head">
                  <AbilityIcon abilityId={ab.id} size={26} />
                  <span className="jp-lvl">
                    {t.levelPrefix} {ab.unlockLevel}
                  </span>
                  <strong>{copy.name}</strong>
                </div>
                <span className="job-summary-col-desc">{copy.shortDesc}</span>
              </div>
            );
          })}
        </div>

        {/* Compact Horizontal 3-Pill Expedition Length Selector (SHORT / MEDIUM / LONG) */}
        <div className="creation-field">
          <span className="creation-label">{t.setup.expeditionLengthLabel}</span>
          <div className="expedition-length-grid" role="radiogroup" aria-label={t.setup.expeditionLengthLabel}>
            {EXPEDITION_LENGTH_OPTIONS.map((len) => {
              const isSelected = expeditionLength === len;
              const copy = t.setup.expeditionLengths[len];
              return (
                <button
                  key={len}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  className={`expedition-length-pill is-${len.toLowerCase()} ${
                    isSelected ? 'is-selected' : ''
                  }`}
                  onClick={() => setExpeditionLength(len)}
                >
                  <strong>{copy.name}</strong>
                  <span>{copy.sub}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Clean Solid Cyan CTA (no outer glow; subtle desktop-only Enter keycap badge) */}
        <button type="submit" className="flat-cta is-cyan">
          <span>{t.setup.startExpedition}</span>
          {!isTouchMode && <kbd className="cta-kbd-tag">{t.setup.enterHint}</kbd>}
        </button>
      </motion.form>
    </motion.div>
  );
}
