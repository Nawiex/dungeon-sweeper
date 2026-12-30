import { EQUIPMENT_BALANCE, INVENTORY_BALANCE, JOB_BALANCE, PHOENIX_BALANCE } from '../config/balance';
import { getItemDefinition } from '../data/items';
import {
  coordKey,
  getNeighbors,
  isInBounds,
  isTileActiveDanger,
} from '../grid';
import type {
  ConsumableItemId,
  Coord,
  EquipmentSlotId,
  EquipmentTier,
  HeroState,
  LevelUpChoice,
  PassiveItemId,
  Tile,
} from '../types';
import { getEffectivePerception } from './combatSystem';
import { runPerceptionDetection } from './perceptionSystem';
import type { DetectedMonsterEntry } from './perceptionSystem';
import {
  createEmptyEquipment,
  getNextStatCapRaiseLevel,
  isPermanentStatAtCap,
} from './progressionSystem';

/** Compacts an inventory array, stripping any null/undefined holes cleanly. */
export function sanitizeInventory(
  inventory: readonly (ConsumableItemId | null | undefined)[] | undefined | null,
): ConsumableItemId[] {
  if (!Array.isArray(inventory)) return [];
  return inventory.filter((item): item is ConsumableItemId => Boolean(item));
}

/** Safe count of occupied inventory slots (ignores any nullish holes). */
export function getUsedInventorySlots(hero: Pick<HeroState, 'inventory'>): number {
  return sanitizeInventory(hero.inventory).length;
}

export function hasInventorySpace(hero: HeroState): boolean {
  return getUsedInventorySlots(hero) < hero.inventorySlots;
}

export function addConsumableToInventory(
  hero: HeroState,
  itemId: ConsumableItemId,
): { hero: HeroState; added: boolean } {
  const cleanInv = sanitizeInventory(hero.inventory);
  if (cleanInv.length >= hero.inventorySlots) {
    return {
      hero: cleanInv.length !== hero.inventory.length ? { ...hero, inventory: cleanInv } : hero,
      added: false,
    };
  }
  return {
    hero: {
      ...hero,
      inventory: [...cleanInv, itemId],
    },
    added: true,
  };
}

/**
 * Applies an immediate passive item effect to hero state (respecting MAX_SHIELD cap).
 */
export function applyPassiveItem(hero: HeroState, itemId: PassiveItemId): HeroState {
  const def = getItemDefinition(itemId);
  const effect = def.effect;

  switch (effect.type) {
    case 'add_shield':
      return {
        ...hero,
        shield: Math.min(JOB_BALANCE.MAX_SHIELD, hero.shield + effect.amount),
      };
    case 'add_inventory_slot':
      return {
        ...hero,
        inventorySlots: Math.min(
          INVENTORY_BALANCE.maxSlotsCap,
          hero.inventorySlots + effect.amount,
        ),
      };
    default:
      return hero;
  }
}

/**
 * Checks if a hero who just hit 0 HP carries a Phoenix Scroll (`phoenix_scroll`).
 * If so, consumes 1 scroll automatically and revives immediately with 3 HP & 3 Mana
 * (capped to maxHp / maxMana if smaller, or exact 3 if max is larger).
 */
export function tryConsumePhoenixAutoRevive(hero: HeroState): {
  revived: boolean;
  hero: HeroState;
  hp: number;
  mana: number;
} {
  if (hero.hp > 0) {
    return { revived: false, hero, hp: hero.hp, mana: hero.mana };
  }
  const cleanInv = sanitizeInventory(hero.inventory);
  const idx = cleanInv.indexOf('phoenix_feather');
  if (idx === -1) {
    return { revived: false, hero, hp: hero.hp, mana: hero.mana };
  }

  const nextInventory = cleanInv.filter((_, i) => i !== idx);
  const hp = Math.min(hero.maxHp, PHOENIX_BALANCE.reviveHp);
  const mana = Math.min(hero.maxMana, PHOENIX_BALANCE.reviveMana);

  return {
    revived: true,
    hero: {
      ...hero,
      hp,
      mana,
      isGhost: false,
      isCursed: false,
      isBlinded: false,
      inventory: nextInventory,
    },
    hp,
    mana,
  };
}

/**
 * Finds the nearest walkable, safe, unoccupied tile via BFS from `origin` for Phoenix ally revival.
 */
export function findNearestSafeReviveTile(
  grid: readonly (readonly Tile[])[],
  origin: Coord,
  occupiedKeys: ReadonlySet<string>,
): Coord | null {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const visited = new Set<string>([coordKey(origin)]);
  const queue: Coord[] = [origin];

  while (queue.length > 0) {
    const current = queue.shift()!;
    const key = coordKey(current);
    const tile = grid[current.row]?.[current.col];

    if (
      tile &&
      tile.category !== 'VOID' &&
      !isTileActiveDanger(tile) &&
      !occupiedKeys.has(key)
    ) {
      return current;
    }

    for (const next of getNeighbors(current, rows, cols, 'octagonal')) {
      const nextKey = coordKey(next);
      if (visited.has(nextKey)) continue;
      if (grid[next.row][next.col].category === 'VOID') continue;
      visited.add(nextKey);
      queue.push(next);
    }
  }

  return null;
}

export type DropConsumableResult =
  | { dropped: false; reason: 'empty_slot' | 'tile_occupied' | 'invalid_tile' | 'ghost_mode' }
  | {
      dropped: true;
      hero: HeroState;
      itemId: ConsumableItemId;
      itemName: string;
    };

/**
 * Drops a consumable from `slotIndex` onto the hero's current tile (`tile.droppedItem`).
 * Strictly requires a revealed, safe, non-EXIT tile without an existing dropped item or uncollected powerup.
 * Dropped item is NOT re-picked immediately; only collected when a living hero enters from another tile.
 */
export function dropConsumableFromSlot(
  hero: HeroState,
  grid: Tile[][],
  slotIndex: number,
): DropConsumableResult {
  if (hero.isGhost) {
    return { dropped: false, reason: 'ghost_mode' };
  }
  const cleanInv = sanitizeInventory(hero.inventory);
  if (slotIndex < 0 || slotIndex >= cleanInv.length) {
    return { dropped: false, reason: 'empty_slot' };
  }

  const tile = grid[hero.position.row]?.[hero.position.col];
  if (!tile || tile.category === 'VOID' || tile.visibility !== 'revealed') {
    return { dropped: false, reason: 'invalid_tile' };
  }
  if (
    tile.category === 'EXIT' ||
    tile.category === 'MAGIC_WELL' ||
    tile.category === 'SPECIAL' ||
    isTileActiveDanger(tile) ||
    tile.droppedItem !== undefined ||
    (tile.category === 'POWERUP' && !tile.collected)
  ) {
    return { dropped: false, reason: 'tile_occupied' };
  }

  const itemId = cleanInv[slotIndex];
  const def = getItemDefinition(itemId);
  tile.droppedItem = itemId;

  return {
    dropped: true,
    hero: {
      ...hero,
      inventory: cleanInv.filter((_, idx) => idx !== slotIndex),
    },
    itemId,
    itemName: def.name,
  };
}

export interface SpawnedPendingDrop {
  at: Coord;
  itemId: ConsumableItemId;
  itemName: string;
}

/**
 * Hito 6.1: Flushes a hero's `pendingFloorDrops` (consumables picked at Campfire/Start when
 * inventory was full) onto the hero's spawn tile or nearest free revealed/safe non-EXIT tile.
 * Respects anti-immediate-pickup because hero is already standing on spawn.
 */
export function flushPendingFloorDropsForHero(
  hero: HeroState,
  grid: Tile[][],
): { hero: HeroState; spawned: SpawnedPendingDrop[] } {
  if (!hero.pendingFloorDrops || hero.pendingFloorDrops.length === 0) {
    return { hero, spawned: [] };
  }

  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const spawned: SpawnedPendingDrop[] = [];

  const isDropEligible = (coord: Coord): boolean => {
    const t = grid[coord.row]?.[coord.col];
    if (!t) return false;
    if (t.category === 'VOID' || t.category === 'EXIT') return false;
    if (t.droppedItem) return false;
    if (isTileActiveDanger(t)) return false;
    return true;
  };

  const findDropCoord = (origin: Coord): Coord | null => {
    if (isDropEligible(origin)) return origin;
    const queue: Coord[] = [origin];
    const visited = new Set<string>([coordKey(origin)]);

    while (queue.length > 0) {
      const current = queue.shift()!;
      for (const n of getNeighbors(current, rows, cols, 'orthogonal')) {
        const key = coordKey(n);
        if (visited.has(key)) continue;
        visited.add(key);
        const t = grid[n.row]?.[n.col];
        if (!t || t.category === 'VOID') continue;
        if (isDropEligible(n)) return n;
        queue.push(n);
      }
    }
    return null;
  };

  const remaining: ConsumableItemId[] = [];
  for (const itemId of hero.pendingFloorDrops) {
    const dropCoord = findDropCoord(hero.position);
    if (!dropCoord) {
      remaining.push(itemId);
      continue;
    }
    const tile = grid[dropCoord.row][dropCoord.col];
    tile.droppedItem = itemId;
    if (tile.visibility === 'hidden') {
      tile.visibility = 'revealed';
    }
    const def = getItemDefinition(itemId);
    spawned.push({ at: dropCoord, itemId, itemName: def.name });
  }

  return {
    hero: {
      ...hero,
      pendingFloorDrops: remaining,
    },
    spawned,
  };
}

export type ConsumableUseResult =
  | {
      used: false;
      reason:
        | 'empty_slot'
        | 'full_hp'
        | 'full_mana'
        | 'full_hp_and_mana'
        | 'max_shield'
        | 'already_active'
        | 'no_fallen_allies'
        | 'no_cleanse_targets'
        | 'no_status_ailments'
        | 'no_venom_targets'
        | 'no_dispel_targets'
        | 'no_banish_targets'
        | 'equipment_max_tier'
        | 'missing_stat_choice'
        | 'stat_cap_reached';
      itemName?: string;
      stat?: LevelUpChoice;
      capLevel?: number;
    }
  | {
      used: true;
      hero: HeroState;
      itemId: ConsumableItemId;
      itemName: string;
      detail: string;
      detected?: DetectedMonsterEntry[];
      upgradedEquipment?: { slot: EquipmentSlotId; newTier: EquipmentTier };
    };

/**
 * Consumes an item from `slotIndex` in the hero's inventory hotbar.
 * (Active Phoenix ally revival in Multiplayer is handled via `usePhoenixScrollOnAlly` in `coopEngine`.)
 */
export function useConsumableFromSlot(
  hero: HeroState,
  grid: Tile[][],
  slotIndex: number,
  statChoice?: LevelUpChoice,
): ConsumableUseResult {
  const cleanInv = sanitizeInventory(hero.inventory);
  if (slotIndex < 0 || slotIndex >= cleanInv.length) {
    return { used: false, reason: 'empty_slot' };
  }

  const itemId = cleanInv[slotIndex];
  const def = getItemDefinition(itemId);
  const nextInventory = cleanInv.filter((_, idx) => idx !== slotIndex);

  if (def.effect.type === 'phoenix_revive') {
    return { used: false, reason: 'no_fallen_allies', itemName: def.name };
  }

  if (def.effect.type === 'venom_weaken') {
    return { used: false, reason: 'no_venom_targets', itemName: def.name };
  }

  if (def.effect.type === 'dispel_scroll') {
    return { used: false, reason: 'no_dispel_targets', itemName: def.name };
  }

  if (def.effect.type === 'banish_monster') {
    return { used: false, reason: 'no_banish_targets', itemName: def.name };
  }

  if (def.effect.type === 'recover_hp_mana') {
    if (hero.hp >= hero.maxHp && hero.mana >= hero.maxMana) {
      return { used: false, reason: 'full_hp_and_mana', itemName: def.name };
    }
    const nextHp = Math.min(hero.maxHp, hero.hp + def.effect.hpAmount);
    const nextMana = Math.min(hero.maxMana, hero.mana + def.effect.manaAmount);
    const hpGained = nextHp - hero.hp;
    const mpGained = nextMana - hero.mana;
    const parts: string[] = [];
    if (hpGained > 0) parts.push(`+${hpGained} HP`);
    if (mpGained > 0) parts.push(`+${mpGained} MP`);
    return {
      used: true,
      hero: {
        ...hero,
        hp: nextHp,
        mana: nextMana,
        inventory: nextInventory,
      },
      itemId,
      itemName: def.name,
      detail: parts.join(' y '),
    };
  }

  if (def.effect.type === 'upgrade_equipment') {
    const slot = def.effect.slot;
    const currentEquipment = hero.equipment ?? createEmptyEquipment();
    const currentTier = currentEquipment[slot] ?? 0;
    if (currentTier >= EQUIPMENT_BALANCE.MAX_TIER) {
      return { used: false, reason: 'equipment_max_tier', itemName: def.name };
    }
    const newTier = (currentTier + 1) as EquipmentTier;
    const roman = newTier === 1 ? 'I' : newTier === 2 ? 'II' : 'III';
    return {
      used: true,
      hero: {
        ...hero,
        equipment: {
          ...currentEquipment,
          [slot]: newTier,
        },
        inventory: nextInventory,
      },
      itemId,
      itemName: def.name,
      detail: `Tier ${roman} (Tope +${newTier})`,
      upgradedEquipment: { slot, newTier },
    };
  }

  if (def.effect.type === 'kings_gem_choice') {
    if (!statChoice) {
      return { used: false, reason: 'missing_stat_choice', itemName: def.name };
    }
    const amount = def.effect.amount;
    if (isPermanentStatAtCap(hero, statChoice, hero.level)) {
      return {
        used: false,
        reason: 'stat_cap_reached',
        itemName: def.name,
        stat: statChoice,
        capLevel: getNextStatCapRaiseLevel(hero.level),
      };
    }

    let nextHero: HeroState = { ...hero, inventory: nextInventory };
    let detail = '';
    let detected: DetectedMonsterEntry[] | undefined;

    if (statChoice === 'power') {
      nextHero = { ...nextHero, power: nextHero.power + amount };
      detail = `+${amount} PODER permanente`;
    } else if (statChoice === 'perception') {
      nextHero = { ...nextHero, perception: nextHero.perception + amount };
      detected = runPerceptionDetection(grid, nextHero.position, getEffectivePerception(nextHero));
      detail = `+${amount} PERCEPCIÓN permanente`;
    } else if (statChoice === 'vitality') {
      const nextMaxHp = nextHero.maxHp + amount;
      const nextHp = nextHero.isGhost ? nextHero.hp : Math.min(nextMaxHp, nextHero.hp + amount);
      nextHero = { ...nextHero, maxHp: nextMaxHp, hp: nextHp };
      detail = `+${amount} HP Máx permanente`;
    } else {
      const nextMaxMana = nextHero.maxMana + amount;
      const nextMana = nextHero.isGhost
        ? nextHero.mana
        : Math.min(nextMaxMana, nextHero.mana + amount);
      nextHero = { ...nextHero, maxMana: nextMaxMana, mana: nextMana };
      detail = `+${amount} MP Máx permanente`;
    }

    return {
      used: true,
      hero: nextHero,
      itemId,
      itemName: def.name,
      detail,
      detected,
    };
  }

  if (def.effect.type === 'cleanse_self') {
    if (!hero.isCursed && !hero.isBlinded) {
      return { used: false, reason: 'no_status_ailments', itemName: def.name };
    }
    const detail =
      hero.isCursed && hero.isBlinded
        ? 'Maldición y Ceguera eliminadas'
        : hero.isBlinded
          ? 'Ceguera eliminada'
          : 'Maldición eliminada';
    return {
      used: true,
      hero: {
        ...hero,
        isCursed: false,
        isBlinded: false,
        inventory: nextInventory,
      },
      itemId,
      itemName: def.name,
      detail,
    };
  }

  if (def.effect.type === 'add_shield') {
    if (hero.shield >= JOB_BALANCE.MAX_SHIELD) {
      return { used: false, reason: 'max_shield', itemName: def.name };
    }
    const nextShield = Math.min(JOB_BALANCE.MAX_SHIELD, hero.shield + def.effect.amount);
    return {
      used: true,
      hero: {
        ...hero,
        shield: nextShield,
        inventory: nextInventory,
      },
      itemId,
      itemName: def.name,
      detail: `+${nextShield - hero.shield} Escudo`,
    };
  }

  if (def.effect.type === 'heal_hp') {
    if (hero.hp >= hero.maxHp) {
      return { used: false, reason: 'full_hp', itemName: def.name };
    }
    const nextHp = Math.min(hero.maxHp, hero.hp + def.effect.amount);
    return {
      used: true,
      hero: {
        ...hero,
        hp: nextHp,
        inventory: nextInventory,
      },
      itemId,
      itemName: def.name,
      detail: `+${nextHp - hero.hp} HP`,
    };
  }

  if (def.effect.type === 'restore_mana') {
    if (hero.mana >= hero.maxMana) {
      return { used: false, reason: 'full_mana', itemName: def.name };
    }
    const nextMana = Math.min(hero.maxMana, hero.mana + def.effect.amount);
    return {
      used: true,
      hero: {
        ...hero,
        mana: nextMana,
        inventory: nextInventory,
      },
      itemId,
      itemName: def.name,
      detail: `+${nextMana - hero.mana} Maná`,
    };
  }

  if (def.effect.type === 'temp_power_floor') {
    if (hero.powerElixirActive) {
      return { used: false, reason: 'already_active', itemName: def.name };
    }
    const amount = def.effect.amount;
    return {
      used: true,
      hero: {
        ...hero,
        itemTempPowerBonus: amount,
        powerElixirActive: true,
        inventory: nextInventory,
      },
      itemId,
      itemName: def.name,
      detail: `+${amount} POWER durante este piso`,
    };
  }

  if (def.effect.type === 'temp_perception_floor') {
    if (hero.clarityElixirActive) {
      return { used: false, reason: 'already_active', itemName: def.name };
    }
    const amount = def.effect.amount;
    const nextHero: HeroState = {
      ...hero,
      itemTempPerceptionBonus: amount,
      clarityElixirActive: true,
      inventory: nextInventory,
    };
    const effectivePer = getEffectivePerception(nextHero);
    const detected = runPerceptionDetection(grid, nextHero.position, effectivePer);
    const detNote =
      detected.length > 0
        ? ` · ${detected.length} enemigo${detected.length > 1 ? 's' : ''} detectado${detected.length > 1 ? 's' : ''}`
        : '';

    return {
      used: true,
      hero: nextHero,
      itemId,
      itemName: def.name,
      detail: `+${amount} PER durante este piso${detNote}`,
      detected,
    };
  }

  if (def.effect.type === 'permanent_stat') {
    const { stat, amount } = def.effect;
    if (isPermanentStatAtCap(hero, stat, hero.level)) {
      return {
        used: false,
        reason: 'stat_cap_reached',
        itemName: def.name,
        stat,
        capLevel: getNextStatCapRaiseLevel(hero.level),
      };
    }

    let nextHero: HeroState = {
      ...hero,
      inventory: nextInventory,
    };
    let detail = '';
    let detected: DetectedMonsterEntry[] | undefined;

    if (stat === 'power') {
      nextHero = { ...nextHero, power: nextHero.power + amount };
      detail = `+${amount} POWER permanente`;
    } else if (stat === 'perception') {
      nextHero = { ...nextHero, perception: nextHero.perception + amount };
      detected = runPerceptionDetection(grid, nextHero.position, getEffectivePerception(nextHero));
      detail = `+${amount} PERCEPCIÓN permanente`;
    } else if (stat === 'vitality') {
      const nextMaxHp = nextHero.maxHp + amount;
      const nextHp = nextHero.isGhost ? nextHero.hp : Math.min(nextMaxHp, nextHero.hp + amount);
      nextHero = { ...nextHero, maxHp: nextMaxHp, hp: nextHp };
      detail = `+${amount} HP Máx permanente`;
    } else {
      const nextMaxMana = nextHero.maxMana + amount;
      const nextMana = nextHero.isGhost
        ? nextHero.mana
        : Math.min(nextMaxMana, nextHero.mana + amount);
      nextHero = { ...nextHero, maxMana: nextMaxMana, mana: nextMana };
      detail = `+${amount} MP Máx permanente`;
    }

    return {
      used: true,
      hero: nextHero,
      itemId,
      itemName: def.name,
      detail,
      detected,
    };
  }

  if (def.effect.type === 'radar_scan') {
    const radius = def.effect.radius;
    const rows = grid.length;
    const cols = grid[0]?.length ?? 0;
    let dangersIdentified = 0;

    for (let dRow = -radius; dRow <= radius; dRow += 1) {
      for (let dCol = -radius; dCol <= radius; dCol += 1) {
        const coord = {
          row: hero.position.row + dRow,
          col: hero.position.col + dCol,
        };
        if (!isInBounds(coord, rows, cols)) continue;
        const tile = grid[coord.row][coord.col];
        if (tile.category === 'VOID' || tile.visibility !== 'hidden') continue;
        tile.radarScanned = true;
        if (isTileActiveDanger(tile)) {
          dangersIdentified += 1;
        }
      }
    }

    return {
      used: true,
      hero: {
        ...hero,
        inventory: nextInventory,
      },
      itemId,
      itemName: def.name,
      detail:
        dangersIdentified > 0
          ? `${dangersIdentified} peligro${dangersIdentified > 1 ? 's' : ''} escaneado${dangersIdentified > 1 ? 's' : ''}`
          : 'Área 3×3 despejada',
    };
  }

  return { used: false, reason: 'empty_slot' };
}
