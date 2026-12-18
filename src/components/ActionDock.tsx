import { motion } from 'framer-motion';
import { getJobDefinition, isAbilityUnlocked } from '../engine';
import type { AbilityId, HeroState } from '../engine';
import { GameTooltip } from './GameTooltip';

export type ArmedActionId = AbilityId | 'rune_seal' | 'disable_device';

interface ActionDockProps {
  hero: HeroState;
  armedAction: ArmedActionId | null;
  disabled: boolean;
  lockpickPulse: number;
  isTouchMode?: boolean;
  onToggleRuneSeal: () => void;
  onToggleDisarmMode: () => void;
  onTriggerAbility: (abilityId: AbilityId) => void;
}

export function RuneIcon({ size = 24 }: { size?: number }) {
  return (
    <svg viewBox="0 0 28 28" width={size} height={size} fill="none" aria-hidden="true">
      <polygon
        points="14,3 25,14 14,25 3,14"
        fill="rgba(168, 85, 247, 0.24)"
        stroke="#c084fc"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      <circle cx="14" cy="14" r="4.2" fill="#38e4ff" />
    </svg>
  );
}

export function LockpickDockIcon({ size = 24 }: { size?: number }) {
  return (
    <svg viewBox="0 0 28 28" width={size} height={size} fill="none" aria-hidden="true">
      <circle
        cx="9.5"
        cy="10.5"
        r="4.5"
        stroke="#ffd84d"
        strokeWidth="2.2"
        fill="rgba(255, 216, 77, 0.2)"
      />
      <path
        d="M13 13.5 L22.5 23 M18.5 19 L21.5 16 M20.5 21 L23.5 18"
        stroke="#ffd84d"
        strokeWidth="2.3"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function AbilityIcon({
  abilityId,
  size = 26,
}: {
  abilityId: AbilityId;
  size?: number;
}) {
  switch (abilityId) {
    case 'crushing_blow':
      return (
        <svg viewBox="0 0 28 28" width={size} height={size} fill="none" aria-hidden="true">
          <path
            d="M6 22 L19 9 M15 6 L22 6 L22 13"
            stroke="#ff7597"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M7 10 L11 10 L9 14" stroke="#ffd84d" strokeWidth="2.1" strokeLinecap="round" />
        </svg>
      );
    case 'warrior_vigor':
      return (
        <svg viewBox="0 0 28 28" width={size} height={size} fill="none" aria-hidden="true">
          <path
            d="M14 23 C14 23 4.5 17 4.5 10.5 C4.5 7.5 6.8 5.5 9.5 5.5 C11.4 5.5 13 6.6 14 8.2 C15 6.6 16.6 5.5 18.5 5.5 C21.2 5.5 23.5 7.5 23.5 10.5 C23.5 17 14 23 14 23 Z"
            fill="rgba(255, 59, 107, 0.25)"
            stroke="#ff5c8a"
            strokeWidth="2.1"
          />
          <path d="M14 11 L14 17 M11 14 L17 14" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'warrior_stun':
      return (
        <svg viewBox="0 0 28 28" width={size} height={size} fill="none" aria-hidden="true">
          <circle
            cx="14"
            cy="14"
            r="9.5"
            fill="rgba(253, 224, 71, 0.16)"
            stroke="#fde047"
            strokeWidth="1.8"
            strokeDasharray="5 3"
          />
          <polygon
            points="14,5 16.5,11.5 23,11.5 17.8,15.5 19.8,22 14,18 8.2,22 10.2,15.5 5,11.5 11.5,11.5"
            fill="#fde047"
            stroke="#ff4d79"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'shadow_hands':
      return (
        <svg viewBox="0 0 28 28" width={size} height={size} fill="none" aria-hidden="true">
          <circle
            cx="14"
            cy="14"
            r="9"
            fill="rgba(168, 85, 247, 0.2)"
            stroke="#c084fc"
            strokeWidth="2"
            strokeDasharray="4 2"
          />
          <path
            d="M10 14 L13 17 L19 11"
            stroke="#2ceaa3"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'trap_master':
      return (
        <svg viewBox="0 0 28 28" width={size} height={size} fill="none" aria-hidden="true">
          <polygon
            points="14,4 17,11 24,11 18.5,15.5 20.5,23 14,18.5 7.5,23 9.5,15.5 4,11 11,11"
            fill="rgba(255, 216, 77, 0.24)"
            stroke="#ffd84d"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'rogue_sweep':
      return (
        <svg viewBox="0 0 28 28" width={size} height={size} fill="none" aria-hidden="true">
          <circle cx="14" cy="14" r="9.5" stroke="#38e4ff" strokeWidth="2" />
          <circle cx="14" cy="14" r="5" stroke="#2ceaa3" strokeWidth="1.8" />
          <path d="M14 14 L21 7" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'mage_clairvoyance':
      return (
        <svg viewBox="0 0 28 28" width={size} height={size} fill="none" aria-hidden="true">
          <path
            d="M3 14 Q14 5 25 14 Q14 23 3 14 Z"
            fill="rgba(56, 228, 255, 0.2)"
            stroke="#67e8f9"
            strokeWidth="2.1"
          />
          <circle cx="14" cy="14" r="4" fill="#a855f7" stroke="#ffffff" strokeWidth="1.4" />
        </svg>
      );
    case 'arcane_siphon':
      return (
        <svg viewBox="0 0 28 28" width={size} height={size} fill="none" aria-hidden="true">
          <polygon
            points="14,3 22,14 14,25 6,14"
            fill="rgba(139, 92, 246, 0.28)"
            stroke="#c4b5fd"
            strokeWidth="2"
          />
          <circle cx="14" cy="14" r="3" fill="#38e4ff" />
        </svg>
      );
    case 'mage_teleport':
      return (
        <svg viewBox="0 0 28 28" width={size} height={size} fill="none" aria-hidden="true">
          <circle cx="14" cy="14" r="9" stroke="#c084fc" strokeWidth="2" strokeDasharray="5 3" />
          <polygon points="14,7 20,14 14,21 8,14" fill="#38e4ff" opacity="0.88" />
        </svg>
      );
    case 'cleric_heal':
      return (
        <svg viewBox="0 0 28 28" width={size} height={size} fill="none" aria-hidden="true">
          <circle cx="14" cy="14" r="10" fill="rgba(44, 234, 163, 0.2)" stroke="#2ceaa3" strokeWidth="2" />
          <path d="M14 8 L14 20 M8 14 L20 14" stroke="#6effc8" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'blessing_of_luck':
      return (
        <svg viewBox="0 0 28 28" width={size} height={size} fill="none" aria-hidden="true">
          <circle cx="10.5" cy="10.5" r="4.2" fill="rgba(253, 224, 71, 0.25)" stroke="#fde047" strokeWidth="1.8" />
          <circle cx="17.5" cy="10.5" r="4.2" fill="rgba(253, 224, 71, 0.25)" stroke="#fde047" strokeWidth="1.8" />
          <circle cx="10.5" cy="17.5" r="4.2" fill="rgba(253, 224, 71, 0.25)" stroke="#fde047" strokeWidth="1.8" />
          <circle cx="17.5" cy="17.5" r="4.2" fill="rgba(253, 224, 71, 0.25)" stroke="#fde047" strokeWidth="1.8" />
        </svg>
      );
    case 'power_infusion':
    default:
      return (
        <svg viewBox="0 0 28 28" width={size} height={size} fill="none" aria-hidden="true">
          <polygon
            points="14,3 17,11 25,14 17,17 14,25 11,17 3,14 11,11"
            fill="rgba(253, 224, 71, 0.3)"
            stroke="#fde047"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
}

/**
 * Hito 8B Unified Radial "Patita de Gato" Action Cluster for BOTH PC and Mobile:
 * - Big Central Pad: Runa de Exploración (1 MP, [DER] in PC, default tap mode in Touch)
 * - Left Satellite: Disable Device / Ganzúas ([IZQ] in PC)
 * - Top-Left Satellite: Habilidad 1 / Nv 3 ([Q] in PC)
 * - Top-Right Satellite: Ultimate / Nv 10 ([E] in PC)
 * - Discrete Side Emblem: Pasiva / Nv 7 (with full GameTooltip intact)
 */
export function ActionDock({
  hero,
  armedAction,
  disabled,
  lockpickPulse,
  isTouchMode = false,
  onToggleRuneSeal,
  onToggleDisarmMode,
  onTriggerAbility,
}: ActionDockProps) {
  const jobDef = getJobDefinition(hero.job);
  const ability1 = jobDef.abilities[0];
  const passive = jobDef.abilities[1];
  const ultimate = jobDef.abilities[2];

  const showKeyHints = !isTouchMode;

  const canCastRune = !disabled && hero.mana >= 1;
  const isRuneArmed = armedAction === 'rune_seal';
  const isRuneDefaultActive = isTouchMode ? armedAction === null || isRuneArmed : isRuneArmed;

  const isDisarmArmed = armedAction === 'disable_device';
  const canDisarm = !disabled && hero.lockpicks > 0;

  const ab1Unlocked = isAbilityUnlocked(hero.job, ability1.id, hero.level);
  const ab1HasMana = hero.mana >= ability1.manaCost;
  const ab1Armed = armedAction === ability1.id;
  const ab1Ready = !disabled && ab1Unlocked && ab1HasMana;

  const passiveUnlocked = isAbilityUnlocked(hero.job, passive.id, hero.level);

  const ultUnlocked = isAbilityUnlocked(hero.job, ultimate.id, hero.level);
  const ultAlreadyInfused = ultimate.id === 'power_infusion' && hero.powerInfusionActive;
  const ultHasMana = hero.mana >= ultimate.manaCost;
  const ultArmed = armedAction === ultimate.id;
  const ultReady = !disabled && ultUnlocked && ultHasMana && !ultAlreadyInfused;

  const ab1Status = !ab1Unlocked
    ? `Bloqueado · Se desbloquea en Nivel ${ability1.unlockLevel}`
    : ab1Armed
      ? 'Modo apuntado activo (Esc / Clic Der cancela)'
      : ab1HasMana
        ? 'Disponible para activar'
        : `Maná insuficiente (necesitas ${ability1.manaCost} MP)`;

  const ultStatus = !ultUnlocked
    ? `Bloqueado · Se desbloquea en Nivel ${ultimate.unlockLevel}`
    : ultAlreadyInfused
      ? 'Buff activo durante este piso'
      : ultArmed
        ? 'Modo apuntado activo (Esc / Clic Der cancela)'
        : ultHasMana
          ? 'Disponible para activar'
          : `Maná insuficiente (necesitas ${ultimate.manaCost} MP)`;

  return (
    <section
      className={`unified-paw-cluster ${isTouchMode ? 'is-touch-mode' : 'is-pc-mode'}`}
      aria-label="Panel radial de acciones y habilidades"
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* 1. BIG CENTRAL PAD: Runa de Exploración (1 MP · [DER] in PC / default mode in Touch) */}
      <div className="paw-slot is-central-rune">
        <GameTooltip
          title="Runa de Exploración [DER]"
          category="action"
          badge="1 MP · Clic Der"
          description="Haz Clic Derecho sobre cualquier casilla en tu área 3×3: revela trampas y las sella para no pisarlas, o inspecciona monstruos con +2 PER (+4 PER sobre Monstruos Sombríos)."
          metaRows={[
            { label: 'Atajo directo PC', value: 'Clic Derecho (3×3)', tone: 'cyan' },
            {
              label: 'Estado',
              value: hero.mana >= 1 ? 'Disponible' : 'Sin Maná',
              tone: hero.mana >= 1 ? 'success' : 'danger',
            },
          ]}
          footer="También puedes pulsar este botón para entrar en modo apuntado con Clic Izquierdo."
          placement="left"
          disabled={isTouchMode}
        >
          <motion.button
            type="button"
            className={`paw-btn is-central-rune ${isRuneDefaultActive ? 'is-active-mode' : ''} ${
              !canCastRune ? 'is-no-mana' : ''
            }`}
            disabled={!isTouchMode && !canCastRune && !isRuneArmed}
            whileTap={{ scale: 0.92 }}
            onClick={onToggleRuneSeal}
            aria-pressed={isRuneDefaultActive}
            aria-label="Runa de Exploración (1 MP)"
          >
            {showKeyHints && <span className="paw-hotkey-badge is-mouse">[DER]</span>}
            <RuneIcon size={30} />
            <span className="paw-label">RUNA</span>
            <span className={`paw-cost-pill is-mp ${hero.mana < 1 ? 'is-depleted' : ''}`}>1 MP</span>
          </motion.button>
        </GameTooltip>
      </div>

      {/* 2. LEFT SATELLITE: Disable Device / Ganzúas ([IZQ] in PC) */}
      <div className="paw-slot is-sat-disarm">
        <GameTooltip
          title="Disable Device (Ganzúas) [IZQ]"
          category="action"
          badge={`${hero.lockpicks} Ganzúa${hero.lockpicks === 1 ? '' : 's'} · Clic Izq`}
          description="Haz Clic Izquierdo sobre cualquier casilla oculta en tu área 3×3 para desarmar trampas (+XP y despeja el paso). Si había un monstruo, lo revela sin herirte."
          metaRows={[
            { label: 'Atajo directo PC', value: 'Clic Izquierdo (3×3)', tone: 'gold' },
            {
              label: 'Costo por uso',
              value: '1 Ganzúa',
              tone: hero.lockpicks > 0 ? 'gold' : 'danger',
            },
          ]}
          footer="Pulsa aquí para resaltar las casillas desarmables adyacentes."
          placement="left"
          disabled={isTouchMode}
        >
          <motion.button
            key={`paw-lp-${lockpickPulse}`}
            type="button"
            className={`paw-btn is-sat-disarm ${isDisarmArmed ? 'is-armed' : ''} ${
              hero.lockpicks <= 0 ? 'is-empty-resource' : ''
            }`}
            disabled={disabled || (!canDisarm && !isDisarmArmed)}
            animate={lockpickPulse > 0 ? { scale: [1, 1.12, 1] } : undefined}
            whileTap={{ scale: 0.92 }}
            onClick={onToggleDisarmMode}
            aria-pressed={isDisarmArmed}
            aria-label={`Disable Device (${hero.lockpicks} ganzúas)`}
          >
            {showKeyHints && <span className="paw-hotkey-badge is-mouse is-gold">[IZQ]</span>}
            <LockpickDockIcon size={24} />
            <span className={`paw-count-badge ${hero.lockpicks <= 0 ? 'is-zero' : ''}`}>
              {hero.lockpicks}
            </span>
          </motion.button>
        </GameTooltip>
      </div>

      {/* 3. TOP-LEFT ARC SATELLITE: Habilidad 1 (Nv 3 · [Q] in PC) */}
      <div className="paw-slot is-sat-ab1">
        <GameTooltip
          title={`${ability1.name} [Q]`}
          category="active"
          badge={!ab1Unlocked ? `Nv ${ability1.unlockLevel}` : `${ability1.manaCost} MP`}
          description={ability1.description}
          metaRows={[
            { label: 'Atajo PC', value: 'Tecla [Q]', tone: 'cyan' },
            {
              label: 'Estado',
              value: ab1Status,
              tone: !ab1Unlocked ? 'default' : ab1HasMana ? 'cyan' : 'danger',
            },
          ]}
          placement="left"
          disabled={isTouchMode}
        >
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
            aria-label={`${ability1.name} [Q]`}
          >
            {showKeyHints && <span className="paw-hotkey-badge is-ab1">[Q]</span>}
            <AbilityIcon abilityId={ability1.id} size={26} />
            {!ab1Unlocked ? (
              <span className="paw-lock-badge">🔒{ability1.unlockLevel}</span>
            ) : (
              <span className={`paw-cost-pill is-mp ${!ab1HasMana ? 'is-depleted' : ''}`}>
                {ability1.manaCost} MP
              </span>
            )}
          </motion.button>
        </GameTooltip>
      </div>

      {/* 4. TOP-RIGHT ARC SATELLITE: Ultimate (Nv 10 · [E] in PC, highest to avoid accidental taps) */}
      <div className="paw-slot is-sat-ult">
        <GameTooltip
          title={`${ultimate.name} [E]`}
          category="active"
          badge={!ultUnlocked ? `Nv ${ultimate.unlockLevel}` : `${ultimate.manaCost} MP`}
          description={ultimate.description}
          metaRows={[
            { label: 'Atajo PC', value: 'Tecla [E]', tone: 'gold' },
            {
              label: 'Estado',
              value: ultStatus,
              tone: !ultUnlocked
                ? 'default'
                : ultAlreadyInfused
                  ? 'gold'
                  : ultHasMana
                    ? 'cyan'
                    : 'danger',
            },
          ]}
          placement="left"
          disabled={isTouchMode}
        >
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
            aria-label={`${ultimate.name} [E]`}
          >
            {showKeyHints && <span className="paw-hotkey-badge is-ult">[E]</span>}
            <AbilityIcon abilityId={ultimate.id} size={26} />
            {!ultUnlocked ? (
              <span className="paw-lock-badge">🔒{ultimate.unlockLevel}</span>
            ) : ultAlreadyInfused ? (
              <span className="paw-cost-pill is-gold">ON</span>
            ) : (
              <span className={`paw-cost-pill is-mp ${!ultHasMana ? 'is-depleted' : ''}`}>
                {ultimate.manaCost} MP
              </span>
            )}
          </motion.button>
        </GameTooltip>
      </div>

      {/* 5. DISCRETE PASSIVE EMBLEM (NV 7): Always visible next to the arc with tooltip intact */}
      <div className="paw-slot is-passive-emblem">
        <GameTooltip
          title={passive.name}
          category="passive"
          badge={passiveUnlocked ? 'Pasivo Activo' : `Nv ${passive.unlockLevel}`}
          description={passive.description}
          metaRows={[
            {
              label: 'Estado',
              value: passiveUnlocked
                ? 'Pasiva activa permanentemente'
                : `Bloqueado · Se desbloquea en Nivel ${passive.unlockLevel}`,
              tone: passiveUnlocked ? 'gold' : 'default',
            },
          ]}
          placement="left"
        >
          <button
            type="button"
            className={`paw-passive-badge ${passiveUnlocked ? 'is-unlocked' : 'is-locked'}`}
            aria-label={`Pasiva Nivel ${passive.unlockLevel}: ${passive.name}`}
          >
            <AbilityIcon abilityId={passive.id} size={18} />
            <span className="paw-passive-tag">
              {passiveUnlocked ? 'PAS' : `🔒${passive.unlockLevel}`}
            </span>
          </button>
        </GameTooltip>
      </div>
    </section>
  );
}
