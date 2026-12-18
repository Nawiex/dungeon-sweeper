import { AnimatePresence } from 'framer-motion';
import { useCallback, useEffect, useState } from 'react';
import { ActionDock } from './components/ActionDock';
import { BackgroundScene } from './components/BackgroundScene';
import { DungeonBoard2D } from './components/DungeonBoard2D';
import { EphemeralToastFeed } from './components/EphemeralToastFeed';
import { FloorEventBanner } from './components/FloorEventBanner';
import { HeroCreationModal } from './components/HeroCreationModal';
import { HeroHudOverlay } from './components/HeroHudOverlay';
import { Hud } from './components/Hud';
import { InventoryBar } from './components/InventoryBar';
import { MainMenu } from './components/MainMenu';
import { MobileTouchControls } from './components/MobileTouchControls';
import { MultiplayerScreens } from './components/MultiplayerScreens';
import { PartyPanelOverlay } from './components/PartyPanelOverlay';
import { PhoenixTargetModal } from './components/PhoenixTargetModal';
import { PortraitRotateOverlay } from './components/PortraitRotateOverlay';
import { RunLogPanel, TopRightControls } from './components/RunLogPanel';
import { TutorialModal } from './components/TutorialModal';
import { useCoopGameBridge } from './hooks/useCoopGameBridge';
import { useDungeonGame } from './hooks/useDungeonGame';
import { useHudScale } from './hooks/useHudScale';
import { detectRealMobileDevice, useMobileDisplay } from './hooks/useMobileDisplay';
import { useMultiplayerLobby } from './hooks/useMultiplayerLobby';
import type { UseMultiplayerLobbyResult } from './hooks/useMultiplayerLobby';

interface CoopDungeonSessionProps {
  mp: UseMultiplayerLobbyResult;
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
        clairvoyanceTargetIds={coop.clairvoyanceTargetIds}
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
        teleportPulse={coop.teleportPulse}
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
        onTileLeftClick={coop.handleTileLeftClick}
        onTileRightClick={coop.handleTileRightClick}
        onChooseLevelUp={coop.handleChooseLevelUp}
        onCloseLevelUp={coop.closeLevelUpModal}
        onChooseStartingSupply={() => undefined}
        onChooseCampfire={coop.handleChooseCampfire}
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
        {/* Non-colliding flexible Top Bar: Left Hero+Party, Center Floor+Legend, Right Controls */}
        <div className="hud-top-bar">
          <div className="hud-top-left-slot">
            <div className="top-left-hud-stack">
              <HeroHudOverlay
                hero={state.hero}
                manaPulse={coop.manaPulse}
                isFloorRewardPending={
                  state.status === 'floor_cleared' || state.status === 'starting_supply'
                }
                onOpenLevelUp={coop.openLevelUpModal}
              />
              <PartyPanelOverlay
                party={state.party}
                localHeroId={state.hero.id}
                roomPlayers={mp.currentRoom?.players}
              />
            </div>
          </div>

          <div className="hud-top-center-slot">
            <Hud
              floor={state.floor}
              floorMechanics={state.floorMechanics}
              isMultiplayer
              pingMs={mp.pingMs}
            />
          </div>

          <div className="hud-top-right-slot">
            <TopRightControls
              logCount={state.logs.length}
              isLogOpen={isLogDrawerOpen}
              isMultiplayer
              isTouchMode={isTouchMode}
              isRealMobile={isRealMobile}
              isFullscreen={isFullscreen}
              onToggleTouchMode={onToggleTouchMode}
              onToggleFullscreen={onToggleFullscreen}
              onToggleLog={onToggleLog}
              onOpenTutorial={onOpenTutorial}
              onRestart={mp.abandonMatch}
            />
          </div>
        </div>

        <FloorEventBanner
          banner={coop.floorBanner}
          edgeHint={coop.edgeHint}
          visualHeroPosition={coop.visualHeroPosition}
        />

        <EphemeralToastFeed toasts={coop.toasts} />

        <RunLogPanel isOpen={isLogDrawerOpen} logs={state.logs} onClose={onCloseLog} />

        <div className={`bottom-center-overlay ${isTouchMode ? 'is-touch-bottom' : ''}`}>
          <InventoryBar
            hero={state.hero}
            disabled={actionsDisabled}
            isTouchMode={isTouchMode}
            isLogOpen={isLogDrawerOpen}
            onUseSlot={coop.handleUseInventorySlot}
            onDropSlot={coop.handleDropInventorySlot}
          />
          {!isTouchMode && (
            <div className="controls-mini-strip">
              <span><kbd>WASD</kbd> Mover</span>
              <span><kbd>Izq</kbd> Ganzúa</span>
              <span><kbd>Der</kbd> Runa</span>
              <span><kbd>Q</kbd>/<kbd>E</kbd> Poderes</span>
              <span><kbd>Der Ítem</kbd> Soltar</span>
              <span><kbd>1–{state.hero.inventorySlots}</kbd> Usar</span>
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
  useHudScale();
  const mobileDisplay = useMobileDisplay();
  const [manualTouchOverride, setManualTouchOverride] = useState<boolean | null>(null);
  const [initialTouch] = useState<boolean>(() => detectRealMobileDevice());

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
    clashShakePulse,
    shieldBreakPulse,
    powerCastPulse,
    phoenixPulse,
    combatSequence,
    stunExpelFx,
    disarmFx,
    areaPulse,
    teleportPulse,
    lockpickPulse,
    manaPulse,
    sealedBlockedTileId,
    feedbacks,
    toasts,
    floorBanner,
    edgeHint,
    isExitConfirmOpen,
    isPortalSealedModalOpen,
    magicWellPrompt,
    openSetupFromMenu,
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
    openNewRunModal,
    handleTileLeftClick,
    handleTileRightClick,
    handleToggleRuneSeal,
    handleToggleDisarmMode,
    handleCancelArmedAction,
    handleTriggerAbility,
    handleVirtualDirDown,
    handleVirtualDirUp,
    handleVirtualDirCancel,
    handleUseInventorySlot,
    handleDropInventorySlot,
    handleChooseLevelUp,
    handleChooseStartingSupply,
    handleChooseCampfire,
    handleConfirmExit,
    handleCancelExit,
    handleClosePortalSealed,
    handleDrinkMagicWell,
    handleLeaveMagicWell,
  } = useDungeonGame(isTouchMode);

  const mp = useMultiplayerLobby();
  const isMultiplayerOpen = mp.view !== 'closed';
  const isCoopInGame = mp.view === 'in_game' && mp.gameState !== null;

  // On real mobile devices ONLY, request fullscreen + landscape when entering SP or MP
  const handleMenuSinglePlayer = useCallback(() => {
    mobileDisplay.requestMobileFullscreenAndLandscape();
    openSetupFromMenu();
  }, [mobileDisplay, openSetupFromMenu]);

  const handleMenuMultiplayer = useCallback(() => {
    mobileDisplay.requestMobileFullscreenAndLandscape();
    mp.openMultiplayerMenu();
  }, [mobileDisplay, mp]);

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

  return (
    <div className={`app-shell is-fullscreen-shell ${isTouchMode ? 'is-touch-shell' : ''}`}>
      <BackgroundScene />

      {/* Cooperative Multiplayer Real-Time Dungeon Stage */}
      {isCoopInGame && (
        <CoopDungeonSession
          mp={mp}
          isTutorialOpen={isTutorialOpen}
          isLogDrawerOpen={isLogDrawerOpen}
          isTouchMode={isTouchMode}
          isRealMobile={mobileDisplay.isRealMobile}
          isFullscreen={mobileDisplay.isFullscreen}
          onToggleTouchMode={toggleTouchMode}
          onToggleFullscreen={mobileDisplay.toggleMobileFullscreen}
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
            clairvoyanceTargetIds={clairvoyanceTargetIds}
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
            teleportPulse={teleportPulse}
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
            onTileLeftClick={handleTileLeftClick}
            onTileRightClick={handleTileRightClick}
            onChooseLevelUp={handleChooseLevelUp}
            onCloseLevelUp={closeLevelUpModal}
            onChooseStartingSupply={handleChooseStartingSupply}
            onChooseCampfire={handleChooseCampfire}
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
              {/* Non-colliding flexible Top Bar */}
              <div className="hud-top-bar">
                <div className="hud-top-left-slot">
                  <HeroHudOverlay
                    hero={state.hero}
                    manaPulse={manaPulse}
                    isFloorRewardPending={
                      state.status === 'floor_cleared' || state.status === 'starting_supply'
                    }
                    onOpenLevelUp={openLevelUpModal}
                  />
                </div>

                <div className="hud-top-center-slot">
                  <Hud floor={state.floor} floorMechanics={state.floorMechanics} />
                </div>

                <div className="hud-top-right-slot">
                  <TopRightControls
                    logCount={state.logs.length}
                    isLogOpen={isLogDrawerOpen}
                    isTouchMode={isTouchMode}
                    isRealMobile={mobileDisplay.isRealMobile}
                    isFullscreen={mobileDisplay.isFullscreen}
                    onToggleTouchMode={toggleTouchMode}
                    onToggleFullscreen={mobileDisplay.toggleMobileFullscreen}
                    onToggleLog={toggleLogDrawer}
                    onOpenTutorial={openTutorial}
                    onRestart={openNewRunModal}
                  />
                </div>
              </div>

              <FloorEventBanner
                banner={floorBanner}
                edgeHint={edgeHint}
                visualHeroPosition={visualHeroPosition}
              />

              <EphemeralToastFeed toasts={toasts} />

              <RunLogPanel
                isOpen={isLogDrawerOpen}
                logs={state.logs}
                onClose={closeLogDrawer}
              />

              <div className={`bottom-center-overlay ${isTouchMode ? 'is-touch-bottom' : ''}`}>
                <InventoryBar
                  hero={state.hero}
                  disabled={actionsDisabled}
                  isTouchMode={isTouchMode}
                  isLogOpen={isLogDrawerOpen}
                  onUseSlot={handleUseInventorySlot}
                  onDropSlot={handleDropInventorySlot}
                />
                {!isTouchMode && (
                  <div className="controls-mini-strip">
                    <span><kbd>WASD</kbd> Mover</span>
                    <span><kbd>Izq</kbd> Ganzúa</span>
                    <span><kbd>Der</kbd> Runa</span>
                    <span><kbd>Q</kbd>/<kbd>E</kbd> Poderes</span>
                    <span><kbd>Der Ítem</kbd> Soltar</span>
                    <span><kbd>1–{state.hero.inventorySlots}</kbd> Usar</span>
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
            onOpenTutorial={openTutorial}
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

      {/* Visual Illustrated Tutorial Modal */}
      <AnimatePresence>
        {isTutorialOpen && <TutorialModal onClose={closeTutorial} />}
      </AnimatePresence>

      {/* Mobile-Only Portrait Orientation Blocker (NEVER rendered on PC) */}
      <AnimatePresence>
        {mobileDisplay.shouldBlockPortrait && <PortraitRotateOverlay />}
      </AnimatePresence>
    </div>
  );
}

export default App;
