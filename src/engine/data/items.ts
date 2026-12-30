import {
  EQUIPMENT_BALANCE,
  INVENTORY_BALANCE,
  JOB_BALANCE,
  PHOENIX_BALANCE,
} from '../config/balance';
import type {
  ConsumableItemId,
  ItemDefinition,
  ItemId,
  PassiveItemId,
  PermanentScrollItemId,
  RunicEquipmentItemId,
} from '../types';

/**
 * Declarative item catalog separating instant Passives from Inventory Consumables.
 * Hito 10A adds Stat Gems (replacing stat scrolls), King's Gem, Runic Equipment (Tiers I–III),
 * Scroll of Dispel, Scroll of Banish, and Recovery Potion.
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

  // Consumables (stored in bottom inventory hotbar, activated via 1-4+ or click; right-click to drop or sell in Shop)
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
  recovery_potion: {
    id: 'recovery_potion',
    name: 'Poción de Recuperación',
    kind: 'consumable',
    rarity: 'rare',
    shortTag: `+${INVENTORY_BALANCE.RECOVERY_POTION_HP} HP / +${INVENTORY_BALANCE.RECOVERY_POTION_MANA} MP`,
    description: `Restaura +${INVENTORY_BALANCE.RECOVERY_POTION_HP} HP y +${INVENTORY_BALANCE.RECOVERY_POTION_MANA} MP al instante.`,
    effect: {
      type: 'recover_hp_mana',
      hpAmount: INVENTORY_BALANCE.RECOVERY_POTION_HP,
      manaAmount: INVENTORY_BALANCE.RECOVERY_POTION_MANA,
    },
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
  dispel_scroll: {
    id: 'dispel_scroll',
    name: 'Pergamino de Dispel',
    kind: 'consumable',
    rarity: 'uncommon',
    shortTag: `Dispel ${INVENTORY_BALANCE.DISPEL_SCROLL_RANGE * 2 + 1}×${INVENTORY_BALANCE.DISPEL_SCROLL_RANGE * 2 + 1}`,
    description: `Emula Disipar (${INVENTORY_BALANCE.DISPEL_SCROLL_RANGE * 2 + 1}×${INVENTORY_BALANCE.DISPEL_SCROLL_RANGE * 2 + 1}): elimina 1 rasgo al azar de un monstruo, purifica una trampa especial revelada o limpia la Maldición/Ceguera de un héroe.`,
    effect: {
      type: 'dispel_scroll',
      radius: INVENTORY_BALANCE.DISPEL_SCROLL_RANGE,
    },
  },
  banish_scroll: {
    id: 'banish_scroll',
    name: 'Pergamino de Destierro',
    kind: 'consumable',
    rarity: 'epic',
    shortTag: `Destierro 3×3`,
    description:
      'Expulsa a un monstruo revelado o sombrío adyacente (3×3) fuera del tablero y recalcula el radar (0 XP). Los Bosses son inmunes.',
    effect: {
      type: 'banish_monster',
      radius: INVENTORY_BALANCE.BANISH_SCROLL_RANGE,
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

  // Hito 10A: Stat Gems (replacing legacy permanent stat scrolls; same rarity as Phoenix Feather)
  scroll_power: {
    id: 'scroll_power',
    name: 'Gema de Poder',
    kind: 'consumable',
    rarity: 'epic',
    shortTag: '+1 POD perm.',
    description: 'Gema épica: al usarla otorga +1 PODER permanente para toda la run (respeta el tope de nivel + equipo).',
    effect: { type: 'permanent_stat', stat: 'power', amount: 1 },
  },
  scroll_perception: {
    id: 'scroll_perception',
    name: 'Gema de Percepción',
    kind: 'consumable',
    rarity: 'epic',
    shortTag: '+1 PER perm.',
    description: 'Gema épica: al usarla otorga +1 PERCEPCIÓN permanente para toda la run y escanea tu área 3×3.',
    effect: { type: 'permanent_stat', stat: 'perception', amount: 1 },
  },
  scroll_vitality: {
    id: 'scroll_vitality',
    name: 'Gema de Vitalidad',
    kind: 'consumable',
    rarity: 'epic',
    shortTag: '+1 HP Máx perm.',
    description: 'Gema épica: al usarla otorga +1 HP Máximo permanente y restaura +1 HP al instante.',
    effect: { type: 'permanent_stat', stat: 'vitality', amount: 1 },
  },
  scroll_mana: {
    id: 'scroll_mana',
    name: 'Gema de Maná',
    kind: 'consumable',
    rarity: 'epic',
    shortTag: '+1 MP Máx perm.',
    description: 'Gema épica: al usarla otorga +1 Maná Máximo permanente y recupera +1 Maná al instante.',
    effect: { type: 'permanent_stat', stat: 'mana', amount: 1 },
  },
  kings_gem: {
    id: 'kings_gem',
    name: 'Gema del Rey',
    kind: 'consumable',
    rarity: 'legendary',
    shortTag: '+1 Elegir Stat',
    description:
      'Gema legendaria: al usarla te permite elegir qué atributo permanente (POD, PER, HP Máx o MP Máx) subir en +1.',
    effect: { type: 'kings_gem_choice', amount: 1 },
  },

  // Hito 10A: Runic Equipment (Tier I -> II -> III raising permanent stat cap by +1 per tier)
  runic_sword: {
    id: 'runic_sword',
    name: 'Espada Rúnica',
    kind: 'consumable',
    rarity: 'epic',
    shortTag: 'Tope POD +1',
    description: `Equipo rúnico (máx. Tier ${EQUIPMENT_BALANCE.MAX_TIER}): eleva en +1 el límite máximo de PODER por nivel (+1 / +2 / +3).`,
    effect: { type: 'upgrade_equipment', slot: 'sword' },
  },
  arcane_lenses: {
    id: 'arcane_lenses',
    name: 'Lentes Arcanos',
    kind: 'consumable',
    rarity: 'epic',
    shortTag: 'Tope PER +1',
    description: `Equipo rúnico (máx. Tier ${EQUIPMENT_BALANCE.MAX_TIER}): eleva en +1 el límite máximo de PERCEPCIÓN por nivel (+1 / +2 / +3).`,
    effect: { type: 'upgrade_equipment', slot: 'lenses' },
  },
  runic_armor: {
    id: 'runic_armor',
    name: 'Armadura Rúnica',
    kind: 'consumable',
    rarity: 'epic',
    shortTag: 'Tope HP +1',
    description: `Equipo rúnico (máx. Tier ${EQUIPMENT_BALANCE.MAX_TIER}): eleva en +1 el límite máximo de HP por nivel (+1 / +2 / +3).`,
    effect: { type: 'upgrade_equipment', slot: 'armor' },
  },
  magic_crown: {
    id: 'magic_crown',
    name: 'Corona Mágica',
    kind: 'consumable',
    rarity: 'epic',
    shortTag: 'Tope MP +1',
    description: `Equipo rúnico (máx. Tier ${EQUIPMENT_BALANCE.MAX_TIER}): eleva en +1 el límite máximo de MANÁ por nivel (+1 / +2 / +3).`,
    effect: { type: 'upgrade_equipment', slot: 'crown' },
  },
};

export const PASSIVE_ITEM_IDS: readonly PassiveItemId[] = [
  'arcane_shield',
  'magic_pouch',
];

/** Stat Gems (formerly Secret Room Permanent Stat Scrolls). */
export const PERMANENT_SCROLL_ITEM_IDS: readonly PermanentScrollItemId[] = [
  'scroll_power',
  'scroll_perception',
  'scroll_vitality',
  'scroll_mana',
];

export const STAT_GEM_ITEM_IDS = PERMANENT_SCROLL_ITEM_IDS;

/** 4 Runic Equipment items raising permanent stat caps (Tier I -> II -> III). */
export const RUNIC_EQUIPMENT_ITEM_IDS: readonly RunicEquipmentItemId[] = [
  'runic_sword',
  'arcane_lenses',
  'runic_armor',
  'magic_crown',
];

/** Standard consumable pool (normal frequency). */
export const COMMON_CONSUMABLE_ITEM_IDS: readonly ConsumableItemId[] = [
  'health_potion',
  'mana_potion',
  'recovery_potion',
  'radar_scroll',
  'arcane_blessing_scroll',
  'dispel_scroll',
  'banish_scroll',
  'venom_vial',
  'power_elixir',
  'clarity_elixir',
  'cleanse_elixir',
];

export const CONSUMABLE_ITEM_IDS: readonly ConsumableItemId[] = [
  ...COMMON_CONSUMABLE_ITEM_IDS,
  'phoenix_scroll',
  'kings_gem',
  ...RUNIC_EQUIPMENT_ITEM_IDS,
  ...PERMANENT_SCROLL_ITEM_IDS,
];

export function getItemDefinition(id: ItemId): ItemDefinition {
  return ITEM_CATALOG[id];
}
