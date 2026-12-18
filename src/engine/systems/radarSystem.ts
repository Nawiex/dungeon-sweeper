import { getNeighbors, isTileActiveDanger } from '../grid';
import type { SignalColor, Tile } from '../types';

/**
 * Resolves the primary/secondary/white signal color from adjacent counts:
 * - Red: DANGER (both TRAP & MONSTER) only
 * - Blue: EXIT only
 * - Yellow: POWERUP only
 * - Orange: DANGER + POWERUP
 * - Purple: DANGER + EXIT
 * - Green: EXIT + POWERUP
 * - White: DANGER + EXIT + POWERUP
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
 * valid neighbors (ignoring VOID).
 * Both active TRAPs and living MONSTERs contribute equally to RED danger counts.
 */
export function computeRadarSignals(grid: Tile[][]): void {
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

      for (const n of neighbors) {
        const nTile = grid[n.row][n.col];
        if (nTile.category === 'VOID') continue;

        if (isTileActiveDanger(nTile)) {
          danger += 1;
        } else if (nTile.category === 'EXIT') {
          exit += 1;
        } else if (nTile.category === 'POWERUP' && !nTile.collected) {
          powerup += 1;
        }
      }

      const total = danger + exit + powerup;
      tile.signals = {
        danger,
        exit,
        powerup,
        total,
        color: resolveSignalColor(danger, exit, powerup),
      };
    }
  }
}
