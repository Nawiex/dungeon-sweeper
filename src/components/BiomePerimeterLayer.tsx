import { memo } from 'react';
import { getBiomePropAssetPath, getBiomeWallAssetPath } from '../engine';
import type { BiomeId, Tile } from '../engine';
import { bumpDevPerfCounter } from '../utils/devPerfCounters';
import { TILE_PITCH } from './DungeonTile2D';

export interface WallBridgeRect {
  key: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fill: string;
}

export interface WallStamp {
  key: string;
  href: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface BiomePerimeterLayout {
  bridges: WallBridgeRect[];
  walls: WallStamp[];
  props: WallStamp[];
}

const BRIDGE_COLOR: Record<BiomeId, string> = {
  CATACOMBS: '#2d3152',
  ENCHANTED_FOREST: '#143825',
  SPORE_SWAMP: '#292115',
  FROZEN_PEAK: '#2e4861',
  VOLCANIC_ABYSS: '#26222e',
};

/**
 * Deterministic avalanche integer hash returning 0..9999 for stable wall variations & props.
 */
function hashCell(row: number, col: number, seed: number): number {
  let h = (row * 374761393 + col * 668265263 + seed * 1442695041) | 0;
  h = ((h ^ (h >>> 13)) * 1274126177) | 0;
  h = h ^ (h >>> 16);
  return Math.abs(h) % 10000;
}

/**
 * Computes automatic 2.5D perimeter walls & deterministic upright props once per floor.
 * - Scans virtual ring [-1..rows, -1..cols] so rooms touching grid edges still get complete walls.
 * - Far exterior VOID stays completely empty for clean HUD/controls readability.
 * - ALL vertical props (trees, stumps, flowers, mushrooms, reeds, torches, grates, chains, crystals)
 *   are strictly upright (never rotated 90°/180°).
 * - Zero props placed on walkable tiles.
 */
export function computeBiomePerimeterLayout(
  grid: readonly (readonly Tile[])[],
  biomeId: BiomeId,
  floorSeed: number,
): BiomePerimeterLayout {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  if (rows === 0 || cols === 0) {
    return { bridges: [], walls: [], props: [] };
  }

  const isWalkable = (r: number, c: number): boolean =>
    r >= 0 && r < rows && c >= 0 && c < cols && grid[r][c].category !== 'VOID';

  const wallUrls = {
    wall_n: getBiomeWallAssetPath(biomeId, 'wall_n'),
    wall_n_alt: getBiomeWallAssetPath(biomeId, 'wall_n_alt'),
    wall_s: getBiomeWallAssetPath(biomeId, 'wall_s'),
    wall_w: getBiomeWallAssetPath(biomeId, 'wall_w'),
    wall_e: getBiomeWallAssetPath(biomeId, 'wall_e'),
    corner_nw: getBiomeWallAssetPath(biomeId, 'corner_nw'),
    corner_ne: getBiomeWallAssetPath(biomeId, 'corner_ne'),
    corner_sw: getBiomeWallAssetPath(biomeId, 'corner_sw'),
    corner_se: getBiomeWallAssetPath(biomeId, 'corner_se'),
  };

  const bridgeFill = BRIDGE_COLOR[biomeId];
  const bridges: WallBridgeRect[] = [];
  const sideWalls: WallStamp[] = [];
  const southWalls: WallStamp[] = [];
  const cornerWalls: WallStamp[] = [];
  const northWalls: WallStamp[] = [];
  const props: WallStamp[] = [];

  for (let vr = -1; vr <= rows; vr += 1) {
    for (let vc = -1; vc <= cols; vc += 1) {
      if (isWalkable(vr, vc)) continue;

      const walkN = isWalkable(vr - 1, vc);
      const walkS = isWalkable(vr + 1, vc);
      const walkW = isWalkable(vr, vc - 1);
      const walkE = isWalkable(vr, vc + 1);
      const walkNW = isWalkable(vr - 1, vc - 1);
      const walkNE = isWalkable(vr - 1, vc + 1);
      const walkSW = isWalkable(vr + 1, vc - 1);
      const walkSE = isWalkable(vr + 1, vc + 1);

      if (!walkN && !walkS && !walkW && !walkE && !walkNW && !walkNE && !walkSW && !walkSE) {
        continue;
      }

      const keyBase = `${vr}_${vc}`;
      const h = hashCell(vr, vc, floorSeed);
      const roll = hashCell(vr, vc, floorSeed + 7919) % 100;
      const pick = hashCell(vr, vc, floorSeed + 3571);

      // Bridges fill narrow 1-tile VOID dividers between parallel rooms/corridors
      if (walkN && walkS) {
        bridges.push({
          key: `br-h-${keyBase}`,
          x: vc * TILE_PITCH - 2.5,
          y: vr * TILE_PITCH + 12,
          width: TILE_PITCH,
          height: 24,
          fill: bridgeFill,
        });
      }
      if (walkW && walkE) {
        bridges.push({
          key: `br-v-${keyBase}`,
          x: vc * TILE_PITCH + 14,
          y: vr * TILE_PITCH - 2.5,
          width: 32,
          height: TILE_PITCH,
          fill: bridgeFill,
        });
      }

      // Edge-hugging wall strips aligned seamlessly to the 65px pitch
      if (walkE) {
        sideWalls.push({
          key: `ww-${keyBase}`,
          href: wallUrls.wall_w,
          x: (vc + 1) * TILE_PITCH - 22,
          y: vr * TILE_PITCH - 2.5,
          width: 24,
          height: TILE_PITCH,
        });
      }
      if (walkW) {
        sideWalls.push({
          key: `we-${keyBase}`,
          href: wallUrls.wall_e,
          x: vc * TILE_PITCH - 7,
          y: vr * TILE_PITCH - 2.5,
          width: 24,
          height: TILE_PITCH,
        });
      }
      if (walkN) {
        southWalls.push({
          key: `ws-${keyBase}`,
          href: wallUrls.wall_s,
          x: vc * TILE_PITCH - 2.5,
          y: vr * TILE_PITCH - 7,
          width: TILE_PITCH,
          height: 24,
        });
      }

      // Convex outer corner caps
      const isOuterNW = walkSE && !walkS && !walkE;
      const isOuterNE = walkSW && !walkS && !walkW;
      const isOuterSW = walkNE && !walkN && !walkE;
      const isOuterSE = walkNW && !walkN && !walkW;

      if (isOuterNW) {
        cornerWalls.push({
          key: `cnw-${keyBase}`,
          href: wallUrls.corner_nw,
          x: (vc + 1) * TILE_PITCH - 22,
          y: (vr + 1) * TILE_PITCH - 32,
          width: 24,
          height: 34,
        });
      }
      if (isOuterNE) {
        cornerWalls.push({
          key: `cne-${keyBase}`,
          href: wallUrls.corner_ne,
          x: vc * TILE_PITCH - 7,
          y: (vr + 1) * TILE_PITCH - 32,
          width: 24,
          height: 34,
        });
      }
      if (isOuterSW) {
        cornerWalls.push({
          key: `csw-${keyBase}`,
          href: wallUrls.corner_sw,
          x: (vc + 1) * TILE_PITCH - 22,
          y: vr * TILE_PITCH - 7,
          width: 24,
          height: 24,
        });
      }
      if (isOuterSE) {
        cornerWalls.push({
          key: `cse-${keyBase}`,
          href: wallUrls.corner_se,
          x: vc * TILE_PITCH - 7,
          y: vr * TILE_PITCH - 7,
          width: 24,
          height: 24,
        });
      }

      if (walkS) {
        northWalls.push({
          key: `wn-${keyBase}`,
          href: h % 2 === 0 ? wallUrls.wall_n : wallUrls.wall_n_alt,
          x: vc * TILE_PITCH - 2.5,
          y: (vr + 1) * TILE_PITCH - 32,
          width: TILE_PITCH,
          height: 34,
        });
      }

      // ------------------------------------------------------------------
      // Deterministic upright vertical props (~15% density, NEVER rotated)
      // ------------------------------------------------------------------
      const cellX = vc * TILE_PITCH;
      const northWallBottom = (vr + 1) * TILE_PITCH;

      if (walkS && roll < 17) {
        if (biomeId === 'CATACOMBS') {
          const variant = pick % 3;
          if (variant === 0) {
            // Flat static torch on north stone face (skip/clamp if upper tile is walkable)
            if (!walkN) {
              props.push({
                key: `pr-${keyBase}`,
                href: getBiomePropAssetPath(biomeId, 'prop_torch'),
                x: cellX + 17,
                y: northWallBottom - 38,
                width: 26,
                height: 34,
              });
            }
          } else if (variant === 1) {
            props.push({
              key: `pr-${keyBase}`,
              href: getBiomePropAssetPath(biomeId, 'prop_grate'),
              x: cellX + 12,
              y: northWallBottom - 26,
              width: 36,
              height: 24,
            });
          } else {
            props.push({
              key: `pr-${keyBase}`,
              href: getBiomePropAssetPath(biomeId, 'prop_chains'),
              x: cellX + 18,
              y: northWallBottom - 29,
              width: 24,
              height: 28,
            });
          }
        } else if (biomeId === 'ENCHANTED_FOREST') {
          const canPlaceTallTree =
            !walkN && !isWalkable(vr - 1, vc - 1) && !isWalkable(vr - 1, vc + 1);
          const variant = pick % 3;
          if (canPlaceTallTree && variant === 0) {
            props.push({
              key: `pr-${keyBase}`,
              href: getBiomePropAssetPath(biomeId, 'prop_tree'),
              x: cellX + 4,
              y: northWallBottom - 78,
              width: 52,
              height: 66,
            });
          } else if (variant === 1) {
            props.push({
              key: `pr-${keyBase}`,
              href: getBiomePropAssetPath(biomeId, 'prop_stump'),
              x: cellX + 15,
              y: northWallBottom - 38,
              width: 30,
              height: 24,
            });
          } else {
            props.push({
              key: `pr-${keyBase}`,
              href: getBiomePropAssetPath(biomeId, 'prop_flowers'),
              x: cellX + 16,
              y: northWallBottom - 34,
              width: 28,
              height: 20,
            });
          }
        } else if (biomeId === 'SPORE_SWAMP') {
          if (!walkN) {
            const variant = pick % 3;
            const file =
              variant === 0
                ? 'prop_mushrooms_olive'
                : variant === 1
                  ? 'prop_mushrooms_violet'
                  : 'prop_reeds';
            props.push({
              key: `pr-${keyBase}`,
              href: getBiomePropAssetPath(biomeId, file),
              x: cellX + (variant === 2 ? 17 : 13),
              y: northWallBottom - (variant === 2 ? 48 : 44),
              width: variant === 2 ? 26 : 34,
              height: variant === 2 ? 32 : 28,
            });
          }
        } else if (biomeId === 'FROZEN_PEAK') {
          const variant = pick % 3;
          if (!walkN && variant === 0) {
            props.push({
              key: `pr-${keyBase}`,
              href: getBiomePropAssetPath(biomeId, 'prop_crystal_tall'),
              x: cellX + 15,
              y: northWallBottom - 54,
              width: 30,
              height: 38,
            });
          } else if (!walkN && variant === 1) {
            props.push({
              key: `pr-${keyBase}`,
              href: getBiomePropAssetPath(biomeId, 'prop_crystal_small'),
              x: cellX + 18,
              y: northWallBottom - 40,
              width: 24,
              height: 26,
            });
          } else {
            props.push({
              key: `pr-${keyBase}`,
              href: getBiomePropAssetPath(biomeId, 'prop_icicles'),
              x: cellX + 6,
              y: northWallBottom - 24,
              width: 48,
              height: 22,
            });
          }
        } else if (biomeId === 'VOLCANIC_ABYSS') {
          const isCrackA = pick % 2 === 0;
          props.push({
            key: `pr-${keyBase}`,
            href: getBiomePropAssetPath(
              biomeId,
              isCrackA ? 'prop_magma_crack_a' : 'prop_magma_vent',
            ),
            x: cellX + (isCrackA ? 2 : 10),
            y: northWallBottom - (isCrackA ? 31 : 29),
            width: isCrackA ? 56 : 40,
            height: isCrackA ? 30 : 26,
          });
        }
      } else if ((walkE || walkW) && !walkS && !walkN && roll < 12) {
        // Side walls: sparse, strictly upright props tucked on the outer rim
        const isLeftSide = walkE && !walkW;
        if (biomeId === 'ENCHANTED_FOREST') {
          const outerClear = isLeftSide ? !isWalkable(vr, vc - 1) : !isWalkable(vr, vc + 1);
          if (outerClear && !isWalkable(vr - 1, vc) && pick % 2 === 0) {
            props.push({
              key: `prs-${keyBase}`,
              href: getBiomePropAssetPath(biomeId, 'prop_tree'),
              x: isLeftSide ? cellX + 8 : cellX + 6,
              y: vr * TILE_PITCH - 4,
              width: 46,
              height: 58,
            });
          } else {
            props.push({
              key: `prs-${keyBase}`,
              href: getBiomePropAssetPath(biomeId, 'prop_flowers'),
              x: isLeftSide ? cellX + 26 : cellX + 6,
              y: vr * TILE_PITCH + 20,
              width: 24,
              height: 18,
            });
          }
        } else if (biomeId === 'SPORE_SWAMP') {
          const file =
            pick % 3 === 0
              ? 'prop_mushrooms_olive'
              : pick % 3 === 1
                ? 'prop_mushrooms_violet'
                : 'prop_reeds';
          props.push({
            key: `prs-${keyBase}`,
            href: getBiomePropAssetPath(biomeId, file),
            x: isLeftSide ? cellX + 26 : cellX + 5,
            y: vr * TILE_PITCH + 16,
            width: 26,
            height: 28,
          });
        } else if (biomeId === 'FROZEN_PEAK') {
          props.push({
            key: `prs-${keyBase}`,
            href: getBiomePropAssetPath(biomeId, 'prop_crystal_small'),
            x: isLeftSide ? cellX + 30 : cellX + 4,
            y: vr * TILE_PITCH + 16,
            width: 22,
            height: 26,
          });
        } else if (biomeId === 'VOLCANIC_ABYSS') {
          props.push({
            key: `prs-${keyBase}`,
            href: getBiomePropAssetPath(biomeId, 'prop_magma_crack_b'),
            x: isLeftSide ? cellX + 44 : cellX - 5,
            y: vr * TILE_PITCH + 4,
            width: 20,
            height: 52,
          });
        }
        // CATACOMBS: intentionally clean side walls (no rotated torches or grates)
      } else if ((isOuterNW || isOuterNE) && roll < 18) {
        if (biomeId === 'ENCHANTED_FOREST') {
          const canPlaceTallTree =
            !walkN && !isWalkable(vr - 1, vc - 1) && !isWalkable(vr - 1, vc + 1);
          if (canPlaceTallTree) {
            props.push({
              key: `prc-${keyBase}`,
              href: getBiomePropAssetPath(biomeId, 'prop_tree'),
              x: isOuterNW ? cellX + 18 : cellX - 8,
              y: northWallBottom - 76,
              width: 48,
              height: 62,
            });
          } else {
            props.push({
              key: `prc-${keyBase}`,
              href: getBiomePropAssetPath(biomeId, pick % 2 === 0 ? 'prop_stump' : 'prop_flowers'),
              x: isOuterNW ? cellX + 34 : cellX - 2,
              y: northWallBottom - 36,
              width: 26,
              height: 22,
            });
          }
        } else if (biomeId === 'SPORE_SWAMP') {
          const file = pick % 2 === 0 ? 'prop_mushrooms_olive' : 'prop_mushrooms_violet';
          props.push({
            key: `prc-${keyBase}`,
            href: getBiomePropAssetPath(biomeId, file),
            x: isOuterNW ? cellX + 30 : cellX - 4,
            y: northWallBottom - 44,
            width: 30,
            height: 26,
          });
        } else if (biomeId === 'FROZEN_PEAK') {
          props.push({
            key: `prc-${keyBase}`,
            href: getBiomePropAssetPath(biomeId, 'prop_crystal_small'),
            x: isOuterNW ? cellX + 36 : cellX - 2,
            y: northWallBottom - 42,
            width: 24,
            height: 26,
          });
        }
      } else if (walkN && !walkS && roll < 10) {
        // Very sparse low upright props strictly below south tile bottom lip
        if (biomeId === 'ENCHANTED_FOREST') {
          props.push({
            key: `prb-${keyBase}`,
            href: getBiomePropAssetPath(biomeId, 'prop_flowers'),
            x: cellX + 16,
            y: vr * TILE_PITCH + 2,
            width: 26,
            height: 18,
          });
        } else if (biomeId === 'SPORE_SWAMP') {
          const file = pick % 2 === 0 ? 'prop_mushrooms_olive' : 'prop_mushrooms_violet';
          props.push({
            key: `prb-${keyBase}`,
            href: getBiomePropAssetPath(biomeId, file),
            x: cellX + 16,
            y: vr * TILE_PITCH + 1,
            width: 26,
            height: 22,
          });
        } else if (biomeId === 'FROZEN_PEAK') {
          props.push({
            key: `prb-${keyBase}`,
            href: getBiomePropAssetPath(biomeId, 'prop_crystal_small'),
            x: cellX + 18,
            y: vr * TILE_PITCH + 1,
            width: 22,
            height: 22,
          });
        } else if (biomeId === 'VOLCANIC_ABYSS') {
          props.push({
            key: `prb-${keyBase}`,
            href: getBiomePropAssetPath(biomeId, 'prop_magma_vent'),
            x: cellX + 12,
            y: vr * TILE_PITCH - 3,
            width: 36,
            height: 20,
          });
        }
      }
    }
  }

  return {
    bridges,
    walls: [...sideWalls, ...southWalls, ...cornerWalls, ...northWalls],
    props,
  };
}

/**
 * Memoized static 2.5D biome perimeter layer:
 * Renders modular cached SVG assets via single <image href> nodes per segment.
 * Triggers 0 re-renders while walking, fighting, revealing tiles, or zooming.
 */
export const BiomePerimeterLayer = memo(function BiomePerimeterLayer({
  layout,
}: {
  layout: BiomePerimeterLayout;
}) {
  bumpDevPerfCounter('wallLayerRenders');

  return (
    <g className="biome-perimeter-layer" pointerEvents="none">
      {layout.bridges.map((b) => (
        <rect
          key={b.key}
          x={b.x}
          y={b.y}
          width={b.width}
          height={b.height}
          fill={b.fill}
        />
      ))}
      {layout.walls.map((w) => (
        <image
          key={w.key}
          href={w.href}
          x={w.x}
          y={w.y}
          width={w.width}
          height={w.height}
          preserveAspectRatio="none"
        />
      ))}
      {layout.props.map((p) => (
        <image
          key={p.key}
          href={p.href}
          x={p.x}
          y={p.y}
          width={p.width}
          height={p.height}
          preserveAspectRatio="xMidYMax meet"
        />
      ))}
    </g>
  );
});
