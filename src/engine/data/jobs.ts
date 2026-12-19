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
        name: 'Vigor del Guerrero',
        kind: 'passive',
        unlockLevel: tier2,
        manaCost: 0,
        targeting: 'none',
        shortDesc: '+1 HP por piso',
        description: `Pasivo: regenera +${JOB_BALANCE.warriorVigorFloorHeal} HP automáticamente al completar cada piso.`,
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
    tagline: 'Detecta emboscadas y domina trampas sin gastar ganzúas.',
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
        id: 'trap_master',
        name: 'Maestro Trampero',
        kind: 'passive',
        unlockLevel: tier2,
        manaCost: 0,
        targeting: 'none',
        shortDesc: `+${JOB_BALANCE.ROGUE_TRAP_BONUS_XP} XP extra/trampa`,
        description: `Pasivo: otorga +${JOB_BALANCE.ROGUE_TRAP_BONUS_XP} XP adicionales al desarmar trampas ((2 + Piso) + ${JOB_BALANCE.ROGUE_TRAP_BONUS_XP} XP).`,
      },
      {
        id: 'rogue_sweep',
        name: 'Barrido',
        kind: 'active',
        unlockLevel: tier3,
        manaCost: ULTIMATE_COST,
        targeting: 'none',
        shortDesc: 'Revelación total 3×3',
        description:
          'Revela automáticamente todo en 3×3 sin depender de Percepción: monstruos completos (POD y rasgos), trampas (con su variante exacta) y casillas seguras.',
      },
    ],
  },
  MAGE: {
    id: 'MAGE',
    name: 'Mago',
    tagline: 'Controla rasgos enemigos con Disipar, explora a distancia y salta sobre peligros.',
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
        name: 'Runa a Distancia',
        kind: 'passive',
        unlockLevel: tier2,
        manaCost: 0,
        targeting: 'none',
        shortDesc: 'Runa en 7×7',
        description: `Pasivo: extiende el alcance de tu Runa de Exploración (1 MP) a una grilla 7×7 (hasta a ${JOB_BALANCE.MAGE_FAR_SIGHT_RUNE_RANGE} casillas).`,
      },
      {
        id: 'mage_teleport',
        name: 'Teletransporte',
        kind: 'active',
        unlockLevel: tier3,
        manaCost: ULTIMATE_COST,
        targeting: 'teleport_5x5',
        shortDesc: 'Salto en 5×5',
        description: `Elige cualquier casilla transitable sin sello dentro de una grilla 5×5 (radio ${JOB_BALANCE.TELEPORT_RADIUS}, incluyendo diagonales), saltando sobre obstáculos, peligros o VOID.`,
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
        name: 'Blessing of Luck',
        kind: 'passive',
        unlockLevel: tier2,
        manaCost: 0,
        targeting: 'none',
        shortDesc: `${Math.round(JOB_BALANCE.CLERIC_LUCK_CHANCE * 100)}% botín extra`,
        description: `Pasivo: ${Math.round(JOB_BALANCE.CLERIC_LUCK_CHANCE * 100)}% de probabilidad de obtener 1 botín adicional aleatorio al recoger un Power-up.`,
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
