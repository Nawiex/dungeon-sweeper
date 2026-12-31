import { AnimatePresence, motion, useAnimationControls } from 'framer-motion';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { clampMapZoom } from '../hooks/useUiPreferences';
import {
  BIOME_BALANCE,
  COMBAT_BALANCE,
  MOVEMENT_BALANCE,
  findMultiTileBossById,
  getEffectivePower,
  getFloorClearXp,
  getMirrorSourceCoord,
  getMonsterKillXp,
  getMonsterSpritePath,
  getRemainingFlanksCount,
  getRoomById,
  getRuneSealRange,
  isMultiTileCoreVulnerable,
  isTileLivingMonster,
  roomHasActiveBiomeEffect,
} from '../engine';
import type {
  BiomeId,
  CampfireSupplyId,
  Coord,
  GameState,
  LevelUpChoice,
  RoomRect,
  Tile,
} from '../engine';
import { useI18n } from '../i18n/I18nProvider';
import type {
  AreaPulseFx,
  DisarmFx,
  FeedbackTone,
  FloatingFeedback,
  StunExpelFx,
  WalkDustFx,
} from '../hooks/useDungeonGame';
import type { ArmedActionId } from './ActionDock';
import { BiomeSceneryLayer } from './BackgroundScene';
import { BIOME_TILE_PALETTE, DungeonTile2D, TILE_PITCH, TILE_SIZE } from './DungeonTile2D';
import { bumpDevPerfCounter } from '../utils/devPerfCounters';
import { FloorOverlay } from './FloorOverlay';
import { HeroAvatar } from './HeroAvatar';
import type { ActiveCombatSequence, PowerCastPulse } from './HeroAvatar';
import { LevelUpModal } from './LevelUpModal';
import { MultiTileBossLayer } from './MultiTileBossLayer';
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
  dispelTargetIds: Set<string>;
  venomTargetIds: Set<string>;
  runeTargetIds: Set<string>;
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
  mapZoom?: number;
  onChangeMapZoom?: (nextZoom: number) => void;
  tutorialHighlightCoords?: readonly Coord[];
  onInspectMonster?: (coord: Coord) => void;
  onTileLeftClick: (coord: Coord) => void;
  onTileRightClick: (coord: Coord) => void;
  onDirectDisarmTile?: (coord: Coord) => void;
  onRemoveSealTile?: (coord: Coord) => void;
  onChooseLevelUp: (choice: LevelUpChoice) => void;
  onCloseLevelUp?: () => void;
  onChooseStartingSupply: (supplyId: CampfireSupplyId) => void;
  onChooseCampfire: (supplyId: CampfireSupplyId) => void;
  onBuyShopOffer?: (offerId: string) => void;
  onSellShopSlot?: (slotIndex: number) => void;
  onFinishShop?: () => void;
  onContinueEndless?: () => void;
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

const EMPTY_TILE_SET = new Set<string>();
const EMPTY_COORDS: readonly Coord[] = [];

interface RoomEffectFlags {
  isSporeFogged: boolean;
  isOvergrowth: boolean;
  isSilenceZone: boolean;
  isToxicMiasma: boolean;
  isMirrorActive: boolean;
  isDarkRoom: boolean;
}

interface DungeonTilesLayerProps {
  grid: readonly (readonly Tile[])[];
  walkableTiles: readonly Tile[];
  rooms: readonly RoomRect[];
  biomeId: BiomeId;
  livingLightCenters: readonly Coord[];
  heroPower: number;
  clericSelfTileId: string | null;
  disarmableTileIds: ReadonlySet<string>;
  crushingTargetIds: ReadonlySet<string>;
  stunTargetIds: ReadonlySet<string>;
  teleportTargetIds: ReadonlySet<string>;
  dispelTargetIds: ReadonlySet<string>;
  venomTargetIds: ReadonlySet<string>;
  runeTargetIds: ReadonlySet<string>;
  clericHealTargetIds: ReadonlySet<string>;
  armedAction: ArmedActionId | null;
  hasLockpicks: boolean;
  hasMana: boolean;
  hoveredTileId: string | null;
  sealedBlockedTileId: string | null;
  portalSealed: boolean;
  lowPerfMode: boolean;
  camBucketRow: number;
  camBucketCol: number;
  onHoverStart: (tileId: string) => void;
  onHoverEnd: (tileId: string) => void;
  onLeftClick: (coord: Coord) => void;
  onRightClick: (coord: Coord) => void;
}

/**
 * Memoized static+delta board grid layer:
 * Decoupled from player coordinates so walking over revealed tiles triggers
 * 0 iterations and 0 `<DungeonTile2D>` re-renders!
 * Precomputes per-room biome effect flags via `useMemo` for O(1) tile lookup.
 */
const DungeonTilesLayer = memo(function DungeonTilesLayer({
  grid,
  walkableTiles,
  rooms,
  biomeId,
  livingLightCenters,
  heroPower,
  clericSelfTileId,
  disarmableTileIds,
  crushingTargetIds,
  stunTargetIds,
  teleportTargetIds,
  dispelTargetIds,
  venomTargetIds,
  runeTargetIds,
  clericHealTargetIds,
  armedAction,
  hasLockpicks,
  hasMana,
  hoveredTileId,
  sealedBlockedTileId,
  portalSealed,
  lowPerfMode,
  camBucketRow,
  camBucketCol,
  onHoverStart,
  onHoverEnd,
  onLeftClick,
  onRightClick,
}: DungeonTilesLayerProps) {
  bumpDevPerfCounter('tilesLayerRenders');

  const roomEffectsMap = useMemo(() => {
    const map = new Map<string, RoomEffectFlags>();
    for (const room of rooms) {
      map.set(room.roomId, {
        isSporeFogged: roomHasActiveBiomeEffect(room, 'SPORE_FOG'),
        isOvergrowth: roomHasActiveBiomeEffect(room, 'OVERGROWTH'),
        isSilenceZone: roomHasActiveBiomeEffect(room, 'SILENCE_ZONE'),
        isToxicMiasma: roomHasActiveBiomeEffect(room, 'TOXIC_MIASMA'),
        isMirrorActive: roomHasActiveBiomeEffect(room, 'CRYSTAL_MIRROR'),
        isDarkRoom: roomHasActiveBiomeEffect(room, 'DARKNESS'),
      });
    }
    return map;
  }, [rooms]);

  const camCenterRow = camBucketRow * 5 + 2;
  const camCenterCol = camBucketCol * 5 + 2;

  return (
    <>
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
          const eff = tile.roomId ? roomEffectsMap.get(tile.roomId) : undefined;
          const isSporeFogged = eff?.isSporeFogged ?? false;
          const isOvergrowth = eff?.isOvergrowth ?? false;
          const isSilenceZone = eff?.isSilenceZone ?? false;
          const isToxicMiasma = eff?.isToxicMiasma ?? false;
          const isMirrorActive = eff?.isMirrorActive ?? false;
          let mirrorReflectedMonster: { visualId: Tile['monster'] extends infer M ? M extends { visualId: infer V } ? V : never : never; isShadow: boolean } | null = null;
          let mirrorReflectedSignals: Tile['signals'] | null = null;
          if (tile.isMirrorTile && isMirrorActive && tile.visibility === 'revealed' && tile.mirrorDir) {
            const srcCoord = getMirrorSourceCoord(tile, tile.mirrorDir);
            const srcTile = grid[srcCoord.row]?.[srcCoord.col];
            if (srcTile && srcTile.category !== 'VOID' && srcTile.visibility === 'revealed') {
              if (isTileLivingMonster(srcTile) && srcTile.monster && !srcTile.multiTileRef) {
                mirrorReflectedMonster = {
                  visualId: srcTile.monster.visualId,
                  isShadow: srcTile.monster.revealLevel === 'shadow',
                };
              } else if (srcTile.signals.total > 0 && srcTile.signals.color !== 'none') {
                mirrorReflectedSignals = srcTile.signals;
              }
            }
          }
          const isDarkRoom = eff?.isDarkRoom ?? false;
          const isDarkened =
            isDarkRoom &&
            !livingLightCenters.some(
              (pos) =>
                Math.max(Math.abs(tile.row - pos.row), Math.abs(tile.col - pos.col)) <=
                BIOME_BALANCE.darkness.visionRadius,
            );
          const isOffscreen =
            lowPerfMode &&
            (Math.abs(tile.row - camCenterRow) > 10 || Math.abs(tile.col - camCenterCol) > 15);
          return (
          <DungeonTile2D
            key={tile.id}
            tile={tile}
            biomeId={biomeId}
            isDarkened={isDarkened}
            isSporeFogged={isSporeFogged}
            isOvergrowth={isOvergrowth}
            isSilenceZone={isSilenceZone}
            isToxicMiasma={isToxicMiasma}
            isMirrorActive={isMirrorActive}
            mirrorReflectedMonster={mirrorReflectedMonster}
            mirrorReflectedSignals={mirrorReflectedSignals}
            heroPower={heroPower}
            isClericSelfTarget={clericSelfTileId === tile.id}
            isDisarmable={disarmableTileIds.has(tile.id)}
            isCrushingTarget={crushingTargetIds.has(tile.id)}
            isStunTarget={stunTargetIds.has(tile.id)}
            isTeleportTarget={teleportTargetIds.has(tile.id)}
            isDispelTarget={dispelTargetIds.has(tile.id)}
            isVenomTarget={venomTargetIds.has(tile.id)}
            isRuneTarget={runeTargetIds.has(tile.id)}
            isClericHealTarget={clericHealTargetIds.has(tile.id)}
            armedAction={armedAction}
            hasLockpicks={hasLockpicks}
            hasMana={hasMana}
            isHovered={hoveredTileId === tile.id}
            isSealedBlocked={sealedBlockedTileId === tile.id}
            portalSealed={portalSealed}
            lowPerfMode={lowPerfMode}
            isOffscreen={isOffscreen}
            onHoverStart={onHoverStart}
            onHoverEnd={onHoverEnd}
            onLeftClick={onLeftClick}
            onRightClick={onRightClick}
          />
          );
        })}
      </g>
    </>
  );
});

function getArmedBannerText(
  armedAction: ArmedActionId,
  banners: Partial<Record<ArmedActionId, string>>,
): string {
  return banners[armedAction] ?? '';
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
  dispelTargetIds,
  venomTargetIds,
  runeTargetIds,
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
  mapZoom = 1,
  onChangeMapZoom,
  tutorialHighlightCoords,
  onInspectMonster,
  onTileLeftClick,
  onTileRightClick,
  onDirectDisarmTile,
  onRemoveSealTile,
  onChooseLevelUp,
  onCloseLevelUp,
  onChooseStartingSupply,
  onChooseCampfire,
  onBuyShopOffer,
  onSellShopSlot,
  onFinishShop,
  onContinueEndless,
  onConfirmExit,
  onCancelExit,
  onClosePortalSealed,
  onDrinkMagicWell,
  onLeaveMagicWell,
  onMinimizeDeath,
  onRestartRun,
}: DungeonBoard2DProps) {
  const { t } = useI18n();
  const mc = t.inGame.monsterCard;
  const tc = t.inGame.trapCard;
  const dec = t.inGame.decisions;
  const [hoveredTileId, setHoveredTileId] = useState<string | null>(null);
  const [touchInspectedTileId, setTouchInspectedTileId] = useState<string | null>(null);
  const [pinnedInspectTileId, setPinnedInspectTileId] = useState<string | null>(null);
  const [sealedMenuTile, setSealedMenuTile] = useState<{
    id: string;
    coord: Coord;
    screenX: number;
    screenY: number;
  } | null>(null);
  const stageFrameRef = useRef<HTMLElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const zoomGroupRef = useRef<SVGGElement | null>(null);
  const sealedMenuRef = useRef<HTMLDivElement | null>(null);
  // Hito 9C: 2-finger pinch-to-zoom & wheel zoom refs (0 re-renders on live pinch!)
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartRef = useRef<{ dist: number; zoom: number } | null>(null);
  const isPinchingRef = useRef(false);
  const suppressTileInputUntilRef = useRef(0);
  const liveZoomRef = useRef(mapZoom);
  const onChangeMapZoomRef = useRef(onChangeMapZoom);
  onChangeMapZoomRef.current = onChangeMapZoom;

  useEffect(() => {
    liveZoomRef.current = mapZoom;
    if (zoomGroupRef.current) {
      zoomGroupRef.current.style.transform = `translate3d(0, 0, 0) scale(${mapZoom})`;
    }
  }, [mapZoom]);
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

  // Hito 8F: Close monster/trap inspection card & mobile sealed popover automatically when Bitácora opens, action is armed, or floor changes
  useEffect(() => {
    if (isLogOpen || armedAction !== null || state.status !== 'playing') {
      setTouchInspectedTileId(null);
      setSealedMenuTile(null);
      setHoveredTileId(null);
    }
  }, [armedAction, isLogOpen, state.floor, state.status]);

  // Close mobile sealed popover if hero moves or the tile is no longer sealed/hidden
  useEffect(() => {
    setSealedMenuTile(null);
  }, [visualHeroPosition.row, visualHeroPosition.col]);

  useEffect(() => {
    if (!sealedMenuTile) return undefined;
    const tTile = state.grid[sealedMenuTile.coord.row]?.[sealedMenuTile.coord.col];
    if (!tTile || tTile.visibility !== 'hidden' || !tTile.sealed) {
      setSealedMenuTile(null);
      return undefined;
    }
    const handleOutside = (event: PointerEvent) => {
      if (sealedMenuRef.current && !sealedMenuRef.current.contains(event.target as Node)) {
        setSealedMenuTile(null);
      }
    };
    window.addEventListener('pointerdown', handleOutside);
    return () => window.removeEventListener('pointerdown', handleOutside);
  }, [sealedMenuTile, state.grid]);

  // Stable refs so `handleBoardTileLeftClick` NEVER changes reference when `state.grid` or `armedAction` updates!
  const gridRef = useRef(state.grid);
  gridRef.current = state.grid;
  const heroCenterRef = useRef({ x: 0, y: 0 });
  heroCenterRef.current = {
    x: visualHeroPosition.col * TILE_PITCH + TILE_SIZE / 2,
    y: visualHeroPosition.row * TILE_PITCH + TILE_SIZE / 2,
  };
  const isTouchModeRef = useRef(isTouchMode);
  isTouchModeRef.current = isTouchMode;
  const armedActionRef = useRef(armedAction);
  armedActionRef.current = armedAction;
  const onTileLeftClickRef = useRef(onTileLeftClick);
  onTileLeftClickRef.current = onTileLeftClick;
  const onTileRightClickRef = useRef(onTileRightClick);
  onTileRightClickRef.current = onTileRightClick;
  const onInspectMonsterRef = useRef(onInspectMonster);
  onInspectMonsterRef.current = onInspectMonster;

  useEffect(() => {
    setPinnedInspectTileId(null);
  }, [state.floor, visualHeroPosition.row, visualHeroPosition.col, armedAction, isLogOpen]);

  const isBoardPointerBlockedByPinch = () =>
    isPinchingRef.current ||
    activePointersRef.current.size >= 2 ||
    performance.now() < suppressTileInputUntilRef.current;

  const handleStagePointerDown = useCallback((event: ReactPointerEvent<HTMLElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    activePointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (activePointersRef.current.size === 2) {
      const [p1, p2] = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      if (dist > 4) {
        pinchStartRef.current = { dist, zoom: liveZoomRef.current };
        isPinchingRef.current = true;
        setSealedMenuTile(null);
        setTouchInspectedTileId(null);
      }
    }
  }, []);

  const handleStagePointerMove = useCallback((event: ReactPointerEvent<HTMLElement>) => {
    if (!activePointersRef.current.has(event.pointerId)) return;
    activePointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (activePointersRef.current.size >= 2 && pinchStartRef.current) {
      const [p1, p2] = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      if (dist <= 4) return;
      const next = clampMapZoom(
        pinchStartRef.current.zoom * (dist / pinchStartRef.current.dist),
      );
      if (Math.abs(next - liveZoomRef.current) >= 0.005) {
        liveZoomRef.current = next;
        if (zoomGroupRef.current) {
          zoomGroupRef.current.style.transform = `translate3d(0, 0, 0) scale(${next})`;
        }
        if (Math.abs(next - mapZoom) >= 0.01) {
          onChangeMapZoomRef.current?.(next);
        }
      }
    }
  }, [mapZoom]);

  const handleStagePointerEnd = useCallback((event: ReactPointerEvent<HTMLElement>) => {
    activePointersRef.current.delete(event.pointerId);
    if (isPinchingRef.current) {
      suppressTileInputUntilRef.current = performance.now() + 340;
    }
    if (activePointersRef.current.size < 2) {
      pinchStartRef.current = null;
    }
    if (activePointersRef.current.size === 0) {
      isPinchingRef.current = false;
    }
  }, []);

  // Desktop mouse wheel zoom (respects scrolling inside Bitácora, Settings, and modals)
  const wheelBlocked =
    suppressModals ||
    isLogOpen ||
    isLevelUpModalOpen ||
    isExitConfirmOpen ||
    isPortalSealedModalOpen ||
    magicWellPrompt !== null ||
    state.status !== 'playing';

  useEffect(() => {
    const el = stageFrameRef.current;
    if (!el) return undefined;
    const handleWheel = (event: WheelEvent) => {
      if (wheelBlocked || !onChangeMapZoomRef.current) return;
      const target = event.target as HTMLElement | null;
      if (
        target?.closest(
          '.log-drawer-overlay, .settings-popover-card, .overlay-backdrop, .modal-fullscreen-backdrop, [role="dialog"]',
        )
      ) {
        return;
      }
      event.preventDefault();
      const step = event.deltaY < 0 ? 0.08 : -0.08;
      const next = clampMapZoom(liveZoomRef.current + step);
      if (next !== liveZoomRef.current) {
        liveZoomRef.current = next;
        if (zoomGroupRef.current) {
          zoomGroupRef.current.style.transform = `translate3d(0, 0, 0) scale(${next})`;
        }
        onChangeMapZoomRef.current(next);
      }
    };
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [wheelBlocked]);

  // Hito 8F Neutral Touch Mode:
  // - Tapping a hidden SEALED tile opens the contextual `Quitar Sello` / `Desarmar` popover right above the tile
  // - Tapping a revealed monster or revealed scanned trap inspects it; tapping anything else dismisses it
  const handleBoardTileLeftClick = useCallback((coord: Coord) => {
    if (isBoardPointerBlockedByPinch()) {
      return;
    }
    const tappedTile = gridRef.current[coord.row]?.[coord.col];
    const isInspectableMonster =
      tappedTile &&
      tappedTile.visibility === 'revealed' &&
      isTileLivingMonster(tappedTile) &&
      Boolean(tappedTile.monster);

    if (isTouchModeRef.current && armedActionRef.current === null) {
      const isSealedHidden =
        Boolean(tappedTile && tappedTile.visibility === 'hidden' && tappedTile.sealed);
      const isInspectableTrap =
        tappedTile &&
        ((tappedTile.visibility === 'hidden' && tappedTile.radarScanned) ||
          tappedTile.visibility === 'revealed') &&
        tappedTile.category === 'DANGER' &&
        tappedTile.dangerSubtype === 'TRAP' &&
        !tappedTile.disarmed &&
        !tappedTile.destroyed;

      if (isSealedHidden && tappedTile) {
        let screenX = typeof window !== 'undefined' ? window.innerWidth / 2 : 400;
        let screenY = typeof window !== 'undefined' ? window.innerHeight / 2 : 200;
        const svg = svgRef.current;
        if (svg) {
          const pt = svg.createSVGPoint();
          const z = liveZoomRef.current;
          pt.x = (coord.col * TILE_PITCH + TILE_SIZE / 2 - heroCenterRef.current.x) * z;
          pt.y = (coord.row * TILE_PITCH - heroCenterRef.current.y) * z;
          const ctm = svg.getScreenCTM();
          if (ctm) {
            const screenPt = pt.matrixTransform(ctm);
            screenX = screenPt.x;
            screenY = screenPt.y;
          }
        }
        const vw = typeof window !== 'undefined' ? window.innerWidth : 800;
        const vh = typeof window !== 'undefined' ? window.innerHeight : 360;
        const clampedX = Math.max(92, Math.min(vw - 92, screenX));
        const clampedY = Math.max(66, Math.min(vh - 48, screenY));

        setSealedMenuTile((curr) =>
          curr?.id === tappedTile.id
            ? null
            : { id: tappedTile.id, coord, screenX: clampedX, screenY: clampedY },
        );
        setTouchInspectedTileId(isInspectableTrap ? tappedTile.id : null);
        return;
      }

      setSealedMenuTile(null);
      if (isInspectableMonster || isInspectableTrap) {
        if (isInspectableMonster) {
          onInspectMonsterRef.current?.(coord);
        }
        setTouchInspectedTileId((curr) =>
          curr === tappedTile.id ? null : tappedTile.id,
        );
        return;
      }
      setTouchInspectedTileId(null);
      return;
    }

    // Desktop PC: clicking a revealed monster with no armed power opens/pins its info tooltip cleanly
    if (!isTouchModeRef.current && armedActionRef.current === null && isInspectableMonster && tappedTile) {
      onInspectMonsterRef.current?.(coord);
      setPinnedInspectTileId((curr) => (curr === tappedTile.id ? null : tappedTile.id));
      return;
    }

    setSealedMenuTile(null);
    setTouchInspectedTileId(null);
    setPinnedInspectTileId(null);
    onTileLeftClickRef.current(coord);
  }, []);

  const handleBoardTileRightClick = useCallback((coord: Coord) => {
    if (isBoardPointerBlockedByPinch()) {
      return;
    }
    onTileRightClickRef.current(coord);
  }, []);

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
    const activeId = isTouchMode ? touchInspectedTileId : (pinnedInspectTileId ?? hoveredTileId);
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
  }, [hoveredTileId, isLogOpen, isTouchMode, pinnedInspectTileId, touchInspectedTileId, walkableTiles]);

  const hoveredTrapTile = useMemo(() => {
    if (isLogOpen || hoveredMonsterTile) return null;
    const activeId = isTouchMode ? touchInspectedTileId : hoveredTileId;
    if (!activeId) return null;
    const found = walkableTiles.find((t) => t.id === activeId);
    if (
      found &&
      ((found.visibility === 'hidden' && found.radarScanned) ||
        found.visibility === 'revealed') &&
      found.category === 'DANGER' &&
      found.dangerSubtype === 'TRAP' &&
      !found.disarmed &&
      !found.destroyed
    ) {
      return found;
    }
    return null;
  }, [hoveredMonsterTile, hoveredTileId, isLogOpen, isTouchMode, touchInspectedTileId, walkableTiles]);

  // Hito 11B: Hover/inspect card for a revealed Multi-Tile Boss Core or Body cell
  const hoveredMultiTileCore = useMemo(() => {
    if (isLogOpen || hoveredMonsterTile) return null;
    const activeId = isTouchMode ? touchInspectedTileId : (pinnedInspectTileId ?? hoveredTileId);
    if (!activeId) return null;
    const found = walkableTiles.find((t) => t.id === activeId);
    if (!found || !found.multiTileRef) return null;
    const boss = findMultiTileBossById(state.multiTileBosses, found.multiTileRef.bossId);
    if (!boss || boss.defeated || !boss.silhouetteRevealed) return null;
    return boss;
  }, [
    hoveredMonsterTile,
    hoveredTileId,
    isLogOpen,
    isTouchMode,
    pinnedInspectTileId,
    state.multiTileBosses,
    touchInspectedTileId,
    walkableTiles,
  ]);

  const hoveredBiomeFeatureTile = useMemo(() => {
    if (isLogOpen || hoveredMonsterTile || hoveredTrapTile) return null;
    const activeId = isTouchMode ? touchInspectedTileId : hoveredTileId;
    if (!activeId) return null;
    const found = walkableTiles.find((t) => t.id === activeId);
    if (!found) return null;
    const isLava =
      found.category === 'DANGER' &&
      found.dangerSubtype === 'LAVA' &&
      (found.visibility === 'revealed' || found.radarScanned);
    const isMirror =
      Boolean(found.isMirrorTile) &&
      found.visibility === 'revealed' &&
      roomHasActiveBiomeEffect(getRoomById(state.rooms, found.roomId), 'CRYSTAL_MIRROR');
    if (isLava) return { kind: 'lava' as const, tile: found };
    if (isMirror) return { kind: 'mirror' as const, tile: found };
    return null;
  }, [hoveredMonsterTile, hoveredTileId, hoveredTrapTile, isLogOpen, isTouchMode, state.rooms, touchInspectedTileId, walkableTiles]);

  const heroRoom = useMemo(() => {
    const tHero = state.grid[state.hero.position.row]?.[state.hero.position.col];
    return tHero?.roomId ? getRoomById(state.rooms, tHero.roomId) : undefined;
  }, [state.grid, state.hero.position.col, state.hero.position.row, state.rooms]);

  const multiTileTargetedIds = useMemo(() => {
    if (!armedAction) return EMPTY_TILE_SET;
    const set = new Set<string>();
    for (const src of [
      crushingTargetIds,
      stunTargetIds,
      dispelTargetIds,
      venomTargetIds,
      runeTargetIds,
    ]) {
      for (const id of src) set.add(id);
    }
    return set;
  }, [armedAction, crushingTargetIds, dispelTargetIds, runeTargetIds, stunTargetIds, venomTargetIds]);

  const activeAffectedRooms = useMemo(
    () => state.rooms.filter((r) => Boolean(r.effectActive) && (r.biomeEffects?.length ?? 0) > 0),
    [state.rooms],
  );
  const hasActiveDarkRoom = useMemo(
    () => state.rooms.some((r) => roomHasActiveBiomeEffect(r, 'DARKNESS')),
    [state.rooms],
  );
  const livingLightCenters = useMemo<readonly Coord[]>(() => {
    if (!hasActiveDarkRoom) return EMPTY_COORDS;
    const list: Coord[] = [];
    if (!state.hero.isGhost && !(state.status === 'lost' && isDeathMinimized)) {
      list.push(visualHeroPosition);
    }
    for (const member of state.party) {
      if (member.id !== state.hero.id && !member.isGhost) {
        list.push(member.position);
      }
    }
    return list;
  }, [hasActiveDarkRoom, isDeathMinimized, state.hero.id, state.hero.isGhost, state.party, state.status, visualHeroPosition]);
  const isHeroInSilenceRoom = roomHasActiveBiomeEffect(heroRoom, 'SILENCE_ZONE');

  const heroCenterX = visualHeroPosition.col * TILE_PITCH + TILE_SIZE / 2;
  const heroCenterY = visualHeroPosition.row * TILE_PITCH + TILE_SIZE / 2;
  const effectiveHeroPower = getEffectivePower(state.hero);
  const teammates = useMemo(
    () => state.party.filter((m) => m.id !== state.hero.id),
    [state.party, state.hero.id],
  );

  // Track all revealed tiles currently occupied by any living hero (local or ally)
  // so their radar number is ALWAYS painted in a crisp top-right corner badge ABOVE the hero sprite
  // and centered floor numbers are veiled inside the overlay layer (0 tile re-renders on walk!).
  const { heroCornerBadgeTiles, heroCenteredMaskTiles } = useMemo(() => {
    const badgeTiles: Tile[] = [];
    const maskTiles: Tile[] = [];
    const seen = new Set<string>();

    const registerCoord = (coord: Coord) => {
      const id = `${coord.row}-${coord.col}`;
      if (seen.has(id)) return;
      seen.add(id);

      const tile = state.grid[coord.row]?.[coord.col];
      if (!tile || tile.visibility !== 'revealed') return;
      if (tile.signals.total <= 0 || tile.signals.color === 'none') return;
      const isLivingMon = isTileLivingMonster(tile) && tile.monster !== undefined;
      const isActiveTrap =
        tile.category === 'DANGER' &&
        tile.dangerSubtype === 'TRAP' &&
        !tile.disarmed &&
        !tile.destroyed;
      if (!isLivingMon && !isActiveTrap) {
        badgeTiles.push(tile);
        const hasFloorElement =
          (tile.category === 'EXIT' && !tile.portalHidden) ||
          (tile.category === 'POWERUP' && !tile.collected && tile.powerup !== undefined) ||
          (tile.category === 'MAGIC_WELL' && tile.magicWell !== undefined) ||
          (tile.category === 'SPECIAL' && tile.specialFeature !== undefined) ||
          Boolean(tile.droppedItem) ||
          tile.disarmed ||
          tile.destroyed;
        if (!hasFloorElement) {
          maskTiles.push(tile);
        }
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

    return { heroCornerBadgeTiles: badgeTiles, heroCenteredMaskTiles: maskTiles };
  }, [isDeathMinimized, state.grid, state.hero.isGhost, state.status, teammates, visualHeroPosition]);

  // Lightweight 3x3 tactical zone tiles around visualHeroPosition rendered in the overlay layer
  // so moving the hero NEVER touches or re-renders `<DungeonTile2D>` components!
  const heroOverlay3x3Tiles = useMemo<Tile[]>(() => {
    const localLiving = !state.hero.isGhost && !(state.status === 'lost' && isDeathMinimized);
    if (!localLiving || armedAction !== null) return [];
    const rows = state.grid.length;
    const cols = state.grid[0]?.length ?? 0;
    const list: Tile[] = [];
    for (let dr = -1; dr <= 1; dr += 1) {
      for (let dc = -1; dc <= 1; dc += 1) {
        const r = visualHeroPosition.row + dr;
        const c = visualHeroPosition.col + dc;
        if (r < 0 || r >= rows || c < 0 || c >= cols) continue;
        const t = state.grid[r][c];
        if (t.category !== 'VOID') list.push(t);
      }
    }
    return list;
  }, [armedAction, isDeathMinimized, state.grid, state.hero.isGhost, state.status, visualHeroPosition]);

  // Pass `EMPTY_TILE_SET` for disarmable tiles during normal unhovered walking so DungeonTilesLayer bails out in O(1)!
  const activeDisarmableTileIds =
    armedAction === 'disable_device' || armedAction === 'shadow_hands' || (!lowPerfMode && hoveredTileId !== null)
      ? disarmableTileIds
      : EMPTY_TILE_SET;
  const clericSelfTileId =
    armedAction === 'cleric_heal'
      ? `${visualHeroPosition.row}-${visualHeroPosition.col}`
      : null;
  const camBucketRow = lowPerfMode ? Math.floor(visualHeroPosition.row / 5) : 0;
  const camBucketCol = lowPerfMode ? Math.floor(visualHeroPosition.col / 5) : 0;
  const hoveredBossTileId = useMemo(() => {
    const candidate = isTouchMode ? touchInspectedTileId : hoveredTileId;
    if (!candidate || !state.multiTileBosses?.length) return null;
    const [rStr, cStr] = candidate.split('-');
    const r = Number(rStr);
    const c = Number(cStr);
    const tTile = state.grid[r]?.[c];
    return tTile?.multiTileRef ? candidate : null;
  }, [hoveredTileId, isTouchMode, state.grid, state.multiTileBosses, touchInspectedTileId]);
  void hero3x3TileIds;
  const livingPartyCount = state.party.filter((m) => !m.isGhost).length;
  const portalReadyCount = state.party.filter((m) => !m.isGhost && m.atExitPortal).length;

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
      ref={stageFrameRef}
      className="stage-frame is-fullscreen"
      data-biome={state.floorMechanics.biomeId}
      animate={shakeControls}
      aria-label="Tablero cenital 2D del dungeon"
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={handleStagePointerDown}
      onPointerMove={handleStagePointerMove}
      onPointerUp={handleStagePointerEnd}
      onPointerCancel={handleStagePointerEnd}
    >
      {/* v0.14.16: HUD-Safe Biome Lateral Scenery behind board SVG (Desktop only) */}
      <BiomeSceneryLayer biomeId={state.floorMechanics.biomeId} />

      {/* Armed Targeted Power Banner (Desktop PC; hidden during Floor 0 where the guided banner is active) */}
      <AnimatePresence>
        {!isTouchMode && armedAction && !combatSequence && !tutorialHighlightCoords?.length && (
          <motion.div
            className="armed-ability-banner is-overlay"
            initial={{ y: -14, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -14, opacity: 0 }}
          >
            {armedAction === 'rune_seal' && getRuneSealRange(state.hero) > 1
              ? t.inGame.dock.runeFarSightBanner
              : getArmedBannerText(armedAction, t.inGame.dock.armedBanners)}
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
                <div className="mt-tactical-head">
                  <div className="mt-tactical-ident">
                    <div className="mt-tactical-name">
                      {hoveredMonsterTile.monster.isBoss
                        ? mc.shadowBossTitle
                        : hoveredMonsterTile.monster.isGuardian
                          ? mc.shadowGuardianTitle
                          : mc.shadowTitle}
                    </div>
                    <div className="mt-tactical-sub-tags">
                      <span className="mt-sub-chip is-shadow">{mc.shadowBadge}</span>
                      {hoveredMonsterTile.monster.isBoss && (
                        <span className="mt-sub-chip is-boss">{mc.bossBadge}</span>
                      )}
                      {!hoveredMonsterTile.monster.isBoss &&
                        hoveredMonsterTile.monster.isGuardian && (
                          <span className="mt-sub-chip is-guardian">{mc.guardianBadge}</span>
                        )}
                    </div>
                  </div>
                  <span className="mt-pwr-badge is-unknown">{t.inGame.powerShort} ?</span>
                </div>

                <p className="mt-shadow-desc">
                  {hoveredMonsterTile.monster.isBoss
                    ? mc.shadowBossDesc
                    : hoveredMonsterTile.monster.isGuardian
                      ? mc.shadowGuardianDesc
                      : mc.shadowDesc}
                </p>

                <div className="mt-verdict-banner is-shadow-hint">{mc.shadowHint}</div>
              </>
            ) : (
              (() => {
                const mon = hoveredMonsterTile.monster!;
                const canWin = effectiveHeroPower >= mon.power;
                const isCursedMon = mon.abilities.includes('CURSED');
                const isBlindingMon = mon.abilities.includes('BLINDING');
                const isBrutal = mon.abilities.includes('BRUTAL');
                const isArmored = mon.abilities.includes('ARMORED');
                const hasDrain = mon.abilities.includes('MANA_DRAIN');
                const actualDmg = isBrutal ? COMBAT_BALANCE.brutalTraitDamage : mon.damage;
                const heroHasShield = state.hero.shield > 0;
                const losePenalties: string[] = [];
                if (heroHasShield) {
                  losePenalties.push(mc.verdictShieldAbsorb);
                } else {
                  losePenalties.push(`-${actualDmg} HP`);
                  if (hasDrain && state.hero.mana > 0) {
                    losePenalties.push(`-${COMBAT_BALANCE.manaDrainTraitAmount} MP`);
                  }
                  if (isBlindingMon && !state.hero.isBlinded) {
                    losePenalties.push(mc.verdictShieldBlindTag);
                  }
                }
                const afterBounce = isArmored ? mc.verdictBreakArmor : mc.verdictWeaken;
                const hasAnyTraits = mon.abilities.length > 0 || Boolean(mon.isGuardian);

                // Arcane Shield victory interaction: consumes 1 shield ONLY if a negative effect would actually apply
                const wouldApplyDrainOnWin = hasDrain && state.hero.mana > 0;
                const wouldApplyCurseOnWin = isCursedMon && !state.hero.isCursed;
                const wouldApplyBlindOnWin = isBlindingMon && !state.hero.isBlinded;
                const shieldBlocksOnWin =
                  canWin &&
                  heroHasShield &&
                  (wouldApplyDrainOnWin || wouldApplyCurseOnWin || wouldApplyBlindOnWin);

                const shieldBlockedLabels: string[] = [];
                if (wouldApplyCurseOnWin) shieldBlockedLabels.push(mc.verdictShieldCurseTag);
                if (wouldApplyBlindOnWin) shieldBlockedLabels.push(mc.verdictShieldBlindTag);
                if (wouldApplyDrainOnWin) shieldBlockedLabels.push(mc.verdictShieldDrainTag);

                const winWarnings: string[] = [];
                if (wouldApplyDrainOnWin) {
                  winWarnings.push(`-${COMBAT_BALANCE.manaDrainTraitAmount} MP`);
                }
                if (wouldApplyCurseOnWin) {
                  winWarnings.push(mc.verdictWinCurseTag);
                }
                if (wouldApplyBlindOnWin) {
                  winWarnings.push(mc.verdictWinBlindTag);
                }
                const hasWinWarning = winWarnings.length > 0;
                const verdictClass = !canWin
                  ? 'is-lose'
                  : shieldBlocksOnWin
                    ? 'is-win-shield'
                    : wouldApplyCurseOnWin
                      ? 'is-win-cursed'
                      : wouldApplyBlindOnWin
                        ? 'is-win-blind'
                        : wouldApplyDrainOnWin
                          ? 'is-win-drain'
                          : 'is-win';
                const verdictText = canWin
                  ? shieldBlocksOnWin
                    ? mc.verdictWinShieldBlocks(shieldBlockedLabels.join(' + '))
                    : hasWinWarning
                      ? `${mc.verdictWinPrefix} · ⚠ ${winWarnings.join(' · ')}`
                      : mc.verdictSafeWin
                  : `${mc.verdictLosePrefix} (${losePenalties.join(', ')}) · ${afterBounce}`;

                const isBossMon = Boolean(mon.isBoss);
                const bossPowerBonus = mon.bossAltarPowerBonus ?? 0;
                const bossPowerCount = mon.bossAltarPowerCount ?? 0;
                const bossBasePower = mon.bossBasePower ?? Math.max(1, mon.power - bossPowerBonus);
                const bossStealthBonus = mon.bossAltarStealthBonus ?? 0;
                const bossBaseStealth =
                  mon.bossBaseStealth ?? Math.max(0, mon.stealth - bossStealthBonus);
                const remainingBossAltars = Math.max(
                  0,
                  state.floorMechanics.ritualAltarsRemaining,
                );

                return (
                  <>
                    {/* Block 1: Header (Name + Tier left | Semantic PWR badge right) */}
                    <div className="mt-tactical-head">
                      <div className="mt-tactical-ident">
                        <div className="mt-tactical-name">
                          {mc.names[mon.definitionId] ?? mon.name}
                        </div>
                        <div className="mt-tactical-sub-tags">
                          {isBossMon ? (
                            <span className="mt-sub-chip is-boss">{mc.bossBadge}</span>
                          ) : (
                            <span className="mt-tier-tag">
                              {mc.tierPrefix} {mon.tier}
                            </span>
                          )}
                          {isBossMon && (
                            <span className="mt-tier-tag">{mc.bossNoStunNote}</span>
                          )}
                          {!isBossMon && mon.isGuardian && (
                            <span className="mt-sub-chip is-guardian">{mc.guardianBadge}</span>
                          )}
                        </div>
                      </div>
                      <span className={`mt-pwr-badge ${canWin ? 'is-win' : 'is-lose'}`}>
                        {t.inGame.powerShort} {mon.power}
                      </span>
                    </div>

                    {/* Boss Altar or Room Affix Power / Stealth Breakdown */}
                    {(() => {
                      if (isBossMon && (bossPowerBonus > 0 || bossStealthBonus > 0)) {
                        return (
                          <div className="mt-boss-breakdown">
                            {bossPowerBonus > 0 && (
                              <span>
                                {t.inGame.powerShort} {mon.power} (
                                {mc.bossPowerBreakdown(bossBasePower, bossPowerBonus, bossPowerCount)})
                              </span>
                            )}
                            {bossStealthBonus > 0 && (
                              <span>
                                {mc.bossStealthBreakdown(bossBaseStealth, bossStealthBonus)}
                              </span>
                            )}
                          </div>
                        );
                      }
                      const mBasePwr = mon.basePower ?? mon.power;
                      const mBaseStl = mon.baseStealth ?? mon.stealth;
                      const mAffixPwr = mon.affixPowerBonus ?? 0;
                      const mCmdPwr = mon.commanderPowerBonus ?? 0;
                      const mAvatarPwr = mon.avatarPowerBonus ?? 0;
                      const mAltarPwr = mon.altarMinionPowerBonus ?? 0;
                      const mWeak = mon.permanentWeakening ?? 0;
                      const mAmbStl = mon.ambusherStealthBonus ?? 0;
                      const mBioStl = mon.biomeStealthBonus ?? 0;
                      const hasPwrParts =
                        mAffixPwr > 0 || mCmdPwr > 0 || mAvatarPwr > 0 || mAltarPwr > 0 || mWeak > 0;
                      const hasStlParts = mAmbStl > 0 || mBioStl > 0;
                      if (!hasPwrParts && !hasStlParts) return null;
                      const pwrParts: string[] = [`${mc.breakdown.base} ${mBasePwr}`];
                      if (mAffixPwr > 0) {
                        const label = mon.abilities.includes('CHAMPION')
                          ? mc.breakdown.champion
                          : mc.breakdown.elite;
                        pwrParts.push(`+ ${mAffixPwr} ${label}`);
                      }
                      if (mCmdPwr > 0) pwrParts.push(`+ ${mCmdPwr} ${mc.breakdown.commander}`);
                      if (mAvatarPwr > 0) pwrParts.push(`+ ${mAvatarPwr} ${mc.breakdown.avatar}`);
                      if (mAltarPwr > 0) pwrParts.push(`+ ${mAltarPwr} ${mc.breakdown.altar}`);
                      if (mWeak > 0) pwrParts.push(`− ${mWeak} ${mc.breakdown.weakened}`);
                      const stlParts: string[] = [`${mc.breakdown.base} ${mBaseStl}`];
                      if (mAmbStl > 0) stlParts.push(`+ ${mAmbStl} ${mc.breakdown.ambusher}`);
                      if (mBioStl > 0) stlParts.push(`+ ${mBioStl} ${t.inGame.biomes.overgrowthLabel}`);
                      return (
                        <div className="mt-boss-breakdown mt-affix-breakdown">
                          {hasPwrParts && (
                            <span>
                              {t.inGame.powerShort} {mon.power} ({pwrParts.join(' ')})
                            </span>
                          )}
                          {hasStlParts && (
                            <span>
                              {mc.stealthChip(mon.stealth)} ({stlParts.join(' ')})
                            </span>
                          )}
                        </div>
                      );
                    })()}

                    {/* Block 2: Dominant Combat Verdict Banner (integrates DRAIN & CURSED warnings cleanly) */}
                    <div className={`mt-verdict-banner ${verdictClass}`}>{verdictText}</div>

                    {/* Block 3: Metric Chips + Conditional Traits Block (omitted entirely when none!) */}
                    <div className="mt-metrics-row">
                      <span className="mt-metric-chip is-xp">
                        ★ +{getMonsterKillXp(mon, state.floor)} XP
                      </span>
                      <span className="mt-metric-chip is-dmg">⚔ {mc.damageChip(actualDmg)}</span>
                      <span className="mt-metric-chip is-stl">👁 {mc.stealthChip(mon.stealth)}</span>
                    </div>

                    {(isBossMon || mon.isMiniBoss || mon.isMultiTilePart) && (
                      <div className="mt-boss-hint-row">
                        <div>
                          {mon.isMiniBoss || mon.isMultiTilePart
                            ? mc.multiTileImmuneNotice
                            : remainingBossAltars > 0
                              ? mc.bossHintActiveAltars(remainingBossAltars)
                              : mc.bossHintVulnerable}
                        </div>
                      </div>
                    )}

                    {hasAnyTraits && (
                      <div className="mt-traits-list">
                        {mon.isGuardian && (
                          <div className="mt-trait-row">
                            <span className="mt-trait-pill is-guardian">{mc.guardianBadge}</span>
                            <span>{mc.guardianDesc}</span>
                          </div>
                        )}
                        {mon.abilities.map((trait) => {
                          const traitCopy = mc.traits[trait];
                          return (
                            <div key={trait} className="mt-trait-row">
                              <span className={`mt-trait-pill is-${trait.toLowerCase()}`}>
                                {traitCopy.name}
                              </span>
                              <span>{traitCopy.desc}</span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </>
                );
              })()
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hito 11B: Multi-Tile Core / Body Tactical Card */}
      <AnimatePresence>
        {hoveredMultiTileCore && !combatSequence && (
          <motion.div
            className="game-tooltip-box is-cat-monster monster-board-tooltip"
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.14 }}
          >
            {(() => {
              const boss = hoveredMultiTileCore;
              const remFlanks = getRemainingFlanksCount(boss, state.grid);
              const totalFlanks = boss.flanks.length;
              const remAltars =
                boss.kind === 'BOSS' ? state.floorMechanics.ritualAltarsRemaining : 0;
              const vulnerable = isMultiTileCoreVulnerable(
                boss,
                state.grid,
                state.floorMechanics,
              );
              const canWin = effectiveHeroPower >= boss.coreMonster.power;

              return (
                <>
                  <div className="mt-tactical-head">
                    <div className="mt-tactical-ident">
                      <div className="mt-tactical-name">
                        {mc.names[boss.definitionId] ?? boss.name}
                      </div>
                      <div className="mt-tactical-sub-tags">
                        <span className="mt-sub-chip is-boss">
                          {boss.kind === 'BOSS'
                            ? `${mc.bossBadge} · ${mc.bossPhaseLabel(boss.phase)}`
                            : mc.miniBossBadge}
                        </span>
                        <span className="mt-tier-tag">T{boss.tier}</span>
                      </div>
                    </div>
                    <span
                      className={`mt-pwr-badge ${
                        !vulnerable ? 'is-unknown' : canWin ? 'is-win' : 'is-lose'
                      }`}
                    >
                      {t.inGame.powerShort} {vulnerable ? boss.coreMonster.power : '?'}
                    </span>
                  </div>

                  <div className={`mt-verdict-banner ${vulnerable ? (canWin ? 'is-win' : 'is-lose') : 'is-shadow-hint'}`}>
                    {vulnerable
                      ? mc.multiTileCoreVulnerable
                      : remFlanks > 0
                        ? mc.multiTileCoreLockedFlanks(remFlanks)
                        : mc.multiTileCoreLockedAltars(remAltars)}
                  </div>

                  <div className="mt-metrics-row">
                    <span className="mt-metric-chip is-stl">
                      {mc.multiTileFlanksRemaining(remFlanks, totalFlanks)}
                    </span>
                    <span className="mt-metric-chip is-xp">★ +{boss.bonusXp} XP</span>
                    <span className="mt-metric-chip is-dmg">🪙 +{boss.bonusGold}</span>
                  </div>

                  <div className="mt-boss-hint-row">{mc.multiTileImmuneNotice}</div>
                </>
              );
            })()}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Styled Revealed Trap Inspection Card (PC hover / Mobile Neutral Touch tap) */}
      <AnimatePresence>
        {hoveredTrapTile && !combatSequence && (
          <motion.div
            className="game-tooltip-box is-cat-trap trap-board-tooltip"
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.14 }}
          >
            {(() => {
              const variant = hoveredTrapTile.trapVariant ?? 'NORMAL';
              const variantCopy = tc.variants[variant];
              const variantClass = `is-${variant.toLowerCase()}`;
              return (
                <>
                  <div className="mt-tactical-head">
                    <div className="mt-tactical-ident">
                      <div className="mt-tactical-name">{variantCopy.name}</div>
                      <div className="mt-tactical-sub-tags">
                        <span className="mt-tier-tag">{tc.categoryLabel}</span>
                      </div>
                    </div>
                    <span className={`trap-variant-pill ${variantClass}`}>
                      {variantCopy.badge}
                    </span>
                  </div>
                  <p className="mt-shadow-desc">{variantCopy.desc}</p>
                  <div className="trap-tooltip-hints">
                    <div className="trap-tooltip-hint">{tc.disarmHint}</div>
                    {variant !== 'NORMAL' && (
                      <div className="trap-tooltip-hint is-dispel">{tc.dispelHint}</div>
                    )}
                  </div>
                </>
              );
            })()}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Active SILENCE_ZONE indicator pill when standing inside silenced room */}
      {isHeroInSilenceRoom && !combatSequence && (
        <div className="silence-room-banner" role="status">
          {t.inGame.biomes.silenceActivePill}
        </div>
      )}

      {/* Lava / Crystal Mirror Inspection Card */}
      <AnimatePresence>
        {hoveredBiomeFeatureTile && !combatSequence && (
          <motion.div
            className={`game-tooltip-box trap-board-tooltip ${
              hoveredBiomeFeatureTile.kind === 'lava' ? 'is-cat-trap' : 'is-cat-mirror'
            }`}
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.14 }}
          >
            <div className="mt-tactical-head">
              <div className="mt-tactical-ident">
                <div className="mt-tactical-name">
                  {hoveredBiomeFeatureTile.kind === 'lava'
                    ? t.inGame.biomes.lavaTooltipTitle
                    : t.inGame.biomes.mirrorTooltipTitle}
                </div>
              </div>
              <span
                className={`trap-variant-pill ${
                  hoveredBiomeFeatureTile.kind === 'lava' ? 'is-deadly' : 'is-mirror'
                }`}
              >
                {hoveredBiomeFeatureTile.kind === 'lava' ? '1 HP' : 'MIRROR'}
              </span>
            </div>
            <p className="mt-shadow-desc">
              {hoveredBiomeFeatureTile.kind === 'lava'
                ? t.inGame.biomes.lavaTooltipDesc
                : t.inGame.biomes.mirrorTooltipDescDir(hoveredBiomeFeatureTile.tile.mirrorDir)}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      <svg
        ref={svgRef}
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

          {!lowPerfMode && (
            <>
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
            </>
          )}

          {/* v0.14.16: Subtle geometric SVG tile textures per biome (~7%–10% opacity, zero blur) */}
          <pattern id="biome-tex-CATACOMBS" width="60" height="55" patternUnits="userSpaceOnUse">
            <path d="M0 28 H60 M30 0 V28 M15 28 V55 M45 28 V55" stroke="#4e4333" strokeWidth="0.9" opacity="0.08" />
            <path d="M10 12 L18 16 L15 22 M44 38 L52 44" stroke="#3b3126" strokeWidth="0.9" opacity="0.07" fill="none" />
          </pattern>
          <pattern id="biome-tex-ENCHANTED_FOREST" width="60" height="55" patternUnits="userSpaceOnUse">
            <path d="M6 12 Q12 6 16 12 Q10 15 6 12 Z M44 43 Q50 37 54 43 Q48 46 44 43 Z" fill="#2f5c3e" opacity="0.09" />
            <path d="M48 6 L54 12 M52 6 L48 14 M6 44 L12 49 M10 40 L10 49" stroke="#335e40" strokeWidth="0.9" opacity="0.08" strokeLinecap="round" />
          </pattern>
          <pattern id="biome-tex-SPORE_SWAMP" width="60" height="55" patternUnits="userSpaceOnUse">
            <ellipse cx="18" cy="18" rx="9" ry="6" fill="#4f4a31" opacity="0.07" />
            <ellipse cx="44" cy="39" rx="10" ry="6.5" fill="#4a3c63" opacity="0.08" />
            <circle cx="12" cy="40" r="1.8" fill="#581c87" opacity="0.09" />
            <circle cx="46" cy="15" r="1.5" fill="#3f6212" opacity="0.09" />
            <circle cx="30" cy="28" r="1.3" fill="#4c1d95" opacity="0.08" />
          </pattern>
          <pattern id="biome-tex-FROZEN_PEAK" width="60" height="55" patternUnits="userSpaceOnUse">
            <polygon points="0,18 22,0 32,0 0,28" fill="#ffffff" opacity="0.1" />
            <polygon points="28,55 60,26 60,38 40,55" fill="#0369a1" opacity="0.07" />
            <path d="M12 36 L26 22 M36 16 L48 6" stroke="#0c4a6e" strokeWidth="0.85" opacity="0.08" strokeLinecap="round" />
          </pattern>
          <pattern id="biome-tex-VOLCANIC_ABYSS" width="60" height="55" patternUnits="userSpaceOnUse">
            <polygon points="6,6 28,2 34,20 14,24" fill="none" stroke="#2f2222" strokeWidth="1" opacity="0.09" />
            <polygon points="34,20 56,16 54,44 28,46" fill="none" stroke="#2f2222" strokeWidth="1" opacity="0.08" />
            <path d="M14 24 L8 46 L28 46" stroke="#3b1d1d" strokeWidth="0.9" opacity="0.08" fill="none" />
          </pattern>
        </defs>

        {/* GPU-accelerated map zoom group centered on (0,0) — no nested will-change to avoid VRAM flickering */}
        <g
          ref={zoomGroupRef}
          className="stage-zoom-group"
          style={{
            transform: `translate3d(0, 0, 0) scale(${mapZoom})`,
            transformOrigin: '0px 0px',
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
          }}
        >
        {/* Single GPU-composited camera layer centered on visualHeroPosition */}
        <motion.g
          initial={false}
          animate={{
            x: -heroCenterX,
            y: -heroCenterY,
          }}
          transformTemplate={({ x, y }) => `translate3d(${x ?? 0}, ${y ?? 0}, 0)`}
          style={{
            willChange: 'transform',
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
          }}
          transition={{
            type: 'spring',
            stiffness: MOVEMENT_BALANCE.cameraSpringStiffness,
            damping: MOVEMENT_BALANCE.cameraSpringDamping,
            mass: MOVEMENT_BALANCE.cameraSpringMass,
          }}
        >
          {/* Memoized Board Grid Layer (0 tile re-renders when walking over revealed tiles!) */}
          <DungeonTilesLayer
            grid={state.grid}
            walkableTiles={walkableTiles}
            rooms={state.rooms}
            biomeId={state.floorMechanics.biomeId}
            livingLightCenters={livingLightCenters}
            heroPower={effectiveHeroPower}
            clericSelfTileId={clericSelfTileId}
            disarmableTileIds={activeDisarmableTileIds}
            crushingTargetIds={crushingTargetIds}
            stunTargetIds={stunTargetIds}
            teleportTargetIds={teleportTargetIds}
            dispelTargetIds={dispelTargetIds}
            venomTargetIds={venomTargetIds}
            runeTargetIds={runeTargetIds}
            clericHealTargetIds={clericHealTargetIds}
            armedAction={armedAction}
            hasLockpicks={state.hero.lockpicks > 0}
            hasMana={state.hero.mana > 0}
            hoveredTileId={lowPerfMode ? null : hoveredTileId}
            sealedBlockedTileId={sealedBlockedTileId}
            portalSealed={state.floorMechanics.portalSealed}
            lowPerfMode={lowPerfMode}
            camBucketRow={camBucketRow}
            camBucketCol={camBucketCol}
            onHoverStart={handleTileHoverStart}
            onHoverEnd={handleTileHoverEnd}
            onLeftClick={handleBoardTileLeftClick}
            onRightClick={handleBoardTileRightClick}
          />

          {/* v0.14.2: Crisp Biome Room Perimeter Layer (removed immediately when room altar is deactivated) */}
          {activeAffectedRooms.length > 0 && (
            <g className="biome-room-perimeter-layer" pointerEvents="none">
              {activeAffectedRooms.map((room) => {
                const effs = room.biomeEffects ?? (room.biomeEffect ? [room.biomeEffect] : []);
                const stroke = effs.includes('SPORE_FOG')
                  ? '#a855f7'
                  : effs.includes('OVERGROWTH')
                    ? '#22c55e'
                    : effs.includes('SILENCE_ZONE')
                      ? '#818cf8'
                      : effs.includes('TOXIC_MIASMA')
                        ? '#a3e635'
                        : effs.includes('CRYSTAL_MIRROR')
                          ? '#67e8f9'
                          : '#475569';
                const isSolid = effs.includes('OVERGROWTH') || effs.includes('CRYSTAL_MIRROR');
                const rx = room.col * TILE_PITCH - 3;
                const ry = room.row * TILE_PITCH - 3;
                const rw = room.width * TILE_SIZE + (room.width - 1) * 5 + 6;
                const rh = room.height * TILE_SIZE + (room.height - 1) * 5 + 6;
                return (
                  <rect
                    key={`brp-${room.roomId}`}
                    x={rx}
                    y={ry}
                    width={rw}
                    height={rh}
                    rx="12"
                    fill="none"
                    stroke={stroke}
                    strokeWidth="2.2"
                    strokeDasharray={isSolid ? undefined : '8 5'}
                    opacity="0.72"
                  />
                );
              })}
            </g>
          )}

          {/* Hito 11B / v0.14.2: Single-pass SVG overlay for 2x2 Mini-Bosses & 3x3 Colossal Bosses */}
          <MultiTileBossLayer
            bosses={state.multiTileBosses}
            grid={state.grid}
            rooms={state.rooms}
            floorMechanics={state.floorMechanics}
            heroPower={effectiveHeroPower}
            lowPerfMode={lowPerfMode}
            hoveredTileId={hoveredBossTileId}
            targetedTileIds={multiTileTargetedIds}
            camBucketRow={camBucketRow}
            camBucketCol={camBucketCol}
          />

          {/* Decoupled Hero 3x3 Tactical Highlight + Under-Hero Stone Veil Overlay */}
          {tutorialHighlightCoords && tutorialHighlightCoords.length > 0 && (
            <g pointerEvents="none">
              {tutorialHighlightCoords.map((coord) => (
                <rect
                  key={`tut-hl-${coord.row}-${coord.col}`}
                  x={coord.col * TILE_PITCH + 1}
                  y={coord.row * TILE_PITCH + 1}
                  width={TILE_SIZE - 2}
                  height={TILE_SIZE - 7}
                  rx={10}
                  fill="rgba(253, 224, 71, 0.14)"
                  stroke="#fde047"
                  strokeWidth={2.6}
                  strokeDasharray="6 3"
                />
              ))}
            </g>
          )}
          {heroOverlay3x3Tiles.length > 0 && (
            <g pointerEvents="none">
              {heroOverlay3x3Tiles.map((tile) => {
                const isSelf =
                  tile.row === visualHeroPosition.row && tile.col === visualHeroPosition.col;
                const isHidden = tile.visibility === 'hidden';
                return (
                  <rect
                    key={`h3x3-${tile.id}`}
                    x={tile.col * TILE_PITCH + (isSelf ? 0.5 : 2)}
                    y={tile.row * TILE_PITCH + (isSelf ? 0.5 : 2)}
                    width={isSelf ? TILE_SIZE - 1 : TILE_SIZE - 4}
                    height={isSelf ? TILE_SIZE - 6 : TILE_SIZE - 9}
                    rx={isSelf ? 10 : 8}
                    fill={
                      isSelf
                        ? 'none'
                        : isHidden
                          ? 'rgba(56, 228, 255, 0.08)'
                          : 'rgba(56, 228, 255, 0.09)'
                    }
                    stroke={isSelf ? '#38e4ff' : isHidden ? '#5eeeff' : 'rgba(103, 232, 249, 0.52)'}
                    strokeWidth={isSelf ? 1.9 : 1.15}
                  />
                );
              })}
            </g>
          )}
          {heroCenteredMaskTiles.length > 0 && (
            <g pointerEvents="none">
              {heroCenteredMaskTiles.map((tile) => {
                const isEven = (tile.row + tile.col) % 2 === 0;
                const maskPalette =
                  BIOME_TILE_PALETTE[state.floorMechanics.biomeId] ?? BIOME_TILE_PALETTE.CATACOMBS;
                return (
                  <rect
                    key={`hmask-${tile.id}`}
                    x={tile.col * TILE_PITCH + 6}
                    y={tile.row * TILE_PITCH + 6}
                    width={TILE_SIZE - 12}
                    height={TILE_SIZE - 17}
                    rx="7"
                    fill={isEven ? maskPalette.evenFace : maskPalette.oddFace}
                  />
                );
              })}
            </g>
          )}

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
              isShadowCloaked={ally.shadowCloakActive}
              nameTag={ally.name}
              showTorchlight={false}
              isLocalHero={false}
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
            isDefeated={state.status === 'lost' && !isDeathMinimized}
            isGhost={state.hero.isGhost || (state.status === 'lost' && isDeathMinimized)}
            isShadowCloaked={state.hero.shadowCloakActive}
            nameTag={isMultiplayer ? state.hero.name : undefined}
            showTorchlight={!lowPerfMode}
            isLocalHero={true}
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
        </g>
      </svg>

      {/* Mobile Touch Sealed-Tile Contextual Popover (Quitar Sello + Desarmar) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {isTouchMode &&
              armedAction === null &&
              sealedMenuTile &&
              !combatSequence &&
              !suppressModals &&
              state.status === 'playing' && (
                <div
                  ref={sealedMenuRef}
                  key={`sealed-menu-${sealedMenuTile.id}`}
                  className="sealed-tile-popover-anchor"
                  style={{
                    left: `${sealedMenuTile.screenX}px`,
                    top: `${sealedMenuTile.screenY}px`,
                  }}
                  onPointerDown={(e) => e.stopPropagation()}
                >
                  <motion.div
                    className="sealed-tile-popover"
                    role="dialog"
                    aria-label={t.inGame.sealedMenu.title}
                    initial={{ opacity: 0, y: 6, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.96 }}
                    transition={{ duration: 0.12 }}
                  >
                    <div className="stp-head">
                      <span className="stp-dot" aria-hidden="true" />
                      <strong>{t.inGame.sealedMenu.title}</strong>
                    </div>
                    <div className="stp-actions">
                      <button
                        type="button"
                        className="stp-btn is-unseal"
                        onClick={() => {
                          const targetCoord = sealedMenuTile.coord;
                          setSealedMenuTile(null);
                          setTouchInspectedTileId(null);
                          onRemoveSealTile?.(targetCoord);
                        }}
                      >
                        {t.inGame.sealedMenu.removeSeal}
                      </button>
                      {disarmableTileIds.has(sealedMenuTile.id) && state.hero.lockpicks > 0 && (
                        <button
                          type="button"
                          className="stp-btn is-disarm"
                          onClick={() => {
                            const targetCoord = sealedMenuTile.coord;
                            setSealedMenuTile(null);
                            setTouchInspectedTileId(null);
                            onDirectDisarmTile?.(targetCoord);
                          }}
                        >
                          {t.inGame.sealedMenu.disarm}
                        </button>
                      )}
                    </div>
                  </motion.div>
                </div>
              )}
          </AnimatePresence>,
          document.body,
        )}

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
                      className="exit-confirm-modal is-decision-modal"
                      role="dialog"
                      aria-modal="true"
                      aria-label={dec.portalTitle(state.floor + 1)}
                      initial={{ scale: 0.94, y: 10, opacity: 0 }}
                      animate={{ scale: 1, y: 0, opacity: 1 }}
                      exit={{ scale: 0.96, opacity: 0 }}
                      transition={{ duration: 0.16, ease: 'easeOut' }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="decision-svg-badge is-portal" aria-hidden="true">
                        <svg viewBox="0 0 48 48" width="44" height="44" fill="none">
                          <circle cx="24" cy="24" r="20" fill="rgba(14, 165, 233, 0.24)" stroke="#38e4ff" strokeWidth="2.4" />
                          <path
                            d="M24 9 C33 9, 38 17, 34 27 C31 35, 20 37, 14 30 C10 24, 14 14, 23 14 C28 14, 30 20, 25 24"
                            stroke="#cffafe"
                            strokeWidth="2.8"
                            strokeLinecap="round"
                          />
                          <circle cx="24" cy="24" r="4" fill="#ffffff" />
                        </svg>
                      </div>
                      <h2 className="exit-confirm-title">{dec.portalTitle(state.floor + 1)}</h2>
                      <p className="exit-confirm-sub">
                        {isMultiplayer
                          ? dec.portalEffectMp(state.floor, getFloorClearXp(state.floor))
                          : dec.portalEffectSp(state.floor, getFloorClearXp(state.floor))}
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
                          {dec.keepExploring}
                        </button>
                        <button
                          type="button"
                          className="flat-cta is-cyan exit-go-btn"
                          onClick={() => {
                            if (isWithinGhostClickGuard()) return;
                            onConfirmExit();
                          }}
                        >
                          {dec.descend}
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
                    transition={{ duration: 0.16 }}
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <motion.div
                      className="exit-confirm-modal is-decision-modal is-portal-sealed"
                      role="dialog"
                      aria-modal="true"
                      aria-label={dec.sealedTitle}
                      initial={{ scale: 0.94, y: 10, opacity: 0 }}
                      animate={{ scale: 1, y: 0, opacity: 1 }}
                      exit={{ scale: 0.96, opacity: 0 }}
                      transition={{ duration: 0.16, ease: 'easeOut' }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="decision-svg-badge is-sealed" aria-hidden="true">
                        <svg viewBox="0 0 48 48" width="44" height="44" fill="none">
                          <circle cx="24" cy="24" r="19" fill="rgba(30, 27, 75, 0.85)" stroke="#ff4d79" strokeWidth="2.2" strokeDasharray="5 3" />
                          <rect x="16" y="23" width="16" height="13" rx="3.5" fill="#1e1b4b" stroke="#fde047" strokeWidth="2.2" />
                          <path d="M19.5 23 V18.5 C19.5 14.5, 28.5 14.5, 28.5 18.5 V23" stroke="#fde047" strokeWidth="2.4" strokeLinecap="round" />
                          <circle cx="24" cy="29.5" r="2" fill="#fde047" />
                        </svg>
                      </div>
                      <h2 className="exit-confirm-title">
                        {state.floorMechanics.isBossFloor && !state.floorMechanics.bossDefeated
                          ? dec.sealedByBossTitle
                          : dec.sealedTitle}
                      </h2>
                      <p className="exit-confirm-sub">
                        {state.floorMechanics.isBossFloor && !state.floorMechanics.bossDefeated
                          ? dec.sealedByBossEffect(
                              state.floorMechanics.bossName ?? 'Boss',
                              Math.max(0, state.floorMechanics.ritualAltarsRemaining),
                            )
                          : dec.sealedEffect(
                              state.floorMechanics.portalSealsBroken,
                              state.floorMechanics.portalSealsTotal,
                            )}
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
                          {dec.keepExploring}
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
                    transition={{ duration: 0.16 }}
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <motion.div
                      className="exit-confirm-modal is-decision-modal is-magic-well"
                      role="dialog"
                      aria-modal="true"
                      aria-label={dec.wellTitle}
                      initial={{ scale: 0.94, y: 10, opacity: 0 }}
                      animate={{ scale: 1, y: 0, opacity: 1 }}
                      exit={{ scale: 0.96, opacity: 0 }}
                      transition={{ duration: 0.16, ease: 'easeOut' }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="decision-svg-badge is-well" aria-hidden="true">
                        <svg viewBox="0 0 48 48" width="44" height="44" fill="none">
                          <circle cx="24" cy="24" r="20" fill="rgba(253, 224, 71, 0.16)" stroke="#fde047" strokeWidth="2" />
                          <ellipse cx="24" cy="27" rx="14" ry="9.5" fill="#1e293b" stroke="#fbbf24" strokeWidth="2.2" />
                          <ellipse cx="24" cy="26" rx="10" ry="6" fill="#06b6d4" stroke="#a5f3fc" strokeWidth="1.6" />
                          <ellipse cx="22" cy="24.5" rx="4.5" ry="2.2" fill="#67e8f9" />
                        </svg>
                      </div>
                      <h2 className="exit-confirm-title">{dec.wellTitle}</h2>
                      <div className="well-reward-badges">
                        <span className="well-stat-pill is-hp">+{magicWellPrompt.hp} HP</span>
                        <span className="well-stat-pill is-mp">+{magicWellPrompt.mana} MP</span>
                        {state.hero.isCursed && (
                          <span className="well-stat-pill is-cleanse">{dec.wellCleanseBadge}</span>
                        )}
                        {state.hero.isBlinded && (
                          <span className="well-stat-pill is-cleanse-blind">
                            {dec.wellCleanseBlindBadge}
                          </span>
                        )}
                      </div>
                      {state.hero.hp >= state.hero.maxHp &&
                        state.hero.mana >= state.hero.maxMana && (
                          <p
                            className={`well-full-warning ${
                              state.hero.isCursed || state.hero.isBlinded
                                ? 'is-curse-cleanse-note'
                                : ''
                            }`}
                          >
                            {state.hero.isCursed
                              ? dec.wellFullButCursed
                              : state.hero.isBlinded
                                ? dec.wellFullButBlinded
                                : dec.wellFullWarning}
                          </p>
                        )}
                      <div className="exit-confirm-actions">
                        <button
                          type="button"
                          className="menu-secondary-btn exit-stay-btn"
                          onClick={() => {
                            if (isWithinGhostClickGuard()) return;
                            onLeaveMagicWell();
                          }}
                        >
                          {dec.wellLeave}
                        </button>
                        <button
                          type="button"
                          className="flat-cta is-well-gold exit-go-btn"
                          onClick={() => {
                            if (isWithinGhostClickGuard()) return;
                            onDrinkMagicWell();
                          }}
                        >
                          {dec.wellDrink}
                        </button>
                      </div>
                    </motion.div>
                  </motion.div>
                )}
            </AnimatePresence>

            <AnimatePresence>
              {state.status !== 'starting_supply' &&
                state.status !== 'floor_cleared' &&
                state.status !== 'expedition_victory' &&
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
                state.status === 'expedition_victory' ||
                (!combatSequence &&
                  !isLevelUpModalOpen &&
                  state.status === 'lost' &&
                  !isDeathMinimized)) && (
                <FloorOverlay
                  state={state}
                  isMultiplayer={isMultiplayer}
                  isTouchMode={isTouchMode}
                  isHost={isHost}
                  onChooseStartingSupply={onChooseStartingSupply}
                  onChooseCampfire={onChooseCampfire}
                  onBuyShopOffer={onBuyShopOffer}
                  onSellShopSlot={onSellShopSlot}
                  onFinishShop={onFinishShop}
                  onContinueEndless={onContinueEndless}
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
