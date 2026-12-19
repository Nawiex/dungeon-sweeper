import { AnimatePresence, motion } from 'framer-motion';
import { useI18n } from '../i18n/I18nProvider';

export type EphemeralToastKind = 'loot' | 'consume' | 'power' | 'curse';

export interface EphemeralToast {
  id: number;
  icon: string;
  text: string;
  kind: EphemeralToastKind;
}

interface EphemeralToastFeedProps {
  toasts: readonly EphemeralToast[];
}

/**
 * Ephemeral Feedback Feed stacked neatly in the top-right corner below Bitácora
 * (max 3 visible, auto-fade after 3s, zero overlap with Radar / FLOOR / Party).
 */
export function EphemeralToastFeed({ toasts }: EphemeralToastFeedProps) {
  const { t } = useI18n();
  if (toasts.length === 0) return null;

  return (
    <div
      className="ephemeral-toast-feed is-top-right"
      role="status"
      aria-live="polite"
      aria-label={t.inGame.toasts.ariaLabel}
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            layout
            className={`ephemeral-toast-pill is-${toast.kind}`}
            initial={{ opacity: 0, x: 14, scale: 0.94 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 10, scale: 0.94 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
          >
            <span className="et-icon" aria-hidden="true">
              {toast.icon}
            </span>
            <span className="et-text">{toast.text}</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
