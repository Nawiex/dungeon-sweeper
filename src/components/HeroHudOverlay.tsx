import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import {
  COMBAT_BALANCE,
  FALLBACK_SPRITE_DATA_URI,
  JOB_BALANCE,
  LEVEL_UP_HP_RECOVER,
  LEVEL_UP_MANA_RECOVER,
  getEffectivePerception,
  getEffectivePower,
  getHeroPortraitPath,
} from '../engine';
import type { HeroState, JobId } from '../engine';
import { useI18n } from '../i18n/I18nProvider';
import { GameTooltip } from './GameTooltip';

const ROMAN_TIER: Record<number, string> = { 1: 'I', 2: 'II', 3: 'III' };

interface HeroHudOverlayProps {
  hero: HeroState;
  manaPulse: number;
  isFloorRewardPending?: boolean;
  isCompact?: boolean;
  onToggleCompact?: () => void;
  onOpenLevelUp: () => void;
  onCancelShadowCloak?: () => void;
}

function CollapseChevronIcon({ collapsed }: { collapsed: boolean }) {
  return (
    <svg
      viewBox="0 0 16 16"
      width="12"
      height="12"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {collapsed ? <polyline points="4 6 8 10 12 6" /> : <polyline points="4 10 8 6 12 10" />}
    </svg>
  );
}

function JobHeroPortrait({ jobId, jobName }: { jobId: JobId; jobName: string }) {
  const [src, setSrc] = useState<string>(() => getHeroPortraitPath(jobId));

  useEffect(() => {
    setSrc(getHeroPortraitPath(jobId));
  }, [jobId]);

  return (
    <img
      src={src}
      alt={jobName}
      width={54}
      height={54}
      className="hud-portrait-img"
      draggable={false}
      onError={() => {
        if (src !== FALLBACK_SPRITE_DATA_URI) {
          setSrc(FALLBACK_SPRITE_DATA_URI);
        }
      }}
    />
  );
}

export function HeroHudOverlay({
  hero,
  manaPulse,
  isFloorRewardPending = false,
  isCompact = false,
  onToggleCompact,
  onOpenLevelUp,
  onCancelShadowCloak,
}: HeroHudOverlayProps) {
  const { t } = useI18n();
  const hh = t.inGame.heroHud;
  const jobCopy = t.jobs[hero.job];
  const effectivePower = getEffectivePower(hero);
  const totalTempPower = hero.tempPowerBonus + hero.itemTempPowerBonus;
  const effectivePerception = getEffectivePerception(hero);
  const totalTempPerception = hero.itemTempPerceptionBonus;
  const xpPct = Math.min(100, Math.round((hero.xp / hero.xpToNextLevel) * 100));

  const totalVitalCap = hero.maxHp + hero.shield;
  const hpFillPct = totalVitalCap > 0 ? Math.round((hero.hp / totalVitalCap) * 100) : 0;
  const shieldFillPct = totalVitalCap > 0 ? Math.round((hero.shield / totalVitalCap) * 100) : 0;
  const manaPct = hero.maxMana > 0 ? Math.round((hero.mana / hero.maxMana) * 100) : 0;

  if (isCompact) {
    return (
      <aside className="hud-hero-overlay is-compact-mini" aria-label={hero.name}>
        <div className="hud-mini-vitals-row">
          <span
            className={`hud-mini-lvl-badge is-${hero.job.toLowerCase()} ${
              hero.isGhost ? 'is-ghost' : ''
            }`}
          >
            {hero.isGhost ? hh.ghostTag : `${t.levelPrefix.toUpperCase()} ${hero.level}`}
          </span>

          <div className="hud-mini-bars">
            <div className="hud-bar-track is-hp is-mini">
              <motion.div
                className="hud-bar-fill is-hp"
                initial={false}
                animate={{ width: `${hpFillPct}%` }}
                transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              />
              {hero.shield > 0 && (
                <motion.div
                  className="hud-bar-fill is-shield"
                  initial={false}
                  animate={{ width: `${shieldFillPct}%` }}
                  transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                />
              )}
              <span className="hud-bar-value">
                HP {hero.hp}/{hero.maxHp}
                {hero.shield > 0 && <em className="hud-shield-inline"> +{hero.shield}</em>}
              </span>
            </div>

            <div className="hud-bar-track is-mp is-mini">
              <motion.div
                className="hud-bar-fill is-mp"
                initial={false}
                animate={{ width: `${manaPct}%` }}
                transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              />
              <span className="hud-bar-value">
                MP {hero.mana}/{hero.maxMana}
              </span>
            </div>
          </div>

          {onToggleCompact && (
            <button
              type="button"
              className="hud-hero-collapse-btn"
              onClick={onToggleCompact}
              aria-label={hh.expandCardAria}
              title={hh.expandCardAria}
            >
              <CollapseChevronIcon collapsed />
            </button>
          )}
        </div>

        <div className="hud-mini-stats-row">
          <div
            className={`hud-mini-stat-chip is-power ${totalTempPower > 0 ? 'is-buffed' : ''} ${
              hero.isCursed ? 'is-cursed-stat' : ''
            }`}
          >
            <span>{t.inGame.powerShort}</span>
            <strong>{effectivePower}</strong>
          </div>
          <div
            className={`hud-mini-stat-chip is-perception ${
              totalTempPerception > 0 ? 'is-buffed-cyan' : ''
            } ${hero.isBlinded ? 'is-blinded-stat' : ''}`}
          >
            <span>PER</span>
            <strong>{effectivePerception}</strong>
          </div>
          {hero.isCursed && !hero.isGhost && (
            <span className="hud-mini-status-pill is-cursed" title={hh.curseTitle}>
              −2 {t.inGame.powerShort}
            </span>
          )}
          {hero.isBlinded && !hero.isGhost && (
            <span className="hud-mini-status-pill is-blinded" title={hh.blindTitle}>
              −2 PER
            </span>
          )}
          {hero.shadowCloakActive && !hero.isGhost && (
            <button
              type="button"
              className="hud-mini-status-pill is-cloak"
              onClick={onCancelShadowCloak}
              title={hh.shadowCloakDesc}
            >
              {hero.shadowCloakCharges}
            </button>
          )}
        </div>

        {hero.pendingLevelUps > 0 && !isFloorRewardPending && (
          <button
            type="button"
            className="hud-levelup-cta is-flat-levelup"
            onClick={onOpenLevelUp}
          >
            <span>★ {hh.levelUpBtn}</span>
            {hero.pendingLevelUps > 1 && (
              <span className="hud-levelup-badge">×{hero.pendingLevelUps}</span>
            )}
          </button>
        )}
      </aside>
    );
  }

  return (
    <aside className="hud-hero-overlay" aria-label={hero.name}>
      <div className="hud-hero-top">
        <div
          className={`hud-portrait-box is-${hero.job.toLowerCase()} ${hero.isGhost ? 'is-ghost' : ''}`}
        >
          <JobHeroPortrait jobId={hero.job} jobName={jobCopy.name} />
          <span className="hud-lvl-chip">
            {hero.isGhost ? hh.ghostTag : `${t.levelPrefix.toUpperCase()} ${hero.level}`}
          </span>
        </div>

        <div className="hud-hero-vitals">
          <div className="hud-identity-row">
            <h2 className="hud-hero-name" title={hero.name}>
              {hero.name}
            </h2>
            <span className={`hud-job-tag is-${hero.job.toLowerCase()}`}>{jobCopy.name}</span>
            {onToggleCompact && (
              <button
                type="button"
                className="hud-hero-collapse-btn"
                onClick={onToggleCompact}
                aria-label={hh.collapseCardAria}
                title={hh.collapseCardAria}
              >
                <CollapseChevronIcon collapsed={false} />
              </button>
            )}
          </div>

          {/* XP Bar */}
          <GameTooltip
            title={hh.xpTitle(hero.level)}
            category="stat"
            badge={`${hero.xp} / ${hero.xpToNextLevel} XP`}
            description={hh.xpDesc(LEVEL_UP_HP_RECOVER, LEVEL_UP_MANA_RECOVER)}
            metaRows={[
              {
                label: hh.unlocksLabel,
                value: Object.values(JOB_BALANCE.abilityUnlockLevels)
                  .map((l) => `${t.levelPrefix} ${l}`)
                  .join(' · '),
                tone: 'violet',
              },
            ]}
            placement="right"
          >
            <div className="hud-xp-wrap">
              <div className="hud-xp-track">
                <motion.div
                  className="hud-xp-fill"
                  initial={false}
                  animate={{ width: `${xpPct}%` }}
                  transition={{ type: 'spring', stiffness: 260, damping: 28 }}
                />
              </div>
              <span className="hud-xp-num">
                {hero.xp}/{hero.xpToNextLevel} XP
              </span>
            </div>
          </GameTooltip>

          {/* HP + Shield Bar */}
          <GameTooltip
            title={hh.hpTitle}
            category="stat"
            badge={
              hero.shield > 0
                ? `${hero.hp}/${hero.maxHp} HP + ${hero.shield}`
                : `${hero.hp}/${hero.maxHp} HP`
            }
            description={hh.hpDesc}
            metaRows={
              hero.shield > 0
                ? [
                    {
                      label: hh.shieldLabel,
                      value: `${hero.shield} / ${JOB_BALANCE.MAX_SHIELD}`,
                      tone: 'cyan',
                    },
                  ]
                : undefined
            }
            placement="right"
          >
            <div className="hud-bar-row">
              <span className="hud-bar-label is-hp">HP</span>
              <div className="hud-bar-track is-hp">
                <motion.div
                  className="hud-bar-fill is-hp"
                  initial={false}
                  animate={{ width: `${hpFillPct}%` }}
                  transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                />
                {hero.shield > 0 && (
                  <motion.div
                    className="hud-bar-fill is-shield"
                    initial={false}
                    animate={{ width: `${shieldFillPct}%` }}
                    transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                  />
                )}
                <span className="hud-bar-value">
                  {hero.hp}/{hero.maxHp}
                  {hero.shield > 0 && <em className="hud-shield-inline"> +{hero.shield}</em>}
                </span>
              </div>
            </div>
          </GameTooltip>

          {/* MP Bar */}
          <GameTooltip
            title={hh.mpTitle}
            category="stat"
            badge={`${hero.mana} / ${hero.maxMana} MP`}
            description={hh.mpDesc}
            placement="right"
          >
            <motion.div
              className="hud-bar-row"
              key={`mp-bar-${manaPulse}`}
              animate={manaPulse > 0 ? { scale: [1, 1.03, 1] } : undefined}
              transition={{ duration: 0.2 }}
            >
              <span className="hud-bar-label is-mp">MP</span>
              <div className="hud-bar-track is-mp">
                <motion.div
                  className="hud-bar-fill is-mp"
                  initial={false}
                  animate={{ width: `${manaPct}%` }}
                  transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                />
                <span className="hud-bar-value">
                  {hero.mana}/{hero.maxMana}
                </span>
              </div>
            </motion.div>
          </GameTooltip>
        </div>
      </div>

      {/* Core Stats: POWER & PERCEPTION (jargon-free 2-line tooltips) */}
      <div className="hud-stats-strip">
        <GameTooltip
          title={hh.powerTitle}
          category="stat"
          badge={`${t.inGame.powerShort} ${effectivePower}`}
          description={hh.powerDesc}
          metaRows={
            totalTempPower > 0 || hero.isCursed
              ? [
                  { label: hh.baseStat, value: String(hero.power) },
                  ...(hero.tempPowerBonus > 0
                    ? [
                        {
                          label: t.jobs.CLERIC.abilities.power_infusion.name,
                          value: `+${hero.tempPowerBonus} ${t.inGame.powerShort}`,
                          tone: 'gold' as const,
                        },
                      ]
                    : []),
                  ...(hero.itemTempPowerBonus > 0
                    ? [
                        {
                          label: t.inGame.inventory.items.power_elixir.name,
                          value: `+${hero.itemTempPowerBonus} ${t.inGame.powerShort}`,
                          tone: 'danger' as const,
                        },
                      ]
                    : []),
                  ...(hero.isCursed
                    ? [
                        {
                          label: hh.curseTitle,
                          value: `-${COMBAT_BALANCE.CURSE_POWER_PENALTY} ${t.inGame.powerShort}`,
                          tone: 'violet' as const,
                        },
                      ]
                    : []),
                ]
              : undefined
          }
          footer={totalTempPower > 0 || hero.isCursed ? hh.tempFloorNote : undefined}
          placement="bottom"
        >
          <div
            className={`hud-stat-chip is-power ${totalTempPower > 0 ? 'is-buffed' : ''} ${
              hero.isCursed ? 'is-cursed-stat' : ''
            }`}
          >
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" aria-hidden="true">
              <path
                d="M5 19 L17 7 M13 5 L19 5 L19 11 M8 14 L10 16"
                stroke={hero.isCursed ? '#c084fc' : '#ff7597'}
                strokeWidth="2.3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="hud-stat-name">{hh.powerLabel}</span>
            <strong className="hud-stat-val">{effectivePower}</strong>
            {totalTempPower > 0 && <span className="hud-buff-dot">+{totalTempPower}</span>}
          </div>
        </GameTooltip>

        <GameTooltip
          title={hh.perceptionTitle}
          category="stat"
          badge={`PER ${effectivePerception}`}
          description={hh.perceptionDesc}
          metaRows={
            totalTempPerception > 0 || hero.isBlinded
              ? [
                  { label: hh.baseStat, value: String(hero.perception) },
                  ...(totalTempPerception > 0
                    ? [
                        {
                          label: t.inGame.inventory.items.clarity_elixir.name,
                          value: `+${totalTempPerception} PER`,
                          tone: 'cyan' as const,
                        },
                      ]
                    : []),
                  ...(hero.isBlinded
                    ? [
                        {
                          label: hh.blindTitle,
                          value: `-${COMBAT_BALANCE.BLIND_PERCEPTION_PENALTY} PER`,
                          tone: 'gold' as const,
                        },
                      ]
                    : []),
                ]
              : undefined
          }
          footer={totalTempPerception > 0 || hero.isBlinded ? hh.tempFloorNote : undefined}
          placement="bottom"
        >
          <div
            className={`hud-stat-chip is-perception ${totalTempPerception > 0 ? 'is-buffed-cyan' : ''} ${
              hero.isBlinded ? 'is-blinded-stat' : ''
            }`}
          >
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" aria-hidden="true">
              <path
                d="M2.5 12 Q12 4.5 21.5 12 Q12 19.5 2.5 12 Z"
                stroke={hero.isBlinded ? '#fb923c' : '#67e8f9'}
                strokeWidth="2.1"
                fill={hero.isBlinded ? 'rgba(251, 146, 60, 0.16)' : 'rgba(56, 228, 255, 0.14)'}
              />
              <circle cx="12" cy="12" r="3" fill={hero.isBlinded ? '#fb923c' : '#38e4ff'} />
              {hero.isBlinded && (
                <path d="M5 19 L19 5" stroke="#fde047" strokeWidth="2.2" strokeLinecap="round" />
              )}
            </svg>
            <span className="hud-stat-name">{hh.perceptionLabel}</span>
            <strong className="hud-stat-val">{effectivePerception}</strong>
            {totalTempPerception > 0 && (
              <span className="hud-buff-dot is-cyan">+{totalTempPerception}</span>
            )}
          </div>
        </GameTooltip>
      </div>

      {/* Compact Runic Equipment Tier Strip (shown when >= 1 piece equipped) */}
      {((hero.equipment?.sword ?? 0) > 0 ||
        (hero.equipment?.lenses ?? 0) > 0 ||
        (hero.equipment?.armor ?? 0) > 0 ||
        (hero.equipment?.crown ?? 0) > 0) && (
        <GameTooltip
          title={hh.equipmentTitle}
          category="item"
          description={hh.equipmentDesc}
          placement="right"
        >
          <div className="hud-equip-strip" aria-label={hh.equipmentTitle}>
            {(hero.equipment?.sword ?? 0) > 0 && (
              <span className="hud-equip-pill is-sword">
                {hh.equipmentSlots.sword} {ROMAN_TIER[hero.equipment.sword]}
              </span>
            )}
            {(hero.equipment?.lenses ?? 0) > 0 && (
              <span className="hud-equip-pill is-lenses">
                {hh.equipmentSlots.lenses} {ROMAN_TIER[hero.equipment.lenses]}
              </span>
            )}
            {(hero.equipment?.armor ?? 0) > 0 && (
              <span className="hud-equip-pill is-armor">
                {hh.equipmentSlots.armor} {ROMAN_TIER[hero.equipment.armor]}
              </span>
            )}
            {(hero.equipment?.crown ?? 0) > 0 && (
              <span className="hud-equip-pill is-crown">
                {hh.equipmentSlots.crown} {ROMAN_TIER[hero.equipment.crown]}
              </span>
            )}
          </div>
        </GameTooltip>
      )}

      {/* Active Curse Status Badge (cleansable via Magic Well, Mage Dispel, or floor descent) */}
      {hero.isCursed && !hero.isGhost && (
        <GameTooltip
          title={hh.curseTitle}
          category="stat"
          badge={`-${COMBAT_BALANCE.CURSE_POWER_PENALTY} ${t.inGame.powerShort}`}
          description={hh.curseDesc}
          placement="right"
        >
          <div className="hud-curse-badge" role="status">
            <svg viewBox="0 0 18 18" width="14" height="14" fill="none" aria-hidden="true">
              <polygon
                points="9,1.5 16,9 9,16.5 2,9"
                fill="rgba(76, 29, 149, 0.72)"
                stroke="#4ade80"
                strokeWidth="1.6"
              />
              <circle cx="9" cy="9" r="2.4" fill="#c084fc" />
            </svg>
            <span>{hh.curseBadge}</span>
          </div>
        </GameTooltip>
      )}

      {/* Active Blindness Status Badge (-2 PER, cleansable via Magic Well, Dispel, Cleanse Elixir, or floor descent) */}
      {hero.isBlinded && !hero.isGhost && (
        <GameTooltip
          title={hh.blindTitle}
          category="stat"
          badge={`-${COMBAT_BALANCE.BLIND_PERCEPTION_PENALTY} PER`}
          description={hh.blindDesc}
          placement="right"
        >
          <div className="hud-blind-badge" role="status">
            <svg viewBox="0 0 18 18" width="14" height="14" fill="none" aria-hidden="true">
              <path
                d="M2.2 9 Q9 3.6 15.8 9 Q9 14.4 2.2 9 Z"
                fill="rgba(124, 45, 18, 0.78)"
                stroke="#fb923c"
                strokeWidth="1.5"
              />
              <circle cx="9" cy="9" r="2" fill="#fed7aa" />
              <path d="M3.5 14.5 L14.5 3.5" stroke="#fde047" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
            <span>{hh.blindBadge}</span>
          </div>
        </GameTooltip>
      )}

      {hero.shadowCloakActive && !hero.isGhost && (
        <GameTooltip
          title={t.jobs.ROGUE.abilities.rogue_shadow_cloak.name}
          category="passive"
          badge={hh.shadowCloakCharges(hero.shadowCloakCharges)}
          description={hh.shadowCloakDesc}
          placement="right"
        >
          <button
            type="button"
            className="hud-shadow-cloak-badge"
            onClick={onCancelShadowCloak}
            aria-label={hh.shadowCloakBadge(
              t.jobs.ROGUE.abilities.rogue_shadow_cloak.name,
              hero.shadowCloakCharges,
            )}
          >
            <svg viewBox="0 0 18 18" width="14" height="14" fill="none" aria-hidden="true">
              <path d="M9 1.5 L13.5 5 L15.5 12 Q13 15.5 9 16.5 Q5 15.5 2.5 12 L4.5 5 Z" fill="#111827" stroke="#a7f3d0" strokeWidth="1.2" strokeLinejoin="round" />
              <path d="M5.5 5.5 Q9 2.8 12.5 5.5 L11.5 10.5 Q9 12.8 6.5 10.5 Z" fill="#1e293b" stroke="#6ee7b7" strokeWidth="0.9" />
              <circle cx="7.8" cy="7.2" r="0.55" fill="#67e8f9" />
              <circle cx="10.2" cy="7.2" r="0.55" fill="#67e8f9" />
            </svg>
            <span>
              {hh.shadowCloakBadge(
                t.jobs.ROGUE.abilities.rogue_shadow_cloak.name,
                hero.shadowCloakCharges,
              )}
            </span>
          </button>
        </GameTooltip>
      )}

      {/* Non-blocking flat ES/EN LEVEL UP button (no outer glow) */}
      {hero.pendingLevelUps > 0 && !isFloorRewardPending && (
        <button
          type="button"
          className="hud-levelup-cta is-flat-levelup"
          onClick={onOpenLevelUp}
        >
          <span>★ {hh.levelUpBtn}</span>
          {hero.pendingLevelUps > 1 && (
            <span className="hud-levelup-badge">×{hero.pendingLevelUps}</span>
          )}
        </button>
      )}
    </aside>
  );
}
