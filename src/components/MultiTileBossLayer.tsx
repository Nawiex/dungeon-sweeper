import { memo, useMemo } from 'react';
import {
  getMonsterSpritePath,
  getRemainingFlanksCount,
  isMultiTileCoreVulnerable,
  isTileLivingMonster,
} from '../engine';
import type { FloorMechanicsState, MultiTileBossState, Tile } from '../engine';

const TILE_SIZE = 60;
const TILE_GAP = 4;
const TILE_PITCH = TILE_SIZE + TILE_GAP;

interface MultiTileBossLayerProps {
  bosses: readonly MultiTileBossState[] | undefined;
  grid: readonly (readonly Tile[])[];
  floorMechanics: FloorMechanicsState;
  heroPower: number;
  lowPerfMode: boolean;
}

const TRAIT_DOT_COLOR: Record<string, string> = {
  BRUTAL: '#ff3366',
  ARMORED: '#cbd5e1',
  MANA_DRAIN: '#c084fc',
  CURSED: '#4ade80',
  BLINDING: '#fb923c',
  ELITE: '#67e8f9',
  CHAMPION: '#fbbf24',
  COMMANDER: '#fb7185',
  AMBUSHER: '#818cf8',
  TRAPMASTER: '#fb923c',
  AVATAR: '#2dd4bf',
};

/**
 * Hito 11B: Single-pass SVG overlay rendering 2x2 Mini-Bosses and 3x3 Colossal Bosses
 * spanning their exact footprint with crisp flat Kurzgesagt styling (Hito 8D compliant:
 * zero blur, zero SVG filters, zero diffuse outer glows, zero infinite ambient loops).
 */
export const MultiTileBossLayer = memo(function MultiTileBossLayer({
  bosses,
  grid,
  floorMechanics,
  heroPower,
}: MultiTileBossLayerProps) {
  const visibleBosses = useMemo(
    () => (bosses ?? []).filter((b) => !b.defeated && b.silhouetteRevealed),
    [bosses],
  );

  if (visibleBosses.length === 0) return null;

  return (
    <g className="multitile-boss-layer" pointerEvents="none">
      {visibleBosses.map((boss) => {
        const x = boss.originCol * TILE_PITCH;
        const y = boss.originRow * TILE_PITCH;
        const spanPx = boss.size * TILE_SIZE + (boss.size - 1) * TILE_GAP;
        const centerPx = spanPx / 2;
        const isBoss = boss.kind === 'BOSS';
        const isPhase2 = isBoss && boss.phase === 2;
        const remainingFlanks = getRemainingFlanksCount(boss, grid);
        const totalFlanks = boss.flanks.length;
        const remainingAltars = isBoss ? floorMechanics.ritualAltarsRemaining : 0;
        const coreVulnerable = isMultiTileCoreVulnerable(boss, grid, floorMechanics);
        const coreCanWin = heroPower >= boss.coreMonster.power;

        const frameStroke = isPhase2
          ? '#fde047'
          : isBoss
            ? '#ff3b6b'
            : '#f59e0b';
        const innerFill = isPhase2
          ? 'rgba(127, 29, 29, 0.42)'
          : isBoss
            ? 'rgba(59, 7, 24, 0.36)'
            : 'rgba(30, 27, 75, 0.34)';

        const spritePad = isBoss ? 8 : 6;
        const spriteSize = spanPx - spritePad * 2;

        return (
          <g key={boss.id} transform={`translate(${x}, ${y})`}>
            {/* Flat footprint base & crisp frame (no blur / glow) */}
            <rect
              x="2"
              y="2"
              width={spanPx - 4}
              height={spanPx - 4}
              rx={isBoss ? 18 : 14}
              fill={innerFill}
              stroke={frameStroke}
              strokeWidth={isPhase2 ? 3.5 : 2.6}
            />
            {isPhase2 && (
              <rect
                x="7"
                y="7"
                width={spanPx - 14}
                height={spanPx - 14}
                rx="14"
                fill="none"
                stroke="#ff3b6b"
                strokeWidth="1.6"
                strokeDasharray="8 5"
              />
            )}

            {/* Giant 2x2 or 3x3 Kurzgesagt SVG Sprite */}
            <image
              href={getMonsterSpritePath(boss.visualId)}
              x={spritePad}
              y={spritePad}
              width={spriteSize}
              height={spriteSize}
              preserveAspectRatio="xMidYMid meet"
              opacity={coreVulnerable ? 1 : 0.92}
            />

            {/* Per-Flank / Limb Badges positioned cleanly over each corner tile */}
            {boss.flanks.map((flank) => {
              const ft = grid[flank.row]?.[flank.col];
              const fx = flank.relCol * TILE_PITCH + TILE_SIZE / 2;
              const fy = flank.relRow * TILE_PITCH + TILE_SIZE / 2;
              const alive = Boolean(ft && isTileLivingMonster(ft) && ft.monster);
              const mon = alive ? ft!.monster! : null;

              if (!alive) {
                return (
                  <g key={flank.flankId} transform={`translate(${fx}, ${fy})`}>
                    <circle
                      cx="0"
                      cy="0"
                      r="11"
                      fill="rgba(15, 23, 42, 0.86)"
                      stroke="#64748b"
                      strokeWidth="1.8"
                    />
                    <path
                      d="M-4.5 -4.5 L4.5 4.5 M4.5 -4.5 L-4.5 4.5"
                      stroke="#94a3b8"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                  </g>
                );
              }

              const isShadow = mon!.revealLevel === 'shadow' || mon!.revealLevel === 'hidden';
              const canWinFlank = !isShadow && heroPower >= mon!.power;
              const badgeColor = isShadow
                ? '#c084fc'
                : canWinFlank
                  ? '#22c55e'
                  : '#ef4444';
              const badgeBg = isShadow
                ? '#1e1038'
                : canWinFlank
                  ? '#052e16'
                  : '#450a0a';

              return (
                <g key={flank.flankId} transform={`translate(${fx}, ${fy})`}>
                  {/* Corner targeting ring */}
                  <rect
                    x={-TILE_SIZE / 2 + 4}
                    y={-TILE_SIZE / 2 + 4}
                    width={TILE_SIZE - 8}
                    height={TILE_SIZE - 8}
                    rx="10"
                    fill="none"
                    stroke={badgeColor}
                    strokeWidth="1.8"
                    strokeDasharray={isShadow ? '4 3' : undefined}
                    opacity="0.88"
                  />
                  {/* Power / Shadow '?' pill */}
                  <rect
                    x="-17"
                    y="10"
                    width="34"
                    height="17"
                    rx="8.5"
                    fill={badgeBg}
                    stroke={badgeColor}
                    strokeWidth="1.8"
                  />
                  <text
                    x="0"
                    y="22"
                    textAnchor="middle"
                    fontFamily="'JetBrains Mono', monospace"
                    fontWeight="800"
                    fontSize="11"
                    fill={isShadow ? '#e9d5ff' : '#ffffff'}
                  >
                    {isShadow ? '?' : mon!.power}
                  </text>

                  {/* Tiny flat trait indicator dots (top-left of flank cell) */}
                  {isShadow && mon!.hasSpecialTraits && (
                    <circle
                      cx="-16"
                      cy="-16"
                      r="4.5"
                      fill="#c084fc"
                      stroke="#1e1038"
                      strokeWidth="1.2"
                    />
                  )}
                  {!isShadow &&
                    mon!.abilities.slice(0, 3).map((trait, idx) => (
                      <circle
                        key={`${flank.flankId}-${trait}`}
                        cx={-17 + idx * 10}
                        cy="-17"
                        r="4"
                        fill={TRAIT_DOT_COLOR[trait] ?? '#fde047'}
                        stroke="#0b0d1d"
                        strokeWidth="1.2"
                      />
                    ))}
                </g>
              );
            })}

            {/* Central Core Badge: Locked (remaining flanks/altars) OR Exposed attackable POD */}
            <g transform={`translate(${centerPx}, ${centerPx})`}>
              {isPhase2 && (
                <g transform="translate(0, -24)">
                  <rect
                    x="-24"
                    y="-9"
                    width="48"
                    height="16"
                    rx="8"
                    fill="#7f1d1d"
                    stroke="#fde047"
                    strokeWidth="1.6"
                  />
                  <text
                    x="0"
                    y="2.5"
                    textAnchor="middle"
                    fontFamily="'JetBrains Mono', monospace"
                    fontWeight="800"
                    fontSize="9.5"
                    fill="#fef08a"
                  >
                    FASE 2
                  </text>
                </g>
              )}

              {coreVulnerable ? (
                <>
                  <rect
                    x="-30"
                    y="-14"
                    width="60"
                    height="28"
                    rx="14"
                    fill={coreCanWin ? '#052e16' : '#450a0a'}
                    stroke={coreCanWin ? '#4ade80' : '#ff3b6b'}
                    strokeWidth="2.4"
                  />
                  <text
                    x="0"
                    y="4.5"
                    textAnchor="middle"
                    fontFamily="'JetBrains Mono', monospace"
                    fontWeight="800"
                    fontSize="12.5"
                    fill="#ffffff"
                  >
                    ⚔ {boss.coreMonster.power}
                  </text>
                </>
              ) : (
                <>
                  <rect
                    x="-34"
                    y="-13"
                    width="68"
                    height="26"
                    rx="13"
                    fill="rgba(11, 13, 29, 0.94)"
                    stroke={remainingFlanks === 0 && remainingAltars > 0 ? '#38e4ff' : '#fbbf24'}
                    strokeWidth="2"
                  />
                  <text
                    x="0"
                    y="4"
                    textAnchor="middle"
                    fontFamily="'JetBrains Mono', monospace"
                    fontWeight="800"
                    fontSize="11"
                    fill="#fef08a"
                  >
                    {remainingFlanks > 0
                      ? `🔒 ${remainingFlanks}/${totalFlanks}`
                      : `🔒 ${remainingAltars}✦`}
                  </text>
                </>
              )}
            </g>
          </g>
        );
      })}
    </g>
  );
});
