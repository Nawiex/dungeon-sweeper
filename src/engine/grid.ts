import type { Coord, Tile } from './types';

export const ORTHOGONAL_OFFSETS: readonly Coord[] = [
  { row: -1, col: 0 },
  { row: 1, col: 0 },
  { row: 0, col: -1 },
  { row: 0, col: 1 },
];

export const OCTAGONAL_OFFSETS: readonly Coord[] = [
  { row: -1, col: -1 },
  { row: -1, col: 0 },
  { row: -1, col: 1 },
  { row: 0, col: -1 },
  { row: 0, col: 1 },
  { row: 1, col: -1 },
  { row: 1, col: 0 },
  { row: 1, col: 1 },
];

export function coordKey(coord: Coord): string {
  return `${coord.row}-${coord.col}`;
}

export function coordsEqual(a: Coord, b: Coord): boolean {
  return a.row === b.row && a.col === b.col;
}

export function isInBounds(coord: Coord, rows: number, cols: number): boolean {
  return coord.row >= 0 && coord.row < rows && coord.col >= 0 && coord.col < cols;
}

export function isOrthogonallyAdjacent(a: Coord, b: Coord): boolean {
  return Math.abs(a.row - b.row) + Math.abs(a.col - b.col) === 1;
}

/**
 * True when `b` is one of the 8 surrounding tiles around `a` (3x3 including diagonals, excluding `a`).
 */
export function isOctagonallyAdjacent(a: Coord, b: Coord): boolean {
  const dRow = Math.abs(a.row - b.row);
  const dCol = Math.abs(a.col - b.col);
  return Math.max(dRow, dCol) === 1;
}

/**
 * True when `b` is within the 3x3 grid centered on `a` (including `a` itself).
 */
export function isWithin3x3Inclusive(a: Coord, b: Coord): boolean {
  return Math.max(Math.abs(a.row - b.row), Math.abs(a.col - b.col)) <= 1;
}

export function getNeighbors(
  coord: Coord,
  rows: number,
  cols: number,
  mode: 'orthogonal' | 'octagonal',
): Coord[] {
  const offsets = mode === 'orthogonal' ? ORTHOGONAL_OFFSETS : OCTAGONAL_OFFSETS;
  const result: Coord[] = [];
  for (const offset of offsets) {
    const next: Coord = {
      row: coord.row + offset.row,
      col: coord.col + offset.col,
    };
    if (isInBounds(next, rows, cols)) {
      result.push(next);
    }
  }
  return result;
}

export function isTileActiveTrap(tile: Tile): boolean {
  return (
    tile.category === 'DANGER' &&
    tile.dangerSubtype === 'TRAP' &&
    !tile.disarmed &&
    !tile.destroyed
  );
}

export function isTileLivingMonster(tile: Tile): boolean {
  return (
    tile.category === 'DANGER' &&
    tile.dangerSubtype === 'MONSTER' &&
    tile.monster !== undefined &&
    !tile.monster.defeated
  );
}

export function isTileActiveLava(tile: Tile): boolean {
  return tile.category === 'DANGER' && tile.dangerSubtype === 'LAVA';
}

export function isTileActiveDanger(tile: Tile): boolean {
  if (tile.multiTileRef) return false;
  return isTileActiveTrap(tile) || isTileLivingMonster(tile) || isTileActiveLava(tile);
}

export function cloneGrid(grid: readonly (readonly Tile[])[]): Tile[][] {
  return grid.map((row) =>
    row.map((tile) => ({
      ...tile,
      signals: { ...tile.signals },
      monster: tile.monster
        ? {
            ...tile.monster,
            abilities: [...tile.monster.abilities],
            bossAltarTraits: tile.monster.bossAltarTraits
              ? [...tile.monster.bossAltarTraits]
              : undefined,
          }
        : undefined,
      powerup: tile.powerup ? { ...tile.powerup } : undefined,
      magicWell: tile.magicWell ? { ...tile.magicWell } : undefined,
      specialFeature: tile.specialFeature ? { ...tile.specialFeature } : undefined,
      mirrorDir: tile.mirrorDir,
      mirrorSource: tile.mirrorSource ? { ...tile.mirrorSource } : undefined,
      multiTileRef: tile.multiTileRef ? { ...tile.multiTileRef } : undefined,
      secretAnnex: tile.secretAnnex
        ? {
            ...tile.secretAnnex,
            hiddenMonster: tile.secretAnnex.hiddenMonster
              ? {
                  ...tile.secretAnnex.hiddenMonster,
                  abilities: [...tile.secretAnnex.hiddenMonster.abilities],
                }
              : undefined,
            hiddenPowerup: tile.secretAnnex.hiddenPowerup
              ? { ...tile.secretAnnex.hiddenPowerup }
              : undefined,
            hiddenSpecialFeature: tile.secretAnnex.hiddenSpecialFeature
              ? { ...tile.secretAnnex.hiddenSpecialFeature }
              : undefined,
          }
        : undefined,
    })),
  );
}

export function isTileActiveMagicWell(tile: Tile): boolean {
  return tile.category === 'MAGIC_WELL' && tile.magicWell !== undefined && !tile.magicWell.used;
}

export function isTileActiveBlueFeature(tile: Tile): boolean {
  if (tile.category === 'EXIT') {
    return !tile.portalHidden;
  }
  if (tile.category === 'SPECIAL' && tile.specialFeature) {
    return !tile.specialFeature.activated;
  }
  // Parche 9A.1 + Bosses: Living Seal Guardian or Milestone Boss emits Blue alongside Red -> naturally Purple!
  // Hito 11B: Multi-tile 2x2/3x3 silhouettes do NOT spam 4 or 9 blue/red clues per footprint cell.
  if (tile.multiTileRef) return false;
  if (isTileLivingMonster(tile) && (tile.monster?.holdsSeal || tile.monster?.isBoss)) {
    return true;
  }
  return false;
}

/**
 * Flood-fills connected EMPTY (or hidden-portal) tiles when a revealed tile has 0 surrounding signals.
 * Never auto-reveals VOID, active TRAP, living MONSTER, uncollected POWERUP, active MAGIC_WELL, or active BLUE entities.
 */
export function floodFillReveal(grid: Tile[][], start: Coord): Coord[] {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const startTile = grid[start.row][start.col];

  if (
    startTile.category === 'VOID' ||
    startTile.brokenIce ||
    startTile.multiTileRef ||
    startTile.visibility === 'revealed' ||
    isTileActiveDanger(startTile) ||
    isTileActiveBlueFeature(startTile) ||
    isTileActiveMagicWell(startTile) ||
    (startTile.category === 'POWERUP' && !startTile.collected)
  ) {
    return [];
  }

  const queue: Coord[] = [start];
  const visited = new Set<string>([coordKey(start)]);
  const revealedCoords: Coord[] = [];

  while (queue.length > 0) {
    const current = queue.shift()!;
    const tile = grid[current.row][current.col];

    if (tile.visibility === 'revealed' || tile.category === 'VOID') {
      continue;
    }

    tile.visibility = 'revealed';
    tile.sealed = false;
    tile.justUnlocked = false;
    revealedCoords.push(current);

    if (tile.signals.total === 0) {
      const neighbors = getNeighbors(current, rows, cols, 'octagonal');
      for (const n of neighbors) {
        const key = coordKey(n);
        if (visited.has(key)) continue;
        const nTile = grid[n.row][n.col];
        const isPlainWalkable =
          !nTile.brokenIce &&
          !nTile.multiTileRef &&
          (nTile.category === 'EMPTY' || (nTile.category === 'EXIT' && Boolean(nTile.portalHidden)));
        if (isPlainWalkable && nTile.visibility === 'hidden') {
          visited.add(key);
          queue.push(n);
        }
      }
    }
  }

  return revealedCoords;
}
