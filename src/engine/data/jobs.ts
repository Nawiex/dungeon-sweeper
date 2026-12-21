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
        shortDesc: '-1 PWR a un monstruo adyacente',
        description: `Clic en un monstruo revelado adyacente para reducir su POWER en -${JOB_BALANCE.crushingBlowPowerReduction} permanente (mín. 1).`,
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
        shortDesc: 'Expulsa a un monstruo adyacente',
        description: 'Aturde y expulsa a un monstruo revelado o sombrío adyacente fuera del campo de batalla, despejando la casilla y recalculando el radar (0 XP).',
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
        shortDesc: 'Desarma trampas adyacentes sin ganzúas',
        description: 'Siguiente Clic Izq en una casilla oculta adyacente ejecuta Disable Device sin consumir ni romper ganzúa.',
      },
      {
        id: 'master_alchemist',
        name: 'Maestro Alquimista',
        kind: 'passive',
        unlockLevel: tier2,
        manaCost: 0,
        targeting: 'none',
        shortDesc: 'Lanza pociones como Veneno',
        description: `Lanza pociones de Vida o Maná como Veneno contra enemigos (-${JOB_BALANCE.ROGUE_ALCHEMY_POISON_POWER} POD permanente).`,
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
    tagline: 'Controla rasgos con Disipar, explora con Runa Arcana y protege al equipo con Escudo Antimágico.',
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
        shortDesc: 'Elimina rasgos, trampas especiales o Maldición a distancia',
        description: 'A distancia: quita permanentemente los rasgos de un monstruo, convierte una trampa especial (Letal/Drenaje/Maldita) en Normal o limpia la Maldición de un héroe.',
      },
      {
        id: 'mage_far_sight',
        name: 'Runa Arcana',
        kind: 'passive',
        unlockLevel: tier2,
        manaCost: 0,
        targeting: 'none',
        shortDesc: 'Runa a distancia que revela monstruos ocultos',
        description: 'Runa a distancia que revela monstruos ocultos por completo en 1 uso.',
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
        shortDesc: `+${JOB_BALANCE.clericHealAmount} HP a ti o un aliado adyacente`,
        description: `Selecciona un aliado adyacente (o a ti mismo) para restaurar +${JOB_BALANCE.clericHealAmount} HP.`,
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
