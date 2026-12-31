import type { BiomeId, JobId, MonsterVisualId } from '../types';
import { APP_VERSION } from './version';

declare const __ASSET_BUILD_ID__: string | undefined;

export const ASSET_BUILD_ID: string =
  typeof __ASSET_BUILD_ID__ === 'string' && __ASSET_BUILD_ID__.trim().length > 0
    ? __ASSET_BUILD_ID__.trim()
    : APP_VERSION;

export const ASSET_VERSION: string = ASSET_BUILD_ID;

/**
 * Appends `?v=<ASSET_BUILD_ID>` to static replaceable asset URLs so browsers, CDNs,
 * and the PWA Service Worker always fetch fresh sprites & audio after every build/deploy.
 */
export function withAssetVersion(path: string): string {
  if (!path || path.startsWith('data:')) return path;
  if (/[?&]v=/.test(path)) return path;
  const sep = path.includes('?') ? '&' : '?';
  return `${path}${sep}v=${encodeURIComponent(ASSET_BUILD_ID)}`;
}

export type SoundEffectId =
  | 'disarm_success'
  | 'disarm_fail'
  | 'combat_win'
  | 'combat_lose'
  | 'power_cast'
  | 'floor_complete'
  | 'loot_common'
  | 'loot_rare'
  | 'debuff_applied'
  | 'shield_block'
  | 'mana_drain'
  | 'cleanse'
  | 'item_drink'
  | 'item_scroll'
  | 'item_drop'
  | 'action_blocked'
  | 'level_up_ready'
  | 'objective_complete'
  | 'perception_ping'
  | 'perception_boss'
  | 'resurrect'
  | 'coin_gain';

export type MusicTrackId = 'bgm_exploration';

export type AudioAssetId = SoundEffectId | MusicTrackId;

/**
 * Clean inline SVG data-URI fallback used if any replaceable file in /public/assets/ is missing.
 */
export const FALLBACK_SPRITE_DATA_URI =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60">' +
      '<rect x="6" y="6" width="48" height="48" rx="14" fill="#1e2248" stroke="#67e8f9" stroke-width="3"/>' +
      '<polygon points="30,15 44,30 30,45 16,30" fill="#38e4ff" opacity="0.85"/>' +
      '<circle cx="30" cy="30" r="5" fill="#ffffff"/>' +
      '</svg>',
  );

/**
 * Replaceable hero sprite paths (rendered on the 2D top-down dungeon board).
 * Swap any SVG inside /public/assets/sprites/heroes/ without touching code.
 */
export const HERO_SPRITE_MANIFEST: Record<JobId, string> = {
  WARRIOR: '/assets/sprites/heroes/warrior.svg',
  ROGUE: '/assets/sprites/heroes/rogue.svg',
  MAGE: '/assets/sprites/heroes/mage.svg',
  CLERIC: '/assets/sprites/heroes/cleric.svg',
};

/**
 * Replaceable hero HUD portrait paths (rendered in the top-left Hero HUD).
 */
export const HERO_PORTRAIT_MANIFEST: Record<JobId, string> = {
  WARRIOR: '/assets/sprites/heroes/warrior_portrait.svg',
  ROGUE: '/assets/sprites/heroes/rogue_portrait.svg',
  MAGE: '/assets/sprites/heroes/mage_portrait.svg',
  CLERIC: '/assets/sprites/heroes/cleric_portrait.svg',
};

/**
 * Replaceable monster sprite paths spanning Tiers 1 through 7.
 * Swap any SVG inside /public/assets/sprites/monsters/ without touching code.
 */
export const MONSTER_SPRITE_MANIFEST: Record<MonsterVisualId, string> = {
  slime: '/assets/sprites/monsters/slime.svg',
  bat: '/assets/sprites/monsters/bat.svg',
  goblin: '/assets/sprites/monsters/goblin.svg',
  skeleton: '/assets/sprites/monsters/skeleton.svg',
  mimic: '/assets/sprites/monsters/mimic.svg',
  golem: '/assets/sprites/monsters/golem.svg',
  wraith: '/assets/sprites/monsters/wraith.svg',
  dragon: '/assets/sprites/monsters/crystal_dragon.svg',
  lich: '/assets/sprites/monsters/lich.svg',
  titan: '/assets/sprites/monsters/titan.svg',
  archlich: '/assets/sprites/monsters/archlich.svg',
  magma_colossus: '/assets/sprites/monsters/magma_colossus.svg',
  void_overlord: '/assets/sprites/monsters/void_overlord.svg',
  crystal_hydra: '/assets/sprites/monsters/crystal_hydra.svg',
  zombie: '/assets/sprites/monsters/zombie.svg',
  bandit: '/assets/sprites/monsters/bandit.svg',
  dark_fairy: '/assets/sprites/monsters/dark_fairy.svg',
  orc: '/assets/sprites/monsters/orc.svg',
  giant_toad: '/assets/sprites/monsters/giant_toad.svg',
  giant_spider: '/assets/sprites/monsters/giant_spider.svg',
  shadow_wolf: '/assets/sprites/monsters/shadow_wolf.svg',
  mummy: '/assets/sprites/monsters/mummy.svg',
  gargoyle: '/assets/sprites/monsters/gargoyle.svg',
  earth_elemental: '/assets/sprites/monsters/earth_elemental.svg',
  water_elemental: '/assets/sprites/monsters/water_elemental.svg',
  winter_wolf: '/assets/sprites/monsters/winter_wolf.svg',
  swamp_witch: '/assets/sprites/monsters/swamp_witch.svg',
  lesser_demon: '/assets/sprites/monsters/lesser_demon.svg',
  ice_elemental: '/assets/sprites/monsters/ice_elemental.svg',
  fire_elemental: '/assets/sprites/monsters/fire_elemental.svg',
  fallen_knight: '/assets/sprites/monsters/fallen_knight.svg',
  vampire: '/assets/sprites/monsters/vampire.svg',
  void_knight: '/assets/sprites/monsters/void_knight.svg',
  giant_turtle: '/assets/sprites/monsters/giant_turtle.svg',
  guardian_tree: '/assets/sprites/monsters/guardian_tree.svg',
  giant: '/assets/sprites/monsters/giant.svg',
  yeti: '/assets/sprites/monsters/yeti.svg',
  fire_giant: '/assets/sprites/monsters/fire_giant.svg',
  red_dragon: '/assets/sprites/monsters/red_dragon.svg',
  crystal_dragon: '/assets/sprites/monsters/crystal_dragon.svg',
  abyssal_dragon: '/assets/sprites/monsters/abyssal_dragon.svg',
  frost_stalker: '/assets/sprites/monsters/frost_stalker.svg',
  eclipse_acolyte: '/assets/sprites/monsters/eclipse_acolyte.svg',
  boss_ritual_lord: '/assets/sprites/monsters/boss_ritual_lord.svg',
  boss_shadow_stalker: '/assets/sprites/monsters/boss_shadow_stalker.svg',
  boss_abyss_sovereign: '/assets/sprites/monsters/boss_abyss_sovereign.svg',
};

/**
 * Replaceable audio asset paths (.wav files inside /public/assets/audio/).
 */
export const AUDIO_MANIFEST: Record<AudioAssetId, string> = {
  bgm_exploration: '/assets/audio/music/bgm_exploration.wav',
  disarm_success: '/assets/audio/sfx/disarm_success.wav',
  disarm_fail: '/assets/audio/sfx/disarm_fail.wav',
  combat_win: '/assets/audio/sfx/combat_win.wav',
  combat_lose: '/assets/audio/sfx/combat_lose.wav',
  power_cast: '/assets/audio/sfx/power_cast.wav',
  floor_complete: '/assets/audio/sfx/floor_complete.wav',
  loot_common: '/assets/audio/sfx/loot_common.wav',
  loot_rare: '/assets/audio/sfx/loot_rare.wav',
  debuff_applied: '/assets/audio/sfx/debuff_applied.wav',
  shield_block: '/assets/audio/sfx/shield_block.wav',
  mana_drain: '/assets/audio/sfx/mana_drain.wav',
  cleanse: '/assets/audio/sfx/cleanse.wav',
  item_drink: '/assets/audio/sfx/item_drink.wav',
  item_scroll: '/assets/audio/sfx/item_scroll.wav',
  item_drop: '/assets/audio/sfx/item_drop.wav',
  action_blocked: '/assets/audio/sfx/action_blocked.wav',
  level_up_ready: '/assets/audio/sfx/level_up_ready.wav',
  objective_complete: '/assets/audio/sfx/objective_complete.wav',
  perception_ping: '/assets/audio/sfx/perception_ping.wav',
  perception_boss: '/assets/audio/sfx/perception_boss.wav',
  resurrect: '/assets/audio/sfx/resurrect.wav',
  coin_gain: '/assets/audio/sfx/coin_gain.wav',
};

export function getHeroSpritePath(jobId: JobId): string {
  return withAssetVersion(HERO_SPRITE_MANIFEST[jobId] ?? FALLBACK_SPRITE_DATA_URI);
}

export function getHeroPortraitPath(jobId: JobId): string {
  return withAssetVersion(HERO_PORTRAIT_MANIFEST[jobId] ?? FALLBACK_SPRITE_DATA_URI);
}

export function getMonsterSpritePath(visualId: MonsterVisualId): string {
  return withAssetVersion(MONSTER_SPRITE_MANIFEST[visualId] ?? FALLBACK_SPRITE_DATA_URI);
}

export function getAudioPath(soundId: AudioAssetId): string {
  return withAssetVersion(AUDIO_MANIFEST[soundId]);
}

export type BiomeWallPieceId =
  | 'wall_n'
  | 'wall_n_alt'
  | 'wall_s'
  | 'wall_w'
  | 'wall_e'
  | 'corner_nw'
  | 'corner_ne'
  | 'corner_sw'
  | 'corner_se';

export const BIOME_ASSET_DIR: Record<BiomeId, string> = {
  CATACOMBS: 'catacombs',
  ENCHANTED_FOREST: 'enchanted_forest',
  SPORE_SWAMP: 'spore_swamp',
  FROZEN_PEAK: 'frozen_peak',
  VOLCANIC_ABYSS: 'volcanic_abyss',
};

export function getBiomeWallAssetPath(biomeId: BiomeId, piece: BiomeWallPieceId): string {
  return withAssetVersion(`/assets/biomes/${BIOME_ASSET_DIR[biomeId]}/${piece}.svg`);
}

export function getBiomePropAssetPath(biomeId: BiomeId, propFile: string): string {
  return withAssetVersion(`/assets/biomes/${BIOME_ASSET_DIR[biomeId]}/${propFile}.svg`);
}
