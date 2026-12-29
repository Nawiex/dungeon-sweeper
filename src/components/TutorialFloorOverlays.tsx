import { motion } from 'framer-motion';
import { useState } from 'react';
import type { TutorialStepSnapshot } from '../engine';
import { useI18n } from '../i18n/I18nProvider';

interface FirstExpeditionModalProps {
  onPlayFloor0: (dontShowAgain: boolean) => void;
  onSkipToFloor1: (dontShowAgain: boolean) => void;
  onClose: () => void;
}

/** First-time Single Player prompt offering the interactive 1-minute Floor 0 tutorial. */
export function FirstExpeditionModal({
  onPlayFloor0,
  onSkipToFloor1,
  onClose,
}: FirstExpeditionModalProps) {
  const { t } = useI18n();
  const tf = t.tutorialFloor;
  const [dontShowAgain, setDontShowAgain] = useState(true);

  return (
    <motion.div
      className="overlay-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        className="tutorial-prompt-card"
        role="dialog"
        aria-modal="true"
        aria-label={tf.promptTitle}
        initial={{ scale: 0.94, y: 12, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.96, opacity: 0 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
      >
        <div className="tutorial-prompt-icon" aria-hidden="true">
          <svg viewBox="0 0 36 36" width="32" height="32" fill="none">
            <polygon
              points="18,3 31,11 31,25 18,33 5,25 5,11"
              fill="rgba(56, 228, 255, 0.18)"
              stroke="#38e4ff"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <circle cx="18" cy="18" r="5" fill="#fde047" />
          </svg>
        </div>

        <h2 className="tutorial-prompt-title">{tf.promptTitle}</h2>
        <p className="tutorial-prompt-desc">{tf.promptDesc}</p>

        <div className="tutorial-prompt-actions">
          <button
            type="button"
            className="flat-cta is-cyan tutorial-prompt-btn"
            onClick={() => onPlayFloor0(dontShowAgain)}
          >
            {tf.playFloor0Btn}
          </button>
          <button
            type="button"
            className="menu-secondary-btn tutorial-prompt-btn"
            onClick={() => onSkipToFloor1(dontShowAgain)}
          >
            {tf.skipToFloor1Btn}
          </button>
        </div>

        <label className="tutorial-prompt-check">
          <input
            type="checkbox"
            checked={dontShowAgain}
            onChange={(e) => setDontShowAgain(e.target.checked)}
          />
          <span>{tf.dontShowAgain}</span>
        </label>
      </motion.div>
    </motion.div>
  );
}

interface HowToPlayChooserModalProps {
  onSelectInteractive: () => void;
  onSelectSlides: () => void;
  onClose: () => void;
}

/** Main Menu Tutorial chooser: Interactive Floor 0 vs 7-Slide Visual Guide. */
export function HowToPlayChooserModal({
  onSelectInteractive,
  onSelectSlides,
  onClose,
}: HowToPlayChooserModalProps) {
  const { t } = useI18n();
  const tf = t.tutorialFloor;

  return (
    <motion.div
      className="overlay-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        className="tutorial-chooser-card"
        role="dialog"
        aria-modal="true"
        aria-label={tf.chooserTitle}
        initial={{ scale: 0.94, y: 12, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.96, opacity: 0 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
      >
        <div className="tutorial-chooser-head">
          <h2 className="tutorial-prompt-title">{tf.chooserTitle}</h2>
          <button
            type="button"
            className="log-close-btn"
            onClick={onClose}
            aria-label={t.inGame.toolbar.cancel}
          >
            ✕
          </button>
        </div>

        <div className="tutorial-chooser-grid">
          <button
            type="button"
            className="tutorial-choice-tile is-featured"
            onClick={onSelectInteractive}
          >
            <span className="tutorial-choice-badge">{tf.chooserInteractiveBadge}</span>
            <strong>{tf.chooserInteractiveTitle}</strong>
            <p>{tf.chooserInteractiveDesc}</p>
          </button>

          <button
            type="button"
            className="tutorial-choice-tile"
            onClick={onSelectSlides}
          >
            <strong>{tf.chooserSlidesTitle}</strong>
            <p>{tf.chooserSlidesDesc}</p>
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

interface TutorialFloorBannerProps {
  step: TutorialStepSnapshot;
  isTouchMode: boolean;
  onSkip: () => void;
}

const STEP_PHASE_MAP: Record<TutorialStepSnapshot['stepId'], number> = {
  zone1_disarm: 1,
  zone2_reach_orange: 2,
  zone2_cast_rune: 2,
  zone2_disarm_trap2: 2,
  zone2_collect_loot: 2,
  golem_approach_shadow: 3,
  golem_cast_rune: 3,
  golem_inspect_tooltip: 3,
  golem_bypass: 3,
  zone3_defeat_slime: 4,
  zone3_enter_portal: 4,
};

/**
 * Compact 2-row non-blocking guided banner shown during Floor 0.
 * Header keeps progress badge + short title + Skip cleanly separated from the body text.
 */
export function TutorialFloorBanner({
  step,
  isTouchMode,
  onSkip,
}: TutorialFloorBannerProps) {
  const { t } = useI18n();
  const tf = t.tutorialFloor;
  const copy = tf.steps[step.stepId];
  const message = isTouchMode ? copy.touch : copy.pc;
  const phase = STEP_PHASE_MAP[step.stepId];

  return (
    <div className="tutorial-floor-banner" role="status" aria-live="polite">
      <div className="tutorial-banner-head">
        <div className="tutorial-banner-head-left">
          <span className="tutorial-step-pill">{tf.stepProgress(phase, 4)}</span>
          <strong className="tutorial-banner-title">{copy.title}</strong>
        </div>
        <button type="button" className="tutorial-skip-btn" onClick={onSkip}>
          {tf.skipBtn}
        </button>
      </div>
      <p className="tutorial-banner-text">{message}</p>
    </div>
  );
}

interface TutorialCompleteModalProps {
  onStartFloor1: () => void;
  onBackToMenu: () => void;
}

/** Celebratory completion modal when entering the Floor 0 Exit Portal. */
export function TutorialCompleteModal({
  onStartFloor1,
  onBackToMenu,
}: TutorialCompleteModalProps) {
  const { t } = useI18n();
  const tf = t.tutorialFloor;

  return (
    <motion.div
      className="overlay-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
    >
      <motion.div
        className="tutorial-prompt-card is-complete"
        role="dialog"
        aria-modal="true"
        aria-label={tf.completeTitle}
        initial={{ scale: 0.94, y: 12, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.96, opacity: 0 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
      >
        <span className="tutorial-complete-kicker">{tf.completeKicker}</span>
        <h2 className="tutorial-prompt-title">{tf.completeTitle}</h2>
        <p className="tutorial-prompt-desc">{tf.completeDesc}</p>

        <div className="tutorial-prompt-actions">
          <button
            type="button"
            className="flat-cta is-cyan tutorial-prompt-btn"
            onClick={onStartFloor1}
          >
            {tf.startRealRunBtn}
          </button>
          <button
            type="button"
            className="menu-secondary-btn tutorial-prompt-btn"
            onClick={onBackToMenu}
          >
            {tf.backToMenuBtn}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
