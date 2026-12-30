import { getJobDefinition } from '../data/jobs';
import type { GameEvent, JobId, LogCategory, RunLogEntry } from '../types';

export interface LogContext {
  floor: number;
  turn: number;
  step: number;
  heroName: string;
  job: JobId;
}

export interface LogAppendResult {
  logs: RunLogEntry[];
  nextLogId: number;
}

function makeEntry(
  id: number,
  ctx: LogContext,
  category: LogCategory,
  message: string,
): RunLogEntry {
  return {
    id,
    floor: ctx.floor,
    turn: ctx.turn,
    step: ctx.step,
    category,
    message,
  };
}

/**
 * Pure decoupled log system translating engine domain events into structured,
 * color-categorized run history entries for tactical review.
 */
export function appendEventsToLog(
  existingLogs: readonly RunLogEntry[],
  nextLogId: number,
  events: readonly GameEvent[],
  ctx: LogContext,
): LogAppendResult {
  let idCounter = nextLogId;
  const added: RunLogEntry[] = [];
  const jobName = getJobDefinition(ctx.job).name;

  for (const event of events) {
    switch (event.type) {
      case 'floor_started': {
        const msg =
          event.floor === 1
            ? `${ctx.heroName} (${jobName}) inicia la expedición en el Piso 01.`
            : `${ctx.heroName} desciende al Piso ${String(event.floor).padStart(2, '0')}.`;
        added.push(makeEntry(idCounter++, ctx, 'loot', msg));
        break;
      }

      case 'combat_victory': {
        const shieldBlockedParts: string[] = [];
        if (event.shieldBlockedCurse) shieldBlockedParts.push('Maldición');
        if (event.shieldBlockedBlind) shieldBlockedParts.push('Ceguera');
        if (event.shieldBlockedDrain) shieldBlockedParts.push('Drenaje');
        const shieldPart =
          shieldBlockedParts.length > 0
            ? ` 🛡 Escudo absorbió ${shieldBlockedParts.join(' y ')}.`
            : '';
        const drainPart =
          event.manaDrained && event.manaDrained > 0 ? ` Drenaje: -${event.manaDrained} MP.` : '';
        const cursePart = event.cursedApplied
          ? ' ☠ ¡Recibes Maldición (-2 POD el resto del piso)!'
          : '';
        const blindPart = event.blindedApplied
          ? ' 👁 ¡Recibes Ceguera (-2 PER el resto del piso)!'
          : '';
        added.push(
          makeEntry(
            idCounter++,
            ctx,
            'combat',
            `Derrotaste a ${event.monsterName} (Tier ${event.tier}) y ganaste +${event.xpGained} XP.${shieldPart}${drainPart}${cursePart}${blindPart}`,
          ),
        );
        break;
      }

      case 'combat_bounce': {
        const dmgPart =
          event.shieldAbsorbed > 0 && event.hpLost === 0
            ? `Escudo absorbió ${event.shieldAbsorbed} daño`
            : event.shieldAbsorbed > 0
              ? `Escudo -${event.shieldAbsorbed}, HP -${event.hpLost}`
              : `-${event.hpLost} HP`;
        const armorPart = event.armorBroken
          ? ' ¡Armadura rota! (absorbió -1 PWR).'
          : event.powerLost > 0
            ? ` Se debilita a PWR ${event.newMonsterPower} (-${event.powerLost} PWR).`
            : ` Permanece en PWR ${event.newMonsterPower}.`;
        const shieldStatusParts: string[] = [];
        if (event.shieldBlockedDrain) shieldStatusParts.push('Drenaje');
        if (event.shieldBlockedBlind) shieldStatusParts.push('Ceguera');
        const manaPart =
          shieldStatusParts.length > 0
            ? ` 🛡 Escudo absorbió ${shieldStatusParts.join(' y ')}.`
            : event.manaDrained > 0
              ? ` Drenaje: -${event.manaDrained} Maná.`
              : '';
        const blindPart = event.blindedApplied
          ? ' 👁 ¡Recibes Ceguera (-2 PER el resto del piso)!'
          : '';
        added.push(
          makeEntry(
            idCounter++,
            ctx,
            'combat',
            `Rebote contra ${event.monsterName} (${dmgPart}).${armorPart}${manaPart}${blindPart}`,
          ),
        );
        break;
      }

      case 'monster_detected': {
        if (event.level === 'full') {
          added.push(
            makeEntry(
              idCounter++,
              ctx,
              'perception',
              `Percepción detectó a ${event.monsterName} (PWR ${event.power}).`,
            ),
          );
        } else {
          added.push(
            makeEntry(
              idCounter++,
              ctx,
              'perception',
              'Percepción detectó un Monstruo Sombrío (?) en las cercanías.',
            ),
          );
        }
        break;
      }

      case 'rune_seal_cast': {
        if (event.mode === 'inspect_hidden') {
          if (event.outcome === 'trap_revealed') {
            added.push(
              makeEntry(
                idCounter++,
                ctx,
                'trap',
                `Runa de Exploración (-${event.manaSpent} Maná): ¡Trampa revelada y sellada (lista para desarmar)!`,
              ),
            );
          } else if (event.outcome === 'shadow') {
            added.push(
              makeEntry(
                idCounter++,
                ctx,
                'perception',
                `Runa de Exploración (-${event.manaSpent} Maná): reveló un Monstruo Sombrío (?). Lanza otra Runa para ver sus stats.`,
              ),
            );
          } else {
            const label =
              event.revealedCategory === 'EXIT'
                ? 'el portal de Salida (EXIT)'
                : event.revealedCategory === 'MAGIC_WELL'
                  ? 'un Pozo Mágico'
                  : event.revealedCategory === 'SPECIAL'
                    ? 'un mecanismo arcano (Azul)'
                    : event.revealedCategory === 'POWERUP'
                      ? 'un botín seguro'
                      : 'una casilla segura';
            added.push(
              makeEntry(
                idCounter++,
                ctx,
                'perception',
                `Runa de Exploración (-${event.manaSpent} Maná): reveló permanentemente ${label}.`,
              ),
            );
          }
        } else {
          added.push(
            makeEntry(
              idCounter++,
              ctx,
              'perception',
              `Runa de Exploración (-${event.manaSpent} Maná): reveló por completo a ${event.monsterName} (PWR ${event.power}).`,
            ),
          );
        }
        break;
      }

      case 'rune_seal_blocked': {
        added.push(
          makeEntry(
            idCounter++,
            ctx,
            'perception',
            'Sello Rúnico fuera de alcance (solo dentro del 3×3 alrededor del héroe).',
          ),
        );
        break;
      }

      case 'seal_removed': {
        added.push(
          makeEntry(
            idCounter++,
            ctx,
            'perception',
            'Retiraste un Sello Rúnico (paso liberado, sin reembolso de Maná).',
          ),
        );
        break;
      }

      case 'mana_insufficient': {
        added.push(
          makeEntry(
            idCounter++,
            ctx,
            'perception',
            `Maná insuficiente (${event.current}/${event.required}).`,
          ),
        );
        break;
      }

      case 'biome_altar_activated': {
        added.push(
          makeEntry(
            idCounter++,
            ctx,
            'perception',
            `✦ ${event.altarName} activado: efecto ambiental ${event.effect} desactivado en la sala.`,
          ),
        );
        break;
      }

      case 'ice_cracked': {
        added.push(
          makeEntry(
            idCounter++,
            ctx,
            'trap',
            event.broken
              ? '❄ Hielo quebrado: la casilla ahora es intransitable.'
              : `❄ El hielo se agrieta (quedan ${event.remainingUses} usos).`,
          ),
        );
        break;
      }

      case 'lava_triggered': {
        const dmgLabel =
          event.shieldAbsorbed > 0 && event.hpLost === 0
            ? 'Escudo absorbió el daño'
            : `-${event.hpLost} HP`;
        added.push(makeEntry(idCounter++, ctx, 'trap', `🔥 Pisaste Lava (${dmgLabel}).`));
        break;
      }

      case 'lava_detected': {
        added.push(
          makeEntry(
            idCounter++,
            ctx,
            'perception',
            '🔥 Lava detectada: no se puede desarmar con ganzúa.',
          ),
        );
        break;
      }

      case 'ability_unlocked': {
        added.push(
          makeEntry(
            idCounter++,
            ctx,
            'loot',
            `★ Nuevo poder desbloqueado (Nv ${event.unlockLevel}): ${event.abilityName}.`,
          ),
        );
        break;
      }

      case 'ability_used': {
        const category: LogCategory =
          event.abilityId === 'crushing_blow' ||
          event.abilityId === 'warrior_stun' ||
          event.abilityId === 'power_infusion' ||
          event.abilityId === 'rogue_shadow_cloak'
            ? 'combat'
            : event.abilityId === 'mage_antimagic_shield' ||
                event.abilityId === 'mage_dispel'
              ? 'perception'
              : event.abilityId === 'shadow_hands'
                ? 'trap'
                : 'loot';
        const message =
          event.abilityId === 'warrior_stun'
            ? `${event.detail}.`
            : `Poder [${event.abilityName}]: ${event.detail}.`;
        added.push(makeEntry(idCounter++, ctx, category, message));
        break;
      }

      case 'ability_blocked': {
        added.push(
          makeEntry(
            idCounter++,
            ctx,
            'perception',
            `No se pudo usar poder: ${event.detail}`,
          ),
        );
        break;
      }

      case 'trap_disarmed': {
        const viaText = event.viaShadowHands
          ? ' con Manos de Sombra (sin gastar ganzúa)'
          : ` (-1 ganzúa, quedan ${event.remainingLockpicks})`;
        added.push(
          makeEntry(
            idCounter++,
            ctx,
            'trap',
            `Trampa desarmada${viaText} (+${event.xpGained} XP).`,
          ),
        );
        break;
      }

      case 'trap_triggered': {
        const dmgPart =
          event.shieldAbsorbed > 0 && event.hpLost === 0
            ? `Escudo absorbió ${event.shieldAbsorbed} daño`
            : event.shieldAbsorbed > 0
              ? `Escudo -${event.shieldAbsorbed}, -${event.hpLost} HP`
              : `-${event.hpLost} HP`;
        const drainPart =
          event.manaDrained && event.manaDrained > 0 ? ` · -${event.manaDrained} MP` : '';
        const shieldBlockedParts: string[] = [];
        if (event.shieldBlockedCurse) shieldBlockedParts.push('Maldición');
        if (event.shieldBlockedBlind) shieldBlockedParts.push('Ceguera');
        if (event.shieldBlockedDrain) shieldBlockedParts.push('Drenaje');
        const shieldStatusPart =
          shieldBlockedParts.length > 0
            ? ` 🛡 Escudo bloqueó ${shieldBlockedParts.join(' y ')}.`
            : '';
        const cursePart = event.cursedApplied
          ? ' ☠ ¡Trampa Maldita (-2 POD el resto del piso)!'
          : '';
        const blindPart = event.blindedApplied
          ? ' 👁 ¡Trampa Cegadora (-2 PER el resto del piso)!'
          : '';
        const trapLabel =
          event.trapVariant === 'DEADLY'
            ? 'una trampa Letal'
            : event.trapVariant === 'DRAIN'
              ? 'una trampa de Drenaje'
              : event.trapVariant === 'CURSED'
                ? 'una trampa Maldita'
                : event.trapVariant === 'BLINDING'
                  ? 'una trampa Cegadora'
                  : 'una trampa';
        added.push(
          makeEntry(
            idCounter++,
            ctx,
            'trap',
            `Detonaste ${trapLabel} (${dmgPart}${drainPart}).${shieldStatusPart}${cursePart}${blindPart} Baldosa despejada.`,
          ),
        );
        break;
      }

      case 'disarm_hit_monster': {
        const msg = event.viaShadowHands
          ? `¡Era un monstruo! ${event.monsterName} (POD ${event.power}) revelado sin gastar ganzúa.`
          : `Ganzúa rota al revelar a ${event.monsterName} (POD ${event.power}) sin daño (quedan ${event.remainingLockpicks}).`;
        added.push(makeEntry(idCounter++, ctx, 'trap', msg));
        break;
      }

      case 'lockpick_broken': {
        const msg = event.viaShadowHands
          ? 'Sin trampa en esta casilla (sin gastar ganzúa).'
          : `Fallo de Disable Device: se rompió 1 ganzúa (quedan ${event.remainingLockpicks}).`;
        added.push(makeEntry(idCounter++, ctx, 'trap', msg));
        break;
      }

      case 'disarm_blocked': {
        if (event.reason === 'no_lockpicks') {
          added.push(
            makeEntry(
              idCounter++,
              ctx,
              'trap',
              'No tienes ganzúas disponibles para Disable Device.',
            ),
          );
        }
        break;
      }

      case 'lockpicks_collected': {
        added.push(
          makeEntry(
            idCounter++,
            ctx,
            'loot',
            `Recogiste +${event.amount} ganzúa${event.amount > 1 ? 's' : ''} (total: ${event.totalLockpicks}).`,
          ),
        );
        break;
      }

      case 'passive_collected': {
        added.push(
          makeEntry(
            idCounter++,
            ctx,
            'loot',
            `Botín pasivo: ${event.itemName} (${event.shortTag}).`,
          ),
        );
        break;
      }

      case 'magic_pouch_left_for_party': {
        added.push(
          makeEntry(
            idCounter++,
            ctx,
            'loot',
            'Mochila al máximo (8/8): Bolsa Mágica queda en el suelo para el equipo.',
          ),
        );
        break;
      }

      case 'magic_pouch_converted': {
        const parts = [`+${event.lockpicksGained} Ganzúa`];
        if (event.manaGained > 0) parts.push(`+${event.manaGained} MP`);
        added.push(
          makeEntry(
            idCounter++,
            ctx,
            'loot',
            `Mochila al máximo (8/8): Bolsa Mágica convertida en ${parts.join(' y ')}.`,
          ),
        );
        break;
      }

      case 'consumable_collected': {
        added.push(
          makeEntry(
            idCounter++,
            ctx,
            'loot',
            `Guardaste ${event.itemName} en tu inventario.`,
          ),
        );
        break;
      }

      case 'cleric_luck_triggered': {
        added.push(
          makeEntry(
            idCounter++,
            ctx,
            'loot',
            `✦ Blessing of Luck activado: botín extra (${event.bonusDetail}).`,
          ),
        );
        break;
      }

      case 'inventory_full': {
        added.push(
          makeEntry(
            idCounter++,
            ctx,
            'loot',
            `Inventario lleno: ${event.itemName} permanece en el suelo.`,
          ),
        );
        break;
      }

      case 'consumable_used': {
        const category: LogCategory =
          event.itemId === 'radar_scroll' || event.itemId === 'clarity_elixir'
            ? 'perception'
            : event.itemId === 'power_elixir'
              ? 'combat'
              : 'loot';
        added.push(
          makeEntry(
            idCounter++,
            ctx,
            category,
            `Usaste ${event.itemName}: ${event.detail}.`,
          ),
        );
        break;
      }

      case 'level_up_ready': {
        added.push(
          makeEntry(
            idCounter++,
            ctx,
            'loot',
            `¡Subiste a Nivel ${event.newLevel}! Pulsa LEVEL UP! para elegir +1 stat (+2 HP y +2 MP al reclamar).`,
          ),
        );
        break;
      }

      case 'level_up_chosen': {
        const labelMap: Record<typeof event.choice, string> = {
          power: '+1 POWER',
          perception: '+1 PERCEPCIÓN',
          vitality: '+1 HP Máximo',
          mana: '+1 Maná Máximo',
        };
        const recovNote = event.isGhost
          ? ' (Modo Fantasma: sin recuperación de HP)'
          : ` (Recuperación: +${event.hpRecovered} HP, +${event.manaRecovered} MP)`;
        added.push(
          makeEntry(
            idCounter++,
            ctx,
            'loot',
            `Mejora elegida: ${labelMap[event.choice]}${recovNote}.`,
          ),
        );
        break;
      }

      case 'starting_supply_chosen': {
        added.push(
          makeEntry(
            idCounter++,
            ctx,
            'loot',
            `Suministro inicial: ${event.supplyName} (${event.detail}).`,
          ),
        );
        break;
      }

      case 'campfire_supply_chosen': {
        added.push(
          makeEntry(
            idCounter++,
            ctx,
            'loot',
            `Hoguera: ${event.supplyName} (${event.detail}).`,
          ),
        );
        break;
      }

      case 'portal_sealed_blocked': {
        added.push(
          makeEntry(
            idCounter++,
            ctx,
            'perception',
            `Portal sellado (${event.sealsBroken}/${event.sealsTotal} sellos rotos): activa Altares de Sello o derrota Guardianes (Azul/Morado).`,
          ),
        );
        break;
      }

      case 'portal_seal_broken': {
        const how =
          event.source === 'guardian'
            ? `derrotó al Guardián ${event.sourceName}`
            : `activó ${event.sourceName}`;
        const statusTail = event.portalUnlocked
          ? '¡todos los sellos cayeron y el portal está abierto!'
          : `sellos rotos: ${event.sealsBroken}/${event.sealsTotal}.`;
        added.push(
          makeEntry(
            idCounter++,
            ctx,
            'loot',
            `🔓 ${event.heroName} ${how} — ${statusTail}`,
          ),
        );
        break;
      }

      case 'portal_revealed': {
        added.push(
          makeEntry(
            idCounter++,
            ctx,
            'perception',
            `🌀 ${event.heroName} activó ${event.obeliskName}: ¡el portal EXIT fue revelado para todo el equipo!`,
          ),
        );
        break;
      }

      case 'secret_passage_opened': {
        const roomLabel = event.isFullRoom
          ? 'una sala secreta completa'
          : 'un pasaje secreto en la pared';
        added.push(
          makeEntry(
            idCounter++,
            ctx,
            'perception',
            `🔓 ${event.heroName} activó un Interruptor Secreto: ¡se abrió ${roomLabel}!`,
          ),
        );
        break;
      }

      case 'magic_well_drunk': {
        const parts: string[] = [];
        if (event.hpRestored > 0) parts.push(`+${event.hpRestored} HP`);
        if (event.manaRestored > 0) parts.push(`+${event.manaRestored} MP`);
        if (event.curseCleansed) parts.push('Maldición limpiada');
        if (event.blindCleansed) parts.push('Ceguera limpiada');
        const gained = parts.length > 0 ? parts.join(' y ') : 'ya estabas al máximo';
        added.push(
          makeEntry(
            idCounter++,
            ctx,
            'loot',
            `⛲ ${event.heroName} bebió del Pozo Mágico (${gained}). El pozo se ha secado.`,
          ),
        );
        break;
      }

      case 'floor_completed': {
        const vigorPart =
          event.warriorVigorHealed > 0
            ? ` Vigor del Guerrero regenera +${event.warriorVigorHealed} HP.`
            : '';
        const siphonPart =
          event.mageSiphonMana > 0
            ? ` Sifón Arcano recupera +${event.mageSiphonMana} Maná.`
            : '';
        added.push(
          makeEntry(
            idCounter++,
            ctx,
            'loot',
            `¡Portal alcanzado en el Piso ${String(event.floor).padStart(2, '0')} (+${event.xpGained} XP)!${vigorPart}${siphonPart}`,
          ),
        );
        break;
      }

      case 'item_dropped': {
        added.push(
          makeEntry(
            idCounter++,
            ctx,
            'loot',
            `${event.heroName ?? ctx.heroName} dejó ${event.itemName} en el suelo.`,
          ),
        );
        break;
      }

      case 'pending_drop_spawned': {
        added.push(
          makeEntry(
            idCounter++,
            ctx,
            'loot',
            `Inventario lleno (${event.heroName}): ${event.itemName} apareció en el suelo al iniciar el piso.`,
          ),
        );
        break;
      }

      case 'hero_entered_portal': {
        added.push(
          makeEntry(
            idCounter++,
            ctx,
            'loot',
            `✦ ${event.heroName} entró al portal EXIT (${event.inPortalCount}/${event.livingCount} vivos).`,
          ),
        );
        break;
      }

      case 'player_removed_from_match': {
        const reasonText =
          event.reason === 'timeout'
            ? 'expiró su tiempo de reconexión (60s)'
            : 'abandonó la partida';
        added.push(
          makeEntry(
            idCounter++,
            ctx,
            'combat',
            `✕ ${event.heroName} salió de la expedición (${reasonText}).`,
          ),
        );
        break;
      }

      case 'phoenix_auto_revive': {
        added.push(
          makeEntry(
            idCounter++,
            ctx,
            'loot',
            `🪶 ¡Pluma de Fénix activada! ${event.heroName} evitó la muerte y revivió con ${event.hp} HP y ${event.mana} Maná.`,
          ),
        );
        break;
      }

      case 'phoenix_ally_revived': {
        added.push(
          makeEntry(
            idCounter++,
            ctx,
            'loot',
            `🪶 ${event.casterName} usó Pluma de Fénix y revivió a ${event.targetHeroName} (${event.hp} HP / ${event.mana} Maná).`,
          ),
        );
        break;
      }

      case 'player_became_ghost': {
        added.push(
          makeEntry(
            idCounter++,
            ctx,
            'combat',
            `👻 ${event.heroName} cayó (${event.cause}) y entró en Modo Fantasma.`,
          ),
        );
        break;
      }

      case 'ritual_altar_destroyed': {
        added.push(
          makeEntry(
            idCounter++,
            ctx,
            'combat',
            `⚡ ${event.heroName} destruyó ${event.altarName}: ${event.bossWeakenedDetail}.`,
          ),
        );
        break;
      }

      case 'boss_defeated': {
        added.push(
          makeEntry(
            idCounter++,
            ctx,
            'combat',
            `☠ ¡${event.heroName} derrotó al Boss ${event.bossName}! Portal de salida desbloqueado.`,
          ),
        );
        break;
      }

      case 'passive_objective_proc': {
        const label = 'Regeneración de Combate';
        added.push(
          makeEntry(
            idCounter++,
            ctx,
            'loot',
            `✦ ${event.heroName} (${label}): ${event.detail}.`,
          ),
        );
        break;
      }

      case 'gold_collected': {
        added.push(
          makeEntry(
            idCounter++,
            ctx,
            'loot',
            `Recogiste una bolsa de oro: +${event.amount} oro (total ${event.totalGold}).`,
          ),
        );
        break;
      }

      case 'equipment_upgraded': {
        const roman = event.newTier === 1 ? 'I' : event.newTier === 2 ? 'II' : 'III';
        added.push(
          makeEntry(
            idCounter++,
            ctx,
            'loot',
            `⚔ ${event.itemName} mejorado a Tier ${roman} (+${event.newTier} al tope de atributo).`,
          ),
        );
        break;
      }

      case 'shop_bought': {
        const reviveNote = event.ghostPhoenixQueued ? ' (se consumirá para revivirte al descender)' : '';
        added.push(
          makeEntry(
            idCounter++,
            ctx,
            'loot',
            `Tienda: compraste ${event.label} por ${event.price} oro${reviveNote}.`,
          ),
        );
        break;
      }

      case 'shop_sold': {
        added.push(
          makeEntry(
            idCounter++,
            ctx,
            'loot',
            `Tienda: vendiste ${event.itemName} por +${event.goldEarned} oro (total ${event.totalGold}).`,
          ),
        );
        break;
      }

      case 'expedition_completed': {
        added.push(
          makeEntry(
            idCounter++,
            ctx,
            'loot',
            `🏆 ¡Expedición completada en el Piso ${String(event.floor).padStart(2, '0')}!`,
          ),
        );
        break;
      }

      case 'multitile_silhouette_revealed': {
        const tag = event.kind === 'BOSS' ? 'Boss Colosal 3×3' : 'Mini-Boss 2×2';
        added.push(
          makeEntry(
            idCounter++,
            ctx,
            'perception',
            `⚠ ¡Has descubierto a ${event.bossName} (${tag})! Inspecciona sus flancos antes de atacar.`,
          ),
        );
        break;
      }

      case 'multitile_core_invulnerable': {
        const parts: string[] = [];
        if (event.remainingFlanks > 0) parts.push(`${event.remainingFlanks} flanco(s)`);
        if (event.remainingAltars > 0) parts.push(`${event.remainingAltars} altar(es)`);
        added.push(
          makeEntry(
            idCounter++,
            ctx,
            'combat',
            `🛡 El núcleo de ${event.bossName} es invulnerable (restan: ${parts.join(' y ')}).`,
          ),
        );
        break;
      }

      case 'flank_defeated': {
        const suffix = event.coreNowVulnerable
          ? ' ¡Núcleo expuesto!'
          : ` (quedan ${event.remainingFlanks} flancos).`;
        added.push(
          makeEntry(
            idCounter++,
            ctx,
            'combat',
            `⚔ Derribaste ${event.flankLabelEs} de ${event.bossName}${suffix}`,
          ),
        );
        break;
      }

      case 'miniboss_defeated': {
        const dropMsg = event.droppedItemName ? ` · Soltó ${event.droppedItemName}` : '';
        added.push(
          makeEntry(
            idCounter++,
            ctx,
            'loot',
            `★ ¡Mini-Boss ${event.bossName} derrotado! +${event.xpBonus} XP · +${event.goldBonus} oro${dropMsg}.`,
          ),
        );
        break;
      }

      case 'boss_phase2_triggered': {
        added.push(
          makeEntry(
            idCounter++,
            ctx,
            'combat',
            `🔥 ¡FASE 2! ${event.bossName} ruge, empuja al equipo fuera de la Arena y regenera ${event.hazardsSpawned} peligros.`,
          ),
        );
        break;
      }

      case 'game_lost': {
        added.push(
          makeEntry(
            idCounter++,
            ctx,
            'combat',
            `${ctx.heroName} cayó en el Piso ${String(ctx.floor).padStart(2, '0')}: ${event.deathCause}`,
          ),
        );
        break;
      }

      default:
        break;
    }
  }

  if (added.length === 0) {
    return { logs: [...existingLogs], nextLogId };
  }

  return {
    logs: [...existingLogs, ...added],
    nextLogId: idCounter,
  };
}
