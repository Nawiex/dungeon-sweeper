import {
  getNeighbors,
  isTileActiveBlueFeature,
  isTileActiveDanger,
  isTileActiveMagicWell,
  isTileLivingMonster,
} from '../grid';
import type { RoomRect, SignalColor, Tile, TileSignals } from '../types';
import { getMirrorSourceCoord, getRoomById, roomHasActiveBiomeEffect } from './biomeSystem';

/**
 * Resolves the primary/secondary/white signal color from adjacent counts (Hito 9A):
 * - Red: Peligros (TRAP & MONSTER)
 * - Blue: Progreso y Secretos (visible EXIT, Portal Key, Portal Revealer, Secret Switch)
 * - Yellow: Recursos (uncollected POWERUP & active MAGIC_WELL)
 * - Orange: Red + Yellow
 * - Purple: Red + Blue
 * - Green: Blue + Yellow
 * - White: Red + Blue + Yellow
 */
export function resolveSignalColor(
  dangerCount: number,
  exitCount: number,
  powerupCount: number,
): SignalColor {
  const hasRed = dangerCount > 0;
  const hasBlue = exitCount > 0;
  const hasYellow = powerupCount > 0;

  if (hasRed && hasBlue && hasYellow) return 'white';
  if (hasRed && hasYellow) return 'orange';
  if (hasRed && hasBlue) return 'purple';
  if (hasBlue && hasYellow) return 'green';
  if (hasRed) return 'red';
  if (hasBlue) return 'blue';
  if (hasYellow) return 'yellow';
  return 'none';
}

/**
 * Computes color-mixed clues on every non-VOID tile using the 8 surrounding
 * valid neighbors (ignoring VOID and unopened secret-annex walls).
 * Hito 10C: When `rooms` is provided and a tile carries `mirrorSource` inside a room
 * with active `CRYSTAL_MIRROR`, copies the neighbor's true signal onto this tile.
 */
export function computeRadarSignals(grid: Tile[][], rooms?: readonly RoomRect[]): void {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;

  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const tile = grid[row][col];
      if (tile.category === 'VOID') {
        tile.signals = { danger: 0, exit: 0, powerup: 0, total: 0, color: 'none' };
        continue;
      }

      const neighbors = getNeighbors({ row, col }, rows, cols, 'octagonal');
      let danger = 0;
      let exit = 0;
      let powerup = 0;
      let total = 0;

      for (const n of neighbors) {
        const nTile = grid[n.row][n.col];
        if (nTile.category === 'VOID') continue;

        const isRed = isTileActiveDanger(nTile);
        const isBlue = isTileActiveBlueFeature(nTile);
        const isYellow =
          (nTile.category === 'POWERUP' && !nTile.collected) ||
          isTileActiveMagicWell(nTile);

        if (isRed) danger += 1;
        if (isBlue) exit += 1;
        if (isYellow) powerup += 1;
        if (isRed || isBlue || isYellow) {
          total += 1;
        }
      }

      tile.signals = {
        danger,
        exit,
        powerup,
        total,
        color: resolveSignalColor(danger, exit, powerup),
      };
    }
  }

  // Pass 2: Crystal Mirror reflection (reads from true Pass-1 snapshot so mirrors never chain-corrupt).
  // v0.14.3 Anti-MapHack: strictly orthogonal distance = 1, and ONLY reflects what the player can already see.
  // Hidden neighbor or living monster neighbor -> clear tile.signals to 0 so fog never leaks and monster sprite stays clean.
  if (!rooms || rooms.length === 0) return;

  const mirrorTargets: Array<{ tile: Tile; reflected: TileSignals }> = [];
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const tile = grid[row][col];
      if (!tile.isMirrorTile) continue;
      const room = getRoomById(rooms, tile.roomId);
      if (!roomHasActiveBiomeEffect(room, 'CRYSTAL_MIRROR')) continue;

      const srcCoord = tile.mirrorDir
        ? getMirrorSourceCoord(tile, tile.mirrorDir)
        : tile.mirrorSource;
      if (!srcCoord) continue;
      const dist = Math.abs(srcCoord.row - tile.row) + Math.abs(srcCoord.col - tile.col);
      if (dist !== 1) continue;

      const src = grid[srcCoord.row]?.[srcCoord.col];
      if (!src || src.category === 'VOID' || src.visibility !== 'revealed' || isTileLivingMonster(src)) {
        mirrorTargets.push({
          tile,
          reflected: { danger: 0, exit: 0, powerup: 0, total: 0, color: 'none' },
        });
        continue;
      }
      mirrorTargets.push({ tile, reflected: { ...src.signals } });
    }
  }

  for (const entry of mirrorTargets) {
    entry.tile.signals = entry.reflected;
  }
}
