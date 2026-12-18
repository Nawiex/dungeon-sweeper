import { AnimatePresence, motion, useAnimationControls } from 'framer-motion';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  MONSTER_TRAIT_META,
  MOVEMENT_BALANCE,
  getEffectivePerception,
  getEffectivePower,
  getMonsterSpritePath,
  isTileLivingMonster,
} from '../engine';
import type {
  CampfireSupplyId,
  Coord,
  GameState,
  LevelUpChoice,
  Tile,
} from '../engine';
import type {
  AreaPulseFx,
  DisarmFx,
  FeedbackTone,
  FloatingFeedback,
  StunExpelFx,
  WalkDustFx,
} from '../hooks/useDungeonGame';
import type { ArmedActionId } from './ActionDock';
import { DungeonTile2D, TILE_PITCH, TILE_SIZE } from './DungeonTile2D';
import { FloorOverlay } from './FloorOverlay';
import { HeroAvatar } from './HeroAvatar';
import type { ActiveCombatSequence, PowerCastPulse } from './HeroAvatar';
import { LevelUpModal } from './LevelUpModal';
import { SIGNAL_PALETTE } from './signalPalette';

interface DungeonBoard2DProps {
  state: GameState;
  isMultiplayer?: boolean;
  isHost?: boolean;
  visualHeroPosition: Coord;
  armedAction: ArmedActionId | null;
  hero3x3TileIds: Set<string>;
  disarmableTileIds: Set<string>;
  crushingTargetIds: Set<string>;
  stunTargetIds: Set<string>;
  teleportTargetIds: Set<string>;
  clairvoyanceTargetIds: Set<string>;
  clericHealTargetIds: Set<string>;
  walkPulse: number;
  walkDustFx: WalkDustFx | null;
  damagePulse: number;
  /** Hito 8F MP: Isolated per-ally damage pulse map so damage shakes/flashes ONLY on the hurt player. */
  allyDamagePulses?: Record<string, number>;
  rollbackPulse?: number;
  clashShakePulse: number;
  shieldBreakPulse: number;
  powerCastPulse: PowerCastPulse | null;
  phoenixPulse?: { id: number; at: Coord } | null;
  combatSequence: ActiveCombatSequence | null;
  stunExpelFx: StunExpelFx | null;
  disarmFx: DisarmFx | null;
  areaPulse: AreaPulseFx | null;
  teleportPulse: { id: number; from: Coord; to: Coord } | null;
  sealedBlockedTileId: string | null;
  feedbacks: FloatingFeedback[];
  isLevelUpModalOpen: boolean;
  isDeathMinimized?: boolean;
  isTouchMode?: boolean;
  isLogOpen?: boolean;
  lowPerfMode?: boolean;
  isExitConfirmOpen?: boolean;
  isPortalSealedModalOpen?: boolean;
  magicWellPrompt?: { coord: Coord; hp: number; mana: number } | null;
  suppressModals?: boolean;
  onTileLeftClick: (coord: Coord) => void;
  onTileRightClick: (coord: Coord) => void;
  onChooseLevelUp: (choice: LevelUpChoice) => void;
  onCloseLevelUp?: () => void;
  onChooseStartingSupply: (supplyId: CampfireSupplyId) => void;
  onChooseCampfire: (supplyId: CampfireSupplyId) => void;
  onConfirmExit?: () => void;
  onCancelExit?: () => void;
  onClosePortalSealed?: () => void;
  onDrinkMagicWell?: () => void;
  onLeaveMagicWell?: () => void;
  onMinimizeDeath?: () => void;
  onRestoreDeath?: () => void;
  onRestartRun: () => void;
}

const FEEDBACK_PALETTE: Record<FeedbackTone, { bg: string; border: string; text: string }> = {
  success: { bg: '#0c2f2d', border: '#2ceaa3', text: '#6effc8' },
  danger: { bg: '#3b0f22', border: '#ff3b6b', text: '#ff8da8' },
  warning: { bg: '#3a2208', border: '#ff9f1c', text: '#ffd166' },
  gold: { bg: '#382c08', border: '#fde047', text: '#fef08a' },
  cyan: { bg: '#0b2c44', border: '#38e4ff', text: '#99f3ff' },
  info: { bg: '#1e1c47', border: '#a78bfa', text: '#ddd6fe' },
};

const SHATTER_PARTICLES = [
  { angle: 12, dist: 38, size: 7, color: '#ff4d79' },
  { angle: 48, dist: 44, size: 6, color: '#c084fc' },
  { angle: 85, dist: 36, size: 8, color: '#38e4ff' },
  { angle: 124, dist: 46, size: 6.5, color: '#fde047' },
  { angle: 162, dist: 40, size: 7.5, color: '#ff4d79' },
  { angle: 198, dist: 42, size: 6, color: '#ffffff' },
  { angle: 234, dist: 39, size: 7, color: '#c084fc' },
  { angle: 272, dist: 45, size: 6.5, color: '#2ceaa3' },
  { angle: 310, dist: 41, size: 7, color: '#fde047' },
  { angle: 344, dist: 37, size: 5.5, color: '#38e4ff' },
];

const DISARM_SPARKS = [
  { angle: 20, dist: 24 },
  { angle: 80, dist: 28 },
  { angle: 140, dist: 25 },
  { angle: 205, dist: 27 },
  { angle: 265, dist: 24 },
  { angle: 325, dist: 26 },
];

const DUST_PUFFS = [
  { dx: -10, dy: 8, r: 4.2 },
  { dx: 0, dy: 12, r: 5.2 },
  { dx: 11, dy: 7, r: 3.8 },
];

function getArmedBannerText(armedAction: ArmedActionId): string {
  switch (armedAction) {
    case 'disable_device':
      return '🗝 Disable Device (1 Ganzúa) — Toca una casilla oculta resaltada en 3×3 para desarmar';
    case 'rune_seal':
      return '✦ Runa de Exploración (1 MP) — Clic Izq en una casilla del 3×3 (Esc / Clic Der cancelar)';
    case 'crushing_blow':
      return '⚡ Golpe Demoledor (1 MP, -1 PWR) — Clic en un monstruo revelado en 3×3 (Esc / Clic Der cancelar)';
    case 'warrior_stun':
      return '★ Stun (2 MP) — Clic en un monstruo revelado o sombrío en 3×3 para expulsarlo (0 XP) (Esc / Clic Der cancelar)';
    case 'mage_clairvoyance':
      return '👁 Clarividencia 7×7 (1 MP) — Clic Izq en una casilla para explorar a distancia (Esc / Clic Der cancelar)';
    case 'mage_teleport':
      return '✦ Teleport 5×5 (2 MP) — Clic Izq en una casilla resaltada para saltar (Esc / Clic Der cancelar)';
    case 'cleric_heal':
      return '✚ Heal (1 MP, +2 HP) — Clic sobre tu héroe o aliado en 3×3 (Esc / Clic Der cancelar)';
    default:
      return '⚡ Manos de Sombra (1 MP) — Clic Izq en casilla oculta del 3×3 sin gastar ganzúa (Esc / Clic Der cancelar)';
  }
}

export function DungeonBoard2D({
  state,
  isMultiplayer = false,
  isHost = true,
  visualHeroPosition,
  armedAction,
  hero3x3TileIds,
  disarmableTileIds,
  crushingTargetIds,
  stunTargetIds,
  teleportTargetIds,
  clairvoyanceTargetIds,
  clericHealTargetIds,
  walkPulse,
  walkDustFx,
  damagePulse,
  allyDamagePulses,
  rollbackPulse = 0,
  clashShakePulse,
  shieldBreakPulse,
  powerCastPulse,
  phoenixPulse = null,
  combatSequence,
  stunExpelFx,
  disarmFx,
  areaPulse,
  teleportPulse,
  sealedBlockedTileId,
  feedbacks,
  isLevelUpModalOpen,
  isDeathMinimized = false,
  isTouchMode = false,
  isLogOpen = false,
  lowPerfMode = false,
  isExitConfirmOpen = false,
  isPortalSealedModalOpen = false,
  magicWellPrompt = null,
  suppressModals = false,
  onTileLeftClick,
  onTileRightClick,
  onChooseLevelUp,
  onCloseLevelUp,
  onChooseStartingSupply,
  onChooseCampfire,
  onConfirmExit,
  onCancelExit,
  onClosePortalSealed,
  onDrinkMagicWell,
  onLeaveMagicWell,
  onMinimizeDeath,
  onRestoreDeath,
  onRestartRun,
}: DungeonBoard2DProps) {
  const [hoveredTileId, setHoveredTileId] = useState<string | null>(null);
  const [touchInspectedMonsterTileId, setTouchInspectedMonsterTileId] = useState<string | null>(null);
  // Hotfix: 350ms anti-ghost-click guard whenever a step-triggered modal (Portal / Sealed Portal / Magic Well) mounts
  const stepModalOpenedAtRef = useRef<number>(0);
  const isStepModalOpen =
    isExitConfirmOpen || isPortalSealedModalOpen || magicWellPrompt !== null;

  useEffect(() => {
    if (isStepModalOpen) {
      stepModalOpenedAtRef.current = performance.now();
    }
  }, [isExitConfirmOpen, isPortalSealedModalOpen, isStepModalOpen, magicWellPrompt]);

  const isWithinGhostClickGuard = () => performance.now() - stepModalOpenedAtRef.current < 350;
  const shakeControls = useAnimationControls();

  const handleTileHoverStart = useCallback((tileId: string) => {
    setHoveredTileId(tileId);
  }, []);

  const handleTileHoverEnd = useCallback((tileId: string) => {
    setHoveredTileId((curr) => (curr === tileId ? null : curr));
  }, []);

  // Hito 8F: Close monster inspection card automatically when Bitácora opens, action is armed, or floor changes
  useEffect(() => {
    if (isLogOpen || armedAction !== null || state.status !== 'playing') {
      setTouchInspectedMonsterTileId(null);
      setHoveredTileId(null);
    }
  }, [armedAction, isLogOpen, state.floor, state.status]);

  // Hito 8F Neutral Touch Mode: tapping a revealed monster inspects it; tapping anything else dismisses it
  const handleBoardTileLeftClick = useCallback(
    (coord: Coord) => {
      if (isTouchMode && armedAction === null) {
        const tappedTile = state.grid[coord.row]?.[coord.col];
        if (
          tappedTile &&
          tappedTile.visibility === 'revealed' &&
          isTileLivingMonster(tappedTile) &&
          tappedTile.monster
        ) {
          setTouchInspectedMonsterTileId((curr) =>
            curr === tappedTile.id ? null : tappedTile.id,
          );
          return;
        }
        setTouchInspectedMonsterTileId(null);
        return;
      }
      setTouchInspectedMonsterTileId(null);
      onTileLeftClick(coord);
    },
    [armedAction, isTouchMode, onTileLeftClick, state.grid],
  );

  useEffect(() => {
    if (clashShakePulse <= 0) return;
    void shakeControls.start({
      x: [0, -8, 8, -5, 5, -2, 0],
      y: [0, 3, -3, 2, -1, 0],
      transition: { duration: 0.36, ease: 'easeOut' },
    });
  }, [clashShakePulse, shakeControls]);

  const walkableTiles = useMemo<Tile[]>(() => {
    const list: Tile[] = [];
    for (const row of state.grid) {
      for (const tile of row) {
        if (tile.category !== 'VOID') list.push(tile);
      }
    }
    return list;
  }, [state.grid]);

  const hoveredMonsterTile = useMemo(() => {
    if (isLogOpen) return null;
    const activeId = isTouchMode ? touchInspectedMonsterTileId : hoveredTileId;
    if (!activeId) return null;
    const found = walkableTiles.find((t) => t.id === activeId);
    if (
      found &&
      found.visibility === 'revealed' &&
      isTileLivingMonster(found) &&
      found.monster
    ) {
      return found;
    }
    return null;
  }, [hoveredTileId, isLogOpen, isTouchMode, touchInspectedMonsterTileId, walkableTiles]);

  const heroCenterX = visualHeroPosition.col * TILE_PITCH + TILE_SIZE / 2;
  const heroCenterY = visualHeroPosition.row * TILE_PITCH + TILE_SIZE / 2;
  const effectiveHeroPower = getEffectivePower(state.hero);
  const effectiveHeroPerception = getEffectivePerception(state.hero);
  const teammates = useMemo(
    () => state.party.filter((m) => m.id !== state.hero.id),
    [state.party, state.hero.id],
  );

  // Hito 8E: Track all revealed tiles currently occupied by any living hero (local or ally)
  // so their radar number is painted in a crisp top-right corner badge ABOVE the hero sprite.
  const { occupiedHeroTileIds, heroCornerBadgeTiles } = useMemo(() => {
    const ids = new Set<string>();
    const badgeTiles: Tile[] = [];
    const seen = new Set<string>();

    const registerCoord = (coord: Coord) => {
      const id = `${coord.row}-${coord.col}`;
      ids.add(id);
      if (seen.has(id)) return;
      seen.add(id);

      const tile = state.grid[coord.row]?.[coord.col];
      if (!tile || tile.visibility !== 'revealed') return;
      if (tile.signals.total <= 0 || tile.signals.color === 'none') return;
      const isExit = tile.category === 'EXIT';
      const isUncollectedLoot =
        tile.category === 'POWERUP' && !tile.collected && tile.powerup !== undefined;
      const isLivingMon = isTileLivingMonster(tile) && tile.monster !== undefined;
      const isActiveTrap =
        tile.category === 'DANGER' &&
        tile.dangerSubtype === 'TRAP' &&
        !tile.disarmed &&
        !tile.destroyed;
      if (!isExit && !isUncollectedLoot && !isLivingMon && !isActiveTrap) {
        badgeTiles.push(tile);
      }
    };

    const localLiving = !state.hero.isGhost && !(state.status === 'lost' && isDeathMinimized);
    if (localLiving) {
      registerCoord(visualHeroPosition);
    }
    for (const ally of teammates) {
      if (!ally.isGhost) {
        registerCoord(ally.position);
      }
    }

    return { occupiedHeroTileIds: ids, heroCornerBadgeTiles: badgeTiles };
  }, [isDeathMinimized, state.grid, state.hero.isGhost, state.status, teammates, visualHeroPosition]);
  const livingPartyCount = state.party.filter((m) => !m.isGhost).length;
  const portalOccupants = state.party.filter((m) => !m.isGhost && m.atExitPortal);
  const portalReadyCount = portalOccupants.length;

  const combatCoords = useMemo(() => {
    if (!combatSequence) return null;
    const mx = combatSequence.monsterAt.col * TILE_PITCH + TILE_SIZE / 2;
    const my = combatSequence.monsterAt.row * TILE_PITCH + TILE_SIZE / 2;
    return {
      mx,
      my,
      durSec: combatSequence.durationMs / 1000,
    };
  }, [combatSequence]);

  return (
    <motion.section
      className="stage-frame is-fullscreen"
      animate={shakeControls}
      aria-label="Tablero cenital 2D del dungeon"
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Armed Targeted Power Banner (Desktop PC; Touch Mode uses rich contextual banner in ActionDock) */}
      <AnimatePresence>
        {!isTouchMode && armedAction && !combatSequence && (
          <motion.div
            className="armed-ability-banner is-overlay"
            initial={{ y: -14, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -14, opacity: 0 }}
          >
            {getArmedBannerText(armedAction)}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Ghost Mode / Coordinated Portal / Minimized Death Floating Status Banners */}
      <AnimatePresence>
        {!armedAction && state.status === 'lost' && isDeathMinimized && (
          <motion.div
            className="ghost-status-bar"
            initial={{ y: -14, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -14, opacity: 0 }}
          >
            <span>👻 Modo Fantasma · Usa WASD para inspeccionar el mapa</span>
            {onRestoreDeath && (
              <button type="button" className="ghost-bar-btn" onClick={onRestoreDeath}>
                Ver Resumen
              </button>
            )}
            <button type="button" className="ghost-bar-btn is-primary" onClick={onRestartRun}>
              {isMultiplayer ? 'Volver al Lobby' : 'Nueva Run'}
            </button>
          </motion.div>
        )}

        {!armedAction &&
          isMultiplayer &&
          state.status === 'playing' &&
          state.hero.isGhost && (
            <motion.div
              className="ghost-status-bar is-mp-ghost"
              initial={{ y: -14, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -14, opacity: 0 }}
            >
              <span>
                👻 Modo Fantasma — Puedes explorar, leer logs y subir de nivel mientras un aliado usa un Pergamino de Fénix
              </span>
            </motion.div>
          )}

        {!armedAction &&
          isMultiplayer &&
          state.status === 'playing' &&
          !state.hero.isGhost &&
          portalReadyCount > 0 &&
          livingPartyCount > 1 && (
            <motion.div
              className="ghost-status-bar is-portal-wait"
              initial={{ y: -14, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -14, opacity: 0 }}
            >
              <span>
                {state.hero.atExitPortal
                  ? `✦ Estás dentro del portal EXIT — Esperando al equipo (${portalReadyCount}/${livingPartyCount} vivos)`
                  : `✦ Esperando en el portal EXIT (${portalReadyCount}/${livingPartyCount} vivos): ${portalOccupants.map((p) => p.name).join(', ')}`}
              </span>
            </motion.div>
          )}
      </AnimatePresence>

      {/* Styled Monster Inspection Card */}
      <AnimatePresence>
        {hoveredMonsterTile && hoveredMonsterTile.monster && !combatSequence && (
          <motion.div
            className="game-tooltip-box is-cat-monster monster-board-tooltip"
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.14 }}
          >
            {hoveredMonsterTile.monster.revealLevel === 'shadow' ? (
              <>
                <div className="gt-top-row">
                  <span className="gt-cat-pill is-cat-monster">
                    {hoveredMonsterTile.monster.isGuardian
                      ? '🛡️ GUARDIÁN SOMBRÍO'
                      : 'MONSTRUO SOMBRÍO'}
                  </span>
                  <span className="gt-badge">PWR ?</span>
                </div>
                <div className="gt-title">
                  {hoveredMonsterTile.monster.isGuardian
                    ? 'Guardián de Sello (Sombrío)'
                    : 'Presencia Oculta'}
                </div>
                <p className="gt-desc">
                  {hoveredMonsterTile.monster.isGuardian
                    ? 'Su aura azul delata que custodia 1 sello del portal EXIT. Derrotarlo rompe el sello para todo el equipo.'
                    : 'Has detectado un enemigo en las sombras, pero su Sigilo supera tu Percepción actual.'}
                </p>
                <div className="gt-meta-list">
                  <div className="gt-meta-row">
                    <span className="gt-meta-label">Sigilo estimado</span>
                    <span className="gt-meta-value is-tone-violet">
                      {effectiveHeroPerception + 1} – {effectiveHeroPerception + 2}
                    </span>
                  </div>
                </div>
                <div className="gt-footer">
                  Clic Derecho / Runa (-1 MP) en 3×3 para revelarlo por completo.
                </div>
              </>
            ) : (
              <>
                <div className="gt-top-row">
                  <span className="gt-cat-pill is-cat-monster">
                    {hoveredMonsterTile.monster.isGuardian
                      ? `🛡️ GUARDIÁN · TIER ${hoveredMonsterTile.monster.tier}`
                      : `MONSTRUO · TIER ${hoveredMonsterTile.monster.tier}`}
                  </span>
                  <span className="gt-badge">
                    PWR {hoveredMonsterTile.monster.power}
                  </span>
                </div>
                <div className="gt-title">{hoveredMonsterTile.monster.name}</div>
                {hoveredMonsterTile.monster.isGuardian && (
                  <p className="gt-desc is-guardian-note">
                    🛡️ <strong>Guardián de Sello:</strong> derrotarlo rompe 1 sello del portal para todo el equipo (sigilo reducido).
                  </p>
                )}

                <div className="gt-meta-list">
                  <div className="gt-meta-row">
                    <span className="gt-meta-label">Resultado al atacar</span>
                    <span
                      className={`gt-meta-value ${
                        effectiveHeroPower >= hoveredMonsterTile.monster.power
                          ? 'is-tone-success'
                          : 'is-tone-danger'
                      }`}
                    >
                      {effectiveHeroPower >= hoveredMonsterTile.monster.power
                        ? 'Victoria limpia'
                        : `Rebote (-${hoveredMonsterTile.monster.damage} HP)`}
                    </span>
                  </div>
                  <div className="gt-meta-row">
                    <span className="gt-meta-label">Sigilo / Recompensa</span>
                    <span className="gt-meta-value is-tone-gold">
                      SIG {hoveredMonsterTile.monster.stealth} · +{hoveredMonsterTile.monster.xpReward} XP
                    </span>
                  </div>
                </div>

                {hoveredMonsterTile.monster.abilities.length > 0 ? (
                  <div className="mt-traits-list">
                    {hoveredMonsterTile.monster.abilities.map((trait) => {
                      const meta = MONSTER_TRAIT_META[trait];
                      return (
                        <div key={trait} className="mt-trait-row">
                          <span className={`mt-trait-pill is-${trait.toLowerCase()}`}>
                            {meta.name}
                          </span>
                          <span>{meta.description}</span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="gt-footer">Sin rasgos especiales de Tier.</div>
                )}
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <svg
        className="stage-svg is-fullscreen"
        viewBox="-560 -320 1120 640"
        preserveAspectRatio="xMidYMid meet"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <radialGradient id="heroLightGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#38e4ff" stopOpacity="0.24" />
            <stop offset="45%" stopColor="#818cf8" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#818cf8" stopOpacity="0" />
          </radialGradient>

          <radialGradient id="exitPortalGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
            <stop offset="45%" stopColor="#38bdf8" stopOpacity="0.88" />
            <stop offset="85%" stopColor="#0284c7" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#0284c7" stopOpacity="0" />
          </radialGradient>

          <filter id="blueGlow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="4.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <filter id="redGlow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <filter id="goldGlow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="3.2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <filter id="whiteGlow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Smooth GPU-accelerated 2D top-down camera centered on visualHeroPosition */}
        <motion.g
          initial={false}
          animate={{
            x: -heroCenterX,
            y: -heroCenterY,
          }}
          transformTemplate={({ x, y }) => `translate3d(${x ?? 0}, ${y ?? 0}, 0)`}
          style={{ willChange: 'transform' }}
          transition={{
            type: 'spring',
            stiffness: MOVEMENT_BALANCE.cameraSpringStiffness,
            damping: MOVEMENT_BALANCE.cameraSpringDamping,
            mass: MOVEMENT_BALANCE.cameraSpringMass,
          }}
        >
          {/* Ambient dark cavern floor silhouette */}
          <g pointerEvents="none" opacity="0.55">
            {walkableTiles.map((tile) => (
              <rect
                key={`bg-${tile.id}`}
                x={tile.col * TILE_PITCH - 8}
                y={tile.row * TILE_PITCH - 8}
                width={TILE_SIZE + 16}
                height={TILE_SIZE + 18}
                rx="16"
                fill="#0b0c22"
              />
            ))}
          </g>

          {/* 2D Top-Down Beveled Stone Tiles */}
          <g>
            {walkableTiles.map((tile) => {
              const isHeroHere =
                visualHeroPosition.row === tile.row &&
                visualHeroPosition.col === tile.col;
              const isInHero3x3 = hero3x3TileIds.has(tile.id);
              const isDisarmable = disarmableTileIds.has(tile.id);
              const isCrushingTarget = crushingTargetIds.has(tile.id);
              const isStunTarget = stunTargetIds.has(tile.id);
              const isTeleportTarget = teleportTargetIds.has(tile.id);
              const isClairvoyanceTarget = clairvoyanceTargetIds.has(tile.id);
              const isClericHealTarget = clericHealTargetIds.has(tile.id);

              return (
                <DungeonTile2D
                  key={tile.id}
                  tile={tile}
                  heroPower={effectiveHeroPower}
                  isHeroHere={isHeroHere}
                  isAnyHeroHere={occupiedHeroTileIds.has(tile.id)}
                  isInHero3x3={isInHero3x3}
                  isDisarmable={isDisarmable}
                  isCrushingTarget={isCrushingTarget}
                  isStunTarget={isStunTarget}
                  isTeleportTarget={isTeleportTarget}
                  isClairvoyanceTarget={isClairvoyanceTarget}
                  isClericHealTarget={isClericHealTarget}
                  armedAction={armedAction}
                  hasLockpicks={state.hero.lockpicks > 0}
                  hasMana={state.hero.mana > 0}
                  isHovered={hoveredTileId === tile.id}
                  isSealedBlocked={sealedBlockedTileId === tile.id}
                  portalSealed={state.floorMechanics.portalSealed}
                  lowPerfMode={lowPerfMode}
                  onHoverStart={handleTileHoverStart}
                  onHoverEnd={handleTileHoverEnd}
                  onLeftClick={handleBoardTileLeftClick}
                  onRightClick={onTileRightClick}
                />
              );
            })}
          </g>

          {/* Subtle Walking Dust Trail on origin tile */}
          <AnimatePresence>
            {walkDustFx && (
              <g
                key={`dust-${walkDustFx.id}`}
                transform={`translate(${walkDustFx.at.col * TILE_PITCH + TILE_SIZE / 2}, ${
                  walkDustFx.at.row * TILE_PITCH + TILE_SIZE / 2
                })`}
                pointerEvents="none"
              >
                {DUST_PUFFS.map((puff, idx) => (
                  <motion.circle
                    key={idx}
                    cx={puff.dx}
                    cy={puff.dy}
                    r={puff.r}
                    fill="rgba(226, 232, 240, 0.52)"
                    initial={{ scale: 0.45, opacity: 0.72, y: 0 }}
                    animate={{ scale: 1.75, opacity: 0, y: -6 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.36, ease: 'easeOut' }}
                  />
                ))}
              </g>
            )}
          </AnimatePresence>

          {/* Configurable 3x3 / 5x5 / 7x7 Area Energy Pulse */}
          <AnimatePresence>
            {areaPulse && (
              <motion.rect
                key={`area-${areaPulse.id}`}
                x={(areaPulse.center.col - areaPulse.radius) * TILE_PITCH - 4}
                y={(areaPulse.center.row - areaPulse.radius) * TILE_PITCH - 4}
                width={TILE_PITCH * (areaPulse.radius * 2) + TILE_SIZE + 8}
                height={TILE_PITCH * (areaPulse.radius * 2) + TILE_SIZE + 8}
                rx="16"
                fill={`${areaPulse.color}22`}
                stroke={areaPulse.color}
                strokeWidth="3.2"
                initial={{ opacity: 0.95, scale: 0.55 }}
                animate={{ opacity: 0, scale: 1.04 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.78, ease: 'easeOut' }}
                style={{
                  transformOrigin: `${areaPulse.center.col * TILE_PITCH + TILE_SIZE / 2}px ${
                    areaPulse.center.row * TILE_PITCH + TILE_SIZE / 2
                  }px`,
                }}
                pointerEvents="none"
              />
            )}
          </AnimatePresence>

          {/* Disable Device Interaction FX */}
          <AnimatePresence>
            {disarmFx && (
              <g key={`disarm-${disarmFx.id}`} pointerEvents="none">
                <motion.line
                  x1={disarmFx.from.col * TILE_PITCH + TILE_SIZE / 2}
                  y1={disarmFx.from.row * TILE_PITCH + TILE_SIZE / 2}
                  x2={disarmFx.to.col * TILE_PITCH + TILE_SIZE / 2}
                  y2={disarmFx.to.row * TILE_PITCH + TILE_SIZE / 2}
                  stroke={disarmFx.success ? '#2ceaa3' : '#ff3b6b'}
                  strokeWidth="3"
                  strokeDasharray="6 4"
                  strokeLinecap="round"
                  initial={{ opacity: 0.95 }}
                  animate={{ opacity: 0 }}
                  transition={{ duration: 0.45 }}
                />
                <g
                  transform={`translate(${disarmFx.to.col * TILE_PITCH + TILE_SIZE / 2}, ${
                    disarmFx.to.row * TILE_PITCH + TILE_SIZE / 2
                  })`}
                >
                  <motion.circle
                    cx="0"
                    cy="0"
                    r="10"
                    fill={disarmFx.success ? 'rgba(44, 234, 163, 0.25)' : 'rgba(255, 59, 107, 0.28)'}
                    stroke={disarmFx.success ? '#ffd84d' : '#ff3b6b'}
                    strokeWidth="2.4"
                    initial={{ scale: 0.5, opacity: 1 }}
                    animate={{ scale: 2.3, opacity: 0 }}
                    transition={{ duration: 0.5, ease: 'easeOut' }}
                  />
                  {DISARM_SPARKS.map((sp) => {
                    const rad = (sp.angle * Math.PI) / 180;
                    return (
                      <motion.circle
                        key={sp.angle}
                        cx="0"
                        cy="0"
                        r={disarmFx.success ? '3.2' : '2.8'}
                        fill={disarmFx.success ? (sp.angle % 40 === 0 ? '#ffd84d' : '#2ceaa3') : '#ff4d79'}
                        initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
                        animate={{
                          x: Math.cos(rad) * sp.dist,
                          y: Math.sin(rad) * sp.dist,
                          opacity: 0,
                          scale: 0.2,
                        }}
                        transition={{ duration: 0.52, ease: 'easeOut' }}
                      />
                    );
                  })}
                  {!disarmFx.success && (
                    <motion.g
                      initial={{ scale: 0.6, opacity: 1 }}
                      animate={{ scale: 1.25, opacity: 0, y: -12 }}
                      transition={{ duration: 0.56, ease: 'easeOut' }}
                    >
                      <path
                        d="M-9 -9 L9 9 M9 -9 L-9 9"
                        stroke="#ff3b6b"
                        strokeWidth="3.2"
                        strokeLinecap="round"
                      />
                    </motion.g>
                  )}
                </g>
              </g>
            )}
          </AnimatePresence>

          {/* Warrior Lv 10 Stun Expulsion FX (golden stun stars + spinning knock-off) */}
          <AnimatePresence>
            {stunExpelFx && (
              <g
                key={`stun-${stunExpelFx.id}`}
                transform={`translate(${stunExpelFx.at.col * TILE_PITCH + TILE_SIZE / 2}, ${
                  stunExpelFx.at.row * TILE_PITCH + TILE_SIZE / 2
                })`}
                pointerEvents="none"
              >
                <motion.circle
                  cx="0"
                  cy="0"
                  r="14"
                  fill="rgba(253, 224, 71, 0.26)"
                  stroke="#fde047"
                  strokeWidth="3.2"
                  initial={{ scale: 0.4, opacity: 1 }}
                  animate={{ scale: 2.6, opacity: 0 }}
                  transition={{ duration: 0.58, ease: 'easeOut' }}
                />
                <motion.image
                  href={getMonsterSpritePath(stunExpelFx.visualId)}
                  x="-30"
                  y="-30"
                  width="60"
                  height="60"
                  initial={{ x: 0, y: 0, scale: 1, rotate: 0, opacity: 1 }}
                  animate={{ x: 28, y: -52, scale: 0.2, rotate: 420, opacity: 0 }}
                  transition={{ duration: 0.68, ease: 'easeIn' }}
                />
                {[-16, 0, 16].map((offsetX, i) => (
                  <motion.polygon
                    key={i}
                    points="0,-6 2,-2 6,-2 3,1 4,5 0,3 -4,5 -3,1 -6,-2 -2,-2"
                    fill="#fde047"
                    stroke="#ffffff"
                    strokeWidth="0.8"
                    initial={{ x: offsetX, y: -18, scale: 0.4, opacity: 1 }}
                    animate={{
                      x: offsetX * 1.9,
                      y: -38 - i * 4,
                      scale: 1.2,
                      rotate: 180,
                      opacity: 0,
                    }}
                    transition={{ duration: 0.65, ease: 'easeOut' }}
                  />
                ))}
              </g>
            )}
          </AnimatePresence>

          {/* Kurzgesagt Arcane Teleport Origin + Arrival Burst FX */}
          <AnimatePresence>
            {teleportPulse && (
              <g key={`tp-${teleportPulse.id}`} pointerEvents="none">
                <motion.circle
                  cx={teleportPulse.from.col * TILE_PITCH + TILE_SIZE / 2}
                  cy={teleportPulse.from.row * TILE_PITCH + TILE_SIZE / 2}
                  r="12"
                  fill="rgba(168, 85, 247, 0.35)"
                  stroke="#c084fc"
                  strokeWidth="3"
                  initial={{ scale: 0.4, opacity: 1 }}
                  animate={{ scale: 2.2, opacity: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.44, ease: 'easeOut' }}
                  style={{
                    transformOrigin: `${teleportPulse.from.col * TILE_PITCH + TILE_SIZE / 2}px ${
                      teleportPulse.from.row * TILE_PITCH + TILE_SIZE / 2
                    }px`,
                  }}
                />
                <motion.circle
                  cx={teleportPulse.to.col * TILE_PITCH + TILE_SIZE / 2}
                  cy={teleportPulse.to.row * TILE_PITCH + TILE_SIZE / 2}
                  r="14"
                  fill="rgba(56, 228, 255, 0.3)"
                  stroke="#67e8f9"
                  strokeWidth="3.2"
                  initial={{ scale: 2.1, opacity: 0.95 }}
                  animate={{ scale: 0.5, opacity: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.46, ease: 'easeOut' }}
                  style={{
                    transformOrigin: `${teleportPulse.to.col * TILE_PITCH + TILE_SIZE / 2}px ${
                      teleportPulse.to.row * TILE_PITCH + TILE_SIZE / 2
                    }px`,
                  }}
                />
              </g>
            )}
          </AnimatePresence>

          {/* Teammates Layer (Multiplayer LAN — isolated per-ally damagePulse!) */}
          {teammates.map((ally) => (
            <HeroAvatar
              key={ally.id}
              job={ally.job}
              visualPosition={ally.position}
              facing={ally.facing}
              hasShield={!ally.isGhost && ally.shield > 0}
              walkPulse={ally.steps}
              damagePulse={allyDamagePulses?.[ally.id] ?? 0}
              shieldBreakPulse={0}
              powerCastPulse={null}
              combatSequence={null}
              isDefeated={false}
              isGhost={ally.isGhost}
              nameTag={ally.name}
              showTorchlight={false}
            />
          ))}

          {/* Top-Down Local Hero Layer */}
          <HeroAvatar
            job={state.hero.job}
            visualPosition={visualHeroPosition}
            facing={state.hero.facing}
            hasShield={!state.hero.isGhost && state.hero.shield > 0}
            walkPulse={walkPulse}
            damagePulse={damagePulse}
            rollbackPulse={rollbackPulse}
            shieldBreakPulse={shieldBreakPulse}
            powerCastPulse={powerCastPulse}
            combatSequence={combatSequence}
            teleportPulseId={teleportPulse?.id ?? 0}
            isDefeated={state.status === 'lost' && !isDeathMinimized}
            isGhost={state.hero.isGhost || (state.status === 'lost' && isDeathMinimized)}
            nameTag={isMultiplayer ? state.hero.name : undefined}
            showTorchlight={!lowPerfMode}
          />

          {/* Hito 8E: High-Contrast Radar Number Badge rendered ABOVE Hero Sprite(s) in Top-Right Tile Corner */}
          {heroCornerBadgeTiles.length > 0 && (
            <g className="hero-radar-badge-layer" pointerEvents="none">
              {heroCornerBadgeTiles.map((tile) => {
                const signalStyle =
                  tile.signals.color !== 'none' ? SIGNAL_PALETTE[tile.signals.color] : null;
                if (!signalStyle) return null;
                const bx = tile.col * TILE_PITCH + TILE_SIZE - 10;
                const by = tile.row * TILE_PITCH + 10;
                const isTwoDigits = tile.signals.total >= 10;
                const pillW = isTwoDigits ? 26 : 22;
                const pillH = 22;

                return (
                  <g key={`hero-num-${tile.id}`} transform={`translate(${bx}, ${by})`}>
                    <rect
                      x={-pillW / 2 - 1.5}
                      y={-pillH / 2 - 1.5}
                      width={pillW + 3}
                      height={pillH + 3}
                      rx={12}
                      fill="rgba(5, 7, 22, 0.9)"
                    />
                    <rect
                      x={-pillW / 2}
                      y={-pillH / 2}
                      width={pillW}
                      height={pillH}
                      rx={11}
                      fill="#0c102e"
                      stroke={signalStyle.fill}
                      strokeWidth="2.4"
                    />
                    <text
                      x="0"
                      y="5.2"
                      textAnchor="middle"
                      fontFamily="'Fredoka', 'Plus Jakarta Sans', sans-serif"
                      fontWeight="800"
                      fontSize="14.5"
                      fill={signalStyle.fill}
                      stroke="#070a1c"
                      strokeWidth="2.2"
                      paintOrder="stroke fill"
                    >
                      {tile.signals.total}
                    </text>
                  </g>
                );
              })}
            </g>
          )}

          {/* Hito 6.1: Multi-player EXIT Portal Occupants Badge (clear count & initials when 1+ inside) */}
          {isMultiplayer && portalReadyCount > 0 && state.status === 'playing' && (
            <g
              transform={`translate(${state.exitCoord.col * TILE_PITCH + TILE_SIZE / 2}, ${
                state.exitCoord.row * TILE_PITCH - 14
              })`}
              pointerEvents="none"
            >
              <rect
                x="-46"
                y="-11"
                width="92"
                height="20"
                rx="10"
                fill="rgba(7, 29, 54, 0.94)"
                stroke="#38e4ff"
                strokeWidth="1.6"
              />
              <text
                x="0"
                y="2.5"
                textAnchor="middle"
                fontFamily="'JetBrains Mono', monospace"
                fontWeight="800"
                fontSize="10"
                fill="#99f3ff"
              >
                ✦ EXIT {portalReadyCount}/{livingPartyCount}
              </text>
            </g>
          )}

          {/* Phoenix Scroll Revival Flame Burst FX */}
          <AnimatePresence>
            {phoenixPulse && (
              <g
                key={`phoenix-${phoenixPulse.id}`}
                transform={`translate(${phoenixPulse.at.col * TILE_PITCH + TILE_SIZE / 2}, ${
                  phoenixPulse.at.row * TILE_PITCH + TILE_SIZE / 2
                })`}
                pointerEvents="none"
              >
                <motion.circle
                  cx="0"
                  cy="0"
                  r="16"
                  fill="rgba(251, 146, 60, 0.35)"
                  stroke="#fde047"
                  strokeWidth="3.6"
                  initial={{ scale: 0.3, opacity: 1 }}
                  animate={{ scale: 3.1, opacity: 0 }}
                  transition={{ duration: 0.75, ease: 'easeOut' }}
                />
                <motion.circle
                  cx="0"
                  cy="0"
                  r="12"
                  fill="rgba(255, 59, 107, 0.32)"
                  stroke="#fb923c"
                  strokeWidth="2.8"
                  initial={{ scale: 0.5, opacity: 0.95 }}
                  animate={{ scale: 2.3, opacity: 0 }}
                  transition={{ duration: 0.6, ease: 'easeOut' }}
                />
              </g>
            )}
          </AnimatePresence>

          {/* 2-Phase Combat Clash & Monster Destruction Layer */}
          <AnimatePresence>
            {combatSequence && combatCoords && (
              <g key={`combat-${combatSequence.id}`} pointerEvents="none">
                {/* Phase 1: Impact Flash directly on the enemy tile */}
                {combatSequence.phase === 'attack' && (
                  <g transform={`translate(${combatCoords.mx}, ${combatCoords.my})`}>
                    <motion.circle
                      cx="0"
                      cy="0"
                      r="14"
                      fill={
                        combatSequence.outcome === 'victory'
                          ? 'rgba(253, 224, 71, 0.38)'
                          : 'rgba(255, 46, 91, 0.36)'
                      }
                      stroke={combatSequence.outcome === 'victory' ? '#fde047' : '#ff3b6b'}
                      strokeWidth="3.4"
                      initial={{ scale: 0.2, opacity: 0 }}
                      animate={{ scale: [0.2, 2.1, 2.6], opacity: [0, 1, 0] }}
                      transition={{ duration: combatCoords.durSec * 0.36, delay: 0.08, ease: 'easeOut' }}
                    />
                    <motion.polygon
                      points="0,-20 5,-6 19,-8 8,2 15,16 0,8 -15,16 -8,2 -19,-8 -5,-6"
                      fill="#ffffff"
                      stroke={combatSequence.outcome === 'victory' ? '#38e4ff' : '#ff3b6b'}
                      strokeWidth="2"
                      initial={{ scale: 0, rotate: -25, opacity: 0 }}
                      animate={{
                        scale: [0, 1.35, 0],
                        rotate: [-25, 16, 40],
                        opacity: [0, 1, 0],
                      }}
                      transition={{ duration: combatCoords.durSec * 0.34, delay: 0.1, ease: 'easeOut' }}
                    />
                  </g>
                )}

                {/* Victory: Monster remains visible during Phase 1 attack, then shatters in Phase 2 while hero holds original tile */}
                {combatSequence.outcome === 'victory' && (
                  <g transform={`translate(${combatCoords.mx}, ${combatCoords.my})`}>
                    {combatSequence.phase === 'attack' ? (
                      <motion.image
                        href={getMonsterSpritePath(combatSequence.monsterVisualId)}
                        x="-30"
                        y="-30"
                        width="60"
                        height="60"
                        initial={{ scale: 1 }}
                        animate={{ scale: [1, 0.88, 1.08, 0.96] }}
                        transition={{ duration: combatCoords.durSec * 0.36, delay: 0.12 }}
                      />
                    ) : (
                      <>
                        <motion.image
                          href={getMonsterSpritePath(combatSequence.monsterVisualId)}
                          x="-30"
                          y="-30"
                          width="60"
                          height="60"
                          initial={{ scale: 1.05, opacity: 1 }}
                          animate={{
                            scale: [1.05, 1.2, 0.82, 0],
                            opacity: [1, 0.25, 1, 0],
                            rotate: [0, -14, 18, 32],
                          }}
                          transition={{ duration: combatCoords.durSec * 0.32, ease: 'easeIn' }}
                        />
                        {SHATTER_PARTICLES.map((p) => {
                          const rad = (p.angle * Math.PI) / 180;
                          return (
                            <motion.polygon
                              key={p.angle}
                              points={`0,${-p.size} ${p.size},0 0,${p.size} ${-p.size},0`}
                              fill={p.color}
                              stroke="#ffffff"
                              strokeWidth="1"
                              initial={{ x: 0, y: 0, scale: 0, opacity: 0, rotate: 0 }}
                              animate={{
                                x: [0, Math.cos(rad) * p.dist],
                                y: [0, Math.sin(rad) * p.dist],
                                scale: [0, 1.25, 0.1],
                                opacity: [0, 1, 0],
                                rotate: [0, 175],
                              }}
                              transition={{
                                duration: combatCoords.durSec * 0.36,
                                delay: 0.06,
                                ease: 'easeOut',
                              }}
                            />
                          );
                        })}
                      </>
                    )}
                  </g>
                )}

                {/* Bounce Phase 2: Crimson pulse on the enemy showing it repelled & took -1 PWR */}
                {combatSequence.outcome === 'bounce' && combatSequence.phase === 'resolve' && (
                  <g transform={`translate(${combatCoords.mx}, ${combatCoords.my})`}>
                    <motion.circle
                      cx="0"
                      cy="0"
                      r="20"
                      fill="none"
                      stroke="#ff4d79"
                      strokeWidth="3"
                      strokeDasharray="6 4"
                      initial={{ scale: 0.7, opacity: 0 }}
                      animate={{ scale: [0.7, 1.65, 1.9], opacity: [0, 0.95, 0] }}
                      transition={{ duration: combatCoords.durSec * 0.5, ease: 'easeOut' }}
                    />
                  </g>
                )}
              </g>
            )}
          </AnimatePresence>

          {/* Floating World Action Feedback Callouts */}
          <AnimatePresence>
            {feedbacks.map((fb) => {
              const fx = fb.coord.col * TILE_PITCH + TILE_SIZE / 2;
              const fy = fb.coord.row * TILE_PITCH;
              const palette = FEEDBACK_PALETTE[fb.tone];
              const pillW = Math.max(96, fb.text.length * 7.2 + 24);

              return (
                <motion.g
                  key={fb.id}
                  initial={{ x: fx, y: fy - 6, opacity: 0, scale: 0.76 }}
                  animate={{ x: fx, y: fy - 38, opacity: 1, scale: 1 }}
                  exit={{ y: fy - 54, opacity: 0 }}
                  transition={{ duration: 0.34, ease: 'easeOut' }}
                  pointerEvents="none"
                >
                  <rect
                    x={-pillW / 2}
                    y="-13"
                    width={pillW}
                    height="26"
                    rx="13"
                    fill={palette.bg}
                    stroke={palette.border}
                    strokeWidth="1.6"
                  />
                  <text
                    x="0"
                    y="4"
                    textAnchor="middle"
                    fontFamily="'Plus Jakarta Sans', sans-serif"
                    fontWeight="800"
                    fontSize="11.5"
                    fill={palette.text}
                  >
                    {fb.text}
                  </text>
                </motion.g>
              );
            })}
          </AnimatePresence>
        </motion.g>
      </svg>

      {/* Hito 8E/8F: Strict-priority Portal Modals mounted on document.body (outside stage-frame transform context)
          so Floor Reward ALWAYS takes top priority over Level Up & touch HUD controls, and never lingers on setup/menu. */}
      {!suppressModals &&
        typeof document !== 'undefined' &&
        createPortal(
          <>
            <AnimatePresence>
              {isExitConfirmOpen &&
                state.status === 'playing' &&
                !state.hero.isGhost &&
                !state.hero.atExitPortal &&
                onConfirmExit &&
                onCancelExit && (
                  <motion.div
                    className="overlay-backdrop"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.18 }}
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <motion.div
                      className="exit-confirm-modal"
                      role="dialog"
                      aria-modal="true"
                      aria-label="Confirmar descenso por el portal EXIT"
                      initial={{ scale: 0.9, y: 14, opacity: 0 }}
                      animate={{ scale: 1, y: 0, opacity: 1 }}
                      exit={{ scale: 0.94, opacity: 0 }}
                      transition={{ type: 'spring', stiffness: 380, damping: 26 }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="overlay-kicker is-blue">✦ PORTAL DE SALIDA (EXIT)</div>
                      <h2 className="exit-confirm-title">
                        ¿Entrar al portal y descender al siguiente piso?
                      </h2>
                      <p className="exit-confirm-sub">
                        {isMultiplayer
                          ? 'Al confirmar quedarás listo dentro del portal esperando a que el resto del equipo confirme el descenso.'
                          : `Completarás el Piso ${String(state.floor).padStart(2, '0')} y pasarás a elegir tu suministro en la hoguera.`}
                      </p>
                      <div className="exit-confirm-actions">
                        <button
                          type="button"
                          className="menu-secondary-btn exit-stay-btn"
                          onClick={() => {
                            if (isWithinGhostClickGuard()) return;
                            onCancelExit();
                          }}
                        >
                          Seguir explorando
                        </button>
                        <button
                          type="button"
                          className="primary-cta is-portal exit-go-btn"
                          onClick={() => {
                            if (isWithinGhostClickGuard()) return;
                            onConfirmExit();
                          }}
                        >
                          Descender
                        </button>
                      </div>
                    </motion.div>
                  </motion.div>
                )}
            </AnimatePresence>

            <AnimatePresence>
              {isPortalSealedModalOpen &&
                state.status === 'playing' &&
                !state.hero.isGhost &&
                onClosePortalSealed && (
                  <motion.div
                    className="overlay-backdrop"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.18 }}
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <motion.div
                      className="exit-confirm-modal is-portal-sealed"
                      role="dialog"
                      aria-modal="true"
                      aria-label="Portal sellado"
                      initial={{ scale: 0.9, y: 14, opacity: 0 }}
                      animate={{ scale: 1, y: 0, opacity: 1 }}
                      exit={{ scale: 0.94, opacity: 0 }}
                      transition={{ type: 'spring', stiffness: 380, damping: 26 }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="overlay-kicker is-sealed">
                        🔒 PORTAL SELLADO · SELLOS {state.floorMechanics.portalSealsBroken}/
                        {state.floorMechanics.portalSealsTotal}
                      </div>
                      <h2 className="exit-confirm-title">
                        Portal sellado: rompe los sellos restantes en este piso
                      </h2>
                      <p className="exit-confirm-sub">
                        Sigue las pistas <strong>Azules</strong> (Altares de Sello) y{' '}
                        <strong>Moradas</strong> (Guardianes con aura azul) para desbloquear el
                        descenso de todo el equipo.
                      </p>
                      <div className="exit-confirm-actions is-single">
                        <button
                          type="button"
                          className="menu-secondary-btn exit-stay-btn"
                          onClick={() => {
                            if (isWithinGhostClickGuard()) return;
                            onClosePortalSealed();
                          }}
                        >
                          Seguir explorando
                        </button>
                      </div>
                    </motion.div>
                  </motion.div>
                )}
            </AnimatePresence>

            <AnimatePresence>
              {magicWellPrompt &&
                state.status === 'playing' &&
                !state.hero.isGhost &&
                onDrinkMagicWell &&
                onLeaveMagicWell && (
                  <motion.div
                    className="overlay-backdrop"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.18 }}
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <motion.div
                      className="exit-confirm-modal is-magic-well"
                      role="dialog"
                      aria-modal="true"
                      aria-label="Confirmar Pozo Mágico"
                      initial={{ scale: 0.9, y: 14, opacity: 0 }}
                      animate={{ scale: 1, y: 0, opacity: 1 }}
                      exit={{ scale: 0.94, opacity: 0 }}
                      transition={{ type: 'spring', stiffness: 380, damping: 26 }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="overlay-kicker is-gold">⛲ POZO MÁGICO · RECURSO RARO</div>
                      <h2 className="exit-confirm-title">
                        Pozo Mágico — Recupera +{magicWellPrompt.hp} HP y +{magicWellPrompt.mana} MP. ¿Beber del pozo?
                      </h2>
                      <p className="exit-confirm-sub">
                        {isMultiplayer
                          ? 'Beber seca el pozo para todo el equipo. Puedes dejarlo intacto para un aliado herido o volver más tarde.'
                          : 'Beber consume el pozo permanentemente. Si estás lleno, puedes dejarlo intacto para volver más tarde.'}
                      </p>
                      <div className="exit-confirm-actions">
                        <button
                          type="button"
                          className="menu-secondary-btn exit-stay-btn"
                          onClick={() => {
                            if (isWithinGhostClickGuard()) return;
                            onLeaveMagicWell();
                          }}
                        >
                          Dejarlo
                        </button>
                        <button
                          type="button"
                          className="primary-cta is-well exit-go-btn"
                          onClick={() => {
                            if (isWithinGhostClickGuard()) return;
                            onDrinkMagicWell();
                          }}
                        >
                          Beber (+{magicWellPrompt.hp} HP / +{magicWellPrompt.mana} MP)
                        </button>
                      </div>
                    </motion.div>
                  </motion.div>
                )}
            </AnimatePresence>

            <AnimatePresence>
              {state.status !== 'starting_supply' &&
                state.status !== 'floor_cleared' &&
                !isExitConfirmOpen &&
                !isPortalSealedModalOpen &&
                !magicWellPrompt &&
                !combatSequence &&
                state.status === 'playing' &&
                isLevelUpModalOpen &&
                state.hero.pendingLevelUps > 0 && (
                  <LevelUpModal
                    hero={state.hero}
                    isTouchMode={isTouchMode}
                    onChoose={onChooseLevelUp}
                    onClose={onCloseLevelUp}
                  />
                )}
            </AnimatePresence>

            <AnimatePresence>
              {(state.status === 'starting_supply' ||
                state.status === 'floor_cleared' ||
                (!combatSequence &&
                  !isLevelUpModalOpen &&
                  state.status === 'lost' &&
                  !isDeathMinimized)) && (
                <FloorOverlay
                  state={state}
                  isMultiplayer={isMultiplayer}
                  isHost={isHost}
                  onChooseStartingSupply={onChooseStartingSupply}
                  onChooseCampfire={onChooseCampfire}
                  onMinimizeDeath={onMinimizeDeath}
                  onRestartRun={onRestartRun}
                />
              )}
            </AnimatePresence>
          </>,
          document.body,
        )}
    </motion.section>
  );
}
