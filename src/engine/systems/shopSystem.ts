import {
  EQUIPMENT_BALANCE,
  GOLD_BALANCE,
  MAX_INVENTORY_SLOTS,
  PHOENIX_BALANCE,
  SHOP_BALANCE,
} from '../config/balance';
import type { ShopCatalogEntry } from '../config/balance';
import { getItemDefinition } from '../data/items';
import type { SeededRNG } from '../rng';
import type {
  ConsumableItemId,
  EquipmentSlotId,
  HeroState,
  ShopOffer,
} from '../types';
import { addConsumableToInventory, sanitizeInventory } from './inventorySystem';

export function getItemShopPrice(itemId: ConsumableItemId): number {
  return SHOP_BALANCE.ITEM_PRICES[itemId] ?? 20;
}

export function getItemSellPrice(itemId: ConsumableItemId): number {
  const buyPrice = getItemShopPrice(itemId);
  return Math.max(1, Math.floor(buyPrice * GOLD_BALANCE.SELL_PRICE_RATIO));
}

function getEquipmentSlotForItem(itemId: ConsumableItemId | undefined): EquipmentSlotId | null {
  if (!itemId) return null;
  const def = getItemDefinition(itemId);
  return def.effect.type === 'upgrade_equipment' ? def.effect.slot : null;
}

function pickWeightedShopEntry(
  pool: readonly ShopCatalogEntry[],
  rng: SeededRNG,
): ShopCatalogEntry | null {
  if (pool.length === 0) return null;
  const totalWeight = pool.reduce((sum, entry) => sum + entry.weight, 0);
  if (totalWeight <= 0) return pool[0];
  let roll = rng.next() * totalWeight;
  for (const entry of pool) {
    roll -= entry.weight;
    if (roll <= 0) return entry;
  }
  return pool[pool.length - 1];
}

function catalogEntryKey(entry: ShopCatalogEntry): string {
  return entry.kind === 'consumable' && entry.itemId ? `c:${entry.itemId}` : `k:${entry.kind}`;
}

function isCatalogEntryEligibleForHero(
  entry: ShopCatalogEntry,
  floor: number,
  hero: Pick<HeroState, 'isGhost' | 'inventorySlots' | 'equipment'>,
): boolean {
  if (floor < entry.minFloor) return false;
  if (hero.isGhost && entry.kind === 'rest_heal') return false;
  if (entry.kind === 'magic_pouch' && hero.inventorySlots >= MAX_INVENTORY_SLOTS) return false;
  const equipSlot = getEquipmentSlotForItem(entry.itemId);
  if (equipSlot && (hero.equipment?.[equipSlot] ?? 0) >= EQUIPMENT_BALANCE.MAX_TIER) return false;
  return true;
}

function toShopOffer(entry: ShopCatalogEntry, index: number, floor: number): ShopOffer {
  return {
    offerId: `shop-f${floor}-${index}-${entry.itemId ?? entry.kind}`,
    kind: entry.kind,
    itemId: entry.itemId,
    lockpicksAmount: entry.lockpicksAmount,
    price: entry.price,
    sold: false,
  };
}

/**
 * Generates a personal Merchant Shop assortment between floors (`OFFER_COUNT = 6`).
 * - Filtered by `nextFloor` tier (`minFloor`), player inventory slot cap, and Runic Equipment Tier III cap.
 * - Guarantees a `phoenix_scroll` offer when the player is in Ghost Mode so they can buy their own revive.
 * - Mixes common (2), uncommon (2), and rare/epic/legendary (2) slots for tactical variety.
 */
export function rollShopOffers(
  rng: SeededRNG,
  nextFloor: number,
  hero: Pick<HeroState, 'isGhost' | 'inventorySlots' | 'equipment'>,
): ShopOffer[] {
  const safeFloor = Math.max(1, nextFloor);
  const offers: ShopOffer[] = [];
  const usedKeys = new Set<string>();

  if (hero.isGhost) {
    offers.push({
      offerId: `shop-f${safeFloor}-ghost-phoenix`,
      kind: 'consumable',
      itemId: 'phoenix_feather',
      price: SHOP_BALANCE.ITEM_PRICES.phoenix_feather,
      sold: false,
      isGhostPhoenixGuarantee: true,
    });
    usedKeys.add('c:phoenix_feather');
  }

  const eligible = SHOP_BALANCE.CATALOG.filter(
    (entry) =>
      isCatalogEntryEligibleForHero(entry, safeFloor, hero) &&
      !usedKeys.has(catalogEntryKey(entry)),
  );

  const pickFromBucket = (
    bucket: ShopCatalogEntry['tierBucket'],
    count: number,
  ): void => {
    for (let i = 0; i < count && offers.length < SHOP_BALANCE.OFFER_COUNT; i += 1) {
      const bucketPool = eligible.filter(
        (entry) => entry.tierBucket === bucket && !usedKeys.has(catalogEntryKey(entry)),
      );
      const chosen = pickWeightedShopEntry(bucketPool, rng);
      if (!chosen) break;
      usedKeys.add(catalogEntryKey(chosen));
      offers.push(toShopOffer(chosen, offers.length, safeFloor));
    }
  };

  pickFromBucket('common', 2);
  pickFromBucket('uncommon', 2);

  // v0.14.2: Strictly max 1 Epic/Legendary offer per shop (Ghost guarantee already counts as that slot!)
  const epicChance = SHOP_BALANCE.getEpicSlotChance(safeFloor);
  if (
    !hero.isGhost &&
    SHOP_BALANCE.MAX_EPIC_OFFERS_PER_SHOP > 0 &&
    epicChance > 0 &&
    rng.next() < epicChance
  ) {
    pickFromBucket('epic_legendary', 1);
  }

  // Remaining slots fill strictly from 'rare' (never overflowing into 'epic_legendary')
  const remainingRareTarget = Math.max(0, SHOP_BALANCE.OFFER_COUNT - offers.length);
  if (remainingRareTarget > 0) {
    pickFromBucket('rare', remainingRareTarget);
  }

  // Backfill strictly from non-epic pools ('common' | 'uncommon' | 'rare')
  const nonEpicPool = eligible.filter((entry) => entry.tierBucket !== 'epic_legendary');
  while (offers.length < SHOP_BALANCE.OFFER_COUNT) {
    const remaining = nonEpicPool.filter((entry) => !usedKeys.has(catalogEntryKey(entry)));
    const chosen = pickWeightedShopEntry(remaining, rng);
    if (!chosen) break;
    usedKeys.add(catalogEntryKey(chosen));
    offers.push(toShopOffer(chosen, offers.length, safeFloor));
  }

  return offers;
}

export type ShopBuyBlockReason =
  | 'insufficient_gold'
  | 'inventory_full'
  | 'already_sold'
  | 'equipment_max_tier'
  | 'max_inventory_slots'
  | 'shop_ready_locked'
  | 'not_in_shop';

export type ShopBuyResult =
  | { ok: false; reason: ShopBuyBlockReason }
  | {
      ok: true;
      hero: HeroState;
      offer: ShopOffer;
      label: string;
      price: number;
      ghostPhoenixQueued: boolean;
    };

export function buyShopOfferForHero(hero: HeroState, offerId: string): ShopBuyResult {
  if (hero.shopReady) {
    return { ok: false, reason: 'shop_ready_locked' };
  }
  const offerIdx = hero.shopInventory.findIndex((o) => o.offerId === offerId);
  if (offerIdx === -1) {
    return { ok: false, reason: 'not_in_shop' };
  }
  const offer = hero.shopInventory[offerIdx];
  if (offer.sold) {
    return { ok: false, reason: 'already_sold' };
  }
  if (hero.gold < offer.price) {
    return { ok: false, reason: 'insufficient_gold' };
  }

  let updatedHero: HeroState = {
    ...hero,
    gold: hero.gold - offer.price,
  };
  let label = '';
  let ghostPhoenixQueued = false;

  if (offer.kind === 'lockpicks') {
    const amount = offer.lockpicksAmount ?? SHOP_BALANCE.LOCKPICK_BUNDLE_AMOUNT;
    updatedHero.lockpicks += amount;
    label = `+${amount} Ganzúas`;
  } else if (offer.kind === 'rest_heal') {
    updatedHero.hp = Math.min(updatedHero.maxHp, updatedHero.hp + SHOP_BALANCE.REST_HEAL_HP);
    updatedHero.mana = Math.min(updatedHero.maxMana, updatedHero.mana + SHOP_BALANCE.REST_HEAL_MANA);
    label = `+${SHOP_BALANCE.REST_HEAL_HP} HP / +${SHOP_BALANCE.REST_HEAL_MANA} MP`;
  } else if (offer.kind === 'magic_pouch') {
    if (hero.inventorySlots >= MAX_INVENTORY_SLOTS) {
      return { ok: false, reason: 'max_inventory_slots' };
    }
    updatedHero.inventorySlots = Math.min(MAX_INVENTORY_SLOTS, updatedHero.inventorySlots + 1);
    label = getItemDefinition('magic_pouch').name;
  } else if (offer.kind === 'consumable' && offer.itemId) {
    const def = getItemDefinition(offer.itemId);
    label = def.name;

    if (def.effect.type === 'upgrade_equipment') {
      const currentTier = hero.equipment?.[def.effect.slot] ?? 0;
      if (currentTier >= EQUIPMENT_BALANCE.MAX_TIER) {
        return { ok: false, reason: 'equipment_max_tier' };
      }
    }

    // Special Ghost revival rule: buying a Phoenix Feather while dead consumes it directly
    // to auto-revive at the start of the next floor (even if inventory is full!).
    if (hero.isGhost && offer.itemId === 'phoenix_feather') {
      updatedHero.pendingPhoenixShopRevive = true;
      ghostPhoenixQueued = true;
    } else {
      const added = addConsumableToInventory(updatedHero, offer.itemId);
      if (!added.added) {
        return { ok: false, reason: 'inventory_full' };
      }
      updatedHero = added.hero;
    }
  } else {
    return { ok: false, reason: 'not_in_shop' };
  }

  const nextOffers = hero.shopInventory.map((entry, i) =>
    i === offerIdx ? { ...entry, sold: true } : entry,
  );
  updatedHero.shopInventory = nextOffers;

  return {
    ok: true,
    hero: updatedHero,
    offer: nextOffers[offerIdx],
    label,
    price: offer.price,
    ghostPhoenixQueued,
  };
}

export type ShopSellResult =
  | { ok: false; reason: 'empty_slot' | 'shop_ready_locked' }
  | {
      ok: true;
      hero: HeroState;
      itemId: ConsumableItemId;
      itemName: string;
      goldEarned: number;
    };

export function sellInventorySlotInShopForHero(
  hero: HeroState,
  slotIndex: number,
): ShopSellResult {
  if (hero.shopReady) {
    return { ok: false, reason: 'shop_ready_locked' };
  }
  const cleanInv = sanitizeInventory(hero.inventory);
  if (slotIndex < 0 || slotIndex >= cleanInv.length) {
    return { ok: false, reason: 'empty_slot' };
  }

  const itemId = cleanInv[slotIndex];
  const def = getItemDefinition(itemId);
  const goldEarned = getItemSellPrice(itemId);
  const nextInventory = cleanInv.filter((_, idx) => idx !== slotIndex);

  return {
    ok: true,
    hero: {
      ...hero,
      inventory: nextInventory,
      gold: hero.gold + goldEarned,
    },
    itemId,
    itemName: def.name,
    goldEarned,
  };
}

/**
 * Consumes a pending Phoenix Feather purchased in the Shop by a Ghost hero,
 * reviving them at the start of the next floor with 3 HP / 3 MP (capped to max stats).
 */
export function applyPendingShopPhoenixRevive(hero: HeroState): {
  revived: boolean;
  hero: HeroState;
} {
  if (!hero.pendingPhoenixShopRevive) {
    return { revived: false, hero };
  }
  return {
    revived: true,
    hero: {
      ...hero,
      isGhost: false,
      hp: Math.min(hero.maxHp, PHOENIX_BALANCE.reviveHp),
      mana: Math.min(hero.maxMana, PHOENIX_BALANCE.reviveMana),
      isCursed: false,
      isBlinded: false,
      pendingPhoenixShopRevive: false,
    },
  };
}
