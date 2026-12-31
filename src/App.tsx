import { AnimatePresence } from 'framer-motion';
import { useCallback, useEffect, useState } from 'react';
import { getHeroManaCostSurcharge, getRoomById, getRoomEffects } from './engine';
import { ActionDock } from './components/ActionDock';
import { BackgroundScene } from './components/BackgroundScene';
import { DungeonBoard2D } from './components/DungeonBoard2D';
import { FloorEventBanner } from './components/FloorEventBanner';
import { TelemetryPill } from './components/TelemetryPill';
import { GhostLinearIcon } from './components/FloorOverlay';
import { HeroCreationModal } from './components/HeroCreationModal';
import { HeroHudOverlay } from './components/HeroHudOverlay';
import { Hud } from './components/Hud';
import { InventoryBar } from './components/InventoryBar';
import { KingsGemModal } from './components/KingsGemModal';
import { MainMenu } from './components/MainMenu';
import { MobileTouchControls } from './components/MobileTouchControls';
import { MultiplayerScreens } from './components/MultiplayerScreens';
import { PartyPanelOverlay } from './components/PartyPanelOverlay';
import { PhoenixTargetModal } from './components/PhoenixTargetModal';
import { PortraitRotateOverlay } from './components/PortraitRotateOverlay';
import { RunLogPanel, TopRightControls } from './components/RunLogPanel';
import {
  FirstExpeditionModal,
  HowToPlayChooserModal,
  TutorialCompleteModal,
  TutorialFloorBanner,
} from './components/TutorialFloorOverlays';
import { TutorialModal } from './components/TutorialModal';
import { isTutorialFloorDismissed, setTutorialFloorDismissed } from './utils/tutorialStorage';
import { useCoopGameBridge } from './hooks/useCoopGameBridge';
import { useDungeonGame } from './hooks/useDungeonGame';
import { useHudScale } from './hooks/useHudScale';
import { useI18n } from './i18n/I18nProvider';
import { detectRealMobileDevice, useMobileDisplay } from './hooks/useMobileDisplay';
import { useMultiplayerLobby } from './hooks/useMultiplayerLobby';
import type { UseMultiplayerLobbyResult } from './hooks/useMultiplayerLobby';
import { useUiPreferences } from './hooks/useUiPreferences';
import type { UseUiPreferencesResult } from './hooks/useUiPreferences';

interface CoopDungeonSessionProps {
  mp: UseMultiplayerLobbyResult;
  uiPrefs: UseUiPreferencesResult;
  isTutorialOpen: boolean;
  isLogDrawerOpen: boolean;
  isTouchMode: boolean;
  isRealMobile: boolean;
  isFullscreen: boolean;
  onToggleTouchMode: () => void;
  onToggleFullscreen: () => void;
  onToggleLog: () => void;
  onCloseLog: () => void;
  onOpenTutorial: () => void;
}

function CoopDungeonSession({
  mp,
  uiPrefs,
  isTutorialOpen,
  isLogDrawerOpen,
  isTouchMode,
  isRealMobile,
  isFullscreen,
  onToggleTouchMode,
  onToggleFullscreen,
  onToggleLog,
  onCloseLog,
  onOpenTutorial,
}: CoopDungeonSessionProps) {
  const { t } = useI18n();
  const coop = useCoopGameBridge({
    mp,
    isTutorialOpen,
    isLogDrawerOpen,
    isTouchMode,
    closeLogDrawer: onCloseLog,
  });

  const state = mp.gameState;
  if (!state) return null;

  const actionsDisabled =
    isTutorialOpen ||
    coop.isCombatAnimating ||
    coop.isExitConfirmOpen ||
    coop.isPortalSealedModalOpen ||
    coop.magicWellPrompt !== null ||
    state.status !== 'playing' ||
    state.hero.isGhost ||
    state.hero.atExitPortal;

  const dpadDisabled =
    isTutorialOpen ||
    coop.isCombatAnimating ||
    coop.isLevelUpModalOpen ||
    coop.isExitConfirmOpen ||
    coop.isPortalSealedModalOpen ||
    coop.magicWellPrompt !== null ||
    coop.phoenixPickerSlot !== null ||
    (state.status === 'playing' && state.hero.atExitPortal) ||
    (state.status !== 'playing' && !(state.status === 'lost' && coop.isDeathMinimized));

  const isGhostReadOnly =
    state.hero.isGhost || (state.status === 'lost' && coop.isDeathMinimized);
  const livingPartyCount = state.party.filter((m) => !m.isGhost).length;
  const portalOccupants = state.party.filter((m) => !m.isGhost && m.atExitPortal);
  const portalReadyCount = portalOccupants.length;
  const showMpLostGhostBar = !coop.armedAction && state.status === 'lost' && coop.isDeathMinimized;
  const showMpAliveGhostBar =
    !coop.armedAction && state.status === 'playing' && state.hero.isGhost;
  const showMpPortalWaitBar =
    !coop.armedAction &&
    state.status === 'playing' &&
    !state.hero.isGhost &&
    portalReadyCount > 0 &&
    livingPartyCount > 1;

  return (
    <main className={`fullscreen-dungeon-root ${isTouchMode ? 'is-touch-mode' : ''}`}>
      <DungeonBoard2D
        state={state}
        isMultiplayer
        isHost={mp.isHost}
        visualHeroPosition={coop.visualHeroPosition}
        armedAction={coop.armedAction}
        hero3x3TileIds={coop.hero3x3TileIds}
        disarmableTileIds={coop.disarmableTileIds}
        crushingTargetIds={coop.crushingTargetIds}
        stunTargetIds={coop.stunTargetIds}
        teleportTargetIds={coop.teleportTargetIds}
        dispelTargetIds={coop.dispelTargetIds}
        venomTargetIds={coop.venomTargetIds}
        runeTargetIds={coop.runeTargetIds}
        clericHealTargetIds={coop.clericHealTargetIds}
        walkPulse={coop.walkPulse}
        walkDustFx={coop.walkDustFx}
        damagePulse={coop.damagePulse}
        allyDamagePulses={coop.allyDamagePulses}
        rollbackPulse={coop.rollbackPulse}
        clashShakePulse={coop.clashShakePulse}
        shieldBreakPulse={coop.shieldBreakPulse}
        powerCastPulse={coop.powerCastPulse}
        phoenixPulse={coop.phoenixPulse}
        combatSequence={coop.combatSequence}
        stunExpelFx={coop.stunExpelFx}
        disarmFx={coop.disarmFx}
        areaPulse={coop.areaPulse}
        sealedBlockedTileId={coop.sealedBlockedTileId}
        feedbacks={coop.feedbacks}
        isLevelUpModalOpen={coop.isLevelUpModalOpen}
        isDeathMinimized={coop.isDeathMinimized}
        isLogOpen={isLogDrawerOpen}
        isExitConfirmOpen={coop.isExitConfirmOpen}
        isPortalSealedModalOpen={coop.isPortalSealedModalOpen}
        magicWellPrompt={coop.magicWellPrompt}
        isTouchMode={isTouchMode}
        lowPerfMode={isRealMobile || isTouchMode}
        mapZoom={uiPrefs.mapZoom}
        onChangeMapZoom={uiPrefs.setMapZoom}
        onTileLeftClick={coop.handleTileLeftClick}
        onTileRightClick={coop.handleTileRightClick}
        onDirectDisarmTile={coop.handleDirectDisarmTile}
        onRemoveSealTile={coop.handleRemoveSealTile}
        onChooseLevelUp={coop.handleChooseLevelUp}
        onCloseLevelUp={coop.closeLevelUpModal}
        onChooseStartingSupply={() => undefined}
        onChooseCampfire={coop.handleChooseCampfire}
        onBuyShopOffer={coop.handleBuyShopOffer}
        onSellShopSlot={coop.handleSellShopSlot}
        onFinishShop={coop.handleFinishShop}
        onContinueEndless={mp.isHost ? mp.sendContinueEndless : undefined}
        onConfirmExit={coop.handleConfirmExit}
        onCancelExit={coop.handleCancelExit}
        onClosePortalSealed={coop.handleClosePortalSealed}
        onDrinkMagicWell={coop.handleDrinkMagicWell}
        onLeaveMagicWell={coop.handleLeaveMagicWell}
        onMinimizeDeath={coop.minimizeDeathOverlay}
        onRestoreDeath={coop.restoreDeathOverlay}
        onRestartRun={mp.isHost ? mp.returnToLobby : mp.leaveRoom}
      />

      <div className="hud-overlay-layer">
        {/* Clean Top Bar: Left Hero+Floor/Biome/Seals+Party, Top-Center Free, Right Controls */}
        <div className="hud-top-bar">
          <div className="hud-top-left-slot">
            <div className="top-left-hud-stack">
              <HeroHudOverlay
                hero={state.hero}
                manaPulse={coop.manaPulse}
                isFloorRewardPending={
                  state.status === 'floor_cleared' || state.status === 'starting_supply'
                }
                isCompact={uiPrefs.heroCardCompact}
                floorFooter={
                  <Hud
                    floor={state.floor}
                    expeditionLength={state.expeditionLength}
                    infiniteMode={state.infiniteMode}
                    floorMechanics={state.floorMechanics}
                    activeRoomEffects={(() => {
                      const ht = state.grid[state.hero.position.row]?.[state.hero.position.col];
                      const room = ht?.roomId ? getRoomById(state.rooms, ht.roomId) : undefined;
                      return room && room.effectActive ? getRoomEffects(room) : [];
                    })()}
                  />
                }
                onToggleCompact={uiPrefs.toggleHeroCardCompact}
                onOpenLevelUp={coop.openLevelUpModal}
                onCancelShadowCloak={() => coop.handleTriggerAbility('rogue_shadow_cloak')}
              />
              <TelemetryPill
                mapZoom={uiPrefs.mapZoom}
                onResetMapZoom={uiPrefs.resetMapZoom}
                isMultiplayer
                pingMs={mp.pingMs}
              />
              <PartyPanelOverlay
                party={state.party}
                localHeroId={state.hero.id}
                roomPlayers={mp.currentRoom?.players}
              />
            </div>
          </div>

          <div className="hud-top-right-slot">
            <TopRightControls
              logCount={state.logs.length}
              gold={state.hero.gold}
              isLogOpen={isLogDrawerOpen}
              isMultiplayer
              isTouchMode={isTouchMode}
              isFullscreen={isFullscreen}
              hudSize={uiPrefs.hudSize}
              heroCardCompact={uiPrefs.heroCardCompact}
              mapZoom={uiPrefs.mapZoom}
              onChangeHudSize={uiPrefs.setHudSize}
              onChangeHeroCardCompact={uiPrefs.setHeroCardCompact}
              onZoomIn={uiPrefs.zoomIn}
              onZoomOut={uiPrefs.zoomOut}
              onResetMapZoom={uiPrefs.resetMapZoom}
              onToggleTouchMode={onToggleTouchMode}
              onToggleFullscreen={onToggleFullscreen}
              onToggleLog={onToggleLog}
              onCloseLog={onCloseLog}
              onOpenTutorial={onOpenTutorial}
              onRestart={mp.abandonMatch}
            />
          </div>
        </div>

        <FloorEventBanner
          banner={coop.floorBanner}
          edgeHint={coop.edgeHint}
          visualHeroPosition={coop.visualHeroPosition}
          onDismiss={coop.dismissFloorBanner}
        />

        <KingsGemModal
          isOpen={coop.kingsGemSlot !== null}
          hero={state.hero}
          onChooseStat={coop.confirmKingsGemStat}
          onClose={coop.cancelKingsGemModal}
        />

        <RunLogPanel isOpen={isLogDrawerOpen} logs={state.logs} onClose={onCloseLog} />

        <div className={`bottom-center-overlay ${isTouchMode ? 'is-touch-bottom' : ''}`}>
          {/* Stacked Ghost Mode / Portal Wait Bar directly ABOVE Inventory (zero overlap) */}
          {showMpLostGhostBar && (
            <div className="ghost-status-bar is-stacked" role="status">
              <span className="ghost-bar-icon">
                <GhostLinearIcon size={17} />
              </span>
              <span className="ghost-bar-text">{t.inGame.death.ghostBarSp}</span>
              <div className="ghost-bar-actions">
                <button
                  type="button"
                  className="ghost-bar-btn"
                  onClick={coop.restoreDeathOverlay}
                >
                  {t.inGame.death.viewSummary}
                </button>
                <button
                  type="button"
                  className="ghost-bar-btn is-primary"
                  onClick={mp.isHost ? mp.returnToLobby : mp.leaveRoom}
                >
                  {t.inGame.death.returnLobbyHost}
                </button>
              </div>
            </div>
          )}

          {showMpAliveGhostBar && (
            <div className="ghost-status-bar is-stacked is-mp-ghost" role="status">
              <span className="ghost-bar-icon">
                <GhostLinearIcon size={17} />
              </span>
              <span className="ghost-bar-text">{t.inGame.death.ghostBarMp}</span>
            </div>
          )}

          {showMpPortalWaitBar && (
            <div className="ghost-status-bar is-stacked is-portal-wait" role="status">
              <span className="ghost-bar-text">
                {state.hero.atExitPortal
                  ? t.inGame.decisions.portalWaitSelf(portalReadyCount, livingPartyCount)
                  : t.inGame.decisions.portalWaitOthers(
                      portalReadyCount,
                      livingPartyCount,
                      portalOccupants.map((p) => p.name).join(', '),
                    )}
              </span>
            </div>
          )}

          <InventoryBar
            hero={state.hero}
            disabled={actionsDisabled}
            isReadOnly={isGhostReadOnly}
            isTouchMode={isTouchMode}
            isLogOpen={isLogDrawerOpen}
            onUseSlot={coop.handleUseInventorySlot}
            onPoisonSlot={coop.handlePoisonInventorySlot}
            onDropSlot={coop.handleDropInventorySlot}
          />
          {!isTouchMode && !isGhostReadOnly && (
            <div className="inv-micro-hint">
              <span>{t.inGame.inventory.quickUseHint(state.hero.inventorySlots)}</span>
            </div>
          )}
        </div>

        {/* Left Virtual D-Pad shown ONLY in Touch Mode */}
        {isTouchMode && (
          <MobileTouchControls
            dpadDisabled={dpadDisabled}
            onDirDown={coop.handleVirtualDirDown}
            onDirUp={coop.handleVirtualDirUp}
            onDirCancel={coop.handleVirtualDirCancel}
          />
        )}

        {/* Unified Radial "Patita de Gato" Cluster for BOTH PC and Mobile */}
        <ActionDock
          hero={state.hero}
          armedAction={coop.armedAction}
          disabled={actionsDisabled}
          lockpickPulse={coop.lockpickPulse}
          isTouchMode={isTouchMode}
          isLevelUpModalOpen={coop.isLevelUpModalOpen}
          isLogOpen={isLogDrawerOpen}
          manaSurcharge={getHeroManaCostSurcharge(state.grid, state.rooms, state.hero.position)}
          onToggleRuneSeal={coop.handleToggleRuneSeal}
          onToggleDisarmMode={coop.handleToggleDisarmMode}
          onTriggerAbility={coop.handleTriggerAbility}
          onCancelArmedAction={coop.handleCancelArmedAction}
        />
      </div>

      <AnimatePresence>
        {coop.phoenixPickerSlot !== null && coop.fallenAllies.length > 0 && (
          <PhoenixTargetModal
            fallenAllies={coop.fallenAllies}
            onReviveAlly={coop.confirmPhoenixRevive}
            onCancel={coop.cancelPhoenixRevive}
          />
        )}
      </AnimatePresence>
    </main>
  );
}

export function App() {
  const { t } = useI18n();
  const uiPrefs = useUiPreferences();
  useHudScale(uiPrefs.hudSize);
  const mobileDisplay = useMobileDisplay();
  const [manualTouchOverride, setManualTouchOverride] = useState<boolean | null>(null);
  const [initialTouch] = useState<boolean>(() => detectRealMobileDevice());
  const [isFirstExpPromptOpen, setIsFirstExpPromptOpen] = useState<boolean>(false);
  const [isHowToPlayChooserOpen, setIsHowToPlayChooserOpen] = useState<boolean>(false);

  const isTouchMode = manualTouchOverride ?? (mobileDisplay.isRealMobile || initialTouch);

  useEffect(() => {
    // When DevTools switches between Desktop and Mobile emulation, clear manual override only if untouched
    if (manualTouchOverride === null) return;
  }, [manualTouchOverride]);

  const toggleTouchMode = useCallback(() => {
    setManualTouchOverride((prev) => {
      const current = prev ?? (mobileDisplay.isRealMobile || initialTouch);
      return !current;
    });
  }, [initialTouch, mobileDisplay.isRealMobile]);

  const {
    state,
    visualHeroPosition,
    screen,
    isTutorialOpen,
    isLogDrawerOpen,
    isLevelUpModalOpen,
    isDeathMinimized,
    isCombatAnimating,
    lastHeroName,
    lastJob,
    lastExpeditionLength,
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
    clashShakePulse,
    shieldBreakPulse,
    powerCastPulse,
    phoenixPulse,
    combatSequence,
    stunExpelFx,
    disarmFx,
    areaPulse,
    lockpickPulse,
    manaPulse,
    sealedBlockedTileId,
    feedbacks,
    floorBanner,
    dismissFloorBanner,
    edgeHint,
    isExitConfirmOpen,
    isPortalSealedModalOpen,
    magicWellPrompt,
    isTutorialFloor,
    tutorialStep,
    isTutorialCompleteOpen,
    openSetupFromMenu,
    startTutorialFloor,
    skipTutorialFloor,
    handleInspectMonster,
    returnToMenu,
    openTutorial,
    closeTutorial,
    toggleLogDrawer,
    closeLogDrawer,
    openLevelUpModal,
    closeLevelUpModal,
    minimizeDeathOverlay,
    restoreDeathOverlay,
    startExpedition,
    handleContinueEndless,
    openNewRunModal,
    handleTileLeftClick,
    handleTileRightClick,
    handleDirectDisarmTile,
    handleRemoveSealTile,
    handleToggleRuneSeal,
    handleToggleDisarmMode,
    handleCancelArmedAction,
    handleTriggerAbility,
    handleVirtualDirDown,
    handleVirtualDirUp,
    handleVirtualDirCancel,
    handleUseInventorySlot,
    handlePoisonInventorySlot,
    handleDropInventorySlot,
    handleChooseLevelUp,
    handleChooseStartingSupply,
    handleChooseCampfire,
    handleBuyShopOffer,
    handleSellShopSlot,
    handleFinishShop,
    kingsGemSlot,
    confirmKingsGemStat,
    cancelKingsGemModal,
    handleConfirmExit,
    handleCancelExit,
    handleClosePortalSealed,
    handleDrinkMagicWell,
    handleLeaveMagicWell,
    devSandbox,
  } = useDungeonGame(isTouchMode);

  // Strictly DEV-only sandbox module (dynamic import completely tree-shaken in production builds)
  const [devMod, setDevMod] = useState<typeof import('./dev/DevSandbox') | null>(null);
  const [isDevSpritesOpen, setIsDevSpritesOpen] = useState(false);

  useEffect(() => {
    if (!import.meta.env.DEV) return;
    let cancelled = false;
    void import('./dev/DevSandbox').then((mod) => {
      if (cancelled) return;
      setDevMod(mod);
      const params = new URLSearchParams(window.location.search);
      const param = params.get('test');
      if (param === 'sprites') {
        setIsDevSpritesOpen(true);
      } else if (param === 'biome' && devSandbox) {
        const rawBiome = params.get('biome')?.toUpperCase() ?? 'CATACOMBS';
        const validBiomes = [
          'CATACOMBS',
          'ENCHANTED_FOREST',
          'SPORE_SWAMP',
          'FROZEN_PEAK',
          'VOLCANIC_ABYSS',
        ] as const;
        const biome = (validBiomes as readonly string[]).includes(rawBiome)
          ? (rawBiome as (typeof validBiomes)[number])
          : 'CATACOMBS';
        const rawTier = Number(params.get('tier') ?? 4);
        const tier = Math.max(1, Math.min(6, Number.isFinite(rawTier) ? Math.round(rawTier) : 4)) as
          | 1
          | 2
          | 3
          | 4
          | 5
          | 6;
        devSandbox.loadBiomePreset(biome, tier);
      } else if (
        (param === 'shop' ||
          param === 'shop-ghost' ||
          param === 'levelup' ||
          param === 'affixes' ||
          param === 'miniboss' ||
          param === 'boss') &&
        devSandbox
      ) {
        const bossParam = params.get('boss') ?? undefined;
        const miniBossParam = params.get('miniboss') ?? undefined;
        devSandbox.applyPreset(
          param,
          param === 'boss' ? bossParam : param === 'miniboss' ? miniBossParam : undefined,
        );
      }
    });
    return () => {
      cancelled = true;
    };
  }, [devSandbox]);

  const mp = useMultiplayerLobby(!isTutorialOpen);
  const isMultiplayerOpen = mp.view !== 'closed';
  const isCoopInGame = mp.view === 'in_game' && mp.gameState !== null;

  // Fullscreen is strictly opt-in via the explicit top-right toggle button (never auto-triggered on menu navigation)
  const handleMenuSinglePlayer = useCallback(() => {
    mp.closeMultiplayer();
    if (!isTutorialFloorDismissed()) {
      setIsFirstExpPromptOpen(true);
      return;
    }
    openSetupFromMenu();
  }, [mp.closeMultiplayer, openSetupFromMenu]);

  const handleMenuOpenTutorial = useCallback(() => {
    setIsHowToPlayChooserOpen(true);
  }, []);

  const handleMenuMultiplayer = useCallback(() => {
    mp.openMultiplayerMenu();
  }, [mp]);

  const actionsDisabled =
    isMultiplayerOpen ||
    screen !== 'playing' ||
    isTutorialOpen ||
    isCombatAnimating ||
    isExitConfirmOpen ||
    isPortalSealedModalOpen ||
    magicWellPrompt !== null ||
    state.status !== 'playing';

  const spDpadDisabled =
    isMultiplayerOpen ||
    screen !== 'playing' ||
    isTutorialOpen ||
    isCombatAnimating ||
    isLevelUpModalOpen ||
    isExitConfirmOpen ||
    isPortalSealedModalOpen ||
    magicWellPrompt !== null ||
    (state.status !== 'playing' && !(state.status === 'lost' && isDeathMinimized));

  const isSpGhostReadOnly = state.status === 'lost' && isDeathMinimized;
  const showSpGhostBar = !armedAction && state.status === 'lost' && isDeathMinimized;

  return (
    <div className={`app-shell is-fullscreen-shell ${isTouchMode ? 'is-touch-shell' : ''}`}>
      <BackgroundScene />

      {/* Cooperative Multiplayer Real-Time Dungeon Stage */}
      {isCoopInGame && (
        <CoopDungeonSession
          mp={mp}
          uiPrefs={uiPrefs}
          isTutorialOpen={isTutorialOpen}
          isLogDrawerOpen={isLogDrawerOpen}
          isTouchMode={isTouchMode}
          isRealMobile={mobileDisplay.isRealMobile}
          isFullscreen={mobileDisplay.isFullscreen}
          onToggleTouchMode={toggleTouchMode}
          onToggleFullscreen={mobileDisplay.toggleFullscreen}
          onToggleLog={toggleLogDrawer}
          onCloseLog={closeLogDrawer}
          onOpenTutorial={openTutorial}
        />
      )}

      {/* Single Player Full-Viewport Interactive Dungeon Stage */}
      {!isMultiplayerOpen && screen !== 'menu' && (
        <main className={`fullscreen-dungeon-root ${isTouchMode ? 'is-touch-mode' : ''}`}>
          <DungeonBoard2D
            state={state}
            visualHeroPosition={visualHeroPosition}
            armedAction={armedAction}
            hero3x3TileIds={hero3x3TileIds}
            disarmableTileIds={disarmableTileIds}
            crushingTargetIds={crushingTargetIds}
            stunTargetIds={stunTargetIds}
            teleportTargetIds={teleportTargetIds}
            dispelTargetIds={dispelTargetIds}
            venomTargetIds={venomTargetIds}
            runeTargetIds={runeTargetIds}
            clericHealTargetIds={clericHealTargetIds}
            walkPulse={walkPulse}
            walkDustFx={walkDustFx}
            damagePulse={damagePulse}
            clashShakePulse={clashShakePulse}
            shieldBreakPulse={shieldBreakPulse}
            powerCastPulse={powerCastPulse}
            phoenixPulse={phoenixPulse}
            combatSequence={combatSequence}
            stunExpelFx={stunExpelFx}
            disarmFx={disarmFx}
            areaPulse={areaPulse}
            sealedBlockedTileId={sealedBlockedTileId}
            feedbacks={feedbacks}
            isLevelUpModalOpen={isLevelUpModalOpen}
            isDeathMinimized={isDeathMinimized}
            isLogOpen={isLogDrawerOpen}
            isExitConfirmOpen={isExitConfirmOpen}
            isPortalSealedModalOpen={isPortalSealedModalOpen}
            magicWellPrompt={magicWellPrompt}
            suppressModals={screen !== 'playing'}
            isTouchMode={isTouchMode}
            lowPerfMode={mobileDisplay.isRealMobile || isTouchMode}
            mapZoom={uiPrefs.mapZoom}
            onChangeMapZoom={uiPrefs.setMapZoom}
            tutorialHighlightCoords={isTutorialFloor ? tutorialStep?.highlightCoords : undefined}
            onInspectMonster={handleInspectMonster}
            onTileLeftClick={handleTileLeftClick}
            onTileRightClick={handleTileRightClick}
            onDirectDisarmTile={handleDirectDisarmTile}
            onRemoveSealTile={handleRemoveSealTile}
            onChooseLevelUp={handleChooseLevelUp}
            onCloseLevelUp={closeLevelUpModal}
            onChooseStartingSupply={handleChooseStartingSupply}
            onChooseCampfire={handleChooseCampfire}
            onBuyShopOffer={handleBuyShopOffer}
            onSellShopSlot={handleSellShopSlot}
            onFinishShop={handleFinishShop}
            onContinueEndless={handleContinueEndless}
            onConfirmExit={handleConfirmExit}
            onCancelExit={handleCancelExit}
            onClosePortalSealed={handleClosePortalSealed}
            onDrinkMagicWell={handleDrinkMagicWell}
            onLeaveMagicWell={handleLeaveMagicWell}
            onMinimizeDeath={minimizeDeathOverlay}
            onRestoreDeath={restoreDeathOverlay}
            onRestartRun={openNewRunModal}
          />

          {/* Floating Clean Semi-Transparent HUD Overlays */}
          {screen === 'playing' && (
            <div className="hud-overlay-layer">
              {/* Clean Top Bar: Left Hero+Floor/Biome/Seals, Top-Center Free, Right Controls */}
              <div className="hud-top-bar">
                <div className="hud-top-left-slot">
                  <div className="top-left-hud-stack">
                    <HeroHudOverlay
                      hero={state.hero}
                      manaPulse={manaPulse}
                      isFloorRewardPending={
                        state.status === 'floor_cleared' || state.status === 'starting_supply'
                      }
                      isCompact={uiPrefs.heroCardCompact}
                      floorFooter={
                        <Hud
                          floor={state.floor}
                          expeditionLength={state.expeditionLength}
                          infiniteMode={state.infiniteMode}
                          floorMechanics={state.floorMechanics}
                          activeRoomEffects={(() => {
                            const ht = state.grid[state.hero.position.row]?.[state.hero.position.col];
                            const room = ht?.roomId ? getRoomById(state.rooms, ht.roomId) : undefined;
                            return room && room.effectActive ? getRoomEffects(room) : [];
                          })()}
                        />
                      }
                      onToggleCompact={uiPrefs.toggleHeroCardCompact}
                      onOpenLevelUp={openLevelUpModal}
                      onCancelShadowCloak={() => handleTriggerAbility('rogue_shadow_cloak')}
                    />
                    <TelemetryPill
                      mapZoom={uiPrefs.mapZoom}
                      onResetMapZoom={uiPrefs.resetMapZoom}
                    />
                  </div>
                </div>

                <div className="hud-top-right-slot">
                  <TopRightControls
                    logCount={state.logs.length}
                    gold={state.hero.gold}
                    isLogOpen={isLogDrawerOpen}
                    isTouchMode={isTouchMode}
                    isFullscreen={mobileDisplay.isFullscreen}
                    hudSize={uiPrefs.hudSize}
                    heroCardCompact={uiPrefs.heroCardCompact}
                    mapZoom={uiPrefs.mapZoom}
                    onChangeHudSize={uiPrefs.setHudSize}
                    onChangeHeroCardCompact={uiPrefs.setHeroCardCompact}
                    onZoomIn={uiPrefs.zoomIn}
                    onZoomOut={uiPrefs.zoomOut}
                    onResetMapZoom={uiPrefs.resetMapZoom}
                    onToggleTouchMode={toggleTouchMode}
                    onToggleFullscreen={mobileDisplay.toggleFullscreen}
                    onToggleLog={toggleLogDrawer}
                    onCloseLog={closeLogDrawer}
                    onOpenTutorial={openTutorial}
                    onRestart={openNewRunModal}
                  />
                </div>
              </div>

              <FloorEventBanner
                banner={floorBanner}
                edgeHint={edgeHint}
                visualHeroPosition={visualHeroPosition}
                onDismiss={dismissFloorBanner}
                offsetForTutorial={isTutorialFloor && Boolean(tutorialStep) && !isTutorialCompleteOpen}
              />

              {isTutorialFloor && tutorialStep && !isTutorialCompleteOpen && (
                <TutorialFloorBanner
                  step={tutorialStep}
                  isTouchMode={isTouchMode}
                  onSkip={() => skipTutorialFloor('setup')}
                />
              )}

              <KingsGemModal
                isOpen={kingsGemSlot !== null}
                hero={state.hero}
                onChooseStat={confirmKingsGemStat}
                onClose={cancelKingsGemModal}
              />

              <RunLogPanel
                isOpen={isLogDrawerOpen}
                logs={state.logs}
                onClose={closeLogDrawer}
              />

              <div className={`bottom-center-overlay ${isTouchMode ? 'is-touch-bottom' : ''}`}>
                {showSpGhostBar && (
                  <div className="ghost-status-bar is-stacked" role="status">
                    <span className="ghost-bar-icon">
                      <GhostLinearIcon size={17} />
                    </span>
                    <span className="ghost-bar-text">{t.inGame.death.ghostBarSp}</span>
                    <div className="ghost-bar-actions">
                      <button
                        type="button"
                        className="ghost-bar-btn"
                        onClick={restoreDeathOverlay}
                      >
                        {t.inGame.death.viewSummary}
                      </button>
                      <button
                        type="button"
                        className="ghost-bar-btn is-primary"
                        onClick={openNewRunModal}
                      >
                        {t.inGame.death.newExpedition}
                      </button>
                    </div>
                  </div>
                )}

                <InventoryBar
                  hero={state.hero}
                  disabled={actionsDisabled}
                  isReadOnly={isSpGhostReadOnly}
                  isTouchMode={isTouchMode}
                  isLogOpen={isLogDrawerOpen}
                  onUseSlot={handleUseInventorySlot}
                  onPoisonSlot={handlePoisonInventorySlot}
                  onDropSlot={handleDropInventorySlot}
                />
                {!isTouchMode && !isSpGhostReadOnly && (
                  <div className="inv-micro-hint">
                    <span>{t.inGame.inventory.quickUseHint(state.hero.inventorySlots)}</span>
                  </div>
                )}
              </div>

              {/* Left Virtual D-Pad shown ONLY in Touch Mode */}
              {isTouchMode && (
                <MobileTouchControls
                  dpadDisabled={spDpadDisabled}
                  onDirDown={handleVirtualDirDown}
                  onDirUp={handleVirtualDirUp}
                  onDirCancel={handleVirtualDirCancel}
                />
              )}

              {/* Unified Radial "Patita de Gato" Cluster for BOTH PC and Mobile */}
              <ActionDock
                hero={state.hero}
                armedAction={armedAction}
                disabled={actionsDisabled}
                lockpickPulse={lockpickPulse}
                isTouchMode={isTouchMode}
                isLevelUpModalOpen={isLevelUpModalOpen}
                isLogOpen={isLogDrawerOpen}
                manaSurcharge={getHeroManaCostSurcharge(state.grid, state.rooms, state.hero.position)}
                tutorialHighlightAction={
                  isTutorialFloor && !isTutorialCompleteOpen
                    ? (tutorialStep?.highlightAction ?? null)
                    : null
                }
                onToggleRuneSeal={handleToggleRuneSeal}
                onToggleDisarmMode={handleToggleDisarmMode}
                onTriggerAbility={handleTriggerAbility}
                onCancelArmedAction={handleCancelArmedAction}
              />
            </div>
          )}
        </main>
      )}

      {/* Main Menu Screen (3 options: Single Player, Multiplayer LAN, Tutorial + Reconnect CTA if active seat) */}
      <AnimatePresence>
        {!isMultiplayerOpen && screen === 'menu' && (
          <MainMenu
            onSinglePlayer={handleMenuSinglePlayer}
            onMultiplayer={handleMenuMultiplayer}
            onOpenTutorial={handleMenuOpenTutorial}
            reconnectableRoom={mp.reconnectableRoom}
            onReconnectRoom={mp.reconnectToRoom}
          />
        )}
      </AnimatePresence>

      {/* Single Player Hero Name & 4-Job Selection Modal */}
      <AnimatePresence>
        {!isMultiplayerOpen && screen === 'setup' && (
          <HeroCreationModal
            initialName={lastHeroName}
            initialJob={lastJob}
            initialExpeditionLength={lastExpeditionLength}
            isTouchMode={isTouchMode}
            onStart={startExpedition}
            onBack={returnToMenu}
          />
        )}
      </AnimatePresence>

      {/* Multiplayer LAN Menu / Create / Join / Lobby / Starting Items */}
      <AnimatePresence>
        {isMultiplayerOpen && <MultiplayerScreens mp={mp} />}
      </AnimatePresence>

      {/* First-Time Single Player Prompt -> Floor 0 Interactive vs Floor 1 */}
      <AnimatePresence>
        {isFirstExpPromptOpen && (
          <FirstExpeditionModal
            onPlayFloor0={(dontShow) => {
              if (dontShow) setTutorialFloorDismissed(true);
              setIsFirstExpPromptOpen(false);
              startTutorialFloor();
            }}
            onSkipToFloor1={(dontShow) => {
              if (dontShow) setTutorialFloorDismissed(true);
              setIsFirstExpPromptOpen(false);
              openSetupFromMenu();
            }}
            onClose={() => setIsFirstExpPromptOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Main Menu How to Play Chooser -> Interactive Floor 0 vs 7-Slide Visual Guide */}
      <AnimatePresence>
        {isHowToPlayChooserOpen && (
          <HowToPlayChooserModal
            onSelectInteractive={() => {
              setIsHowToPlayChooserOpen(false);
              startTutorialFloor();
            }}
            onSelectSlides={() => {
              setIsHowToPlayChooserOpen(false);
              openTutorial();
            }}
            onClose={() => setIsHowToPlayChooserOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Floor 0 Completion Modal */}
      <AnimatePresence>
        {isTutorialFloor && isTutorialCompleteOpen && (
          <TutorialCompleteModal
            onStartFloor1={() => skipTutorialFloor('setup')}
            onBackToMenu={() => skipTutorialFloor('menu')}
          />
        )}
      </AnimatePresence>

      {/* Visual Illustrated Tutorial Modal */}
      <AnimatePresence>
        {isTutorialOpen && <TutorialModal onClose={closeTutorial} isTouchMode={isTouchMode} />}
      </AnimatePresence>

      {/* Mobile-Only Portrait Orientation Blocker (NEVER rendered on PC) */}
      <AnimatePresence>
        {mobileDisplay.shouldBlockPortrait && <PortraitRotateOverlay />}
      </AnimatePresence>

      {/* Strictly DEV-only floating toolbar & Sprite Gallery (eliminated in prod) */}
      {import.meta.env.DEV && devMod && devSandbox && !isMultiplayerOpen && (
        <>
          <devMod.DevToolbar
            actions={devSandbox}
            onOpenSprites={() => setIsDevSpritesOpen(true)}
          />
          {isDevSpritesOpen && (
            <devMod.DevSpriteGallery onClose={() => setIsDevSpritesOpen(false)} />
          )}
        </>
      )}
    </div>
  );
}

export default App;
