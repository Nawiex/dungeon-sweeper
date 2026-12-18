import { INVENTORY_BALANCE, JOB_BALANCE, PHOENIX_BALANCE } from '../config/balance';
import type { ConsumableItemId, ItemDefinition, ItemId, PassiveItemId } from '../types';

/**
 * Declarative item catalog separating instant Passives from Inventory Consumables.
 * Hito 6B adds rare `phoenix_scroll` (auto-revive on lethal hit in SP/MP, or revive Ghost ally in MP).
 */
export const ITEM_CATALOG: Record<ItemId, ItemDefinition> = {
  // Passives (applied immediately upon stepping on yellow POWERUP tile)
  arcane_shield: {
    id: 'arcane_shield',
    name: 'Escudo Arcano',
    kind: 'passive',
    shortTag: '+1 Escudo',
    description: `Otorga +1 corazón azul temporal (máx. ${JOB_BALANCE.MAX_SHIELD}).`,
    effect: { type: 'add_shield', amount: 1 },
  },
  magic_pouch: {
    id: 'magic_pouch',
    name: 'Bolsa Mágica',
    kind: 'passive',
    shortTag: '+1 Espacio',
    description: 'Expande permanentemente +1 espacio en la barra de inventario.',
    effect: { type: 'add_inventory_slot', amount: 1 },
  },

  // Consumables (stored in bottom inventory hotbar, activated via 1-4+ or click; right-click to drop)
  health_potion: {
    id: 'health_potion',
    name: 'Poción de Vida',
    kind: 'consumable',
    shortTag: `+${INVENTORY_BALANCE.healthPotionHeal} HP`,
    description: `Restaura +${INVENTORY_BALANCE.healthPotionHeal} corazones de vida.`,
    effect: { type: 'heal_hp', amount: INVENTORY_BALANCE.healthPotionHeal },
  },
  mana_potion: {
    id: 'mana_potion',
    name: 'Poción de Maná',
    kind: 'consumable',
    shortTag: `+${INVENTORY_BALANCE.manaPotionRestore} Maná`,
    description: `Recupera +${INVENTORY_BALANCE.manaPotionRestore} puntos de Maná.`,
    effect: { type: 'restore_mana', amount: INVENTORY_BALANCE.manaPotionRestore },
  },
  radar_scroll: {
    id: 'radar_scroll',
    name: 'Pergamino de Radar',
    kind: 'consumable',
    shortTag: 'Radar 3×3',
    description: 'Identifica si los peligros ocultos en un área 3×3 son Trampa o Monstruo.',
    effect: { type: 'radar_scan', radius: INVENTORY_BALANCE.radarScrollRadius },
  },
  power_elixir: {
    id: 'power_elixir',
    name: 'Elixir de Fuerza',
    kind: 'consumable',
    shortTag: `+${INVENTORY_BALANCE.TEMP_POWER_ITEM_BONUS} PWR`,
    description: `Otorga +${INVENTORY_BALANCE.TEMP_POWER_ITEM_BONUS} POWER temporal durante todo el piso actual (no acumulable consigo mismo; coexiste con Power Infusion).`,
    effect: { type: 'temp_power_floor', amount: INVENTORY_BALANCE.TEMP_POWER_ITEM_BONUS },
  },
  clarity_elixir: {
    id: 'clarity_elixir',
    name: 'Elixir de Claridad',
    kind: 'consumable',
    shortTag: `+${INVENTORY_BALANCE.TEMP_PERCEPTION_ITEM_BONUS} PER`,
    description: `Otorga +${INVENTORY_BALANCE.TEMP_PERCEPTION_ITEM_BONUS} PERCEPCIÓN temporal durante todo el piso actual y escanea inmediatamente tu área 3×3 (no acumulable).`,
    effect: {
      type: 'temp_perception_floor',
      amount: INVENTORY_BALANCE.TEMP_PERCEPTION_ITEM_BONUS,
    },
  },
  phoenix_scroll: {
    id: 'phoenix_scroll',
    name: 'Pergamino de Fénix',
    kind: 'consumable',
    shortTag: 'Fénix 3/3',
    description: `Ítem raro: evita automáticamente tu muerte reviviendo con ${PHOENIX_BALANCE.reviveHp} HP y ${PHOENIX_BALANCE.reviveMana} Maná. En Multiplayer también puedes usarlo para revivir a un aliado en Modo Fantasma.`,
    effect: {
      type: 'phoenix_revive',
      reviveHp: PHOENIX_BALANCE.reviveHp,
      reviveMana: PHOENIX_BALANCE.reviveMana,
    },
  },
};

export const PASSIVE_ITEM_IDS: readonly PassiveItemId[] = [
  'arcane_shield',
  'magic_pouch',
];

/** Standard consumable pool (normal frequency). */
export const COMMON_CONSUMABLE_ITEM_IDS: readonly ConsumableItemId[] = [
  'health_potion',
  'mana_potion',
  'radar_scroll',
  'power_elixir',
  'clarity_elixir',
];

export const CONSUMABLE_ITEM_IDS: readonly ConsumableItemId[] = [
  ...COMMON_CONSUMABLE_ITEM_IDS,
  'phoenix_scroll',
];

export function getItemDefinition(id: ItemId): ItemDefinition {
  return ITEM_CATALOG[id];
}
