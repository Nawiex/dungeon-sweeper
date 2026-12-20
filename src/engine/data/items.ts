import { INVENTORY_BALANCE, JOB_BALANCE, PHOENIX_BALANCE } from '../config/balance';
import type {
  ConsumableItemId,
  ItemDefinition,
  ItemId,
  PassiveItemId,
  PermanentScrollItemId,
} from '../types';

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
    rarity: 'uncommon',
    shortTag: '+1 Escudo',
    description: `Otorga +1 escudo azul temporal que absorbe daño y bloquea efectos negativos (Maldición/Ceguera/Drenaje, máx. ${JOB_BALANCE.MAX_SHIELD}).`,
    effect: { type: 'add_shield', amount: 1 },
  },
  magic_pouch: {
    id: 'magic_pouch',
    name: 'Bolsa Mágica',
    kind: 'passive',
    rarity: 'rare',
    shortTag: '+1 Espacio',
    description: 'Expande permanentemente +1 espacio en la barra de inventario (máx. 8).',
    effect: { type: 'add_inventory_slot', amount: 1 },
  },

  // Consumables (stored in bottom inventory hotbar, activated via 1-4+ or click; right-click to drop)
  health_potion: {
    id: 'health_potion',
    name: 'Poción de Vida',
    kind: 'consumable',
    rarity: 'common',
    shortTag: `+${INVENTORY_BALANCE.healthPotionHeal} HP`,
    description: `Restaura +${INVENTORY_BALANCE.healthPotionHeal} corazones de vida.`,
    effect: { type: 'heal_hp', amount: INVENTORY_BALANCE.healthPotionHeal },
  },
  mana_potion: {
    id: 'mana_potion',
    name: 'Poción de Maná',
    kind: 'consumable',
    rarity: 'common',
    shortTag: `+${INVENTORY_BALANCE.manaPotionRestore} Maná`,
    description: `Recupera +${INVENTORY_BALANCE.manaPotionRestore} puntos de Maná.`,
    effect: { type: 'restore_mana', amount: INVENTORY_BALANCE.manaPotionRestore },
  },
  radar_scroll: {
    id: 'radar_scroll',
    name: 'Pergamino de Radar',
    kind: 'consumable',
    rarity: 'uncommon',
    shortTag: 'Radar 3×3',
    description: 'Identifica si los peligros ocultos en un área 3×3 son Trampa o Monstruo.',
    effect: { type: 'radar_scan', radius: INVENTORY_BALANCE.radarScrollRadius },
  },
  power_elixir: {
    id: 'power_elixir',
    name: 'Elixir de Fuerza',
    kind: 'consumable',
    rarity: 'rare',
    shortTag: `+${INVENTORY_BALANCE.TEMP_POWER_ITEM_BONUS} PWR`,
    description: `Otorga +${INVENTORY_BALANCE.TEMP_POWER_ITEM_BONUS} POWER temporal durante todo el piso actual (no acumulable consigo mismo; coexiste con Power Infusion).`,
    effect: { type: 'temp_power_floor', amount: INVENTORY_BALANCE.TEMP_POWER_ITEM_BONUS },
  },
  clarity_elixir: {
    id: 'clarity_elixir',
    name: 'Elixir de Claridad',
    kind: 'consumable',
    rarity: 'uncommon',
    shortTag: `+${INVENTORY_BALANCE.TEMP_PERCEPTION_ITEM_BONUS} PER`,
    description: `Otorga +${INVENTORY_BALANCE.TEMP_PERCEPTION_ITEM_BONUS} PERCEPCIÓN temporal durante todo el piso actual y escanea inmediatamente tu área 3×3 (no acumulable).`,
    effect: {
      type: 'temp_perception_floor',
      amount: INVENTORY_BALANCE.TEMP_PERCEPTION_ITEM_BONUS,
    },
  },
  cleanse_elixir: {
    id: 'cleanse_elixir',
    name: 'Elixir de Purificación',
    kind: 'consumable',
    rarity: 'rare',
    shortTag: 'Limpiar',
    description:
      'Uso propio: elimina de inmediato todos tus estados alterados negativos (Maldición y Ceguera). Suéltalo al suelo para compartirlo con un aliado.',
    effect: {
      type: 'cleanse_self',
    },
  },
  venom_vial: {
    id: 'venom_vial',
    name: 'Vial de Veneno',
    kind: 'consumable',
    rarity: 'uncommon',
    shortTag: `-${INVENTORY_BALANCE.VENOM_VIAL_POWER_REDUCTION} POD`,
    description: `Lanza veneno a un monstruo revelado o sombrío en ${INVENTORY_BALANCE.VENOM_VIAL_RANGE * 2 + 1}×${INVENTORY_BALANCE.VENOM_VIAL_RANGE * 2 + 1} para reducir permanentemente su PODER en -${INVENTORY_BALANCE.VENOM_VIAL_POWER_REDUCTION} (mín. 1).`,
    effect: {
      type: 'venom_weaken',
      radius: INVENTORY_BALANCE.VENOM_VIAL_RANGE,
      powerReduction: INVENTORY_BALANCE.VENOM_VIAL_POWER_REDUCTION,
    },
  },
  arcane_blessing_scroll: {
    id: 'arcane_blessing_scroll',
    name: 'Pergamino de Bendición Arcana',
    kind: 'consumable',
    rarity: 'uncommon',
    shortTag: '+1 Escudo',
    description: `Se guarda en el inventario: al usarlo otorga +1 escudo azul que absorbe daño y bloquea estados alterados (Maldición, Ceguera, Drenaje; máx. ${JOB_BALANCE.MAX_SHIELD}).`,
    effect: { type: 'add_shield', amount: 1 },
  },
  phoenix_scroll: {
    id: 'phoenix_scroll',
    name: 'Pluma de Fénix',
    kind: 'consumable',
    rarity: 'epic',
    shortTag: 'Fénix 3/3',
    description: `Ítem épico: evita automáticamente tu muerte reviviendo con ${PHOENIX_BALANCE.reviveHp} HP y ${PHOENIX_BALANCE.reviveMana} Maná. En Multiplayer también puedes usarla para revivir a un aliado en Modo Fantasma.`,
    effect: {
      type: 'phoenix_revive',
      reviveHp: PHOENIX_BALANCE.reviveHp,
      reviveMana: PHOENIX_BALANCE.reviveMana,
    },
  },
  // Parche 9A.1: Secret Room Permanent Stat Scrolls (stored in inventory; usable anytime or droppable for allies)
  scroll_power: {
    id: 'scroll_power',
    name: 'Pergamino de Poder',
    kind: 'consumable',
    rarity: 'secret',
    shortTag: '+1 PWR perm.',
    description: 'Tesoro secreto: al usarlo otorga +1 POWER permanente para toda la run. Puedes soltarlo para compartirlo con un aliado.',
    effect: { type: 'permanent_stat', stat: 'power', amount: 1 },
  },
  scroll_perception: {
    id: 'scroll_perception',
    name: 'Pergamino de Percepción',
    kind: 'consumable',
    rarity: 'secret',
    shortTag: '+1 PER perm.',
    description: 'Tesoro secreto: al usarlo otorga +1 PERCEPCIÓN permanente para toda la run y escanea tu área 3×3.',
    effect: { type: 'permanent_stat', stat: 'perception', amount: 1 },
  },
  scroll_vitality: {
    id: 'scroll_vitality',
    name: 'Pergamino de Vitalidad',
    kind: 'consumable',
    rarity: 'secret',
    shortTag: '+1 HP Máx perm.',
    description: 'Tesoro secreto: al usarlo otorga +1 HP Máximo permanente y restaura +1 HP al instante.',
    effect: { type: 'permanent_stat', stat: 'vitality', amount: 1 },
  },
  scroll_mana: {
    id: 'scroll_mana',
    name: 'Pergamino de Maná',
    kind: 'consumable',
    rarity: 'secret',
    shortTag: '+1 MP Máx perm.',
    description: 'Tesoro secreto: al usarlo otorga +1 Maná Máximo permanente y recupera +1 Maná al instante.',
    effect: { type: 'permanent_stat', stat: 'mana', amount: 1 },
  },
};

export const PASSIVE_ITEM_IDS: readonly PassiveItemId[] = [
  'arcane_shield',
  'magic_pouch',
];

/** Exclusive Secret Room Permanent Stat Scrolls (stored in inventory like normal consumables). */
export const PERMANENT_SCROLL_ITEM_IDS: readonly PermanentScrollItemId[] = [
  'scroll_power',
  'scroll_perception',
  'scroll_vitality',
  'scroll_mana',
];

/** Standard consumable pool (normal frequency). */
export const COMMON_CONSUMABLE_ITEM_IDS: readonly ConsumableItemId[] = [
  'health_potion',
  'mana_potion',
  'radar_scroll',
  'arcane_blessing_scroll',
  'venom_vial',
  'power_elixir',
  'clarity_elixir',
  'cleanse_elixir',
];

export const CONSUMABLE_ITEM_IDS: readonly ConsumableItemId[] = [
  ...COMMON_CONSUMABLE_ITEM_IDS,
  'phoenix_scroll',
  ...PERMANENT_SCROLL_ITEM_IDS,
];

export function getItemDefinition(id: ItemId): ItemDefinition {
  return ITEM_CATALOG[id];
}
