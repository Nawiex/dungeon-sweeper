import { AFFIX_BALANCE, COMBAT_BALANCE } from '../config/balance';
import { BIOME_BALANCE } from '../config/biomeBalance';
import { isTileActiveTrap, isTileLivingMonster } from '../grid';
import type { Coord, MonsterTrait, RoomRect, Tile, TileMonsterInstance, TrapVariant } from '../types';
import { getRoomById, roomHasActiveBiomeEffect } from './biomeSystem';

export const INDIVIDUAL_AFFIXES: readonly MonsterTrait[] = ['ELITE', 'CHAMPION'];

export const ROOM_AURA_AFFIXES: readonly MonsterTrait[] = [
  'COMMANDER',
  'AMBUSHER',
  'TRAPMASTER',
  'AVATAR',
];

export const NEW_MONSTER_AFFIXES: readonly MonsterTrait[] = [
  ...INDIVIDUAL_AFFIXES,
  ...ROOM_AURA_AFFIXES,
];

export function isIndividualAffix(trait: MonsterTrait): boolean {
  return trait === 'ELITE' || trait === 'CHAMPION';
}

export function isRoomAuraAffix(trait: MonsterTrait): boolean {
  return (
    trait === 'COMMANDER' ||
    trait === 'AMBUSHER' ||
    trait === 'TRAPMASTER' ||
    trait === 'AVATAR'
  );
}

export interface MonsterStatBreakdown {
  basePower: number;
  baseStealth: number;
  permanentWeakening: number;
  affixPowerBonus: number;
  commanderPowerBonus: number;
  avatarPowerBonus: number;
  altarPowerBonus: number;
  ambusherStealthBonus: number;
  biomeStealthBonus: number;
  effectivePower: number;
  effectiveStealth: number;
  hasCommanderInRoom: boolean;
  hasAmbusherInRoom: boolean;
  hasTrapmasterInRoom: boolean;
  roomAlliesCount: number;
}

export interface RoomAuraRecalcResult {
  weakenedMonsters: number;
  revertedTraps: number;
  stealthDropped: boolean;
  affectedRoomIds: string[];
}

function getIndividualAffixPowerBonus(abilities: readonly MonsterTrait[]): number {
  if (abilities.includes('CHAMPION')) return AFFIX_BALANCE.championPowerBonus;
  if (abilities.includes('ELITE')) return AFFIX_BALANCE.elitePowerBonus;
  return 0;
}

function pickDeterministicTrapmasterVariant(tile: Tile): TrapVariant {
  const pool = AFFIX_BALANCE.trapmasterVariants;
  const idx = Math.abs(tile.row * 7 + tile.col * 13 + tile.runeVariant) % pool.length;
  return pool[idx];
}

function computeNonBossBreakdownInRoom(
  monster: TileMonsterInstance,
  roomLivingMonsters: ReadonlyArray<{ coord: Coord; monster: TileMonsterInstance }>,
  selfCoord: Coord,
  hasOvergrowthBiome = false,
): MonsterStatBreakdown {
  const basePower = monster.basePower ?? monster.power;
  const baseStealth = monster.baseStealth ?? monster.stealth;
  const permanentWeakening = monster.permanentWeakening ?? 0;
  const affixPowerBonus = getIndividualAffixPowerBonus(monster.abilities);
  const altarPowerBonus = monster.altarMinionPowerBonus ?? 0;

  let hasOtherCommander = false;
  let hasOtherAmbusher = false;
  let hasTrapmaster = false;
  let otherAlliesCount = 0;

  for (const entry of roomLivingMonsters) {
    const isSelf = entry.coord.row === selfCoord.row && entry.coord.col === selfCoord.col;
    if (entry.monster.abilities.includes('TRAPMASTER')) {
      hasTrapmaster = true;
    }
    if (!isSelf) {
      otherAlliesCount += 1;
      if (entry.monster.abilities.includes('COMMANDER')) {
        hasOtherCommander = true;
      }
      if (entry.monster.abilities.includes('AMBUSHER')) {
        hasOtherAmbusher = true;
      }
    }
  }

  const commanderPowerBonus = hasOtherCommander ? AFFIX_BALANCE.commanderAuraPowerBonus : 0;
  const avatarPowerBonus = monster.abilities.includes('AVATAR')
    ? otherAlliesCount * AFFIX_BALANCE.avatarPowerPerAlly
    : 0;
  const ambusherStealthBonus = hasOtherAmbusher ? AFFIX_BALANCE.ambusherAuraStealthBonus : 0;
  const biomeStealthBonus = hasOvergrowthBiome ? BIOME_BALANCE.overgrowth.stealthBonus : 0;

  const effectivePower = Math.max(
    COMBAT_BALANCE.minMonsterPower,
    basePower +
      affixPowerBonus +
      commanderPowerBonus +
      avatarPowerBonus +
      altarPowerBonus -
      permanentWeakening,
  );
  const effectiveStealth = Math.max(0, baseStealth + ambusherStealthBonus + biomeStealthBonus);

  return {
    basePower,
    baseStealth,
    permanentWeakening,
    affixPowerBonus,
    commanderPowerBonus,
    avatarPowerBonus,
    altarPowerBonus,
    ambusherStealthBonus,
    biomeStealthBonus,
    effectivePower,
    effectiveStealth,
    hasCommanderInRoom: hasOtherCommander || monster.abilities.includes('COMMANDER'),
    hasAmbusherInRoom: hasOtherAmbusher || monster.abilities.includes('AMBUSHER'),
    hasTrapmasterInRoom: hasTrapmaster,
    roomAlliesCount: otherAlliesCount,
  };
}

/**
 * Pure helper computing live effective POWER/STEALTH breakdown for any monster tile.
 */
export function getMonsterStatBreakdown(
  grid: readonly (readonly Tile[])[],
  coord: Coord,
  monster: TileMonsterInstance,
  rooms?: readonly RoomRect[],
): MonsterStatBreakdown {
  if (monster.isBoss) {
    const altarPowerBonus = monster.bossAltarPowerBonus ?? 0;
    const basePower = monster.bossBasePower ?? Math.max(1, monster.power - altarPowerBonus);
    const altarStealthBonus = monster.bossAltarStealthBonus ?? 0;
    const baseStealth = monster.bossBaseStealth ?? Math.max(0, monster.stealth - altarStealthBonus);
    return {
      basePower,
      baseStealth,
      permanentWeakening: 0,
      affixPowerBonus: 0,
      commanderPowerBonus: 0,
      avatarPowerBonus: 0,
      altarPowerBonus,
      ambusherStealthBonus: 0,
      biomeStealthBonus: 0,
      effectivePower: monster.power,
      effectiveStealth: monster.stealth,
      hasCommanderInRoom: false,
      hasAmbusherInRoom: false,
      hasTrapmasterInRoom: false,
      roomAlliesCount: 0,
    };
  }

  const tile = grid[coord.row]?.[coord.col];
  const roomId = tile?.roomId ?? null;

  if (!roomId) {
    const basePower = monster.basePower ?? monster.power;
    const baseStealth = monster.baseStealth ?? monster.stealth;
    const permanentWeakening = monster.permanentWeakening ?? 0;
    const affixPowerBonus = getIndividualAffixPowerBonus(monster.abilities);
    const altarPowerBonus = monster.altarMinionPowerBonus ?? 0;
    return {
      basePower,
      baseStealth,
      permanentWeakening,
      affixPowerBonus,
      commanderPowerBonus: 0,
      avatarPowerBonus: 0,
      altarPowerBonus,
      ambusherStealthBonus: 0,
      biomeStealthBonus: 0,
      effectivePower: Math.max(
        COMBAT_BALANCE.minMonsterPower,
        basePower + affixPowerBonus + altarPowerBonus - permanentWeakening,
      ),
      effectiveStealth: Math.max(0, baseStealth),
      hasCommanderInRoom: false,
      hasAmbusherInRoom: false,
      hasTrapmasterInRoom: false,
      roomAlliesCount: 0,
    };
  }

  const roomLivingMonsters: Array<{ coord: Coord; monster: TileMonsterInstance }> = [];
  for (let r = 0; r < grid.length; r += 1) {
    const rowTiles = grid[r];
    for (let c = 0; c < rowTiles.length; c += 1) {
      const t = rowTiles[c];
      if (t.roomId === roomId && isTileLivingMonster(t) && t.monster) {
        roomLivingMonsters.push({ coord: { row: r, col: c }, monster: t.monster });
      }
    }
  }

  const room = rooms ? getRoomById(rooms, roomId) : undefined;
  const hasOvergrowth = roomHasActiveBiomeEffect(room, 'OVERGROWTH');
  return computeNonBossBreakdownInRoom(monster, roomLivingMonsters, coord, hasOvergrowth);
}

/**
 * Pure helper returning effective live POWER of a monster considering individual affixes,
 * COMMANDER/AVATAR room auras, Minor Ritual Altars, and permanent weakening.
 */
export function getEffectiveMonsterPower(
  grid: readonly (readonly Tile[])[],
  coord: Coord,
  monster: TileMonsterInstance,
): number {
  return getMonsterStatBreakdown(grid, coord, monster).effectivePower;
}

/**
 * Pure helper returning effective live STEALTH of a monster considering AMBUSHER room aura.
 */
export function getEffectiveMonsterStealth(
  grid: readonly (readonly Tile[])[],
  coord: Coord,
  monster: TileMonsterInstance,
  rooms?: readonly RoomRect[],
): number {
  return getMonsterStatBreakdown(grid, coord, monster, rooms).effectiveStealth;
}

/**
 * Synchronizes `monster.power`, `monster.stealth`, affix breakdown metadata, and
 * `TRAPMASTER` temporary trap upgrades across `targetRoomId` (or the entire grid when omitted).
 * Mutates only tiles whose derived values actually change so `state_delta` stays minimal.
 */
export function recalculateRoomAffixAuras(
  grid: Tile[][],
  targetRoomId?: string | null,
  rooms?: readonly RoomRect[],
): RoomAuraRecalcResult {
  let weakenedMonsters = 0;
  let revertedTraps = 0;
  let stealthDropped = false;
  const affectedRoomIdSet = new Set<string>();

  const rows = grid.length;
  const livingByRoom = new Map<string, Array<{ coord: Coord; tile: Tile; monster: TileMonsterInstance }>>();
  const corridorMonsters: Array<{ tile: Tile; monster: TileMonsterInstance }> = [];
  const trapsByRoom = new Map<string, Tile[]>();
  const roomsWithBossBody = new Set<string>();

  for (let r = 0; r < rows; r += 1) {
    const rowTiles = grid[r];
    for (let c = 0; c < rowTiles.length; c += 1) {
      const tile = rowTiles[c];
      const roomId = tile.roomId ?? null;

      if (targetRoomId !== undefined && roomId !== targetRoomId) {
        continue;
      }

      if (roomId && tile.multiTileRef?.kind === 'BOSS') {
        roomsWithBossBody.add(roomId);
      }

      if (isTileLivingMonster(tile) && tile.monster) {
        if (roomId) {
          let list = livingByRoom.get(roomId);
          if (!list) {
            list = [];
            livingByRoom.set(roomId, list);
          }
          list.push({ coord: { row: r, col: c }, tile, monster: tile.monster });
        } else {
          corridorMonsters.push({ tile, monster: tile.monster });
        }
      }

      if (roomId && isTileActiveTrap(tile)) {
        let traps = trapsByRoom.get(roomId);
        if (!traps) {
          traps = [];
          trapsByRoom.set(roomId, traps);
        }
        traps.push(tile);
      }
    }
  }

  // Gather all roomIds touched by monsters or traps
  const roomIdsToProcess = new Set<string>([
    ...livingByRoom.keys(),
    ...trapsByRoom.keys(),
  ]);
  if (targetRoomId) {
    roomIdsToProcess.add(targetRoomId);
  }

  for (const roomId of roomIdsToProcess) {
    const living = livingByRoom.get(roomId) ?? [];
    const hasTrapmaster = living.some((entry) =>
      entry.monster.abilities.includes('TRAPMASTER'),
    );
    const roomObj = rooms ? getRoomById(rooms, roomId) : undefined;
    const hasOvergrowth = roomObj
      ? roomHasActiveBiomeEffect(roomObj, 'OVERGROWTH')
      : false;

    // 1. Update living non-boss monsters in this room
    for (const entry of living) {
      const mon = entry.monster;
      if (mon.isBoss) continue;

      const prevPower = mon.power;
      const prevStealth = mon.stealth;
      const effectiveOvergrowth =
        roomObj !== undefined ? hasOvergrowth : (mon.biomeStealthBonus ?? 0) > 0;
      const breakdown = computeNonBossBreakdownInRoom(
        mon,
        living,
        entry.coord,
        effectiveOvergrowth,
      );

      if (breakdown.effectivePower < prevPower) {
        weakenedMonsters += 1;
        affectedRoomIdSet.add(roomId);
      }
      if (breakdown.effectiveStealth < prevStealth) {
        stealthDropped = true;
        affectedRoomIdSet.add(roomId);
      }

      const changed =
        mon.basePower !== breakdown.basePower ||
        mon.baseStealth !== breakdown.baseStealth ||
        mon.permanentWeakening !== breakdown.permanentWeakening ||
        mon.affixPowerBonus !== breakdown.affixPowerBonus ||
        mon.commanderPowerBonus !== breakdown.commanderPowerBonus ||
        mon.avatarPowerBonus !== breakdown.avatarPowerBonus ||
        mon.ambusherStealthBonus !== breakdown.ambusherStealthBonus ||
        mon.biomeStealthBonus !== breakdown.biomeStealthBonus ||
        mon.power !== breakdown.effectivePower ||
        mon.stealth !== breakdown.effectiveStealth;

      if (changed) {
        mon.basePower = breakdown.basePower;
        mon.baseStealth = breakdown.baseStealth;
        mon.permanentWeakening = breakdown.permanentWeakening;
        mon.affixPowerBonus = breakdown.affixPowerBonus;
        mon.commanderPowerBonus = breakdown.commanderPowerBonus;
        mon.avatarPowerBonus = breakdown.avatarPowerBonus;
        mon.ambusherStealthBonus = breakdown.ambusherStealthBonus;
        mon.biomeStealthBonus = breakdown.biomeStealthBonus;
        mon.power = breakdown.effectivePower;
        mon.stealth = breakdown.effectiveStealth;
        mon.hasSpecialTraits = mon.abilities.length > 0;
        affectedRoomIdSet.add(roomId);
      }
    }

    // 2. Update active traps in this room (TRAPMASTER upgrade / revert)
    const traps = trapsByRoom.get(roomId) ?? [];
    for (const trapTile of traps) {
      if (hasTrapmaster) {
        if (!trapTile.trapVariant || trapTile.trapVariant === 'NORMAL') {
          trapTile.trapVariant = pickDeterministicTrapmasterVariant(trapTile);
          trapTile.trapmasterUpgraded = true;
          affectedRoomIdSet.add(roomId);
        }
      } else if (trapTile.trapmasterUpgraded && !roomsWithBossBody.has(roomId)) {
        trapTile.trapVariant = 'NORMAL';
        trapTile.trapmasterUpgraded = false;
        revertedTraps += 1;
        affectedRoomIdSet.add(roomId);
      }
    }
  }

  // 3. Ensure corridor / non-room living non-boss monsters carry zero room aura bonuses
  for (const entry of corridorMonsters) {
    const mon = entry.monster;
    if (mon.isBoss) continue;
    const basePower = mon.basePower ?? mon.power;
    const baseStealth = mon.baseStealth ?? mon.stealth;
    const permanentWeakening = mon.permanentWeakening ?? 0;
    const affixPowerBonus = getIndividualAffixPowerBonus(mon.abilities);
    const altarPowerBonus = mon.altarMinionPowerBonus ?? 0;
    const effectivePower = Math.max(
      COMBAT_BALANCE.minMonsterPower,
      basePower + affixPowerBonus + altarPowerBonus - permanentWeakening,
    );
    const effectiveStealth = Math.max(0, baseStealth);

    if (effectivePower < mon.power) weakenedMonsters += 1;
    if (effectiveStealth < mon.stealth) stealthDropped = true;

    mon.basePower = basePower;
    mon.baseStealth = baseStealth;
    mon.permanentWeakening = permanentWeakening;
    mon.affixPowerBonus = affixPowerBonus;
    mon.commanderPowerBonus = 0;
    mon.avatarPowerBonus = 0;
    mon.ambusherStealthBonus = 0;
    mon.power = effectivePower;
    mon.stealth = effectiveStealth;
    mon.hasSpecialTraits = mon.abilities.length > 0;
  }

  return {
    weakenedMonsters,
    revertedTraps,
    stealthDropped,
    affectedRoomIds: Array.from(affectedRoomIdSet),
  };
}
