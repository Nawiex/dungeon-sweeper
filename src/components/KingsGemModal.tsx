import { AnimatePresence, motion } from 'framer-motion';
import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  getCurrentPermanentStat,
  getPermanentStatCap,
  isPermanentStatAtCap,
} from '../engine';
import type { HeroState, LevelUpChoice } from '../engine';
import { useI18n } from '../i18n/I18nProvider';
import { ConsumableGlyph } from './InventoryBar';

interface KingsGemModalProps {
  isOpen: boolean;
  hero: HeroState;
  onChooseStat: (stat: LevelUpChoice) => void;
  onClose: () => void;
}

const STAT_CHOICES: readonly { id: LevelUpChoice; color: string; short: string }[] = [
  { id: 'power', color: '#ff4d79', short: 'POD' },
  { id: 'perception', color: '#38e4ff', short: 'PER' },
  { id: 'vitality', color: '#2ceaa3', short: 'HP' },
  { id: 'mana', color: '#c084fc', short: 'MP' },
];

export function KingsGemModal({ isOpen, hero, onChooseStat, onClose }: KingsGemModalProps) {
  const { t } = useI18n();
  const kg = t.inGame.kingsGem;
  const lu = t.inGame.levelUp;

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="overlay-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          onClick={onClose}
          role="presentation"
        >
          <motion.div
            className="kings-gem-modal"
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 6 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={kg.title}
          >
            <div className="kings-gem-head">
              <ConsumableGlyph itemId="kings_gem" size={30} />
              <div>
                <h2 className="kings-gem-title">{kg.title}</h2>
                <p className="kings-gem-sub">{kg.subtitle}</p>
              </div>
            </div>

            <div className="kings-gem-grid">
              {STAT_CHOICES.map((opt) => {
                const current = getCurrentPermanentStat(hero, opt.id);
                const cap = getPermanentStatCap(hero.job, hero.level, opt.id, hero.equipment);
                const capped = isPermanentStatAtCap(hero, opt.id, hero.level);
                const label =
                  opt.id === 'power'
                    ? lu.statPower
                    : opt.id === 'perception'
                      ? lu.statPerception
                      : opt.id === 'vitality'
                        ? lu.statVitality
                        : lu.statMana;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    className={`kings-gem-stat-btn ${capped ? 'is-capped' : ''}`}
                    style={{ borderColor: capped ? undefined : opt.color }}
                    disabled={capped}
                    onClick={() => onChooseStat(opt.id)}
                  >
                    <strong style={{ color: capped ? undefined : opt.color }}>{label}</strong>
                    <span className="kings-gem-val">
                      {current} / {cap}
                    </span>
                    <span className="kings-gem-delta">{capped ? kg.cappedLabel : '+1'}</span>
                  </button>
                );
              })}
            </div>

            <div className="kings-gem-footer">
              <button type="button" className="kings-gem-cancel-btn" onClick={onClose}>
                {kg.cancelBtn}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
