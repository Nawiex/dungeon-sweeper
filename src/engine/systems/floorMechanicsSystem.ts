import { FLOOR_MECHANICS_BALANCE } from '../config/balance';
import type { SeededRNG } from '../rng';
import type {
  BiomeId,
  Coord,
  FloorConfig,
  FloorModifiers,
  HeroState,
  LevelUpChoice,
  PowerupPayload,
  Tile,
} from '../types';

export interface ResolvedFloorModifiers {
  biomeId: BiomeId;
  sealedPortal: boolean;
  hiddenPortal: boolean;
  secretSwitch: boolean;
  magicWell: boolean;
  magicWellHeal?: { hp: number; mana: number };
}

/**
 * Resolves floor modifiers for Hito 9A (and future Hito 9B Biomes/Expeditions):
 * - Explicit boolean flags inside `floorConfig.modifiers` are obeyed deterministically.
 * - Omitted flags fall back to moderate progressive standard-mode probabilities (Floor 2+ for Blue mechanics).
 * - In standard random mode, `sealedPortal` and `hiddenPortal` are mutually exclusive for clear pacing.
 */
export function resolveFloorModifiers(
  floor: number,
  floorConfig: FloorConfig | undefined,
  rng: SeededRNG,
): ResolvedFloorModifiers {
  const mods: FloorModifiers = floorConfig?.modifiers ?? {};
  const biomeId: BiomeId = floorConfig?.biomeId ?? 'standard';

  // Magic Well roll (rare recovery resource)
  const wellChance = Math.min(
    FLOOR_MECHANICS_BALANCE.magicWellMaxChance,
    FLOOR_MECHANICS_BALANCE.magicWellBaseChance + Math.max(0, floor - 1) * 0.03,
  );
  const magicWell =
    typeof mods.magicWell === 'boolean' ? mods.magicWell : rng.next() < wellChance;

  // Portal modifier roll (Sealed vs Hidden)
  let sealedPortal: boolean;
  let hiddenPortal: boolean;

  if (typeof mods.sealedPortal === 'boolean' || typeof mods.hiddenPortal === 'boolean') {
    sealedPortal = Boolean(mods.sealedPortal);
    hiddenPortal = Boolean(mods.hiddenPortal);
  } else if (floor < FLOOR_MECHANICS_BALANCE.minFloorForComplexMechanics) {
    sealedPortal = false;
    hiddenPortal = false;
  } else {
    const sealedP = FLOOR_MECHANICS_BALANCE.sealedPortalChance(floor);
    const hiddenP = FLOOR_MECHANICS_BALANCE.hiddenPortalChance(floor);
    const portalRoll = rng.next();
    if (portalRoll < sealedP) {
      sealedPortal = true;
      hiddenPortal = false;
    } else if (portalRoll < sealedP + hiddenP) {
      sealedPortal = false;
      hiddenPortal = true;
    } else {
      sealedPortal = false;
      hiddenPortal = false;
    }
  }

  // Secret Switch + hidden annex room
  const secretSwitch =
    typeof mods.secretSwitch === 'boolean'
      ? mods.secretSwitch
      : floor >= FLOOR_MECHANICS_BALANCE.minFloorForComplexMechanics &&
        rng.next() < FLOOR_MECHANICS_BALANCE.secretSwitchChance(floor);

  return {
    biomeId,
    sealedPortal,
    hiddenPortal,
    secretSwitch,
    magicWell,
    magicWellHeal: mods.magicWellHeal,
  };
}

/**
 * Rolls HP/MP recovery amounts (1..3 combinations; +3/+3 is rarest) for a Magic Well.
 */
export function rollMagicWellHeal(
  rng: SeededRNG,
  override?: { hp: number; mana: number },
): { hp: number; mana: number } {
  if (override) {
    return {
      hp: Math.max(1, Math.min(3, Math.round(override.hp))),
      mana: Math.max(1, Math.min(3, Math.round(override.mana))),
    };
  }
  const presets = FLOOR_MECHANICS_BALANCE.magicWellPresets;
  const totalWeight = presets.reduce((sum, p) => sum + p.weight, 0);
  let roll = rng.next() * totalWeight;
  for (const preset of presets) {
    roll -= preset.weight;
    if (roll <= 0) {
      return { hp: preset.hp, mana: preset.mana };
    }
  }
  return { hp: presets[0].hp, mana: presets[0].mana };
}

const PERMANENT_SCROLL_CATALOG: readonly {
  stat: LevelUpChoice;
  name: string;
  shortTag: string;
}[] = [
  { stat: 'power', name: 'Pergamino de Poder', shortTag: '+1 POWER perm.' },
  { stat: 'perception', name: 'Pergamino de Percepción', shortTag: '+1 PER perm.' },
  { stat: 'vitality', name: 'Pergamino de Vitalidad', shortTag: '+1 HP Máx perm.' },
  { stat: 'mana', name: 'Pergamino de Maná', shortTag: '+1 MP Máx perm.' },
];

export function rollPermanentStatScroll(rng: SeededRNG): Extract<PowerupPayload, { kind: 'permanent_scroll' }> {
  const chosen = PERMANENT_SCROLL_CATALOG[rng.nextInt(PERMANENT_SCROLL_CATALOG.length)];
  return {
    kind: 'permanent_scroll',
    stat: chosen.stat,
    name: chosen.name,
    shortTag: chosen.shortTag,
  };
}

/**
 * Applies a Permanent Stat Scroll reward found inside a Secret Annex chamber.
 */
export function applyPermanentStatScroll(hero: HeroState, stat: LevelUpChoice): HeroState {
  if (stat === 'power') {
    return { ...hero, power: hero.power + 1 };
  }
  if (stat === 'perception') {
    return { ...hero, perception: hero.perception + 1 };
  }
  if (stat === 'vitality') {
    const maxHp = hero.maxHp + 1;
    const hp = hero.isGhost ? hero.hp : Math.min(maxHp, hero.hp + 1);
    return { ...hero, maxHp, hp };
  }
  const maxMana = hero.maxMana + 1;
  const mana = hero.isGhost ? hero.mana : Math.min(maxMana, hero.mana + 1);
  return { ...hero, maxMana, mana };
}

/**
 * Drinks from an active Magic Well, restoring up to `well.hp` HP and `well.mana` MP
 * (capped at hero maxHp/maxMana) and marking the well as dry (`used = true`).
 */
export function drinkFromMagicWell(
  hero: HeroState,
  tile: Tile,
): {
  ok: boolean;
  hero: HeroState;
  hpRestored: number;
  manaRestored: number;
  wellHp: number;
  wellMana: number;
} {
  if (tile.category !== 'MAGIC_WELL' || !tile.magicWell || tile.magicWell.used) {
    return { ok: false, hero, hpRestored: 0, manaRestored: 0, wellHp: 0, wellMana: 0 };
  }

  const { hp: wellHp, mana: wellMana } = tile.magicWell;
  const nextHp = Math.min(hero.maxHp, hero.hp + wellHp);
  const nextMana = Math.min(hero.maxMana, hero.mana + wellMana);
  const hpRestored = Math.max(0, nextHp - hero.hp);
  const manaRestored = Math.max(0, nextMana - hero.mana);

  tile.magicWell = {
    ...tile.magicWell,
    used: true,
  };
  tile.collected = true;

  return {
    ok: true,
    hero: {
      ...hero,
      hp: nextHp,
      mana: nextMana,
    },
    hpRestored,
    manaRestored,
    wellHp,
    wellMana,
  };
}

/**
 * Opens all hidden `secretAnnex` wall cells in `grid`, converting them from VOID
 * into walkable EMPTY / POWERUP tiles so the player can enter and loot the Permanent Stat Scroll.
 * Caller MUST invoke `computeRadarSignals(grid)` right after to recalculate adjacent clues!
 */
export function openSecretPassageInGrid(grid: Tile[][]): {
  opened: boolean;
  doorAt: Coord | null;
  revealedCoords: Coord[];
} {
  let doorAt: Coord | null = null;
  const revealedCoords: Coord[] = [];

  for (let row = 0; row < grid.length; row += 1) {
    for (let col = 0; col < grid[row].length; col += 1) {
      const tile = grid[row][col];
      if (!tile.secretAnnex) continue;

      const annex = tile.secretAnnex;
      tile.category = annex.hiddenCategory;
      tile.powerup = annex.hiddenPowerup ? { ...annex.hiddenPowerup } : undefined;
      tile.secretAnnex = undefined;
      tile.sealed = false;
      tile.collected = false;

      if (annex.isDoor) {
        doorAt = { row, col };
        tile.visibility = 'revealed';
        revealedCoords.push({ row, col });
      } else {
        tile.visibility = 'hidden';
      }
    }
  }

  return {
    opened: doorAt !== null,
    doorAt,
    revealedCoords,
  };
}
