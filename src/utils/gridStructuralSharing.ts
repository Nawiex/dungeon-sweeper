import type {
  GameState,
  MagicWellState,
  MultiTileBossState,
  PowerupPayload,
  RoomRect,
  SpecialFeatureState,
  Tile,
  TileMonsterInstance,
} from '../engine';

function arePowerupsEqual(a?: PowerupPayload, b?: PowerupPayload): boolean {
  if (a === b) return true;
  if (!a || !b || a.kind !== b.kind) return false;
  if (a.kind === 'lockpicks' && b.kind === 'lockpicks') return a.amount === b.amount;
  if (a.kind === 'gold' && b.kind === 'gold') return a.amount === b.amount;
  if (a.kind === 'passive' && b.kind === 'passive') return a.itemId === b.itemId;
  if (a.kind === 'consumable' && b.kind === 'consumable') return a.itemId === b.itemId;
  return false;
}

function areMagicWellsEqual(a?: MagicWellState, b?: MagicWellState): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return a.hp === b.hp && a.mana === b.mana && a.used === b.used;
}

function areSpecialFeaturesEqual(a?: SpecialFeatureState, b?: SpecialFeatureState): boolean {
  if (a === b) return true;
  if (!a || !b || a.kind !== b.kind) return false;
  if (a.kind === 'ritual_altar' && b.kind === 'ritual_altar') {
    return a.activated === b.activated && a.altarKind === b.altarKind;
  }
  return a.activated === b.activated;
}

function areStringArraysEqual(a: readonly string[], b: readonly string[]): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

export function areMonstersEqualForRender(
  ma?: TileMonsterInstance,
  mb?: TileMonsterInstance,
): boolean {
  if (ma === mb) return true;
  if (!ma || !mb) return false;
  return (
    ma.definitionId === mb.definitionId &&
    ma.revealLevel === mb.revealLevel &&
    ma.power === mb.power &&
    ma.stealth === mb.stealth &&
    ma.damage === mb.damage &&
    ma.defeated === mb.defeated &&
    ma.visualId === mb.visualId &&
    ma.isGuardian === mb.isGuardian &&
    ma.holdsSeal === mb.holdsSeal &&
    ma.isBoss === mb.isBoss &&
    ma.hasSpecialTraits === mb.hasSpecialTraits &&
    ma.bossBasePower === mb.bossBasePower &&
    ma.bossAltarPowerBonus === mb.bossAltarPowerBonus &&
    ma.bossAltarPowerCount === mb.bossAltarPowerCount &&
    ma.bossAltarStealthBonus === mb.bossAltarStealthBonus &&
    areStringArraysEqual(ma.abilities, mb.abilities)
  );
}

/**
 * Compares all render-relevant fields of two tiles.
 * Used by frontend structural sharing so moving over revealed floor tiles
 * preserves exact object/row/grid references and triggers ZERO tile re-renders.
 */
export function areTilesEqualForRender(a: Tile, b: Tile): boolean {
  if (a === b) return true;
  if (
    a.id !== b.id ||
    a.row !== b.row ||
    a.col !== b.col ||
    a.roomId !== b.roomId ||
    a.visibility !== b.visibility ||
    a.category !== b.category ||
    a.dangerSubtype !== b.dangerSubtype ||
    a.trapVariant !== b.trapVariant ||
    a.iceDurability !== b.iceDurability ||
    a.brokenIce !== b.brokenIce ||
    a.isMirrorTile !== b.isMirrorTile ||
    a.mirrorDir !== b.mirrorDir ||
    a.sealed !== b.sealed ||
    a.disarmed !== b.disarmed ||
    a.destroyed !== b.destroyed ||
    a.collected !== b.collected ||
    a.radarScanned !== b.radarScanned ||
    a.droppedItem !== b.droppedItem ||
    a.portalHidden !== b.portalHidden ||
    a.justUnlocked !== b.justUnlocked ||
    a.signals.color !== b.signals.color ||
    a.signals.total !== b.signals.total ||
    !arePowerupsEqual(a.powerup, b.powerup) ||
    !areMagicWellsEqual(a.magicWell, b.magicWell) ||
    !areSpecialFeaturesEqual(a.specialFeature, b.specialFeature) ||
    !areMonstersEqualForRender(a.monster, b.monster)
  ) {
    return false;
  }

  const ra = a.multiTileRef;
  const rb = b.multiTileRef;
  if (ra !== rb) {
    if (
      !ra ||
      !rb ||
      ra.bossId !== rb.bossId ||
      ra.kind !== rb.kind ||
      ra.size !== rb.size ||
      ra.role !== rb.role ||
      ra.flankId !== rb.flankId
    ) {
      return false;
    }
  }

  return true;
}

export function reconcileGridSharing(
  prevGrid: Tile[][],
  nextGrid: Tile[][],
): Tile[][] {
  if (prevGrid === nextGrid) return prevGrid;
  if (prevGrid.length !== nextGrid.length) return nextGrid;

  let anyRowChanged = false;
  const mergedRows = new Array<Tile[]>(nextGrid.length);

  for (let r = 0; r < nextGrid.length; r += 1) {
    const prevRow = prevGrid[r];
    const nextRow = nextGrid[r];
    if (prevRow === nextRow) {
      mergedRows[r] = prevRow;
      continue;
    }
    if (!prevRow || prevRow.length !== nextRow.length) {
      mergedRows[r] = nextRow;
      anyRowChanged = true;
      continue;
    }
    let anyTileChanged = false;
    const mergedRow = new Array<Tile>(nextRow.length);
    for (let c = 0; c < nextRow.length; c += 1) {
      const pt = prevRow[c];
      const nt = nextRow[c];
      if (pt === nt || areTilesEqualForRender(pt, nt)) {
        mergedRow[c] = pt;
      } else {
        mergedRow[c] = nt;
        anyTileChanged = true;
      }
    }
    if (anyTileChanged) {
      mergedRows[r] = mergedRow;
      anyRowChanged = true;
    } else {
      mergedRows[r] = prevRow;
    }
  }

  return anyRowChanged ? mergedRows : prevGrid;
}

function areRoomsEqual(a: RoomRect, b: RoomRect): boolean {
  if (a === b) return true;
  if (
    a.roomId !== b.roomId ||
    a.row !== b.row ||
    a.col !== b.col ||
    a.width !== b.width ||
    a.height !== b.height ||
    a.effectActive !== b.effectActive ||
    a.biomeEffect !== b.biomeEffect
  ) {
    return false;
  }
  const ea = a.biomeEffects ?? [];
  const eb = b.biomeEffects ?? [];
  return areStringArraysEqual(ea, eb);
}

export function reconcileRooms(
  prevRooms: RoomRect[],
  nextRooms: RoomRect[],
): RoomRect[] {
  if (prevRooms === nextRooms) return prevRooms;
  if (prevRooms.length !== nextRooms.length) return nextRooms;

  let changed = false;
  const merged = new Array<RoomRect>(nextRooms.length);
  for (let i = 0; i < nextRooms.length; i += 1) {
    if (areRoomsEqual(prevRooms[i], nextRooms[i])) {
      merged[i] = prevRooms[i];
    } else {
      merged[i] = nextRooms[i];
      changed = true;
    }
  }
  return changed ? merged : prevRooms;
}

function areMultiTileBossesEqual(a: MultiTileBossState, b: MultiTileBossState): boolean {
  if (a === b) return true;
  if (
    a.id !== b.id ||
    a.kind !== b.kind ||
    a.size !== b.size ||
    a.originRow !== b.originRow ||
    a.originCol !== b.originCol ||
    a.roomId !== b.roomId ||
    a.visualId !== b.visualId ||
    a.phase !== b.phase ||
    a.defeated !== b.defeated ||
    a.silhouetteRevealed !== b.silhouetteRevealed ||
    !areMonstersEqualForRender(a.coreMonster, b.coreMonster) ||
    a.flanks.length !== b.flanks.length
  ) {
    return false;
  }
  for (let i = 0; i < a.flanks.length; i += 1) {
    const fa = a.flanks[i];
    const fb = b.flanks[i];
    if (
      fa.flankId !== fb.flankId ||
      fa.row !== fb.row ||
      fa.col !== fb.col ||
      fa.relRow !== fb.relRow ||
      fa.relCol !== fb.relCol
    ) {
      return false;
    }
  }
  return true;
}

export function reconcileMultiTileBosses(
  prevBosses: MultiTileBossState[] | undefined,
  nextBosses: MultiTileBossState[] | undefined,
): MultiTileBossState[] | undefined {
  if (prevBosses === nextBosses) return prevBosses;
  if (!prevBosses || !nextBosses) return nextBosses;
  if (prevBosses.length !== nextBosses.length) return nextBosses;

  let changed = false;
  const merged = new Array<MultiTileBossState>(nextBosses.length);
  for (let i = 0; i < nextBosses.length; i += 1) {
    if (areMultiTileBossesEqual(prevBosses[i], nextBosses[i])) {
      merged[i] = prevBosses[i];
    } else {
      merged[i] = nextBosses[i];
      changed = true;
    }
  }
  return changed ? merged : prevBosses;
}

/**
 * Reconciles `grid`, `rooms`, and `multiTileBosses` between two states on the same floor
 * so unchanged board structures preserve exact object identity (`===`).
 */
export function reconcileGameStateSharing(prev: GameState, next: GameState): GameState {
  if (prev === next || prev.floor !== next.floor) return next;
  const nextGrid = reconcileGridSharing(prev.grid, next.grid);
  const nextRooms = reconcileRooms(prev.rooms, next.rooms);
  const nextBosses = reconcileMultiTileBosses(prev.multiTileBosses, next.multiTileBosses);

  if (
    nextGrid === next.grid &&
    nextRooms === next.rooms &&
    nextBosses === next.multiTileBosses
  ) {
    return next;
  }

  return {
    ...next,
    grid: nextGrid,
    rooms: nextRooms,
    multiTileBosses: nextBosses,
  };
}
