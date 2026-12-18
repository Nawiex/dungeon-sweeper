import type { MouseEvent, PointerEvent, TouchEvent } from 'react';
import type { HeroFacing } from '../engine';

interface MobileTouchControlsProps {
  dpadDisabled?: boolean;
  onDirDown: (facing: HeroFacing) => void;
  onDirUp: (facing: HeroFacing) => void;
  onDirCancel: () => void;
}

const DPAD_BUTTONS: ReadonlyArray<{
  facing: HeroFacing;
  glyph: string;
  label: string;
  slotClass: string;
}> = [
  { facing: 'UP', glyph: '▲', label: 'Mover arriba', slotClass: 'is-up' },
  { facing: 'LEFT', glyph: '◄', label: 'Mover izquierda', slotClass: 'is-left' },
  { facing: 'RIGHT', glyph: '►', label: 'Mover derecha', slotClass: 'is-right' },
  { facing: 'DOWN', glyph: '▼', label: 'Mover abajo', slotClass: 'is-down' },
];

/**
 * Hito 8A/8B Left-Thumb Virtual D-Pad Overlay (shown ONLY in Touch Mode).
 * Connected directly to Patch 7.2 DAS (260ms), safe auto-advance (155ms),
 * tactical anti-suicide brake, and 70ms input buffer.
 * (The right-thumb "Patita de Gato" cluster is now unified in ActionDock.tsx for PC & Mobile.)
 */
export function MobileTouchControls({
  dpadDisabled = false,
  onDirDown,
  onDirUp,
  onDirCancel,
}: MobileTouchControlsProps) {
  const makeDpadPointerDown =
    (facing: HeroFacing) => (e: PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.stopPropagation();
      if (dpadDisabled) return;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture failure on synthetic events
      }
      onDirDown(facing);
    };

  const makeDpadPointerUp =
    (facing: HeroFacing) => (e: PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.stopPropagation();
      onDirUp(facing);
    };

  const handleDpadCancel = (e: PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    onDirCancel();
  };

  // Hotfix: Prevent mobile browsers (iOS Safari / Chrome Android) from synthesizing a delayed ghost `click`
  // when a step onto EXIT / Magic Well opens a fullscreen modal while the thumb is still touching the D-Pad.
  const blockGhostTouch = (e: TouchEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const blockGhostClick = (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  return (
    <div
      className={`mobile-dpad-cluster ${dpadDisabled ? 'is-disabled' : ''}`}
      role="group"
      aria-label="Cruceta direccional táctil"
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="dpad-center-hub" aria-hidden="true" />
      {DPAD_BUTTONS.map((btn) => (
        <button
          key={btn.facing}
          type="button"
          className={`dpad-btn ${btn.slotClass}`}
          disabled={dpadDisabled}
          aria-label={btn.label}
          onTouchStart={blockGhostTouch}
          onTouchEnd={blockGhostTouch}
          onClick={blockGhostClick}
          onPointerDown={makeDpadPointerDown(btn.facing)}
          onPointerUp={makeDpadPointerUp(btn.facing)}
          onPointerCancel={handleDpadCancel}
          onLostPointerCapture={handleDpadCancel}
        >
          <span>{btn.glyph}</span>
        </button>
      ))}
    </div>
  );
}
