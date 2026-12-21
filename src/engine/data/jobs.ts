import { JOB_BALANCE } from '../config/balance';
import type { AbilityId, JobAbilityDefinition, JobDefinition, JobId } from '../types';

const { tier1, tier2, tier3 } = JOB_BALANCE.abilityUnlockLevels;
const ACTIVE_COST = JOB_BALANCE.activeAbilityManaCost;
const ULTIMATE_COST = JOB_BALANCE.ULTIMATE_MANA_COST;

/**
 * Declarative 4-Job catalog with starting bonuses and level-unlocked powers (Lv 2, 4, 7).
 */
export const JOB_CATALOG: Record<JobId, JobDefinition> = {
  WARRIOR: {
    id: 'WARRIOR',
    name: 'Guerrero',
    tagline: 'Rompe defensas y resiste el combate frontal.',
    startingBonusLabel: '+1 POWER (PWR 2)',
    startingBonus: { power: 1 },
    abilities: [
      {
        id: 'crushing_blow',
        name: 'Golpe Demoledor',
        kind: 'active',
        unlockLevel: tier1,
        manaCost: ACTIVE_COST,
        targeting: 'adjacent_monster',
        shortDesc: '-1 PWR en 3×3',
        description: `Clic en un monstruo revelado dentro del 3×3 para reducir su POWER en -${JOB_BALANCE.crushingBlowPowerReduction} permanente (mín. 1).`,
      },
      {
        id: 'warrior_vigor',
        name: 'Regeneración de Combate',
        kind: 'passive',
        unlockLevel: tier2,
        manaCost: 0,
        targeting: 'none',
        shortDesc: '+1 HP por piso y objetivo mayor',
        description: `Pasivo: recuperas +${JOB_BALANCE.warriorVigorFloorHeal} HP personal al completar un piso y al destruir un Altar de Ritual o derrotar un Guardián/Boss.`,
      },
      {
        id: 'warrior_stun',
        name: 'Stun',
        kind: 'active',
        unlockLevel: tier3,
        manaCost: ULTIMATE_COST,
        targeting: 'adjacent_monster',
        shortDesc: 'Expulsa monstruo (3×3)',
        description: 'Aturde y expulsa a un monstruo revelado o sombrío en tu área 3×3 fuera del campo de batalla, despejando la casilla y recalculando el radar (0 XP).',
      },
    ],
  },
  ROGUE: {
    id: 'ROGUE',
    name: 'Pícaro',
    tagline: 'Detecta emboscadas y convierte pociones en veneno.',
    startingBonusLabel: '+1 PERCEPCIÓN (PER 2)',
    startingBonus: { perception: 1 },
    abilities: [
      {
        id: 'shadow_hands',
        name: 'Manos de Sombra',
        kind: 'active',
        unlockLevel: tier1,
        manaCost: ACTIVE_COST,
        targeting: 'adjacent_hidden',
        shortDesc: 'Ganzúa gratis (3×3)',
        description: 'Siguiente Clic Izq en casilla oculta del 3×3 ejecuta Disable Device sin consumir ni romper ganzúa.',
      },
      {
        id: 'master_alchemist',
        name: 'Maestro Alquimista',
        kind: 'passive',
        unlockLevel: tier2,
        manaCost: 0,
        targeting: 'none',
        shortDesc: 'Pociones como Vial de Veneno',
        description: `Pasivo: desde Nv 5, puedes lanzar Pociones de Vida o Maná como un Vial de Veneno improvisado (-${JOB_BALANCE.ROGUE_ALCHEMY_POISON_POWER} POD permanente, mín. 1).`,
      },
      {
        id: 'rogue_shadow_cloak',
        name: 'Capa de Sombras',
        kind: 'active',
        unlockLevel: tier3,
        manaCost: ULTIMATE_COST,
        targeting: 'none',
        shortDesc: `${JOB_BALANCE.ROGUE_SHADOW_CHARGES} cargas para cruzar peligros`,
        description:
          `Activa ${JOB_BALANCE.ROGUE_SHADOW_CHARGES} cargas de Capa de Sombras. Cruza monstruos y trampas sin combatir ni sufrir efectos; cada peligro atravesado consume 1 carga. Pulsa E de nuevo para cancelar.`,
      },
    ],
  },
  MAGE: {
    id: 'MAGE',
    name: 'Mago',
    tagline: 'Controla rasgos con Disipar, explora en 7×7 y protege al equipo con Escudo Antimágico.',
    startingBonusLabel: `+${JOB_BALANCE.MAGE_STARTING_MANA_BONUS} MP (Maná ${3 + JOB_BALANCE.MAGE_STARTING_MANA_BONUS}/${3 + JOB_BALANCE.MAGE_STARTING_MANA_BONUS})`,
    startingBonus: {
      maxMana: JOB_BALANCE.MAGE_STARTING_MANA_BONUS,
      mana: JOB_BALANCE.MAGE_STARTING_MANA_BONUS,
    },
    abilities: [
      {
        id: 'mage_dispel',
        name: 'Disipar',
        kind: 'active',
        unlockLevel: tier1,
        manaCost: ACTIVE_COST,
        targeting: 'dispel_5x5',
        shortDesc: 'Quita rasgos, trampas esp. o maldición (5×5)',
        description: `En 5×5 (radio ${JOB_BALANCE.MAGE_DISPEL_RANGE}): quita permanentemente los rasgos de un monstruo, convierte una trampa especial (Letal/Drenaje/Maldita) en Normal o limpia la Maldición de un héroe.`,
      },
      {
        id: 'mage_far_sight',
        name: 'Runa Arcana (7×7)',
        kind: 'passive',
        unlockLevel: tier2,
        manaCost: 0,
        targeting: 'none',
        shortDesc: 'Runa 7×7 · revelación total',
        description: `Pasivo: extiende tu Runa de Exploración (1 MP) a 7×7 (hasta a ${JOB_BALANCE.MAGE_FAR_SIGHT_RUNE_RANGE} casillas) y revela por completo a cualquier monstruo oculto en 1 solo uso.`,
      },
      {
        id: 'mage_antimagic_shield',
        name: 'Escudo Antimágico',
        kind: 'active',
        unlockLevel: tier3,
        manaCost: ULTIMATE_COST,
        targeting: 'none',
        shortDesc: 'Escudo Arcano a todo el equipo',
        description:
          'Otorga Escudo Arcano (1 carga) a todos los miembros vivos del equipo al instante, absorbiendo daño y bloqueando efectos negativos.',
      },
    ],
  },
  CLERIC: {
    id: 'CLERIC',
    name: 'Clérigo',
    tagline: 'Sostiene la expedición con curación, fortuna y bendiciones de poder.',
    startingBonusLabel: '+1 HP (HP 4/4)',
    startingBonus: { hp: 1, maxHp: 1 },
    abilities: [
      {
        id: 'cleric_heal',
        name: 'Heal',
        kind: 'active',
        unlockLevel: tier1,
        manaCost: ACTIVE_COST,
        targeting: 'ally_3x3',
        shortDesc: `+${JOB_BALANCE.clericHealAmount} HP en 3×3`,
        description: `Selecciona un aliado (o a ti mismo) en el área 3×3 para restaurar +${JOB_BALANCE.clericHealAmount} HP.`,
      },
      {
        id: 'blessing_of_luck',
        name: 'Fortuna',
        kind: 'passive',
        unlockLevel: tier2,
        manaCost: 0,
        targeting: 'none',
        shortDesc: `${Math.round(JOB_BALANCE.CLERIC_LUCK_CHANCE * 100)}% botín personal por equipo`,
        description: `Pasivo: cada vez que cualquier miembro del equipo recoge botín, tienes ${Math.round(JOB_BALANCE.CLERIC_LUCK_CHANCE * 100)}% de probabilidad de recibir un ítem extra en tu inventario (o al suelo en tu casilla si está lleno).`,
      },
      {
        id: 'power_infusion',
        name: 'Power Infusion',
        kind: 'active',
        unlockLevel: tier3,
        manaCost: ULTIMATE_COST,
        targeting: 'none',
        shortDesc: `+${JOB_BALANCE.powerInfusionBonus} PWR (piso)`,
        description: `Otorga +${JOB_BALANCE.powerInfusionBonus} POWER temporal a todo el party durante el piso actual (no acumulable).`,
      },
    ],
  },
};

export const JOB_LIST: readonly JobDefinition[] = [
  JOB_CATALOG.WARRIOR,
  JOB_CATALOG.ROGUE,
  JOB_CATALOG.MAGE,
  JOB_CATALOG.CLERIC,
];

export function getJobDefinition(jobId: JobId): JobDefinition {
  return JOB_CATALOG[jobId];
}

export function getJobAbility(
  jobId: JobId,
  abilityId: AbilityId,
): JobAbilityDefinition | undefined {
  return JOB_CATALOG[jobId].abilities.find((a) => a.id === abilityId);
}

export function isAbilityUnlocked(jobId: JobId, abilityId: AbilityId, level: number): boolean {
  const ability = getJobAbility(jobId, abilityId);
  return ability !== undefined && level >= ability.unlockLevel;
}
