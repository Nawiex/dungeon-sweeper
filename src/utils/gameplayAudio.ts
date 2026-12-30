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

export interface GameplaySoundCue {
  soundId: SoundEffectId;
  delayMs: number;
}

const COIN_GAIN_OVERLAP_DELAY_MS = 90;

export function getGameplayEventSoundCues(
  event: GameEvent,
  state: GameState,
  localPlayerId?: string,
): GameplaySoundCue[] {
  const cues: GameplaySoundCue[] = [];
  const addPersonal = (heroId: string | undefined, soundId: SoundEffectId, delayMs = 0) => {
    if (isLocalEvent(heroId, localPlayerId)) cues.push({ soundId, delayMs });
  };
  const addCoinGain = (heroId: string | undefined, goldGained?: number) => {
    if ((goldGained ?? 0) > 0 && isLocalEvent(heroId, localPlayerId)) {
      const hasEarlierCue = cues.length > 0;
      cues.push({
        soundId: 'coin_gain',
        delayMs: hasEarlierCue ? COIN_GAIN_OVERLAP_DELAY_MS : 0,
      });
    }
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
      cues.push({ soundId: 'shield_block', delayMs: 0 });
    }
    if ((status.manaDrained ?? 0) > 0) cues.push({ soundId: 'mana_drain', delayMs: 0 });
    if (status.cursedApplied || status.blindedApplied) {
      cues.push({ soundId: 'debuff_applied', delayMs: 0 });
    }
  };

  switch (event.type) {
    case 'gold_collected':
      addPersonal(event.heroId, 'coin_gain');
      break;
    case 'shop_sold':
      addPersonal(event.heroId, 'coin_gain');
      break;
    case 'lockpicks_collected':
      addPersonal(event.heroId, 'loot_common');
      addCoinGain(event.heroId, event.goldGained);
      break;
    case 'passive_collected':
    case 'consumable_collected':
      if (isLocalEvent(event.heroId, localPlayerId)) {
        cues.push({ soundId: lootSound(event.itemId), delayMs: 0 });
        addCoinGain(event.heroId, event.goldGained);
      }
      break;
    case 'magic_pouch_converted':
      addPersonal(event.heroId, 'loot_rare');
      break;
    case 'cleric_luck_triggered':
      cues.push({ soundId: 'loot_rare', delayMs: 0 });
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
      if (isLocalEvent(event.heroId, localPlayerId)) {
        cues.push({ soundId: 'combat_lose', delayMs: 0 });
      }
      addCombatStatusSounds(event.heroId, event);
      break;
    case 'combat_victory':
      addPersonal(event.heroId, 'combat_win');
      addCombatStatusSounds(event.heroId, event);
      addCoinGain(event.heroId, event.goldGained);
      break;
    case 'combat_bounce':
      addPersonal(event.heroId, 'combat_lose');
      addCombatStatusSounds(event.heroId, event);
      break;
    case 'trap_disarmed':
      addPersonal(event.heroId, 'disarm_success');
      addCoinGain(event.heroId, event.goldGained);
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
        cues.push({ soundId: 'item_drink', delayMs: 0 });
        if (event.curseCleansed || event.blindCleansed) {
          cues.push({ soundId: 'cleanse', delayMs: 0 });
        }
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
        cues.push({ soundId: 'cleanse', delayMs: 0 });
      }
      break;
    case 'consumable_used':
      if (!isLocalEvent(event.heroId, localPlayerId)) break;
      if (
        event.itemId === 'health_potion' ||
        event.itemId === 'mana_potion' ||
        event.itemId === 'cleanse_elixir'
      ) {
        cues.push({ soundId: 'item_drink', delayMs: 0 });
        if (event.itemId === 'cleanse_elixir') cues.push({ soundId: 'cleanse', delayMs: 0 });
      } else if (
        event.itemId === 'radar_scroll' ||
        event.itemId === 'shield_scroll' ||
        event.itemId === 'venom_vial' ||
        event.itemId.startsWith('gem_')
      ) {
        cues.push({ soundId: 'item_scroll', delayMs: 0 });
      } else {
        cues.push({ soundId: 'power_cast', delayMs: 0 });
      }
      break;
    case 'item_dropped':
      addPersonal(event.heroId, 'item_drop');
      break;
    case 'level_up_ready':
      cues.push({ soundId: 'level_up_ready', delayMs: 0 });
      break;
    case 'portal_seal_broken':
      cues.push({ soundId: 'objective_complete', delayMs: 0 });
      break;
    case 'portal_revealed':
    case 'ritual_altar_destroyed':
      cues.push({ soundId: 'objective_complete', delayMs: 0 });
      break;
    case 'boss_defeated':
      if (event.portalUnlocked) cues.push({ soundId: 'objective_complete', delayMs: 0 });
      break;
    case 'secret_passage_opened':
      cues.push({ soundId: 'disarm_success', delayMs: 0 });
      break;
    case 'monster_detected':
      if (event.source === 'passive' && isLocalEvent(event.heroId, localPlayerId)) {
        const monster = state.grid[event.at.row]?.[event.at.col]?.monster;
        cues.push({
          soundId: monster?.isBoss || monster?.isGuardian ? 'perception_boss' : 'perception_ping',
          delayMs: 0,
        });
      }
      break;
    case 'phoenix_auto_revive':
    case 'phoenix_ally_revived':
      cues.push({ soundId: 'resurrect', delayMs: 0 });
      break;
    case 'player_became_ghost':
      addPersonal(event.heroId, 'combat_lose');
      break;
    case 'floor_completed':
    case 'expedition_completed':
      cues.push({ soundId: 'floor_complete', delayMs: 0 });
      break;
    default:
      break;
  }

  return cues;
}

export function getGameplayEventSounds(
  event: GameEvent,
  state: GameState,
  localPlayerId?: string,
): SoundEffectId[] {
  return getGameplayEventSoundCues(event, state, localPlayerId).map((cue) => cue.soundId);
}
