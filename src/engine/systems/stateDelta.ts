import type { GameStateDelta } from '../netProtocol';
import type { GameState, HeroState, RunLogEntry, Tile } from '../types';
import { sanitizeInventory } from './inventorySystem';

/** Maximum client-side log entries kept in memory when applying incremental deltas. */
export const MAX_CLIENT_LOG_ENTRIES = 150;

/**
 * Pure structural-sharing delta merger for Multiplayer clients:
 * - Preserves exact object references for `prev.grid`, every untouched row, and every untouched `Tile`
 *   so `React.memo` on `DungeonTilesLayer` / `DungeonTile2D` performs 0 re-renders on walk steps.
 * - Preserves exact references for untouched `party` heroes, `logs`, `floorMechanics`, and `runStats`.
 * - Appends `logsDelta` incrementally (capped at `MAX_CLIENT_LOG_ENTRIES`).
 */
export function applyStateDelta(
  prev: GameState,
  delta: GameStateDelta,
  localHeroId: string,
): GameState {
  // 1. Grid (Structural Sharing: 0 clones if tilesDelta is empty; row-level clones ONLY for modified rows)
  let nextGrid: Tile[][] = prev.grid;
  if (delta.tilesDelta.length > 0) {
    const rowsByY = new Map<number, Tile[]>();
    const gridCopy = prev.grid.slice();
    let anyApplied = false;

    for (const entry of delta.tilesDelta) {
      const { x, y, tile } = entry;
      if (y < 0 || y >= gridCopy.length) continue;
      const baseRow = rowsByY.get(y) ?? prev.grid[y];
      if (!baseRow || x < 0 || x >= baseRow.length) continue;

      let rowCopy = rowsByY.get(y);
      if (!rowCopy) {
        rowCopy = baseRow.slice();
        rowsByY.set(y, rowCopy);
        gridCopy[y] = rowCopy;
      }
      rowCopy[x] = tile;
      anyApplied = true;
    }

    if (anyApplied) {
      nextGrid = gridCopy;
    }
  }

  // 2. Party & Local Hero (Structural Sharing: preserve untouched hero references!)
  let nextParty: HeroState[] = prev.party;
  let nextHero: HeroState = prev.hero;
  let nextCampfireChoices = prev.campfireChoices;
  let nextShopOffers = prev.shopOffers;

  const hasPlayerUpdates = delta.playersDelta.length > 0;
  const hasRemovedPlayers = Boolean(delta.removedPlayerIds && delta.removedPlayerIds.length > 0);

  if (hasPlayerUpdates || hasRemovedPlayers) {
    const updatedMap = new Map<string, HeroState>();
    for (const p of delta.playersDelta) {
      updatedMap.set(p.id, {
        ...p,
        inventory: sanitizeInventory(p.inventory),
      });
    }
    const removedSet = new Set<string>(delta.removedPlayerIds ?? []);
    const seenIds = new Set<string>();

    const mergedParty: HeroState[] = [];
    for (const existing of prev.party) {
      if (removedSet.has(existing.id)) continue;
      seenIds.add(existing.id);
      const updated = updatedMap.get(existing.id);
      mergedParty.push(updated ?? existing);
    }
    for (const [id, updated] of updatedMap) {
      if (!seenIds.has(id) && !removedSet.has(id)) {
        mergedParty.push(updated);
      }
    }

    nextParty = mergedParty;
    nextHero = nextParty.find((m) => m.id === localHeroId) ?? nextParty[0] ?? prev.hero;
    nextCampfireChoices =
      nextHero.campfireChoices.length > 0 ? nextHero.campfireChoices : prev.campfireChoices;
    nextShopOffers = nextHero.shopInventory ?? prev.shopOffers;
  }

  // 3. Incremental Logs Append (preserve reference when logsDelta is empty; cap at 150)
  let nextLogs: RunLogEntry[] = prev.logs;
  let nextLogId = prev.nextLogId;
  if (delta.logsDelta.length > 0) {
    const lastId = prev.logs.length > 0 ? prev.logs[prev.logs.length - 1].id : 0;
    const freshEntries = delta.logsDelta.filter((entry) => entry.id > lastId);
    if (freshEntries.length > 0) {
      const combined = [...prev.logs, ...freshEntries];
      nextLogs =
        combined.length > MAX_CLIENT_LOG_ENTRIES
          ? combined.slice(combined.length - MAX_CLIENT_LOG_ENTRIES)
          : combined;
      nextLogId = Math.max(prev.nextLogId, freshEntries[freshEntries.length - 1].id + 1);
    }
  }

  // 4. Meta Delta
  const meta = delta.metaDelta;
  return {
    ...prev,
    floor: delta.floor,
    grid: nextGrid,
    party: nextParty,
    hero: nextHero,
    campfireChoices: nextCampfireChoices,
    shopOffers: nextShopOffers,
    logs: nextLogs,
    nextLogId,
    status: meta.status ?? prev.status,
    turn: meta.turn ?? prev.turn,
    playerCount: meta.playerCount ?? prev.playerCount,
    expeditionLength: meta.expeditionLength ?? prev.expeditionLength,
    infiniteMode: meta.infiniteMode ?? prev.infiniteMode,
    exitCoord: meta.exitCoord ?? prev.exitCoord,
    rooms: meta.rooms ?? prev.rooms,
    floorMechanics: meta.floorMechanics ?? prev.floorMechanics,
    multiTileBosses:
      meta.multiTileBosses !== undefined ? meta.multiTileBosses : prev.multiTileBosses,
    runStats: meta.runStats ?? prev.runStats,
    lastFloorClearXp: meta.lastFloorClearXp ?? prev.lastFloorClearXp,
    lastFloorClearGold: meta.lastFloorClearGold ?? prev.lastFloorClearGold,
    lastProcessedMoveSeq:
      meta.lastProcessedMoveSeq !== undefined
        ? meta.lastProcessedMoveSeq
        : prev.lastProcessedMoveSeq,
    events: meta.events,
    stateVersion: delta.version,
  };
}
