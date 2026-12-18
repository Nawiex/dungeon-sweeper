import { motion } from 'framer-motion';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { DEFAULT_HERO_NAMES, JOB_LIST } from '../engine';
import type { JobId } from '../engine';

interface HeroCreationModalProps {
  initialName: string;
  initialJob: JobId;
  onStart: (heroName: string, job: JobId) => void;
  onBack?: () => void;
}

function JobIcon({ jobId }: { jobId: JobId }) {
  if (jobId === 'WARRIOR') {
    return (
      <svg viewBox="0 0 28 28" width="24" height="24" fill="none" aria-hidden="true">
        <path
          d="M6 22 L19 9 M14 7 L21 7 L21 14 M9 16 L12 19"
          stroke="#ff7597"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (jobId === 'ROGUE') {
    return (
      <svg viewBox="0 0 28 28" width="24" height="24" fill="none" aria-hidden="true">
        <path
          d="M3 14 Q14 5 25 14 Q14 23 3 14 Z"
          stroke="#67e8f9"
          strokeWidth="2.2"
          fill="rgba(56, 228, 255, 0.16)"
        />
        <circle cx="14" cy="14" r="3.6" fill="#2ceaa3" />
      </svg>
    );
  }
  if (jobId === 'MAGE') {
    return (
      <svg viewBox="0 0 28 28" width="24" height="24" fill="none" aria-hidden="true">
        <polygon
          points="14,3 23,14 14,25 5,14"
          fill="#8b5cf6"
          stroke="#c4b5fd"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <circle cx="14" cy="14" r="3" fill="#ffffff" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 28 28" width="24" height="24" fill="none" aria-hidden="true">
      <circle cx="14" cy="14" r="10" fill="rgba(251, 191, 36, 0.22)" stroke="#fde047" strokeWidth="2" />
      <path d="M14 8 L14 20 M8 14 L20 14" stroke="#fef08a" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function HeroCreationModal({
  initialName,
  initialJob,
  onStart,
  onBack,
}: HeroCreationModalProps) {
  const [name, setName] = useState<string>(initialName);
  const [selectedJob, setSelectedJob] = useState<JobId>(initialJob);

  const rollRandomName = () => {
    const candidates = DEFAULT_HERO_NAMES.filter((n) => n !== name.trim());
    const pool = candidates.length > 0 ? candidates : DEFAULT_HERO_NAMES;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    setName(picked);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onStart(name, selectedJob);
  };

  return (
    <motion.div
      className="modal-fullscreen-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.22 }}
    >
      <motion.form
        className="hero-creation-card is-wide"
        onSubmit={handleSubmit}
        initial={{ scale: 0.88, y: 18, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.92, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 360, damping: 26 }}
        role="dialog"
        aria-modal="true"
        aria-label="Iniciar expedición"
      >
        <div className="creation-top-bar">
          {onBack ? (
            <button type="button" className="creation-back-btn" onClick={onBack}>
              ← Menú
            </button>
          ) : (
            <span />
          )}
          <div className="creation-kicker">NUEVA EXPEDICIÓN</div>
          <span className="creation-top-spacer" />
        </div>
        <h1 className="creation-title">Dungeon Sweeper</h1>

        <div className="creation-field">
          <label htmlFor="hero-name-input" className="creation-label">
            Nombre del Héroe
          </label>
          <div className="creation-input-row">
            <input
              id="hero-name-input"
              type="text"
              className="creation-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={20}
              placeholder="Escribe tu nombre..."
              autoFocus
            />
            <button
              type="button"
              className="random-name-btn"
              onClick={rollRandomName}
              title="Generar nombre aleatorio"
            >
              🎲 Aleatorio
            </button>
          </div>
        </div>

        {/* Active 3-Job Selection */}
        <div className="creation-field">
          <span className="creation-label">Elige tu Clase (Job)</span>
          <div className="job-select-grid">
            {JOB_LIST.map((job) => {
              const isSelected = selectedJob === job.id;
              return (
                <button
                  key={job.id}
                  type="button"
                  className={`job-card ${isSelected ? 'is-selected' : ''} is-${job.id.toLowerCase()}`}
                  onClick={() => setSelectedJob(job.id)}
                >
                  <div className="job-card-top">
                    <JobIcon jobId={job.id} />
                    <strong>{job.name}</strong>
                  </div>
                  <span className="job-bonus-pill">{job.startingBonusLabel}</span>
                  <div className="job-powers-preview">
                    {job.abilities.map((ab) => (
                      <div key={ab.id} className="job-power-line">
                        <span className="jp-lvl">Nv {ab.unlockLevel}</span>
                        <span>{ab.name}</span>
                      </div>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <button type="submit" className="primary-cta is-portal">
          Iniciar Expedición (Enter)
        </button>
      </motion.form>
    </motion.div>
  );
}
