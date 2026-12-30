import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { FALLBACK_SPRITE_DATA_URI, getHeroPortraitPath } from '../engine';
import type { CampfireSupplyId, GameState } from '../engine';
import { useI18n } from '../i18n/I18nProvider';
import { LockpickDockIcon } from './ActionDock';
import { ConsumableGlyph } from './InventoryBar';
import { ShopOverlay } from './ShopOverlay';

interface FloorOverlayProps {
  state: GameState;
  isMultiplayer?: boolean;
  isTouchMode?: boolean;
  isHost?: boolean;
  onChooseStartingSupply: (supplyId: CampfireSupplyId) => void;
  onChooseCampfire: (supplyId: CampfireSupplyId) => void;
  onBuyShopOffer?: (offerId: string) => void;
  onSellShopSlot?: (slotIndex: number) => void;
  onFinishShop?: () => void;
  onContinueEndless?: () => void;
  onMinimizeDeath?: () => void;
  onRestartRun: () => void;
}

/** Real SVG icon for each supply card (reuses exact item glyphs + crisp buff icons). */
export function SupplyCardSvg({ id }: { id: CampfireSupplyId }) {
  switch (id) {
    case 'give_health_potion':
      return <ConsumableGlyph itemId="health_potion" size={38} />;
    case 'give_mana_potion':
      return <ConsumableGlyph itemId="mana_potion" size={38} />;
    case 'give_radar_scroll':
      return <ConsumableGlyph itemId="radar_scroll" size={38} />;
    case 'give_power_elixir':
      return <ConsumableGlyph itemId="power_elixir" size={38} />;
    case 'give_clarity_elixir':
      return <ConsumableGlyph itemId="clarity_elixir" size={38} />;
    case 'give_cleanse_elixir':
      return <ConsumableGlyph itemId="cleanse_elixir" size={38} />;
    case 'give_venom_vial':
      return <ConsumableGlyph itemId="venom_vial" size={38} />;
    case 'give_arcane_blessing_scroll':
      return <ConsumableGlyph itemId="arcane_blessing_scroll" size={38} />;
    case 'give_phoenix_scroll':
      return <ConsumableGlyph itemId="phoenix_scroll" size={38} />;
    case 'add_2_lockpicks':
      return <LockpickDockIcon size={36} />;
    case 'heal_2_hp':
    default:
      return (
        <svg viewBox="0 0 36 36" width="38" height="38" fill="none" aria-hidden="true">
          <path
            d="M18 30 C18 30 6 22.5 6 14.2 C6 10.2 9.2 7.2 13 7.2 C15.2 7.2 17 8.4 18 10.1 C19 8.4 20.8 7.2 23 7.2 C26.8 7.2 30 10.2 30 14.2 C30 22.5 18 30 18 30 Z"
            fill="rgba(44, 234, 163, 0.25)"
            stroke="#2ceaa3"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M18 13 L18 23 M13 18 L23 18" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
  }
}

/** Monochrome linear SVG Ghost icon (shared across Death Modal and Ghost Mode bar). */
export function GhostLinearIcon({ size = 17 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 20V11a7 7 0 0 1 14 0v9l-2.5-2-2.2 2-2.3-2-2.3 2-2.2-2Z" />
      <circle cx="9.5" cy="11" r="1" fill="currentColor" stroke="none" />
      <circle cx="14.5" cy="11" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** Crisp SVG icons for the 2x2 Death Summary Stats Grid & Death Cause. */
function DeathStatIcon({ kind }: { kind: 'floor' | 'level' | 'monsters' | 'traps' | 'skull' }) {
  return (
    <svg
      viewBox="0 0 20 20"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {kind === 'floor' && (
        <>
          <path d="M3 16h4v-4h4V8h4V4h2" />
          <path d="M3 16h14" />
        </>
      )}
      {kind === 'level' && (
        <polygon points="10,2.5 12.2,7.2 17.4,7.8 13.5,11.3 14.5,16.5 10,13.9 5.5,16.5 6.5,11.3 2.6,7.8 7.8,7.2" />
      )}
      {kind === 'monsters' && (
        <>
          <path d="M4 16 L14 6 M10 4 L16 4 L16 10" />
          <path d="M6 12 L8 14" />
        </>
      )}
      {kind === 'traps' && (
        <>
          <circle cx="10" cy="10" r="6.5" />
          <path d="M10 3.5 V6 M10 14 V16.5 M3.5 10 H6 M14 10 H16.5" />
          <circle cx="10" cy="10" r="1.8" fill="currentColor" stroke="none" />
        </>
      )}
      {kind === 'skull' && (
        <>
          <path d="M5 10.5a5 5 0 1 1 10 0c0 1.8-.9 3.1-2 3.8V16H7v-1.7c-1.1-.7-2-2-2-3.8Z" />
          <circle cx="8.2" cy="10" r="1" fill="currentColor" stroke="none" />
          <circle cx="11.8" cy="10" r="1" fill="currentColor" stroke="none" />
        </>
      )}
    </svg>
  );
}

export function FloorOverlay({
  state,
  isMultiplayer = false,
  isTouchMode = false,
  isHost = true,
  onChooseStartingSupply,
  onChooseCampfire,
  onBuyShopOffer,
  onSellShopSlot,
  onFinishShop,
  onContinueEndless,
  onMinimizeDeath,
  onRestartRun,
}: FloorOverlayProps) {
  const { t } = useI18n();
  const sup = t.inGame.supplies;
  const dth = t.inGame.death;
  const vic = t.inGame.victory;
  const isStartingSupply = state.status === 'starting_supply';
  const isCleared = state.status === 'floor_cleared';
  const isExpeditionVictory = state.status === 'expedition_victory';
  const jobCopy = t.jobs[state.hero.job];

  const [selectedSupplyId, setSelectedSupplyId] = useState<CampfireSupplyId | null>(null);

  const choicesKey = state.campfireChoices.map((c) => c.id).join('|');
  useEffect(() => {
    setSelectedSupplyId(null);
  }, [state.status, state.floor, choicesKey]);

  const onPick = isStartingSupply ? onChooseStartingSupply : onChooseCampfire;
  const alreadyPickedMp = isMultiplayer && isCleared && state.hero.campfirePicked;

  // Silent PC keyboard shortcuts: 1-3 select card, Enter confirms
  useEffect(() => {
    if ((!isStartingSupply && !isCleared) || alreadyPickedMp) return undefined;
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      const idx = Number(event.key) - 1;
      if (idx >= 0 && idx < state.campfireChoices.length) {
        event.preventDefault();
        setSelectedSupplyId(state.campfireChoices[idx].id);
        return;
      }
      if (event.key === 'Enter' && selectedSupplyId) {
        event.preventDefault();
        onPick(selectedSupplyId);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [alreadyPickedMp, isCleared, isStartingSupply, onPick, selectedSupplyId, state.campfireChoices]);

  // --- A0. Between-Floor Merchant Shop (Hito 10A replaces 1-of-3 floor reward) ---
  if (isCleared && onBuyShopOffer && onSellShopSlot && onFinishShop) {
    return (
      <ShopOverlay
        state={state}
        isMultiplayer={isMultiplayer}
        isTouchMode={isTouchMode}
        onBuyOffer={onBuyShopOffer}
        onSellSlot={onSellShopSlot}
        onFinishShop={onFinishShop}
      />
    );
  }

  // --- A. Starting Supply & Floor Reward (Unified Clean Supplies Modal) ---
  if (isStartingSupply || isCleared) {
    const selectedOption = state.campfireChoices.find((c) => c.id === selectedSupplyId) ?? null;
    const selectedCopy = selectedOption ? sup.items[selectedOption.id] : null;

    return (
      <motion.div
        className="overlay-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.16 }}
      >
        <motion.div
          className="campfire-modal is-clean-supplies"
          initial={{ scale: 0.94, y: 12, opacity: 0 }}
          animate={{ scale: 1, y: 0, opacity: 1 }}
          exit={{ scale: 0.96, opacity: 0 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
          role="dialog"
          aria-modal="true"
          aria-label={isStartingSupply ? sup.startingTitle : sup.clearedTitle(state.floor + 1)}
        >
          {/* Compact plain top header (no bordered kicker pill, no "HOGUERA", no instruction paragraph) */}
          <div className="supplies-header">
            <span className="supplies-eyebrow">
              {isStartingSupply
                ? sup.startingKicker(jobCopy.name)
                : sup.clearedKicker(state.floor)}
            </span>
            <div className="supplies-title-row">
              <h2 className="overlay-title supplies-title">
                {isStartingSupply ? sup.startingTitle : sup.clearedTitle(state.floor + 1)}
              </h2>
              {isCleared && state.lastFloorClearXp > 0 && (
                <span className="floor-xp-reward-pill">★ +{state.lastFloorClearXp} XP</span>
              )}
            </div>
          </div>

          {alreadyPickedMp ? (
            <div className="mp-campfire-wait-box">
              <strong>{sup.mpWaitingTitle}</strong>
              <div className="mp-campfire-status-row">
                {state.party.map((m) => (
                  <span
                    key={m.id}
                    className={`mp-ready-pill ${m.campfirePicked ? 'is-ready' : 'is-waiting'}`}
                  >
                    {m.name}: {m.campfirePicked ? sup.mpReady : sup.mpChoosing}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <>
              <div className="campfire-grid is-clean-3col">
                {state.campfireChoices.map((supply) => {
                  const isSelected = selectedSupplyId === supply.id;
                  const copy = sup.items[supply.id];
                  const destText =
                    copy.destination === 'inventory' ? sup.toInventory : sup.instantEffect;

                  return (
                    <button
                      key={supply.id}
                      type="button"
                      className={`campfire-card is-clean-card ${
                        supply.id === 'give_phoenix_scroll' ? 'is-phoenix-supply' : ''
                      } ${isSelected ? 'is-selected' : ''}`}
                      aria-pressed={isSelected}
                      onClick={() => setSelectedSupplyId(supply.id)}
                    >
                      {isSelected && <span className="campfire-selected-check">✓</span>}
                      <div className="supply-card-icon">
                        <SupplyCardSvg id={supply.id} />
                      </div>
                      <h3>{copy.name}</h3>
                      <span className="campfire-tag">{copy.shortTag}</span>
                      <span className="supply-dest-line">{destText}</span>
                    </button>
                  );
                })}
              </div>

              <div className="campfire-confirm-bar">
                <button
                  type="button"
                  className="flat-cta is-cyan campfire-confirm-btn"
                  disabled={!selectedOption}
                  onClick={() => {
                    if (selectedOption) onPick(selectedOption.id);
                  }}
                >
                  {selectedCopy ? `${sup.choosePrefix} ${selectedCopy.name}` : sup.chooseIdle}
                </button>
              </div>
            </>
          )}
        </motion.div>
      </motion.div>
    );
  }

  // --- A2. Expedition Victory Screen (Milestone Final Boss Conquered) ---
  if (isExpeditionVictory) {
    const lengthCopy = t.setup.expeditionLengths[state.expeditionLength ?? 'MEDIUM'];
    return (
      <motion.div
        className="overlay-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.18 }}
      >
        <motion.div
          className="overlay-card is-victory is-summary"
          initial={{ scale: 0.94, y: 12, opacity: 0 }}
          animate={{ scale: 1, y: 0, opacity: 1 }}
          exit={{ scale: 0.96, opacity: 0 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          role="dialog"
          aria-modal="true"
          aria-label={vic.title}
        >
          <div className="victory-header">
            <span className="victory-kicker">
              {vic.kicker(lengthCopy.name, state.floor)}
            </span>
            <h2 className="overlay-title victory-title">{vic.title}</h2>
            <p className="victory-subtitle">
              {isMultiplayer
                ? vic.subtitleMp(state.party.length, state.floor)
                : vic.subtitleSp(state.hero.name, state.floor)}
            </p>
          </div>

          <div className="summary-stats-grid victory-stats-grid">
            <div className="overlay-stat-box">
              <span className="death-stat-icon is-cyan">
                <DeathStatIcon kind="floor" />
              </span>
              <strong>{String(state.floor).padStart(2, '0')}</strong>
              <span>{dth.floorStat}</span>
            </div>
            <div className="overlay-stat-box">
              <span className="death-stat-icon is-gold">
                <DeathStatIcon kind="level" />
              </span>
              <strong>
                {t.levelPrefix} {state.hero.level}
              </strong>
              <span>{dth.levelStat}</span>
            </div>
            <div className="overlay-stat-box">
              <span className="death-stat-icon is-red">
                <DeathStatIcon kind="monsters" />
              </span>
              <strong>{state.runStats.monstersDefeated}</strong>
              <span>{dth.monstersStat}</span>
            </div>
            <div className="overlay-stat-box">
              <span className="death-stat-icon is-violet">
                <DeathStatIcon kind="traps" />
              </span>
              <strong>{state.runStats.trapsDisarmed}</strong>
              <span>{dth.trapsStat}</span>
            </div>
          </div>

          {!isMultiplayer || isHost ? (
            <div className="victory-actions-col">
              {onContinueEndless && (
                <button
                  type="button"
                  className="flat-cta is-gold victory-endless-btn"
                  onClick={onContinueEndless}
                >
                  <span>∞ {vic.continueEndlessBtn}</span>
                </button>
              )}
              <span className="victory-endless-note">{vic.endlessNote}</span>
              <button
                type="button"
                className="menu-secondary-btn victory-finish-btn"
                onClick={onRestartRun}
              >
                {isMultiplayer ? vic.returnLobbyBtn : vic.finishNewBtn}
              </button>
            </div>
          ) : (
            <p className="mp-subtitle" style={{ textAlign: 'center', marginTop: 12 }}>
              {vic.waitingHostVictory}
            </p>
          )}
        </motion.div>
      </motion.div>
    );
  }

  // --- B. Redesigned Death Screen (Ghost Portrait + Rotating Cryptic Epitaphs + 2x2 SVG Grid + Mobile 2-Col) ---
  const rawCause = state.runStats.deathCause ?? '';
  const isTrapDeath = /trampa|trap/i.test(rawCause);
  const epitaphPool = isTrapDeath ? dth.trapEpitaphs : dth.monsterEpitaphs;
  const epitaphIdx =
    Math.abs((state.config.seed || 7) + state.floor * 13 + state.turn * 5) % epitaphPool.length;
  const epitaph = epitaphPool[epitaphIdx];

  // Clean 1-line death cause removing redundant floor suffix if engine included one
  const cleanCause = rawCause
    .replace(/\s*\(?en el piso\s*\d+\)?/gi, '')
    .replace(/\s*·\s*piso\s*\d+/gi, '')
    .replace(/^derrotado por\s+/i, '')
    .replace(/^cayó en una?\s+/i, '')
    .trim();

  const hasLivingAllies =
    isMultiplayer && state.party.some((m) => m.id !== state.hero.id && !m.isGhost);

  return (
    <motion.div
      className="overlay-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
    >
      <motion.div
        className="overlay-card is-lost is-summary is-death-redesign"
        initial={{ scale: 0.94, y: 12, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.96, opacity: 0 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        role="dialog"
        aria-modal="true"
        aria-label={state.hero.name}
      >
        <div className="death-layout-grid">
          {/* Left Column (Portrait + Identity + Epitaph + Cause) */}
          <div className="death-identity-col">
            <div className="death-ghost-portrait" aria-hidden="true">
              <img
                src={getHeroPortraitPath(state.hero.job)}
                alt={jobCopy.name}
                width={66}
                height={66}
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = FALLBACK_SPRITE_DATA_URI;
                }}
              />
            </div>

            <h2 className="overlay-title death-hero-heading">
              {isMultiplayer
                ? dth.partyFallen(state.party.length)
                : `${state.hero.name} · ${jobCopy.name}`}
            </h2>

            <p className="death-epitaph">“{epitaph}”</p>

            {cleanCause && (
              <div className="death-cause-pill">
                <DeathStatIcon kind={isTrapDeath ? 'traps' : 'skull'} />
                <span>{cleanCause}</span>
              </div>
            )}
          </div>

          {/* Right Column (2x2 SVG Stats + Clean Flat Actions) */}
          <div className="death-stats-actions-col">
            <div className="summary-stats-grid">
              <div className="overlay-stat-box">
                <span className="death-stat-icon is-cyan">
                  <DeathStatIcon kind="floor" />
                </span>
                <strong>{String(state.floor).padStart(2, '0')}</strong>
                <span>{dth.floorStat}</span>
              </div>
              <div className="overlay-stat-box">
                <span className="death-stat-icon is-gold">
                  <DeathStatIcon kind="level" />
                </span>
                <strong>
                  {t.levelPrefix} {state.hero.level}
                </strong>
                <span>{dth.levelStat}</span>
              </div>
              <div className="overlay-stat-box">
                <span className="death-stat-icon is-red">
                  <DeathStatIcon kind="monsters" />
                </span>
                <strong>{state.runStats.monstersDefeated}</strong>
                <span>{dth.monstersStat}</span>
              </div>
              <div className="overlay-stat-box">
                <span className="death-stat-icon is-violet">
                  <DeathStatIcon kind="traps" />
                </span>
                <strong>{state.runStats.trapsDisarmed}</strong>
                <span>{dth.trapsStat}</span>
              </div>
            </div>

            <div className="death-actions-stack">
              {onMinimizeDeath && (
                <button
                  type="button"
                  className="menu-secondary-btn death-ghost-btn"
                  onClick={onMinimizeDeath}
                >
                  <GhostLinearIcon />
                  <span>{hasLivingAllies ? dth.spectateTeam : dth.viewMapGhost}</span>
                </button>
              )}

              {!isMultiplayer || isHost ? (
                <button
                  type="button"
                  className="flat-cta is-cyan death-retry-btn"
                  onClick={onRestartRun}
                >
                  {isMultiplayer ? dth.returnLobbyHost : dth.newExpedition}
                </button>
              ) : (
                <p className="mp-subtitle" style={{ textAlign: 'center' }}>
                  {dth.waitingHost}
                </p>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
