import { AnimatePresence, motion } from 'framer-motion';

export type EphemeralToastKind = 'loot' | 'consume' | 'power';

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
 * Hito 8F Layer 2 Ephemeral Feedback Feed:
 * Compact floating pills (max 3 visible, auto-fade after 3s) for loot collected,
 * consumables used, and powers activated — keeping the board center completely clear.
 */
export function EphemeralToastFeed({ toasts }: EphemeralToastFeedProps) {
  if (toasts.length === 0) return null;

  return (
    <div className="ephemeral-toast-feed" role="status" aria-live="polite" aria-label="Notificaciones rápidas">
      <AnimatePresence initial={false}>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            layout
            className={`ephemeral-toast-pill is-${toast.kind}`}
            initial={{ opacity: 0, y: -10, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.92 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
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
