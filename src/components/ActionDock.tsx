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
  showKeyHints?: boolean;
  onToggleRuneSeal: () => void;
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

export function ActionDock({
  hero,
  armedAction,
  disabled,
  lockpickPulse,
  showKeyHints = true,
  onToggleRuneSeal,
  onTriggerAbility,
}: ActionDockProps) {
  const jobDef = getJobDefinition(hero.job);
  const canCastRune = !disabled && hero.mana >= 1;
  const isRuneArmed = armedAction === 'rune_seal';

  return (
    <section className="action-dock-overlay" aria-label="Panel de acciones y poderes">
      {/* 1. LEFT: Disable Device (Clic Izquierdo / Ganzúas) — Hito 8A aligned with LMB */}
      <GameTooltip
        title="Disable Device (Ganzúas)"
        category="action"
        badge={`${hero.lockpicks} Ganzúa${hero.lockpicks === 1 ? '' : 's'} · Clic Izq`}
        description="Haz Clic Izquierdo sobre cualquier casilla oculta en tu área 3×3 para desarmar trampas (+XP y despeja el paso). Si había un monstruo, lo revela sin herirte."
        metaRows={[
          { label: 'Atajo directo', value: 'Clic Izquierdo (3×3)', tone: 'gold' },
          { label: 'Costo por uso', value: '1 Ganzúa', tone: hero.lockpicks > 0 ? 'gold' : 'danger' },
        ]}
        placement="top"
      >
        <motion.div
          key={`dock-lp-${lockpickPulse}`}
          className={`dock-btn is-disarm ${hero.lockpicks <= 0 ? 'is-empty-resource' : ''}`}
          animate={lockpickPulse > 0 ? { scale: [1, 1.12, 1] } : undefined}
          transition={{ duration: 0.25 }}
          aria-label={`Disable Device (Clic Izquierdo): ${hero.lockpicks} ganzúas disponibles`}
          tabIndex={0}
        >
          {showKeyHints && <span className="dock-key-tag">IZQ</span>}
          <LockpickDockIcon />
          <span className={`dock-count-badge ${hero.lockpicks <= 0 ? 'is-zero' : ''}`}>
            {hero.lockpicks}
          </span>
        </motion.div>
      </GameTooltip>

      {/* 2. RIGHT: Runa de Exploración (Clic Derecho / 1 MP) — Hito 8A aligned with RMB */}
      <GameTooltip
        title="Runa de Exploración"
        category="action"
        badge="1 MP · Clic Der"
        description="Haz Clic Derecho sobre cualquier casilla en tu área 3×3: revela trampas y las sella para no pisarlas, o inspecciona monstruos con +2 PER (+4 PER sobre Monstruos Sombríos)."
        metaRows={[
          { label: 'Atajo directo', value: 'Clic Derecho (3×3)', tone: 'cyan' },
          {
            label: 'Estado',
            value: hero.mana >= 1 ? 'Disponible' : 'Sin Maná',
            tone: hero.mana >= 1 ? 'success' : 'danger',
          },
        ]}
        footer="También puedes hacer clic aquí para activar modo apuntado con Clic Izquierdo."
        placement="top"
      >
        <motion.button
          type="button"
          className={`dock-btn is-rune ${isRuneArmed ? 'is-armed' : ''} ${!canCastRune ? 'is-no-mana' : ''}`}
          disabled={!canCastRune && !isRuneArmed}
          whileTap={canCastRune ? { scale: 0.93 } : undefined}
          onClick={onToggleRuneSeal}
          aria-label="Runa de Exploración (Clic Derecho)"
        >
          {showKeyHints && <span className="dock-key-tag">DER</span>}
          <RuneIcon />
          <span className="dock-cost-pill is-mp">1 MP</span>
        </motion.button>
      </GameTooltip>

      <div className="dock-divider" aria-hidden="true" />

      {/* 3, 4, 5. Job Powers: Prominent [Q] Ability 1, Passive (Nv 7), and Prominent [E] Ultimate */}
      {jobDef.abilities.map((ab, idx) => {
        const unlocked = isAbilityUnlocked(hero.job, ab.id, hero.level);
        const isPassive = ab.kind === 'passive';
        const isBasicActive = idx === 0;
        const isUltimate = idx === 2;
        const isHeroSkill = isBasicActive || isUltimate;
        const hotkeyLabel = isBasicActive ? 'Q' : isUltimate ? 'E' : null;
        const isArmed = armedAction === ab.id;
        const alreadyInfused = ab.id === 'power_infusion' && hero.powerInfusionActive;
        const hasMana = hero.mana >= ab.manaCost;
        const canActivate = unlocked && !isPassive && !disabled && hasMana && !alreadyInfused;

        const tierTag = idx === 0 ? 'NV 3' : idx === 1 ? 'NV 7' : 'NV 10';
        const statusText = !unlocked
          ? `Bloqueado · Se desbloquea en Nivel ${ab.unlockLevel}`
          : isPassive
            ? 'Pasiva activa permanentemente'
            : alreadyInfused
              ? 'Buff activo durante este piso'
              : isArmed
                ? 'Modo apuntado activo (Esc / Clic Der cancela)'
                : hasMana
                  ? 'Disponible para activar'
                  : `Maná insuficiente (necesitas ${ab.manaCost} MP)`;

        return (
          <GameTooltip
            key={ab.id}
            title={hotkeyLabel ? `${ab.name} [${hotkeyLabel}]` : ab.name}
            category={isPassive ? 'passive' : 'active'}
            badge={!unlocked ? `Nv ${ab.unlockLevel}` : isPassive ? 'Pasivo' : `${ab.manaCost} MP`}
            description={ab.description}
            metaRows={[
              ...(hotkeyLabel
                ? [{ label: 'Atajo PC', value: `Tecla [${hotkeyLabel}]`, tone: 'cyan' as const }]
                : []),
              {
                label: 'Estado',
                value: statusText,
                tone: !unlocked
                  ? 'default'
                  : isPassive || alreadyInfused
                    ? 'gold'
                    : hasMana
                      ? 'cyan'
                      : 'danger',
              },
            ]}
            placement="top"
          >
            <motion.button
              type="button"
              className={`dock-btn is-ability ${isPassive ? 'is-passive' : 'is-active'} ${
                isHeroSkill ? 'is-hero-skill' : ''
              } ${isUltimate ? 'is-ultimate' : ''} ${!unlocked ? 'is-locked' : ''} ${
                isArmed ? 'is-armed' : ''
              } ${canActivate && !isArmed ? 'is-ready' : ''} ${
                unlocked && !isPassive && !hasMana ? 'is-no-mana' : ''
              } ${alreadyInfused ? 'is-infused' : ''}`}
              disabled={!unlocked || isPassive || (!canActivate && !isArmed)}
              whileTap={canActivate ? { scale: 0.93 } : undefined}
              onClick={() => onTriggerAbility(ab.id)}
              aria-label={hotkeyLabel ? `${ab.name} [Tecla ${hotkeyLabel}]` : `${ab.name} (${tierTag})`}
            >
              {showKeyHints && hotkeyLabel ? (
                <span className="dock-hotkey-badge">[{hotkeyLabel}]</span>
              ) : (
                <span className="dock-key-tag">{tierTag}</span>
              )}
              <AbilityIcon abilityId={ab.id} size={isHeroSkill ? 30 : 23} />

              {!unlocked ? (
                <span className="dock-lock-badge">🔒 {ab.unlockLevel}</span>
              ) : isPassive ? (
                <span className="dock-cost-pill is-passive">PAS</span>
              ) : alreadyInfused ? (
                <span className="dock-cost-pill is-gold">ON</span>
              ) : (
                <span className={`dock-cost-pill is-mp ${!hasMana ? 'is-depleted' : ''}`}>
                  {ab.manaCost} MP
                </span>
              )}
            </motion.button>
          </GameTooltip>
        );
      })}
    </section>
  );
}
