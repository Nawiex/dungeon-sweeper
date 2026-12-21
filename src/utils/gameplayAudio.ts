import { getItemDefinition } from '../engine/data/items';
import type { GameEvent, GameState, ItemId } from '../engine/types';
import type { SoundEffectId } from '../engine/config/assetManifest';

function isLocalEvent(heroId: string | undefined, localPlayerId: string | undefined): boolean {
  return localPlayerId === undefined || heroId === localPlayerId;
}

function lootSound(itemId: ItemId): SoundEffectId {
  const rarity = getItemDefinition(itemId).rarity;
  return rarity === 'rare' || rarity === 'epic' || rarity === 'secret'
    ? 'loot_rare'
    : 'loot_common';
}

export function getGameplayEventSounds(
  event: GameEvent,
  state: GameState,
  localPlayerId?: string,
): SoundEffectId[] {
  const sounds: SoundEffectId[] = [];
  const addPersonal = (heroId: string | undefined, sound: SoundEffectId) => {
    if (isLocalEvent(heroId, localPlayerId)) sounds.push(sound);
  };
  const addCombatStatusSounds = (
    heroId: string | undefined,
    status: {
      shieldAbsorbed?: number;
      shieldBlockedCurse?: boolean;
      shieldBlockedBlind?: boolean;
      shieldBlockedDrain?: boolean;
      manaDrained?: number;
      cursedApplied?: boolean;
      blindedApplied?: boolean;
    },
  ) => {
    if (!isLocalEvent(heroId, localPlayerId)) return;
    if (
      (status.shieldAbsorbed ?? 0) > 0 ||
      status.shieldBlockedCurse ||
      status.shieldBlockedBlind ||
      status.shieldBlockedDrain
    ) {
      sounds.push('shield_block');
    }
    if ((status.manaDrained ?? 0) > 0) sounds.push('mana_drain');
    if (status.cursedApplied || status.blindedApplied) sounds.push('debuff_applied');
  };

  switch (event.type) {
    case 'lockpicks_collected':
      addPersonal(event.heroId, 'loot_common');
      break;
    case 'passive_collected':
    case 'consumable_collected':
      if (isLocalEvent(event.heroId, localPlayerId)) sounds.push(lootSound(event.itemId));
      break;
    case 'magic_pouch_converted':
      addPersonal(event.heroId, 'loot_rare');
      break;
    case 'cleric_luck_triggered':
      sounds.push('loot_rare');
      break;
    case 'inventory_full':
    case 'consumable_blocked':
    case 'ability_blocked':
    case 'mana_insufficient':
    case 'disarm_blocked':
    case 'rune_seal_blocked':
    case 'move_blocked':
    case 'item_drop_blocked':
    case 'portal_sealed_blocked':
      addPersonal(event.heroId, 'action_blocked');
      break;
    case 'trap_triggered':
      if (isLocalEvent(event.heroId, localPlayerId)) sounds.push('combat_lose');
      addCombatStatusSounds(event.heroId, event);
      break;
    case 'combat_victory':
      addPersonal(event.heroId, 'combat_win');
      addCombatStatusSounds(event.heroId, event);
      break;
    case 'combat_bounce':
      addPersonal(event.heroId, 'combat_lose');
      addCombatStatusSounds(event.heroId, event);
      break;
    case 'trap_disarmed':
      addPersonal(event.heroId, 'disarm_success');
      break;
    case 'disarm_hit_monster':
      addPersonal(event.heroId, event.viaShadowHands ? 'power_cast' : 'disarm_fail');
      break;
    case 'lockpick_broken':
      addPersonal(event.heroId, event.viaShadowHands ? 'power_cast' : 'disarm_fail');
      break;
    case 'rune_seal_cast':
      addPersonal(event.heroId, 'power_cast');
      break;
    case 'magic_well_drunk':
      if (isLocalEvent(event.heroId, localPlayerId)) {
        sounds.push('item_drink');
        if (event.curseCleansed || event.blindCleansed) sounds.push('cleanse');
      }
      break;
    case 'ability_used':
      addPersonal(event.heroId, 'power_cast');
      if (
        event.abilityId === 'mage_dispel' &&
        ((event.dispelTarget === 'hero' &&
          (localPlayerId === undefined || event.targetHeroId === localPlayerId)) ||
          (event.dispelTarget === 'trap' && isLocalEvent(event.heroId, localPlayerId)))
      ) {
        sounds.push('cleanse');
      }
      break;
    case 'consumable_used':
      if (!isLocalEvent(event.heroId, localPlayerId)) break;
      if (
        event.itemId === 'health_potion' ||
        event.itemId === 'mana_potion' ||
        event.itemId === 'cleanse_elixir'
      ) {
        sounds.push('item_drink');
        if (event.itemId === 'cleanse_elixir') sounds.push('cleanse');
      } else if (
        event.itemId === 'radar_scroll' ||
        event.itemId === 'arcane_blessing_scroll' ||
        event.itemId === 'venom_vial' ||
        event.itemId.startsWith('scroll_')
      ) {
        sounds.push('item_scroll');
      } else {
        sounds.push('power_cast');
      }
      break;
    case 'item_dropped':
      addPersonal(event.heroId, 'item_drop');
      break;
    case 'level_up_ready':
      sounds.push('level_up_ready');
      break;
    case 'portal_seal_broken':
      sounds.push('objective_complete');
      break;
    case 'portal_revealed':
    case 'ritual_altar_destroyed':
      sounds.push('objective_complete');
      break;
    case 'boss_defeated':
      if (event.portalUnlocked) sounds.push('objective_complete');
      break;
    case 'secret_passage_opened':
      sounds.push('disarm_success');
      break;
    case 'monster_detected':
      if (event.source === 'passive' && isLocalEvent(event.heroId, localPlayerId)) {
        const monster = state.grid[event.at.row]?.[event.at.col]?.monster;
        sounds.push(monster?.isBoss || monster?.isGuardian ? 'perception_boss' : 'perception_ping');
      }
      break;
    case 'phoenix_auto_revive':
    case 'phoenix_ally_revived':
      sounds.push('resurrect');
      break;
    case 'player_became_ghost':
      addPersonal(event.heroId, 'combat_lose');
      break;
    case 'floor_completed':
    case 'expedition_completed':
      sounds.push('floor_complete');
      break;
    default:
      break;
  }

  return sounds;
}
