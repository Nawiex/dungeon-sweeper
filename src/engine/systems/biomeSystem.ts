import {
  ALL_BIOME_IDS,
  BIOME_ALTAR_DEFAULT_NAMES,
  BIOME_BALANCE,
  BIOME_TIER_RANGES_BY_FLOOR,
  DISABLEABLE_BIOME_EFFECTS,
  getBiomeTierRangeForFloor,
} from '../config/biomeBalance';
import type { SeededRNG } from '../rng';
import type {
  BiomeId,
  BiomeRoomEffect,
  BiomeTier,
  Coord,
  FloorConfig,
  GameEvent,
  MirrorDirection,
  RoomRect,
  Tile,
} from '../types';

export function getMirrorSourceCoord(coord: Coord, dir: MirrorDirection): Coord {
  switch (dir) {
    case 'N':
      return { row: coord.row - 1, col: coord.col };
    case 'S':
      return { row: coord.row + 1, col: coord.col };
    case 'E':
      return { row: coord.row, col: coord.col + 1 };
    case 'W':
      return { row: coord.row, col: coord.col - 1 };
  }
}

export function coordDeltaToMirrorDir(from: Coord, to: Coord): MirrorDirection | null {
  const dr = to.row - from.row;
  const dc = to.col - from.col;
  if (Math.abs(dr) + Math.abs(dc) !== 1) return null;
  if (dr === -1) return 'N';
  if (dr === 1) return 'S';
  if (dc === 1) return 'E';
  if (dc === -1) return 'W';
  return null;
}

export function rollFloorBiomeAndTier(
  floor: number,
  floorConfig: FloorConfig | undefined,
  rng: SeededRNG,
): { biomeId: BiomeId; biomeTier: BiomeTier } {
  const biomeId: BiomeId =
    floorConfig?.biomeId ?? ALL_BIOME_IDS[rng.nextInt(ALL_BIOME_IDS.length)];

  if (floorConfig?.biomeTier !== undefined) {
    return { biomeId, biomeTier: floorConfig.biomeTier };
  }

  const [minTier, maxTier] = getBiomeTierRangeForFloor(floor);
  let biomeTier: BiomeTier = minTier;

  if (floor >= 16) {
    biomeTier = rng.next() < BIOME_TIER_RANGES_BY_FLOOR.endlessTier6Chance ? 6 : 5;
  } else {
    biomeTier = (minTier + rng.nextInt(maxTier - minTier + 1)) as BiomeTier;
  }

  return { biomeId, biomeTier };
}

export function isDisableableBiomeEffect(effect: BiomeRoomEffect): boolean {
  return DISABLEABLE_BIOME_EFFECTS.has(effect);
}

export function getRoomById(
  rooms: readonly RoomRect[],
  roomId: string | null | undefined,
): RoomRect | undefined {
  if (!roomId) return undefined;
  return rooms.find((r) => r.roomId === roomId);
}

export function getRoomEffects(room: RoomRect | undefined): readonly BiomeRoomEffect[] {
  if (!room) return [];
  if (room.biomeEffects && room.biomeEffects.length > 0) {
    return room.biomeEffects;
  }
  return room.biomeEffect ? [room.biomeEffect] : [];
}

export function roomHasActiveBiomeEffect(
  room: RoomRect | undefined,
  effect: BiomeRoomEffect,
): boolean {
  if (!room || !room.effectActive) return false;
  return getRoomEffects(room).includes(effect);
}

/**
 * Returns the active Mana cost surcharge (`+1 MP`) when `heroPosition` stands
 * inside a room affected by an active `SILENCE_ZONE`.
 */
export function getHeroManaCostSurcharge(
  grid: readonly (readonly Tile[])[],
  rooms: readonly RoomRect[],
  heroPosition: Coord,
): number {
  const tile = grid[heroPosition.row]?.[heroPosition.col];
  if (!tile?.roomId) return 0;
  const room = getRoomById(rooms, tile.roomId);
  return roomHasActiveBiomeEffect(room, 'SILENCE_ZONE')
    ? BIOME_BALANCE.silenceZone.extraManaCost
    : 0;
}

export function getBiomeAltarName(effect: BiomeRoomEffect): string {
  return BIOME_ALTAR_DEFAULT_NAMES[effect] ?? 'Altar de Sala';
}

/**
 * Decrements `iceDurability` on `from` when a living hero steps off it onto another tile.
 * Marks `brokenIce = true` when durability reaches `0`.
 */
export function crackFragileIceOnDeparture(
  grid: Tile[][],
  from: Coord,
  to: Coord,
  heroId?: string,
): GameEvent | null {
  if (from.row === to.row && from.col === to.col) return null;
  const fromTile = grid[from.row]?.[from.col];
  if (!fromTile || fromTile.iceDurability === undefined || fromTile.iceDurability <= 0) {
    return null;
  }
  const nextUses = Math.max(0, fromTile.iceDurability - 1);
  fromTile.iceDurability = nextUses;
  const broken = nextUses <= 0;
  if (broken) {
    fromTile.brokenIce = true;
  }
  return {
    type: 'ice_cracked',
    at: { ...from },
    heroId,
    remainingUses: nextUses,
    broken,
  };
}

/**
 * Deactivates a `biome_altar`'s target room (`effectActive = false`), cloning `rooms`
 * immutably so `state_delta` detects and broadcasts `metaDelta.rooms`.
 */
export function deactivateBiomeAltarRoom(
  rooms: readonly RoomRect[],
  tile: Tile,
): { nextRooms: RoomRect[]; targetRoomId: string; effect: BiomeRoomEffect; altarName: string } | null {
  if (
    tile.category !== 'SPECIAL' ||
    !tile.specialFeature ||
    tile.specialFeature.kind !== 'biome_altar' ||
    tile.specialFeature.activated
  ) {
    return null;
  }
  const { targetRoomId, effect, name } = tile.specialFeature;
  tile.specialFeature = { ...tile.specialFeature, activated: true };
  tile.collected = true;
  const nextRooms = rooms.map((r) =>
    r.roomId === targetRoomId ? { ...r, effectActive: false } : r,
  );
  return {
    nextRooms,
    targetRoomId,
    effect,
    altarName: name,
  };
}
