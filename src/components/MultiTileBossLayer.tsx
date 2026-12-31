import { memo, useMemo } from 'react';
import {
  getMonsterSpritePath,
  getRemainingFlanksCount,
  isMultiTileCoreVulnerable,
  isTileLivingMonster,
  roomHasActiveBiomeEffect,
} from '../engine';
import type { FloorMechanicsState, MultiTileBossState, RoomRect, Tile } from '../engine';
import { useI18n } from '../i18n/I18nProvider';
import { bumpDevPerfCounter } from '../utils/devPerfCounters';
import { TILE_GAP, TILE_PITCH, TILE_SIZE } from './DungeonTile2D';
import { ColossalBossSvg, MiniBossSvg, isColossalBossVisual, isMiniBossVisual } from './MonsterSprite';
import { SIGNAL_PALETTE } from './signalPalette';

interface MultiTileBossLayerProps {
  bosses: readonly MultiTileBossState[] | undefined;
  grid: readonly (readonly Tile[])[];
  rooms: readonly RoomRect[];
  floorMechanics: FloorMechanicsState;
  heroPower: number;
  lowPerfMode: boolean;
  hoveredTileId?: string | null;
  targetedTileIds?: ReadonlySet<string>;
  camBucketRow?: number;
  camBucketCol?: number;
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
 * v0.14.2: Uncluttered tabletop miniature overlay for 2x2 Mini-Bosses & 3x3 Colossal Bosses.
 * - Center of the creature is 100% open & unobstructed (Core status docked at bottom-center edge).
 * - Zero permanent internal flank boxes (highlight appears ONLY on hover or active targeting).
 * - Flat ground shadow ellipse + darkened footprint + subtle corner brackets (Hito 8D compliant).
 * - Aligned pixel-for-pixel via shared `TILE_SIZE` / `TILE_GAP` / `TILE_PITCH`.
 */
export const MultiTileBossLayer = memo(function MultiTileBossLayer({
  bosses,
  grid,
  rooms,
  floorMechanics,
  heroPower,
  lowPerfMode,
  hoveredTileId = null,
  targetedTileIds,
  camBucketRow = 0,
  camBucketCol = 0,
}: MultiTileBossLayerProps) {
  bumpDevPerfCounter('bossLayerRenders');
  const { t } = useI18n();
  const mc = t.inGame.monsterCard;
  const visibleBosses = useMemo(
    () => (bosses ?? []).filter((b) => !b.defeated && b.silhouetteRevealed),
    [bosses],
  );
  const roomSporeFogMap = useMemo(() => {
    const map = new Map<string, boolean>();
    for (const r of rooms) {
      map.set(r.roomId, roomHasActiveBiomeEffect(r, 'SPORE_FOG'));
    }
    return map;
  }, [rooms]);

  if (visibleBosses.length === 0) return null;

  const camCenterRow = camBucketRow * 5 + 2;
  const camCenterCol = camBucketCol * 5 + 2;

  return (
    <g className="multitile-boss-layer" pointerEvents="none" style={{ overflow: 'visible' }}>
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

        const accentStroke = isPhase2
          ? '#fde047'
          : isBoss
            ? '#ff3b6b'
            : '#f59e0b';
        const cornerLen = isBoss ? 22 : 16;

        // Enlarge sprite to fill ~102% of footprint, shifted subtly upward for tabletop presence
        const spriteSize = Math.round(spanPx * (isBoss ? 1.03 : 1.02));
        const spriteOffset = (spanPx - spriteSize) / 2;
        const spriteY = spriteOffset - (isBoss ? 6 : 4);

        const isSporeFogged = roomSporeFogMap.get(boss.roomId) ?? false;
        const bossCenterRow = boss.originRow + boss.size / 2;
        const bossCenterCol = boss.originCol + boss.size / 2;
        const isBossOffscreen =
          lowPerfMode &&
          (Math.abs(bossCenterRow - camCenterRow) > 10 ||
            Math.abs(bossCenterCol - camCenterCol) > 15);

        // Bottom-center nameplate text & sizing
        const nameplateText = coreVulnerable
          ? isPhase2
            ? `${mc.bossPhaseLabel(boss.phase)} · ⚔ ${boss.coreMonster.power}`
            : `⚔ ${boss.coreMonster.power}`
          : remainingFlanks > 0
            ? `🔒 ${remainingFlanks}/${totalFlanks}`
            : `🔒 ${remainingAltars}✦`;
        const nameplateW = coreVulnerable && isPhase2 ? 96 : coreVulnerable ? 58 : 60;
        const nameplateBg = coreVulnerable
          ? coreCanWin
            ? '#052e16'
            : '#450a0a'
          : 'rgba(11, 13, 29, 0.94)';
        const nameplateStroke = coreVulnerable
          ? coreCanWin
            ? '#4ade80'
            : '#ff3b6b'
          : remainingFlanks === 0 && remainingAltars > 0
            ? '#38e4ff'
            : accentStroke;

        return (
          <g
            key={boss.id}
            className={isBossOffscreen ? 'is-offscreen-paused' : undefined}
            transform={`translate(${x}, ${y})`}
            style={{ overflow: 'visible' }}
          >
            {/* Subtle darkened floor backing so the miniature pops sharply against dungeon tiles */}
            <rect
              x="0"
              y="0"
              width={spanPx}
              height={spanPx}
              rx={isBoss ? 12 : 10}
              fill={isPhase2 ? 'rgba(80, 12, 24, 0.42)' : 'rgba(8, 10, 26, 0.34)'}
              stroke={accentStroke}
              strokeOpacity={isPhase2 ? 0.55 : 0.28}
              strokeWidth="1.2"
            />

            {/* Subtle tactical corner brackets (replaces thick closed box) */}
            <g stroke={accentStroke} strokeWidth={isPhase2 ? 3 : 2.4} strokeLinecap="round" fill="none">
              <path d={`M 2 ${cornerLen} L 2 4 Q 2 2 4 2 L ${cornerLen} 2`} />
              <path d={`M ${spanPx - cornerLen} 2 L ${spanPx - 4} 2 Q ${spanPx - 2} 2 ${spanPx - 2} 4 L ${spanPx - 2} ${cornerLen}`} />
              <path d={`M 2 ${spanPx - cornerLen} L 2 ${spanPx - 4} Q 2 ${spanPx - 2} 4 ${spanPx - 2} L ${cornerLen} ${spanPx - 2}`} />
              <path d={`M ${spanPx - cornerLen} ${spanPx - 2} L ${spanPx - 4} ${spanPx - 2} Q ${spanPx - 2} ${spanPx - 2} ${spanPx - 2} ${spanPx - 4} L ${spanPx - 2} ${spanPx - cornerLen}`} />
            </g>

            {/* Flat elliptical ground shadow (zero blur) */}
            <ellipse
              cx={centerPx}
              cy={spanPx - (isBoss ? 22 : 16)}
              rx={spanPx * (isBoss ? 0.38 : 0.36)}
              ry={isBoss ? 15 : 11}
              fill="rgba(4, 6, 18, 0.58)"
            />

            {/* Hover / Active-Targeting highlight ONLY (zero permanent boxes on body at rest!) */}
            {boss.flanks.map((flank) => {
              const ft = grid[flank.row]?.[flank.col];
              if (!ft || !isTileLivingMonster(ft) || !ft.monster) return null;
              const isHighlighted =
                hoveredTileId === ft.id || Boolean(targetedTileIds?.has(ft.id));
              if (!isHighlighted) return null;
              const isTargeted = Boolean(targetedTileIds?.has(ft.id));
              const hlColor = isTargeted
                ? '#fde047'
                : heroPower >= ft.monster.power && ft.monster.revealLevel === 'full'
                  ? '#4ade80'
                  : '#38e4ff';
              return (
                <rect
                  key={`hl-${flank.flankId}`}
                  x={flank.relCol * TILE_PITCH + 2}
                  y={flank.relRow * TILE_PITCH + 2}
                  width={TILE_SIZE - 4}
                  height={TILE_SIZE - 4}
                  rx="10"
                  fill={isTargeted ? 'rgba(253, 224, 71, 0.18)' : 'rgba(56, 228, 255, 0.14)'}
                  stroke={hlColor}
                  strokeWidth="2.4"
                  strokeDasharray={isTargeted ? '5 3' : undefined}
                />
              );
            })}

            {/* Protagonist Giant 2x2 or 3x3 Kurzgesagt SVG Sprite (inline animated for 3x3 Bosses & reworked 2x2 Mini-Bosses) */}
            {isColossalBossVisual(boss.visualId) ? (
              <ColossalBossSvg
                visualId={boss.visualId}
                x={spriteOffset}
                y={spriteY}
                width={spriteSize}
                height={spriteSize}
                opacity={coreVulnerable ? 1 : 0.96}
              />
            ) : isMiniBossVisual(boss.visualId) ? (
              <MiniBossSvg
                visualId={boss.visualId}
                x={spriteOffset}
                y={spriteY}
                width={spriteSize}
                height={spriteSize}
                opacity={coreVulnerable ? 1 : 0.96}
              />
            ) : (
              <image
                href={getMonsterSpritePath(boss.visualId)}
                x={spriteOffset}
                y={spriteY}
                width={spriteSize}
                height={spriteSize}
                preserveAspectRatio="xMidYMid meet"
                opacity={coreVulnerable ? 1 : 0.96}
              />
            )}

            {/* Per-Flank compact outer-corner pills ONLY (no cell frames at rest) */}
            {boss.flanks.map((flank) => {
              const ft = grid[flank.row]?.[flank.col];
              const isLeft = flank.relCol === 0;
              const isTop = flank.relRow === 0;
              const cellX = flank.relCol * TILE_PITCH;
              const cellY = flank.relRow * TILE_PITCH;

              const alive = Boolean(ft && isTileLivingMonster(ft) && ft.monster);
              const mon = alive ? ft!.monster! : null;

              if (!alive) {
                // Discreet destroyed corner marker
                const mx = isLeft ? cellX + 11 : cellX + TILE_SIZE - 11;
                const my = isTop ? cellY + 11 : cellY + TILE_SIZE - 11;
                return (
                  <g key={flank.flankId} transform={`translate(${mx}, ${my})`} opacity="0.88">
                    <circle cx="0" cy="0" r="7.5" fill="rgba(15, 23, 42, 0.9)" stroke="#64748b" strokeWidth="1.4" />
                    <path d="M-3 -3 L3 3 M3 -3 L-3 3" stroke="#cbd5e1" strokeWidth="1.8" strokeLinecap="round" />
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

              // Tuck pill neatly into the outer corner of its flank cell
              const px = isLeft ? cellX + 15 : cellX + TILE_SIZE - 15;
              const py = isTop ? cellY + 11 : cellY + TILE_SIZE - 11;
              const dotOffsetX = isLeft ? 21 : -21;

              return (
                <g key={flank.flankId} transform={`translate(${px}, ${py})`}>
                  <rect
                    x="-14"
                    y="-8.5"
                    width="28"
                    height="17"
                    rx="8.5"
                    fill={badgeBg}
                    stroke={badgeColor}
                    strokeWidth="1.7"
                  />
                  <text
                    x="0"
                    y="3.8"
                    textAnchor="middle"
                    fontFamily="'JetBrains Mono', monospace"
                    fontWeight="800"
                    fontSize="10.5"
                    fill={isShadow ? '#e9d5ff' : '#ffffff'}
                  >
                    {isShadow ? '?' : mon!.power}
                  </text>

                  {/* Tiny flat affix dot next to outer pill */}
                  {isShadow && mon!.hasSpecialTraits && (
                    <circle
                      cx={dotOffsetX}
                      cy="0"
                      r="3.8"
                      fill="#c084fc"
                      stroke="#1e1038"
                      strokeWidth="1.1"
                    />
                  )}
                  {!isShadow &&
                    mon!.abilities.slice(0, 2).map((trait, idx) => (
                      <circle
                        key={`${flank.flankId}-${trait}`}
                        cx={dotOffsetX + (isLeft ? idx * 8.5 : -idx * 8.5)}
                        cy="0"
                        r="3.5"
                        fill={TRAIT_DOT_COLOR[trait] ?? '#fde047'}
                        stroke="#0b0d1d"
                        strokeWidth="1"
                      />
                    ))}
                </g>
              );
            })}

            {/* Footprint Radar Number Badges: compact & placed in free inner/side corners (zero flank overlap) */}
            {Array.from({ length: boss.size }, (_, dr) =>
              Array.from({ length: boss.size }, (_, dc) => {
                const ft = grid[boss.originRow + dr]?.[boss.originCol + dc];
                if (!ft || ft.visibility !== 'revealed') return null;
                if (ft.signals.total <= 0 || ft.signals.color === 'none') return null;

                const isFlankCell = ft.multiTileRef?.role === 'flank';
                const isLeft = dc === 0;
                const isTop = dr === 0;
                const cellX = dc * TILE_PITCH;
                const cellY = dr * TILE_PITCH;

                const signalColorHex = isSporeFogged
                  ? '#cbd5e1'
                  : SIGNAL_PALETTE[ft.signals.color].fill;

                // Flanks put radar badge on the opposite inner corner so it NEVER collides with outer POD/?/✕
                // Body/Core cells use top-right (avoiding bottom-center Core nameplate on bottom-middle cell)
                const bx = isFlankCell
                  ? isLeft
                    ? cellX + TILE_SIZE - 10
                    : cellX + 10
                  : cellX + TILE_SIZE - 10;
                const by = isFlankCell
                  ? isTop
                    ? cellY + TILE_SIZE - 11
                    : cellY + 10
                  : cellY + 10;

                const isTwoDigits = ft.signals.total >= 10;
                const pillW = isTwoDigits ? 22 : 18;
                const pillH = 17;

                return (
                  <g key={`mt-rad-${ft.id}`} transform={`translate(${bx}, ${by})`}>
                    <rect
                      x={-pillW / 2 - 1}
                      y={-pillH / 2 - 1}
                      width={pillW + 2}
                      height={pillH + 2}
                      rx={9.5}
                      fill="rgba(5, 7, 22, 0.9)"
                    />
                    <rect
                      x={-pillW / 2}
                      y={-pillH / 2}
                      width={pillW}
                      height={pillH}
                      rx={8.5}
                      fill="#0c102e"
                      stroke={signalColorHex}
                      strokeWidth="1.9"
                    />
                    <text
                      x="0"
                      y="4.2"
                      textAnchor="middle"
                      fontFamily="'Fredoka', 'Plus Jakarta Sans', sans-serif"
                      fontWeight="800"
                      fontSize="11.5"
                      fill={signalColorHex}
                      stroke="#070a1c"
                      strokeWidth="1.8"
                      paintOrder="stroke fill"
                    >
                      {ft.signals.total}
                    </text>
                  </g>
                );
              }),
            )}

            {/* Compact Core Nameplate docked cleanly at BOTTOM-CENTER border (center of sprite stays 100% open!) */}
            <g transform={`translate(${centerPx}, ${spanPx - 3})`}>
              <rect
                x={-nameplateW / 2 - 1.5}
                y="-11.5"
                width={nameplateW + 3}
                height="23"
                rx="11.5"
                fill="rgba(5, 7, 22, 0.94)"
              />
              <rect
                x={-nameplateW / 2}
                y="-10"
                width={nameplateW}
                height="20"
                rx="10"
                fill={nameplateBg}
                stroke={nameplateStroke}
                strokeWidth="2"
              />
              <text
                x="0"
                y="3.8"
                textAnchor="middle"
                fontFamily="'JetBrains Mono', monospace"
                fontWeight="800"
                fontSize="10.5"
                fill={coreVulnerable ? '#ffffff' : '#fef08a'}
              >
                {nameplateText}
              </text>
            </g>
          </g>
        );
      })}
    </g>
  );
});
