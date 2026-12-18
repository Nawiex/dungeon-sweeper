import { motion } from 'framer-motion';
import type { PointerEvent } from 'react';
import { getJobDefinition, isAbilityUnlocked } from '../engine';
import type { AbilityId, HeroFacing, HeroState } from '../engine';
import { AbilityIcon, LockpickDockIcon, RuneIcon } from './ActionDock';
import type { ArmedActionId } from './ActionDock';

interface MobileTouchControlsProps {
  hero: HeroState;
  armedAction: ArmedActionId | null;
  disabled: boolean;
  dpadDisabled?: boolean;
  lockpickPulse: number;
  onDirDown: (facing: HeroFacing) => void;
  onDirUp: (facing: HeroFacing) => void;
  onDirCancel: () => void;
  onSelectRuneDefault: () => void;
  onToggleDisarmMode: () => void;
  onTriggerAbility: (abilityId: AbilityId) => void;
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
 * Hito 8A Mobile Landscape Touch Controls Overlay:
 * - Bottom-left: Semi-transparent Virtual D-Pad connected to Patch 7.2 DAS & anti-suicide brake.
 * - Bottom-right: Radial "Patita de Gato" cluster (Big Central Runa pad + 3 arc satellites:
 *   Disable Device, Ability 1, and Ultimate).
 */
export function MobileTouchControls({
  hero,
  armedAction,
  disabled,
  dpadDisabled = false,
  lockpickPulse,
  onDirDown,
  onDirUp,
  onDirCancel,
  onSelectRuneDefault,
  onToggleDisarmMode,
  onTriggerAbility,
}: MobileTouchControlsProps) {
  const jobDef = getJobDefinition(hero.job);
  const ability1 = jobDef.abilities[0];
  const ultimate = jobDef.abilities[2];

  const isRuneDefaultActive = armedAction === null || armedAction === 'rune_seal';
  const isDisarmArmed = armedAction === 'disable_device';
  const hasRuneMana = !disabled && hero.mana >= 1;

  const ab1Unlocked = isAbilityUnlocked(hero.job, ability1.id, hero.level);
  const ab1HasMana = hero.mana >= ability1.manaCost;
  const ab1Armed = armedAction === ability1.id;
  const ab1Ready = !disabled && ab1Unlocked && ab1HasMana;

  const ultUnlocked = isAbilityUnlocked(hero.job, ultimate.id, hero.level);
  const ultAlreadyInfused = ultimate.id === 'power_infusion' && hero.powerInfusionActive;
  const ultHasMana = hero.mana >= ultimate.manaCost;
  const ultArmed = armedAction === ultimate.id;
  const ultReady = !disabled && ultUnlocked && ultHasMana && !ultAlreadyInfused;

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

  return (
    <>
      {/* LEFT THUMB: Virtual D-Pad */}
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
            onPointerDown={makeDpadPointerDown(btn.facing)}
            onPointerUp={makeDpadPointerUp(btn.facing)}
            onPointerCancel={handleDpadCancel}
            onLostPointerCapture={handleDpadCancel}
          >
            <span>{btn.glyph}</span>
          </button>
        ))}
      </div>

      {/* RIGHT THUMB: Radial "Patita de Gato" Cluster */}
      <div
        className="mobile-paw-cluster"
        role="group"
        aria-label="Controles táctiles de acciones y habilidades"
        onContextMenu={(e) => e.preventDefault()}
      >
        {/* 1. BIG CENTRAL PAD (~76px): Runa de Exploración (Default board tap mode) */}
        <motion.button
          type="button"
          className={`paw-btn is-central-rune ${isRuneDefaultActive ? 'is-active-mode' : ''} ${
            !hasRuneMana ? 'is-no-mana' : ''
          }`}
          whileTap={{ scale: 0.92 }}
          onClick={onSelectRuneDefault}
          aria-pressed={isRuneDefaultActive}
          aria-label="Runa de Exploración (modo por defecto)"
        >
          <RuneIcon size={30} />
          <span className="paw-label">RUNA</span>
          <span className="paw-cost-pill is-mp">1 MP</span>
        </motion.button>

        {/* 2. LEFT SATELLITE (~54px): Disable Device (Ganzúas) */}
        <motion.button
          key={`paw-lp-${lockpickPulse}`}
          type="button"
          className={`paw-btn is-sat-disarm ${isDisarmArmed ? 'is-armed' : ''} ${
            hero.lockpicks <= 0 ? 'is-empty-resource' : ''
          }`}
          disabled={disabled || (hero.lockpicks <= 0 && !isDisarmArmed)}
          whileTap={{ scale: 0.92 }}
          onClick={onToggleDisarmMode}
          aria-pressed={isDisarmArmed}
          aria-label={`Disable Device (${hero.lockpicks} ganzúas)`}
        >
          <LockpickDockIcon size={23} />
          <span className={`paw-count-badge ${hero.lockpicks <= 0 ? 'is-zero' : ''}`}>
            {hero.lockpicks}
          </span>
        </motion.button>

        {/* 3. TOP-LEFT ARC SATELLITE (~56px): Habilidad 1 (Nv 3) */}
        <motion.button
          type="button"
          className={`paw-btn is-sat-ab1 ${!ab1Unlocked ? 'is-locked' : ''} ${
            ab1Armed ? 'is-armed' : ''
          } ${ab1Ready && !ab1Armed ? 'is-ready' : ''} ${
            ab1Unlocked && !ab1HasMana ? 'is-no-mana' : ''
          }`}
          disabled={!ab1Unlocked || (!ab1Ready && !ab1Armed)}
          whileTap={ab1Ready || ab1Armed ? { scale: 0.92 } : undefined}
          onClick={() => onTriggerAbility(ability1.id)}
          aria-pressed={ab1Armed}
          aria-label={ability1.name}
        >
          <AbilityIcon abilityId={ability1.id} size={25} />
          {!ab1Unlocked ? (
            <span className="paw-lock-badge">🔒{ability1.unlockLevel}</span>
          ) : (
            <span className={`paw-cost-pill is-mp ${!ab1HasMana ? 'is-depleted' : ''}`}>
              {ability1.manaCost}M
            </span>
          )}
        </motion.button>

        {/* 4. TOP-RIGHT ARC SATELLITE (~56px): Ultimate (Nv 10 — highest to avoid accidental taps) */}
        <motion.button
          type="button"
          className={`paw-btn is-sat-ult ${!ultUnlocked ? 'is-locked' : ''} ${
            ultArmed ? 'is-armed' : ''
          } ${ultReady && !ultArmed ? 'is-ready' : ''} ${
            ultUnlocked && !ultHasMana ? 'is-no-mana' : ''
          } ${ultAlreadyInfused ? 'is-infused' : ''}`}
          disabled={!ultUnlocked || (!ultReady && !ultArmed)}
          whileTap={ultReady || ultArmed ? { scale: 0.92 } : undefined}
          onClick={() => onTriggerAbility(ultimate.id)}
          aria-pressed={ultArmed}
          aria-label={ultimate.name}
        >
          <AbilityIcon abilityId={ultimate.id} size={25} />
          {!ultUnlocked ? (
            <span className="paw-lock-badge">🔒{ultimate.unlockLevel}</span>
          ) : ultAlreadyInfused ? (
            <span className="paw-cost-pill is-gold">ON</span>
          ) : (
            <span className={`paw-cost-pill is-mp ${!ultHasMana ? 'is-depleted' : ''}`}>
              {ultimate.manaCost}M
            </span>
          )}
        </motion.button>
      </div>
    </>
  );
}
