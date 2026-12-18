import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import {
  FALLBACK_SPRITE_DATA_URI,
  JOB_BALANCE,
  LEVEL_UP_HP_RECOVER,
  LEVEL_UP_MANA_RECOVER,
  getEffectivePerception,
  getEffectivePower,
  getHeroPortraitPath,
  getJobDefinition,
} from '../engine';
import type { HeroState, JobId } from '../engine';
import { GameTooltip } from './GameTooltip';

interface HeroHudOverlayProps {
  hero: HeroState;
  manaPulse: number;
  isFloorRewardPending?: boolean;
  onOpenLevelUp: () => void;
}

/** Replaceable HUD portrait loaded from /public/assets/sprites/heroes/*_portrait.svg with clean fallback. */
function JobHeroPortrait({ jobId, jobName }: { jobId: JobId; jobName: string }) {
  const [src, setSrc] = useState<string>(() => getHeroPortraitPath(jobId));

  useEffect(() => {
    setSrc(getHeroPortraitPath(jobId));
  }, [jobId]);

  return (
    <img
      src={src}
      alt={`Retrato de ${jobName}`}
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
  onOpenLevelUp,
}: HeroHudOverlayProps) {
  const jobDef = getJobDefinition(hero.job);
  const effectivePower = getEffectivePower(hero);
  const totalTempPower = hero.tempPowerBonus + hero.itemTempPowerBonus;
  const effectivePerception = getEffectivePerception(hero);
  const totalTempPerception = hero.itemTempPerceptionBonus;
  const xpPct = Math.min(100, Math.round((hero.xp / hero.xpToNextLevel) * 100));

  const totalVitalCap = hero.maxHp + hero.shield;
  const hpFillPct = totalVitalCap > 0 ? Math.round((hero.hp / totalVitalCap) * 100) : 0;
  const shieldFillPct = totalVitalCap > 0 ? Math.round((hero.shield / totalVitalCap) * 100) : 0;
  const manaPct = hero.maxMana > 0 ? Math.round((hero.mana / hero.maxMana) * 100) : 0;

  return (
    <aside className="hud-hero-overlay" aria-label="Ficha del héroe">
      <div className="hud-hero-top">
        {/* Distinct Job Portrait */}
        <div className={`hud-portrait-box is-${hero.job.toLowerCase()} ${hero.isGhost ? 'is-ghost' : ''}`}>
          <JobHeroPortrait jobId={hero.job} jobName={jobDef.name} />
          <span className="hud-lvl-chip">
            {hero.isGhost ? '👻 FANTASMA' : `NV ${hero.level}`}
          </span>
        </div>

        {/* Identity + HP/MP Bars */}
        <div className="hud-hero-vitals">
          <div className="hud-identity-row">
            <h2 className="hud-hero-name" title={hero.name}>
              {hero.name}
            </h2>
            <span className={`hud-job-tag is-${hero.job.toLowerCase()}`}>{jobDef.name}</span>
          </div>

          {/* Thin XP Bar */}
          <GameTooltip
            title={`Experiencia · Nivel ${hero.level}`}
            category="stat"
            badge={`${hero.xp} / ${hero.xpToNextLevel} XP`}
            description={`Sube de nivel derrotando monstruos, desarmando trampas o cruzando el portal EXIT. Al reclamar el nivel eliges +1 directo a cualquier stat y recuperas +${LEVEL_UP_HP_RECOVER} HP y +${LEVEL_UP_MANA_RECOVER} Maná.`}
            metaRows={[
              { label: 'Desbloqueos de Job', value: Object.values(JOB_BALANCE.abilityUnlockLevels).map((l) => `Nv ${l}`).join(' · '), tone: 'violet' },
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
            title="Vida (HP) y Escudo"
            category="stat"
            badge={hero.shield > 0 ? `${hero.hp}/${hero.maxHp} HP + ${hero.shield}🛡` : `${hero.hp}/${hero.maxHp} HP`}
            description="Si tu HP llega a 0 termina la expedición (Permadeath). Los puntos de Escudo (segmento azul) absorben daño antes que tu vida."
            metaRows={[
              { label: 'HP actual', value: `${hero.hp} / ${hero.maxHp}`, tone: 'danger' },
              { label: 'Escudo activo', value: `${hero.shield} / ${JOB_BALANCE.MAX_SHIELD}`, tone: 'cyan' },
            ]}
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
                  {hero.shield > 0 && <em className="hud-shield-inline"> +{hero.shield}🛡</em>}
                </span>
              </div>
            </div>
          </GameTooltip>

          {/* MP / Mana Bar */}
          <GameTooltip
            title="Maná (MP)"
            category="stat"
            badge={`${hero.mana} / ${hero.maxMana} MP`}
            description="Energía arcana para lanzar la Runa de Exploración (Clic Der) y los poderes activos de tu Job."
            metaRows={[
              { label: 'Recarga', value: 'Pociones de Maná o Subir Nivel', tone: 'violet' },
            ]}
            placement="right"
          >
            <motion.div
              className="hud-bar-row"
              key={`mp-bar-${manaPulse}`}
              animate={manaPulse > 0 ? { scale: [1, 1.03, 1] } : undefined}
              transition={{ duration: 0.24 }}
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

      {/* Bottom Compact Core Stats Row: POWER & PERCEPTION */}
      <div className="hud-stats-strip">
        <GameTooltip
          title="POWER (Fuerza de Combate)"
          category="stat"
          badge={`PWR ${effectivePower}`}
          description="El combate es 100% determinista: si tu POWER es mayor o igual al del monstruo, ganas sin sufrir daño (permaneciendo en tu casilla). Los buffs temporales duran hasta completar el piso actual."
          metaRows={[
            { label: 'Base', value: String(hero.power) },
            ...(hero.tempPowerBonus > 0
              ? [{ label: 'Power Infusion (Piso)', value: `+${hero.tempPowerBonus} PWR`, tone: 'gold' as const }]
              : []),
            ...(hero.itemTempPowerBonus > 0
              ? [{ label: 'Elixir de Fuerza (Piso)', value: `+${hero.itemTempPowerBonus} PWR`, tone: 'danger' as const }]
              : []),
          ]}
          footer={
            totalTempPower > 0
              ? 'Los bonos temporales se reinician al bajar al siguiente piso.'
              : undefined
          }
          placement="bottom"
        >
          <div className={`hud-stat-chip is-power ${totalTempPower > 0 ? 'is-buffed' : ''}`}>
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" aria-hidden="true">
              <path
                d="M5 19 L17 7 M13 5 L19 5 L19 11 M8 14 L10 16"
                stroke="#ff7597"
                strokeWidth="2.3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="hud-stat-name">POWER</span>
            <strong className="hud-stat-val">{effectivePower}</strong>
            {totalTempPower > 0 && (
              <span className="hud-buff-dot">+{totalTempPower}</span>
            )}
          </div>
        </GameTooltip>

        <GameTooltip
          title="PERCEPCIÓN (Detección Pasiva 3×3)"
          category="stat"
          badge={`PER ${effectivePerception}`}
          description="Detecta monstruos ocultos automáticamente al caminar (área 3×3): si Sigilo − PER ≤ 0 se revela completo; si es 1–2 aparece como Monstruo Sombrío (?); si ≥ 3 permanece oculto."
          metaRows={[
            { label: 'Base', value: String(hero.perception) },
            ...(totalTempPerception > 0
              ? [{ label: 'Elixir de Claridad (Piso)', value: `+${totalTempPerception} PER`, tone: 'cyan' as const }]
              : []),
            { label: 'Runa de Exploración', value: 'Determinista (1 MP)', tone: 'violet' },
          ]}
          footer={
            totalTempPerception > 0
              ? 'El Elixir de Claridad dura hasta completar el piso actual.'
              : 'La Runa (1 MP) siempre revela por capas sin depender de PER.'
          }
          placement="bottom"
        >
          <div className={`hud-stat-chip is-perception ${totalTempPerception > 0 ? 'is-buffed-cyan' : ''}`}>
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" aria-hidden="true">
              <path
                d="M2.5 12 Q12 4.5 21.5 12 Q12 19.5 2.5 12 Z"
                stroke="#67e8f9"
                strokeWidth="2.1"
                fill="rgba(56, 228, 255, 0.14)"
              />
              <circle cx="12" cy="12" r="3" fill="#38e4ff" />
            </svg>
            <span className="hud-stat-name">PERCEPCIÓN</span>
            <strong className="hud-stat-val">{effectivePerception}</strong>
            {totalTempPerception > 0 && (
              <span className="hud-buff-dot is-cyan">+{totalTempPerception}</span>
            )}
          </div>
        </GameTooltip>
      </div>

      {/* Non-blocking bright LEVEL UP! button (hidden during pending Floor Reward so supply choice always takes priority) */}
      {hero.pendingLevelUps > 0 && !isFloorRewardPending && (
        <motion.button
          type="button"
          className="hud-levelup-cta"
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: [1, 1.03, 1], opacity: 1 }}
          transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.96 }}
          onClick={onOpenLevelUp}
        >
          <span>★ LEVEL UP!</span>
          {hero.pendingLevelUps > 1 && (
            <span className="hud-levelup-badge">×{hero.pendingLevelUps}</span>
          )}
        </motion.button>
      )}
    </aside>
  );
}
