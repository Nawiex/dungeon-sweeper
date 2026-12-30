import { AnimatePresence, motion } from 'framer-motion';
import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { CHANGELOG_ENTRIES } from '../data/changelog';
import { APP_VERSION } from '../engine';
import { useI18n } from '../i18n/I18nProvider';

interface WhatsNewModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function WhatsNewModal({ isOpen, onClose }: WhatsNewModalProps) {
  const { lang, t } = useI18n();
  const wn = t.whatsNew;

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="whats-new-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
          role="presentation"
        >
          <motion.div
            className="whats-new-card"
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={wn.title}
          >
            <div className="whats-new-head">
              <div className="whats-new-title-wrap">
                <h2 className="whats-new-title">{wn.title}</h2>
                <span className="whats-new-current-pill">v{APP_VERSION}</span>
              </div>
              <button
                type="button"
                className="whats-new-close-icon"
                onClick={onClose}
                aria-label={wn.closeAria}
              >
                ×
              </button>
            </div>
            <p className="whats-new-subtitle">{wn.subtitle}</p>

            <div className="whats-new-body">
              {CHANGELOG_ENTRIES.map((entry, idx) => (
                <section
                  key={entry.version}
                  className={`whats-new-entry ${idx === 0 ? 'is-latest' : ''}`}
                >
                  <div className="whats-new-entry-head">
                    <span className="whats-new-entry-ver">v{entry.version}</span>
                    {idx === 0 && (
                      <span className="whats-new-latest-badge">{wn.latestBadge}</span>
                    )}
                    <span className="whats-new-entry-date">{entry.date}</span>
                  </div>
                  <h3 className="whats-new-entry-title">{entry.title[lang]}</h3>
                  <ul className="whats-new-entry-list">
                    {entry.items[lang].map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>

            <div className="whats-new-footer">
              <button
                type="button"
                className="whats-new-close-btn"
                onClick={onClose}
              >
                {wn.close}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
