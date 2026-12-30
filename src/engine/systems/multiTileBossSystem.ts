import {
  AFFIX_BALANCE,
  BOSS_BALANCE,
  COMBAT_BALANCE,
  EQUIPMENT_BALANCE,
  MULTITILE_BALANCE,
} from '../config/balance';
import { getItemDefinition } from '../data/items';
import type { BossArchetype, MiniBossDefinition } from '../data/monsters';
import {
  createBossInstance,
  pickMiniBossForFloor,
  rollProceduralMonsterTraits,
} from '../data/monsters';
import { coordKey, getNeighbors, isInBounds, isTileActiveLava, isTileLivingMonster } from '../grid';
import type { SeededRNG } from '../rng';
import type {
  BiomeId,
  ConsumableItemId,
  Coord,
  EquipmentSlotId,
  FloorMechanicsState,
  HeroState,
  MonsterRevealLevel,
  MonsterTrait,
  MultiTileBossState,
  MultiTileFlankPart,
  RoomRect,
  Tile,
  TileMonsterInstance,
  TrapVariant,
} from '../types';
import { inspectTileWithPerception } from './perceptionSystem';
import { computeRadarSignals } from './radarSystem';
import { recalculateRoomAffixAuras } from './roomAffixSystem';

/**
 * Returns every grid coordinate inside a multi-tile boss's 2x2 or 3x3 footprint.
 */
export function getMultiTileFootprintCoords(boss: Pick<MultiTileBossState, 'originRow' | 'originCol' | 'size'>): Coord[] {
  const coords: Coord[] = [];
  for (let dr = 0; dr < boss.size; dr += 1) {
    for (let dc = 0; dc < boss.size; dc += 1) {
      coords.push({ row: boss.originRow + dr, col: boss.originCol + dc });
    }
  }
  return coords;
}

/**
 * Returns all in-bounds tiles immediately bordering the footprint (orthogonal ring around 2x2/3x3).
 */
export function getMultiTilePerimeterCoords(
  boss: Pick<MultiTileBossState, 'originRow' | 'originCol' | 'size'>,
  rows: number,
  cols: number,
): Coord[] {
  const inside = new Set(getMultiTileFootprintCoords(boss).map(coordKey));
  const result: Coord[] = [];
  const seen = new Set<string>();
  for (let dr = 0; dr < boss.size; dr += 1) {
    for (let dc = 0; dc < boss.size; dc += 1) {
      const r = boss.originRow + dr;
      const c = boss.originCol + dc;
      for (const n of getNeighbors({ row: r, col: c }, rows, cols, 'orthogonal')) {
        const key = coordKey(n);
        if (inside.has(key) || seen.has(key)) continue;
        seen.add(key);
        result.push(n);
      }
    }
  }
  return result;
}

export function cloneMultiTileBosses(
  bosses: readonly MultiTileBossState[] | undefined,
): MultiTileBossState[] | undefined {
  if (!bosses || bosses.length === 0) return undefined;
  return bosses.map((b) => ({
    ...b,
    flanks: b.flanks.map((f) => ({ ...f })),
    coreMonster: {
      ...b.coreMonster,
      abilities: [...b.coreMonster.abilities],
      bossAltarTraits: b.coreMonster.bossAltarTraits
        ? [...b.coreMonster.bossAltarTraits]
        : undefined,
    },
  }));
}

export function findMultiTileBossById(
  bosses: readonly MultiTileBossState[] | undefined,
  bossId: string | undefined,
): MultiTileBossState | undefined {
  if (!bosses || !bossId) return undefined;
  return bosses.find((b) => b.id === bossId);
}

export function findMultiTileBossAtCoord(
  bosses: readonly MultiTileBossState[] | undefined,
  coord: Coord,
): MultiTileBossState | undefined {
  if (!bosses) return undefined;
  return bosses.find(
    (b) =>
      !b.defeated &&
      coord.row >= b.originRow &&
      coord.row < b.originRow + b.size &&
      coord.col >= b.originCol &&
      coord.col < b.originCol + b.size,
  );
}

export function getRemainingFlanksCount(
  boss: MultiTileBossState,
  grid: readonly (readonly Tile[])[],
): number {
  let count = 0;
  for (const flank of boss.flanks) {
    const t = grid[flank.row]?.[flank.col];
    if (t && isTileLivingMonster(t)) {
      count += 1;
    }
  }
  return count;
}

/**
 * Checks whether a multi-tile boss's central Core can currently be damaged/attacked.
 * - While any flank/limb remains alive: strictly invulnerable!
 * - For `BOSS`: also stays invulnerable while any Ritual Altars remain active.
 */
export function isMultiTileCoreVulnerable(
  boss: MultiTileBossState,
  grid: readonly (readonly Tile[])[],
  floorMechanics: FloorMechanicsState,
): boolean {
  if (boss.defeated) return false;
  if (getRemainingFlanksCount(boss, grid) > 0) return false;
  if (boss.kind === 'BOSS' && floorMechanics.ritualAltarsRemaining > 0) return false;
  return true;
}

export function isCoordInsideBossRoom(room: RoomRect, coord: Coord): boolean {
  return (
    coord.row >= room.row &&
    coord.row < room.row + room.height &&
    coord.col >= room.col &&
    coord.col < room.col + room.width
  );
}

/**
 * Places a 2x2 Mini-Boss centered inside `room` (>= 5x5) with guaranteed free walkable perimeter.
 * Uses 2 active Flanks on opposite corners `(0,0)` and `(1,1)`.
 */
export function placeMiniBoss2x2InRoom(
  grid: Tile[][],
  room: RoomRect,
  floor: number,
  biomeId: BiomeId,
  _playerCount: number,
  rng: SeededRNG,
  usedKeys: Set<string>,
  protectedKeys: Set<string>,
  overrideId?: string,
): MultiTileBossState | null {
  if (room.height < 4 || room.width < 4) return null;
  const def: MiniBossDefinition = pickMiniBossForFloor(floor, biomeId, rng, overrideId);

  const originRow = room.row + Math.floor((room.height - 2) / 2);
  const originCol = room.col + Math.floor((room.width - 2) / 2);

  // Verify the entire 2x2 footprint is free & valid
  for (let dr = 0; dr < 2; dr += 1) {
    for (let dc = 0; dc < 2; dc += 1) {
      const r = originRow + dr;
      const c = originCol + dc;
      const t = grid[r]?.[c];
      const key = coordKey({ row: r, col: c });
      if (!t || t.category === 'VOID' || usedKeys.has(key) || protectedKeys.has(key)) {
        return null;
      }
    }
  }

  const bossId = `miniboss-${floor}-${def.id}-${originRow}-${originCol}`;
  const corePower = Math.max(
    COMBAT_BALANCE.minMonsterPower,
    def.power + MULTITILE_BALANCE.minibossCorePowerOffset,
  );
  const coreMonster: TileMonsterInstance = {
    definitionId: def.id,
    name: def.name,
    tier: def.tier,
    power: corePower,
    stealth: Math.max(0, def.stealth - 1),
    damage: def.damage,
    xpReward: def.xpReward,
    visualId: def.visualId,
    idleAnimation: def.idleAnimation,
    animationType: def.animationType,
    abilities: [...def.abilities],
    revealLevel: 'hidden',
    defeated: false,
    isMiniBoss: true,
    isMultiTilePart: true,
    multiTileBossId: bossId,
    multiTileRole: 'core',
    basePower: corePower,
    baseStealth: Math.max(0, def.stealth - 1),
    permanentWeakening: 0,
    hasSpecialTraits: def.abilities.length > 0,
  };

  const flankSpecs = [
    {
      flankId: 'flank-nw',
      labelEs: 'Flanco Superior',
      labelEn: 'Upper Flank',
      relRow: 0,
      relCol: 0,
    },
    {
      flankId: 'flank-se',
      labelEs: 'Flanco Inferior',
      labelEn: 'Lower Flank',
      relRow: 1,
      relCol: 1,
    },
  ];

  const flanks: MultiTileFlankPart[] = [];
  for (const spec of flankSpecs) {
    const r = originRow + spec.relRow;
    const c = originCol + spec.relCol;
    flanks.push({
      flankId: spec.flankId,
      labelEs: spec.labelEs,
      labelEn: spec.labelEn,
      row: r,
      col: c,
      relRow: spec.relRow,
      relCol: spec.relCol,
    });

    const flankTraits: MonsterTrait[] = [];
    if (def.abilities.length > 0 && rng.next() < 0.65) {
      flankTraits.push(def.abilities[0]);
    } else if (floor >= 4 && rng.next() < 0.45) {
      const rolled = rollProceduralMonsterTraits(def.tier, floor, rng);
      if (rolled.length > 0) flankTraits.push(rolled[0]);
    }
    const flankPower = Math.max(
      COMBAT_BALANCE.minMonsterPower,
      def.power + MULTITILE_BALANCE.minibossFlankPowerOffset - (spec.relRow === 0 ? 0 : 1),
    );
    const flankStealth = Math.max(
      1,
      def.stealth + MULTITILE_BALANCE.minibossFlankStealthOffset,
    );

    const tile = grid[r][c];
    tile.category = 'DANGER';
    tile.dangerSubtype = 'MONSTER';
    tile.visibility = 'hidden';
    tile.sealed = false;
    tile.monster = {
      definitionId: def.id,
      name: `${def.name} · ${spec.labelEs}`,
      tier: def.tier,
      power: flankPower,
      stealth: flankStealth,
      damage: def.damage,
      xpReward: Math.max(3, Math.round(def.xpReward * 0.4)),
      visualId: def.visualId,
      idleAnimation: def.idleAnimation,
      animationType: def.animationType,
      abilities: flankTraits,
      revealLevel: 'hidden',
      defeated: false,
      isMiniBoss: true,
      isMultiTilePart: true,
      multiTileBossId: bossId,
      multiTileRole: 'flank',
      multiTileFlankId: spec.flankId,
      flankLabelEs: spec.labelEs,
      flankLabelEn: spec.labelEn,
      basePower: flankPower,
      baseStealth: flankStealth,
      permanentWeakening: 0,
      hasSpecialTraits: flankTraits.length > 0,
    };
    tile.multiTileRef = {
      bossId,
      kind: 'MINIBOSS',
      size: 2,
      role: 'flank',
      flankId: spec.flankId,
      flankLabelEs: spec.labelEs,
      flankLabelEn: spec.labelEn,
    };
    usedKeys.add(coordKey({ row: r, col: c }));
    protectedKeys.add(coordKey({ row: r, col: c }));
  }

  // Remaining 2 cells `(0,1)` and `(1,0)` act as body/core anchors (no separate monster entity)
  for (const rel of [
    { relRow: 0, relCol: 1, role: 'core' as const },
    { relRow: 1, relCol: 0, role: 'body' as const },
  ]) {
    const r = originRow + rel.relRow;
    const c = originCol + rel.relCol;
    const tile = grid[r][c];
    tile.category = 'EMPTY';
    tile.dangerSubtype = undefined;
    tile.monster = undefined;
    tile.visibility = 'hidden';
    tile.multiTileRef = {
      bossId,
      kind: 'MINIBOSS',
      size: 2,
      role: rel.role,
    };
    usedKeys.add(coordKey({ row: r, col: c }));
    protectedKeys.add(coordKey({ row: r, col: c }));
  }

  // Reserve immediate perimeter from stray traps/monsters so Mini-Boss room stays clean and bypassable
  const perimeter = getMultiTilePerimeterCoords(
    { originRow, originCol, size: 2 },
    grid.length,
    grid[0]?.length ?? 0,
  );
  for (const p of perimeter) {
    protectedKeys.add(coordKey(p));
  }

  const bonusXp =
    MULTITILE_BALANCE.minibossBonusXpFlat + def.tier * MULTITILE_BALANCE.minibossBonusXpPerTier;
  const bonusGold =
    MULTITILE_BALANCE.minibossBonusGoldFlat +
    def.tier * MULTITILE_BALANCE.minibossBonusGoldPerTier;

  return {
    id: bossId,
    kind: 'MINIBOSS',
    size: 2,
    definitionId: def.id,
    name: def.name,
    visualId: def.visualId,
    tier: def.tier,
    roomId: room.roomId,
    originRow,
    originCol,
    coreRow: originRow,
    coreCol: originCol + 1,
    phase: 1,
    silhouetteRevealed: false,
    defeated: false,
    flanks,
    coreMonster,
    bonusXp,
    bonusGold,
  };
}

/**
 * Places a 3x3 Colossal Boss centered inside a >= 7x7 BOSS Arena.
 * Four corners hold independent Limb/Flank targets; center `(1,1)` is Core; cardinal edges are Body.
 */
export function placeColossalBoss3x3InArena(
  grid: Tile[][],
  room: RoomRect,
  archetype: BossArchetype,
  floor: number,
  playerCount: number,
  rng: SeededRNG,
  usedKeys: Set<string>,
  protectedKeys: Set<string>,
): MultiTileBossState | null {
  if (room.height < 5 || room.width < 5) return null;

  const originRow = room.row + Math.floor((room.height - 3) / 2);
  const originCol = room.col + Math.floor((room.width - 3) / 2);

  for (let dr = 0; dr < 3; dr += 1) {
    for (let dc = 0; dc < 3; dc += 1) {
      const r = originRow + dr;
      const c = originCol + dc;
      const t = grid[r]?.[c];
      if (!t || t.category === 'VOID' || t.category === 'EXIT') {
        return null;
      }
    }
  }

  const def = archetype.definition;
  const bossId = `boss-${floor}-${def.id}-${originRow}-${originCol}`;
  const coreMonster = createBossInstance(archetype);
  if (playerCount === 1 && coreMonster.bossBasePower !== undefined) {
    coreMonster.bossBasePower = Math.max(
      COMBAT_BALANCE.minMonsterPower,
      coreMonster.bossBasePower + BOSS_BALANCE.BOSS_SP_POWER_OFFSET,
    );
    coreMonster.power =
      coreMonster.bossBasePower + (coreMonster.bossAltarPowerBonus ?? 0);
  }
  coreMonster.isMultiTilePart = true;
  coreMonster.multiTileBossId = bossId;
  coreMonster.multiTileRole = 'core';
  coreMonster.basePower = coreMonster.bossBasePower ?? coreMonster.power;
  coreMonster.baseStealth = coreMonster.bossBaseStealth ?? coreMonster.stealth;

  const phase2CorePower = Math.max(
    MULTITILE_BALANCE.bossPhase2MinCorePower,
    (coreMonster.bossBasePower ?? coreMonster.power) -
      MULTITILE_BALANCE.bossPhase2CorePowerReduction,
  );

  const limbSpecs = [
    {
      flankId: 'limb-nw',
      labelEs: 'Garra Izq.',
      labelEn: 'Left Claw',
      relRow: 0,
      relCol: 0,
    },
    {
      flankId: 'limb-ne',
      labelEs: 'Garra Der.',
      labelEn: 'Right Claw',
      relRow: 0,
      relCol: 2,
    },
    {
      flankId: 'limb-sw',
      labelEs: 'Ala',
      labelEn: 'Wing',
      relRow: 2,
      relCol: 0,
    },
    {
      flankId: 'limb-se',
      labelEs: 'Cola',
      labelEn: 'Tail',
      relRow: 2,
      relCol: 2,
    },
  ];

  const baseCorePower = coreMonster.bossBasePower ?? coreMonster.power;
  const altarPowerBonus = coreMonster.bossAltarPowerBonus ?? 0;
  const baseCoreStealth = coreMonster.bossBaseStealth ?? coreMonster.stealth;
  const altarStealthBonus = coreMonster.bossAltarStealthBonus ?? 0;
  const altarTraits = [...(coreMonster.bossAltarTraits ?? [])];

  const flanks: MultiTileFlankPart[] = [];
  for (let i = 0; i < limbSpecs.length; i += 1) {
    const spec = limbSpecs[i];
    const r = originRow + spec.relRow;
    const c = originCol + spec.relCol;
    flanks.push({
      flankId: spec.flankId,
      labelEs: spec.labelEs,
      labelEn: spec.labelEn,
      row: r,
      col: c,
      relRow: spec.relRow,
      relCol: spec.relCol,
    });

    const flankBasePower = Math.max(
      COMBAT_BALANCE.minMonsterPower,
      baseCorePower + MULTITILE_BALANCE.bossFlankPowerOffset - (i % 2 === 1 ? 0 : 1),
    );
    const flankBaseStealth = Math.max(
      1,
      baseCoreStealth + MULTITILE_BALANCE.bossFlankStealthOffset + (i === 2 ? 1 : 0),
    );

    const extraTraitPool = ['BRUTAL', 'MANA_DRAIN', 'CURSED', 'ARMORED'] as const;
    const flankTraits = [...altarTraits];
    if (flankTraits.length === 0 && rng.next() < 0.5) {
      const pick = extraTraitPool[rng.nextInt(extraTraitPool.length)];
      if (!flankTraits.includes(pick)) flankTraits.push(pick);
    }

    const tile = grid[r][c];
    tile.category = 'DANGER';
    tile.dangerSubtype = 'MONSTER';
    tile.visibility = 'hidden';
    tile.sealed = false;
    tile.monster = {
      definitionId: def.id,
      name: `${def.name} · ${spec.labelEs}`,
      tier: def.tier,
      power: flankBasePower + altarPowerBonus,
      stealth: flankBaseStealth + altarStealthBonus,
      damage: def.damage,
      xpReward: Math.max(5, Math.round(def.xpReward * 0.25)),
      visualId: def.visualId,
      idleAnimation: def.idleAnimation,
      animationType: def.animationType,
      abilities: flankTraits,
      revealLevel: 'hidden',
      defeated: false,
      isBoss: true,
      isMultiTilePart: true,
      multiTileBossId: bossId,
      multiTileRole: 'flank',
      multiTileFlankId: spec.flankId,
      flankLabelEs: spec.labelEs,
      flankLabelEn: spec.labelEn,
      bossBasePower: flankBasePower,
      bossAltarPowerBonus: altarPowerBonus,
      bossAltarPowerCount: coreMonster.bossAltarPowerCount ?? 0,
      bossBaseStealth: flankBaseStealth,
      bossAltarStealthBonus: altarStealthBonus,
      bossAltarTraits: [...altarTraits],
      basePower: flankBasePower,
      baseStealth: flankBaseStealth,
      permanentWeakening: 0,
      hasSpecialTraits: flankTraits.length > 0,
    };
    tile.multiTileRef = {
      bossId,
      kind: 'BOSS',
      size: 3,
      role: 'flank',
      flankId: spec.flankId,
      flankLabelEs: spec.labelEs,
      flankLabelEn: spec.labelEn,
    };
    usedKeys.add(coordKey({ row: r, col: c }));
    protectedKeys.add(coordKey({ row: r, col: c }));
  }

  // Center `(1,1)` is Core; cardinal edges `(0,1), (1,0), (1,2), (2,1)` are Body
  for (let dr = 0; dr < 3; dr += 1) {
    for (let dc = 0; dc < 3; dc += 1) {
      if ((dr === 0 || dr === 2) && (dc === 0 || dc === 2)) continue;
      const r = originRow + dr;
      const c = originCol + dc;
      const role = dr === 1 && dc === 1 ? 'core' : 'body';
      const tile = grid[r][c];
      tile.category = 'EMPTY';
      tile.dangerSubtype = undefined;
      tile.monster = undefined;
      tile.visibility = 'hidden';
      tile.multiTileRef = {
        bossId,
        kind: 'BOSS',
        size: 3,
        role,
      };
      usedKeys.add(coordKey({ row: r, col: c }));
      protectedKeys.add(coordKey({ row: r, col: c }));
    }
  }

  return {
    id: bossId,
    kind: 'BOSS',
    size: 3,
    definitionId: def.id,
    name: def.name,
    visualId: def.visualId,
    tier: def.tier,
    roomId: room.roomId,
    originRow,
    originCol,
    coreRow: originRow + 1,
    coreCol: originCol + 1,
    phase: 1,
    silhouetteRevealed: false,
    defeated: false,
    flanks,
    coreMonster,
    phase2CorePower,
    bonusXp:
      MULTITILE_BALANCE.bossBonusXpFlat + def.xpReward,
    bonusGold:
      MULTITILE_BALANCE.bossBonusGoldFlat +
      def.tier * MULTITILE_BALANCE.bossBonusGoldPerTier,
  };
}

export interface SilhouetteRevealResult {
  revealedBosses: Array<{
    bossId: string;
    bossName: string;
    kind: 'MINIBOSS' | 'BOSS';
    size: 2 | 3;
    roomId: string;
  }>;
  detectedFlanks: Array<{
    heroId: string;
    at: Coord;
    level: 'shadow' | 'full';
    monsterName?: string;
    power?: number;
  }>;
}

/**
 * Reveals a multi-tile boss's giant silhouette the moment any living hero enters its room
 * (or comes within Chebyshev distance 2 of its footprint).
 * Flanks start as Shadow (`?`) and immediately run passive Perception for adjacent heroes!
 */
export function revealMultiTileSilhouettesOnRoomEntry(
  grid: Tile[][],
  bosses: MultiTileBossState[] | undefined,
  heroes: readonly HeroState[],
  getPerception: (h: HeroState) => number,
): SilhouetteRevealResult {
  const revealedBosses: SilhouetteRevealResult['revealedBosses'] = [];
  const detectedFlanks: SilhouetteRevealResult['detectedFlanks'] = [];
  if (!bosses || bosses.length === 0) return { revealedBosses, detectedFlanks };

  for (const boss of bosses) {
    if (boss.defeated) continue;
    const livingNear = heroes.filter((h) => {
      if (h.isGhost) return false;
      const t = grid[h.position.row]?.[h.position.col];
      if (t?.roomId === boss.roomId) return true;
      const inRow =
        h.position.row >= boss.originRow - 2 &&
        h.position.row <= boss.originRow + boss.size + 1;
      const inCol =
        h.position.col >= boss.originCol - 2 &&
        h.position.col <= boss.originCol + boss.size + 1;
      return inRow && inCol;
    });
    if (livingNear.length === 0) continue;

    if (!boss.silhouetteRevealed) {
      boss.silhouetteRevealed = true;
      if (boss.coreMonster.revealLevel === 'hidden') {
        boss.coreMonster.revealLevel = 'shadow';
      }
      for (const coord of getMultiTileFootprintCoords(boss)) {
        const ft = grid[coord.row]?.[coord.col];
        if (!ft) continue;
        ft.visibility = 'revealed';
        ft.sealed = false;
        if (isTileLivingMonster(ft) && ft.monster && ft.monster.revealLevel === 'hidden') {
          ft.monster.revealLevel = 'shadow';
        }
      }
      revealedBosses.push({
        bossId: boss.id,
        bossName: boss.name,
        kind: boss.kind,
        size: boss.size,
        roomId: boss.roomId,
      });
    }

    // Run passive Perception on flanks for heroes standing orthogonally/diagonally adjacent
    for (const hero of livingNear) {
      const effPer = getPerception(hero);
      for (const flank of boss.flanks) {
        const dist = Math.max(
          Math.abs(hero.position.row - flank.row),
          Math.abs(hero.position.col - flank.col),
        );
        if (dist > 1) continue;
        const ft = grid[flank.row]?.[flank.col];
        if (!ft || !isTileLivingMonster(ft) || !ft.monster) continue;
        const check = inspectTileWithPerception(ft, effPer);
        if (check.upgraded && (check.newLevel === 'shadow' || check.newLevel === 'full')) {
          detectedFlanks.push({
            heroId: hero.id,
            at: { row: flank.row, col: flank.col },
            level: check.newLevel,
            monsterName: check.monsterName,
            power: check.power,
          });
        }
      }
    }
  }

  return { revealedBosses, detectedFlanks };
}

/**
 * Strips a destroyed Boss Ritual Altar's buff from BOTH `boss.coreMonster` AND every living
 * flank tile belonging to that 3x3 Colossal Boss.
 */
export function weakenMultiTileBossByAltar(
  grid: Tile[][],
  bosses: MultiTileBossState[] | undefined,
  altar: {
    altarKind: 'strength' | 'veil' | 'trait';
    powerBonus?: number;
    stealthBonus?: number;
    grantedTrait?: MonsterTrait;
  },
): string | null {
  if (!bosses) return null;
  const boss = bosses.find((b) => b.kind === 'BOSS' && !b.defeated);
  if (!boss) return null;

  const stripFromMonster = (mon: TileMonsterInstance) => {
    if (altar.altarKind === 'strength' && altar.powerBonus) {
      const drop = Math.min(altar.powerBonus, mon.bossAltarPowerBonus ?? altar.powerBonus);
      mon.bossAltarPowerBonus = Math.max(0, (mon.bossAltarPowerBonus ?? 0) - drop);
      mon.bossAltarPowerCount = Math.max(0, (mon.bossAltarPowerCount ?? 1) - 1);
      const base =
        boss.phase === 2 && mon.multiTileRole === 'core' && boss.phase2CorePower !== undefined
          ? boss.phase2CorePower
          : (mon.bossBasePower ?? Math.max(1, mon.power - drop));
      mon.power = Math.max(COMBAT_BALANCE.minMonsterPower, base + mon.bossAltarPowerBonus);
      return drop;
    }
    if (altar.altarKind === 'veil' && altar.stealthBonus) {
      const drop = Math.min(altar.stealthBonus, mon.bossAltarStealthBonus ?? altar.stealthBonus);
      mon.bossAltarStealthBonus = Math.max(0, (mon.bossAltarStealthBonus ?? 0) - drop);
      const base = mon.bossBaseStealth ?? Math.max(0, mon.stealth - drop);
      mon.stealth = Math.max(0, base + mon.bossAltarStealthBonus);
      return drop;
    }
    if (altar.altarKind === 'trait' && altar.grantedTrait) {
      mon.bossAltarTraits = (mon.bossAltarTraits ?? []).filter((t) => t !== altar.grantedTrait);
      mon.abilities = mon.abilities.filter((t) => t !== altar.grantedTrait);
      return 1;
    }
    return 0;
  };

  const coreDrop = stripFromMonster(boss.coreMonster);
  for (const flank of boss.flanks) {
    const ft = grid[flank.row]?.[flank.col];
    if (ft && isTileLivingMonster(ft) && ft.monster) {
      stripFromMonster(ft.monster);
    }
  }

  if (altar.altarKind === 'strength') {
    return `${boss.name} -${coreDrop} POD (Núcleo ${boss.coreMonster.power})`;
  }
  if (altar.altarKind === 'veil') {
    return `${boss.name} -${coreDrop} SIG`;
  }
  return `${boss.name} perdió ${altar.grantedTrait}`;
}

export function rollMiniBossRareDrop(
  rng: SeededRNG,
  maxedEquipmentSlots?: readonly EquipmentSlotId[],
): ConsumableItemId {
  const slotMap: Record<EquipmentSlotId, ConsumableItemId> = {
    sword: 'runic_sword',
    lenses: 'arcane_lenses',
    armor: 'runic_armor',
    crown: 'magic_crown',
  };
  const excluded = new Set<ConsumableItemId>(
    (maxedEquipmentSlots ?? []).map((s) => slotMap[s]),
  );
  const candidates = MULTITILE_BALANCE.minibossRareDropPool.filter((id) => !excluded.has(id));
  const pool = candidates.length > 0 ? candidates : ['kings_gem' as const];
  return pool[rng.nextInt(pool.length)];
}

/**
 * Clears the entire 2x2 or 3x3 footprint when a Multi-Tile Boss's Core falls.
 * For Mini-Bosses, drops 1 guaranteed rare item on the Core tile!
 */
export function resolveMultiTileBossKill(
  grid: Tile[][],
  boss: MultiTileBossState,
  rooms: readonly RoomRect[],
  rng: SeededRNG,
  maxedEquipmentSlots?: readonly EquipmentSlotId[],
): {
  xpBonus: number;
  goldBonus: number;
  droppedItemId?: ConsumableItemId;
  droppedItemName?: string;
} {
  boss.defeated = true;
  boss.coreMonster.defeated = true;

  for (const coord of getMultiTileFootprintCoords(boss)) {
    const t = grid[coord.row]?.[coord.col];
    if (!t) continue;
    t.category = 'EMPTY';
    t.dangerSubtype = undefined;
    t.monster = undefined;
    t.multiTileRef = undefined;
    t.visibility = 'revealed';
    t.sealed = false;
    t.disarmed = false;
    t.destroyed = false;
    t.justUnlocked = false;
  }

  let droppedItemId: ConsumableItemId | undefined;
  let droppedItemName: string | undefined;
  if (boss.kind === 'MINIBOSS') {
    droppedItemId = rollMiniBossRareDrop(rng, maxedEquipmentSlots);
    droppedItemName = getItemDefinition(droppedItemId).name;
    const coreTile = grid[boss.coreRow]?.[boss.coreCol];
    if (coreTile) {
      coreTile.droppedItem = droppedItemId;
      coreTile.visibility = 'revealed';
    }
  }

  recalculateRoomAffixAuras(grid, boss.roomId, rooms);
  computeRadarSignals(grid, rooms);

  return {
    xpBonus: boss.bonusXp,
    goldBonus: boss.bonusGold,
    droppedItemId,
    droppedItemName,
  };
}

function findDistinctPushbackCoords(
  grid: Tile[][],
  room: RoomRect,
  needed: number,
  occupiedByOutsidePlayers: Set<string>,
): Coord[] {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const result: Coord[] = [];
  const used = new Set<string>(occupiedByOutsidePlayers);

  const tryAdd = (coord: Coord): boolean => {
    if (!isInBounds(coord, rows, cols)) return false;
    const key = coordKey(coord);
    if (used.has(key)) return false;
    const t = grid[coord.row]?.[coord.col];
    if (!t || t.category === 'VOID' || t.brokenIce || t.multiTileRef) return false;
    if (isTileActiveLava(t)) return false;
    used.add(key);
    result.push(coord);
    return true;
  };

  // Priority 1: actual corridor entrances bordering the Boss Arena
  for (const ent of room.entrances) {
    if (result.length >= needed) break;
    tryAdd(ent);
  }

  // Priority 2: any walkable tile immediately outside room bounds
  if (result.length < needed) {
    for (let c = room.col; c < room.col + room.width && result.length < needed; c += 1) {
      tryAdd({ row: room.row - 1, col: c });
      tryAdd({ row: room.row + room.height, col: c });
    }
    for (let r = room.row; r < room.row + room.height && result.length < needed; r += 1) {
      tryAdd({ row: r, col: room.col - 1 });
      tryAdd({ row: r, col: room.col + room.width });
    }
  }

  // Priority 3: BFS outward from entrances through corridors
  if (result.length < needed) {
    const queue: Coord[] = [...room.entrances];
    const visited = new Set<string>(room.entrances.map(coordKey));
    while (queue.length > 0 && result.length < needed) {
      const curr = queue.shift()!;
      for (const n of getNeighbors(curr, rows, cols, 'orthogonal')) {
        const nk = coordKey(n);
        if (visited.has(nk)) continue;
        visited.add(nk);
        const nt = grid[n.row]?.[n.col];
        if (!nt || nt.category === 'VOID' || isCoordInsideBossRoom(room, n)) continue;
        tryAdd(n);
        if (result.length >= needed) break;
        queue.push(n);
      }
    }
  }

  // Priority 4: fallback to room edge tiles strictly outside footprint
  if (result.length < needed) {
    for (let r = room.row; r < room.row + room.height && result.length < needed; r += 1) {
      for (let c = room.col; c < room.col + room.width && result.length < needed; c += 1) {
        if (r === room.row || r === room.row + room.height - 1 || c === room.col || c === room.col + room.width - 1) {
          tryAdd({ row: r, col: c });
        }
      }
    }
  }

  return result;
}

/**
 * Triggers Phase 2 for a 3x3 Colossal Boss when its 4th limb is defeated:
 * 1. Pushes all living/ghost players inside the Arena onto distinct adjacent entrance/corridor tiles (0 damage, 0 overlap!).
 * 2. Re-fogs walkable Arena floor tiles around the Boss.
 * 3. Regenerates thematic biome hazards (`LAVA` for Red Dragon / Volcanic, `FRAGILE_ICE` for Crystal Dragon / Frozen, special traps elsewhere), BFS-verified so paths to the Boss perimeter remain reachable!
 * 4. Grants `TRAPMASTER` to the Boss and exposes its Core at reduced `phase2CorePower`.
 */
export function triggerBossPhase2(
  grid: Tile[][],
  boss: MultiTileBossState,
  rooms: readonly RoomRect[],
  party: readonly HeroState[],
  biomeId: BiomeId,
  rng: SeededRNG,
): {
  party: HeroState[];
  pushedPlayers: Array<{ heroId: string; to: Coord }>;
  hazardsSpawned: number;
} {
  boss.phase = 2;
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const room = rooms.find((r) => r.roomId === boss.roomId);

  const pushedPlayers: Array<{ heroId: string; to: Coord }> = [];
  let nextParty: HeroState[] = party.map((m) => ({ ...m }));

  if (room) {
    const insideIndices: number[] = [];
    const outsideOccupied = new Set<string>();
    for (let i = 0; i < nextParty.length; i += 1) {
      const member = nextParty[i];
      if (isCoordInsideBossRoom(room, member.position)) {
        insideIndices.push(i);
      } else {
        outsideOccupied.add(coordKey(member.position));
      }
    }

    const targets = findDistinctPushbackCoords(
      grid,
      room,
      insideIndices.length,
      outsideOccupied,
    );

    for (let idx = 0; idx < insideIndices.length; idx += 1) {
      const pIdx = insideIndices[idx];
      const dest = targets[idx];
      if (!dest) continue;
      nextParty[pIdx] = {
        ...nextParty[pIdx],
        position: { ...dest },
        atExitPortal: false,
      };
      const dt = grid[dest.row]?.[dest.col];
      if (dt && dt.category !== 'VOID') {
        dt.visibility = 'revealed';
        dt.sealed = false;
      }
      pushedPlayers.push({ heroId: nextParty[pIdx].id, to: { ...dest } });
    }

    // Re-fog walkable interior Arena tiles outside the 3x3 Boss footprint
    const entranceKeys = new Set<string>(room.entrances.map(coordKey));
    const hazardCandidates: Coord[] = [];

    for (let r = room.row; r < room.row + room.height; r += 1) {
      for (let c = room.col; c < room.col + room.width; c += 1) {
        const t = grid[r][c];
        if (t.category === 'VOID' || t.multiTileRef) continue;
        if (t.category === 'EXIT' || t.category === 'SPECIAL' || t.category === 'MAGIC_WELL') continue;
        const coord = { row: r, col: c };
        const key = coordKey(coord);
        if (entranceKeys.has(key)) continue;

        // Avoid blocking direct cells immediately inside corridor entrances
        const touchesEntrance = room.entrances.some(
          (e) => Math.abs(e.row - r) + Math.abs(e.col - c) <= 1,
        );

        // Preserve any player-dropped items by skipping reset on those tiles
        if (t.droppedItem) continue;
        // Skip tiles currently occupied by a player (if fallback forced inside room)
        if (nextParty.some((m) => m.position.row === r && m.position.col === c)) continue;

        t.category = 'EMPTY';
        t.dangerSubtype = undefined;
        t.trapVariant = undefined;
        t.trapmasterUpgraded = undefined;
        t.monster = undefined;
        t.powerup = undefined;
        t.iceDurability = undefined;
        t.brokenIce = false;
        t.lavaStealth = undefined;
        t.visibility = 'hidden';
        t.sealed = false;
        t.disarmed = false;
        t.destroyed = false;
        t.radarScanned = false;

        if (!touchesEntrance) {
          hazardCandidates.push(coord);
        }
      }
    }

    // Ensure Arena boss can grant TRAPMASTER upgrades
    if (!boss.coreMonster.abilities.includes('TRAPMASTER')) {
      boss.coreMonster.abilities.push('TRAPMASTER');
    }

    const useLava =
      boss.definitionId === 'red_dragon' || biomeId === 'VOLCANIC_ABYSS';
    const useIce =
      boss.definitionId === 'crystal_dragon' || biomeId === 'FROZEN_PEAK';

    const perimeter = getMultiTilePerimeterCoords(boss, rows, cols);
    const perimeterKeys = new Set(perimeter.map(coordKey));

    const canReachBossPerimeter = (blockedKeys: Set<string>): boolean => {
      const starts =
        room.entrances.length > 0
          ? room.entrances
          : [{ row: room.row, col: room.col }];
      const q: Coord[] = [];
      const vis = new Set<string>();
      for (const s of starts) {
        const k = coordKey(s);
        if (!blockedKeys.has(k) && isInBounds(s, rows, cols)) {
          vis.add(k);
          q.push(s);
        }
      }
      while (q.length > 0) {
        const curr = q.shift()!;
        if (perimeterKeys.has(coordKey(curr))) return true;
        for (const n of getNeighbors(curr, rows, cols, 'orthogonal')) {
          const nk = coordKey(n);
          if (vis.has(nk) || blockedKeys.has(nk)) continue;
          const nt = grid[n.row]?.[n.col];
          if (!nt || nt.category === 'VOID' || nt.brokenIce || isTileActiveLava(nt)) continue;
          vis.add(nk);
          q.push(n);
        }
      }
      return false;
    };

    const shuffled = rng.shuffle(hazardCandidates);
    const blockedKeys = new Set<string>();
    let hazardsSpawned = 0;

    // Thematic hazard 1: Lava (Red Dragon / Volcanic Abyss)
    if (useLava) {
      let placedLava = 0;
      for (const coord of shuffled) {
        if (placedLava >= MULTITILE_BALANCE.bossPhase2LavaCount) break;
        const key = coordKey(coord);
        const testBlocked = new Set(blockedKeys);
        testBlocked.add(key);
        if (!canReachBossPerimeter(testBlocked)) continue;
        const t = grid[coord.row][coord.col];
        t.category = 'DANGER';
        t.dangerSubtype = 'LAVA';
        t.lavaStealth = 2;
        blockedKeys.add(key);
        placedLava += 1;
        hazardsSpawned += 1;
      }
    }

    // Thematic hazard 2: Fragile Ice (Crystal Dragon / Frozen Peak)
    if (useIce) {
      let placedIce = 0;
      for (const coord of shuffled) {
        if (placedIce >= MULTITILE_BALANCE.bossPhase2IceCount) break;
        const t = grid[coord.row][coord.col];
        if (t.category !== 'EMPTY') continue;
        const key = coordKey(coord);
        const testBlocked = new Set(blockedKeys);
        testBlocked.add(key);
        if (!canReachBossPerimeter(testBlocked)) continue;
        t.iceDurability = 3;
        t.brokenIce = false;
        blockedKeys.add(key);
        placedIce += 1;
        hazardsSpawned += 1;
      }
    }

    // Special Arena Traps (powered up by Boss TRAPMASTER!)
    const targetTraps =
      MULTITILE_BALANCE.bossPhase2HazardCount.min +
      rng.nextInt(
        MULTITILE_BALANCE.bossPhase2HazardCount.max -
          MULTITILE_BALANCE.bossPhase2HazardCount.min +
          1,
      );
    const trapVariants: readonly TrapVariant[] = AFFIX_BALANCE.trapmasterVariants;
    let placedTraps = 0;
    for (const coord of shuffled) {
      if (placedTraps >= targetTraps) break;
      const t = grid[coord.row][coord.col];
      if (t.category !== 'EMPTY' || t.iceDurability) continue;
      t.category = 'DANGER';
      t.dangerSubtype = 'TRAP';
      t.trapVariant = trapVariants[rng.nextInt(trapVariants.length)];
      t.trapmasterUpgraded = true;
      placedTraps += 1;
      hazardsSpawned += 1;
    }

    // Expose Boss Core with lowered Phase 2 POWER
    if (boss.phase2CorePower !== undefined) {
      boss.coreMonster.bossBasePower = boss.phase2CorePower;
      boss.coreMonster.power = Math.max(
        MULTITILE_BALANCE.bossPhase2MinCorePower,
        boss.phase2CorePower + (boss.coreMonster.bossAltarPowerBonus ?? 0),
      );
    }
    boss.coreMonster.revealLevel = 'full';
    boss.coreMonster.hasSpecialTraits = boss.coreMonster.abilities.length > 0;
    boss.silhouetteRevealed = true;

    recalculateRoomAffixAuras(grid, boss.roomId, rooms);
    computeRadarSignals(grid, rooms);

    return { party: nextParty, pushedPlayers, hazardsSpawned };
  }

  // Fallback if room metadata absent
  if (!boss.coreMonster.abilities.includes('TRAPMASTER')) {
    boss.coreMonster.abilities.push('TRAPMASTER');
  }
  boss.coreMonster.revealLevel = 'full';
  return { party: nextParty, pushedPlayers, hazardsSpawned: 0 };
}

/**
 * Helper to check whether a monster carries a multi-tile / boss immunity to Stun & Banish.
 */
export function isMonsterStunOrBanishImmune(monster: TileMonsterInstance): boolean {
  return Boolean(monster.isBoss || monster.isMiniBoss || monster.isMultiTilePart);
}

/**
 * Checks whether a tile is safe from Shadow Cloak stopping inside a multi-tile boss body.
 */
export function isMultiTileBodyTile(tile: Tile): boolean {
  return Boolean(tile.multiTileRef);
}

export function getBossRevealLevel(boss: MultiTileBossState): MonsterRevealLevel {
  return boss.silhouetteRevealed ? boss.coreMonster.revealLevel : 'hidden';
}

export function formatPhase2RoomCheck(boss: MultiTileBossState): boolean {
  return boss.kind === 'BOSS' && boss.phase === 2 && !boss.defeated;
}

export function ensureEquipmentMinDrop(
  dropId: ConsumableItemId,
  maxedSlots?: readonly EquipmentSlotId[],
): ConsumableItemId {
  if (!maxedSlots || maxedSlots.length === 0) return dropId;
  const maxSet = new Set(maxedSlots);
  if (dropId === 'runic_sword' && maxSet.has('sword')) return 'kings_gem';
  if (dropId === 'arcane_lenses' && maxSet.has('lenses')) return 'kings_gem';
  if (dropId === 'runic_armor' && maxSet.has('armor')) return 'kings_gem';
  if (dropId === 'magic_crown' && maxSet.has('crown')) return 'kings_gem';
  void EQUIPMENT_BALANCE;
  return dropId;
}
