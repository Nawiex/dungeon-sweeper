import { projectGameStateForPlayer, sanitizeInventory } from '../src/engine/index';
import type {
  AbilityId,
  CampfireSupplyId,
  Coord,
  ExpeditionLength,
  GameState,
  HeroFacing,
  HeroState,
  JobId,
  LevelUpChoice,
  MultiTileBossState,
  Tile,
  TileMonsterInstance,
} from '../src/engine/types';
import type {
  GameStateDelta,
  GameStateMetaDelta,
  TileDeltaEntry,
} from '../src/engine/netProtocol';
import { MAX_NAME_LENGTH, SOCKET_MAX_EVENTS_PER_SEC } from '../src/engine/netProtocol';

const VALID_JOBS: ReadonlySet<string> = new Set<JobId>([
  'WARRIOR',
  'ROGUE',
  'MAGE',
  'CLERIC',
]);

const VALID_FACINGS: ReadonlySet<string> = new Set<HeroFacing>([
  'UP',
  'DOWN',
  'LEFT',
  'RIGHT',
]);

const VALID_LEVEL_UP_CHOICES: ReadonlySet<string> = new Set<LevelUpChoice>([
  'power',
  'perception',
  'vitality',
  'mana',
]);

const VALID_ABILITY_IDS: ReadonlySet<string> = new Set<AbilityId>([
  'crushing_blow',
  'warrior_vigor',
  'warrior_stun',
  'shadow_hands',
  'master_alchemist',
  'rogue_shadow_cloak',
  'mage_dispel',
  'mage_far_sight',
  'mage_antimagic_shield',
  'cleric_heal',
  'blessing_of_luck',
  'power_infusion',
]);

const VALID_SUPPLY_IDS: ReadonlySet<string> = new Set<CampfireSupplyId>([
  'heal_2_hp',
  'add_2_lockpicks',
  'give_arcane_blessing_scroll',
  'give_health_potion',
  'give_mana_potion',
  'give_radar_scroll',
  'give_venom_vial',
  'give_power_elixir',
  'give_clarity_elixir',
  'give_cleanse_elixir',
  'give_phoenix_scroll',
]);

const VALID_EXPEDITION_LENGTHS: ReadonlySet<string> = new Set<ExpeditionLength>([
  'SHORT',
  'MEDIUM',
  'LONG',
]);

const EMPTY_SIGNAL = {
  danger: 0,
  exit: 0,
  powerup: 0,
  total: 0,
  color: 'none' as const,
};

/**
 * Strips HTML tags, angle brackets, and ASCII control characters from user-supplied text,
 * collapses whitespace, and caps length to `maxLen` (default 20 chars).
 */
export function sanitizeDisplayText(
  raw: unknown,
  fallback: string,
  maxLen: number = MAX_NAME_LENGTH,
): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw
    .replace(/<[^>]*>/g, '')
    .replace(/[<>]/g, '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .replace(/\s+/g, ' ');
  return cleaned.length > 0 ? cleaned.slice(0, maxLen) : fallback;
}

/**
 * Normalizes a room ID / 5-char private room code (alphanumeric uppercase).
 */
export function sanitizeRoomCode(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 8);
}

/**
 * Validates a session ID string (trimmed, printable, bounded length).
 */
export function sanitizeSessionId(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u001F\u007F\s]/g, '')
    .slice(0, 64);
}

/**
 * Parses `CORS_ORIGIN` env var:
 * - Empty or `*` -> `*` (LAN default)
 * - Single origin or comma-separated list -> trimmed string[] (e.g. Vercel URLs)
 */
export function parseCorsOrigin(raw: string | undefined): string | string[] {
  const trimmed = (raw ?? '*').trim();
  if (!trimmed || trimmed === '*') return '*';
  const origins = trimmed
    .split(',')
    .map((entry) => entry.trim().replace(/\/+$/, ''))
    .filter((entry) => entry.length > 0);
  if (origins.length === 0 || origins.includes('*')) return '*';
  return origins.length === 1 ? origins[0] : origins;
}

export function isValidCoordPayload(
  coord: unknown,
  rows: number,
  cols: number,
): coord is Coord {
  if (!coord || typeof coord !== 'object') return false;
  const { row, col } = coord as Record<string, unknown>;
  return (
    typeof row === 'number' &&
    typeof col === 'number' &&
    Number.isInteger(row) &&
    Number.isInteger(col) &&
    row >= 0 &&
    row < rows &&
    col >= 0 &&
    col < cols
  );
}

export function isValidMoveDelta(dRow: unknown, dCol: unknown): boolean {
  return (
    typeof dRow === 'number' &&
    typeof dCol === 'number' &&
    Number.isInteger(dRow) &&
    Number.isInteger(dCol) &&
    Math.abs(dRow) + Math.abs(dCol) === 1
  );
}

export function isValidSlotIndex(slotIndex: unknown): slotIndex is number {
  return (
    typeof slotIndex === 'number' &&
    Number.isInteger(slotIndex) &&
    slotIndex >= 0 &&
    slotIndex < 16
  );
}

export function isValidJobId(value: unknown): value is JobId {
  return typeof value === 'string' && VALID_JOBS.has(value);
}

export function isValidFacing(value: unknown): value is HeroFacing {
  return typeof value === 'string' && VALID_FACINGS.has(value);
}

export function isValidLevelUpChoice(value: unknown): value is LevelUpChoice {
  return typeof value === 'string' && VALID_LEVEL_UP_CHOICES.has(value);
}

export function isValidAbilityId(value: unknown): value is AbilityId {
  return typeof value === 'string' && VALID_ABILITY_IDS.has(value);
}

export function isValidSupplyId(value: unknown): value is CampfireSupplyId {
  return typeof value === 'string' && VALID_SUPPLY_IDS.has(value);
}

export function isValidExpeditionLength(value: unknown): value is ExpeditionLength {
  return typeof value === 'string' && VALID_EXPEDITION_LENGTHS.has(value);
}

/**
 * Creates a sanitized placeholder for a Shadow Monster (`revealLevel === 'shadow'`)
 * so WebSocket traffic NEVER exposes real `power`, `stealth`, `tier`, `name`, or `abilities`.
 */
function sanitizeShadowMonster(source?: TileMonsterInstance): TileMonsterInstance {
  return {
    definitionId: 'shadow_unknown',
    name: source?.isBoss
      ? 'Jefe Sombrío'
      : source?.isGuardian
        ? 'Guardián Sombrío'
        : 'Monstruo Sombrío',
    tier: 1,
    power: 0,
    stealth: 0,
    damage: 0,
    xpReward: 0,
    visualId: 'wraith',
    idleAnimation: 'spirit',
    animationType: 'float',
    abilities: [],
    revealLevel: 'shadow',
    defeated: false,
    isGuardian: Boolean(source?.isGuardian),
    holdsSeal: Boolean(source?.holdsSeal),
    isBoss: Boolean(source?.isBoss),
    isMiniBoss: Boolean(source?.isMiniBoss),
    isMultiTilePart: Boolean(source?.isMultiTilePart),
    multiTileBossId: source?.multiTileBossId,
    multiTileRole: source?.multiTileRole,
    multiTileFlankId: source?.multiTileFlankId,
    flankLabelEs: source?.flankLabelEs,
    flankLabelEn: source?.flankLabelEn,
    hasSpecialTraits: Boolean(source && source.abilities.length > 0),
  };
}

/**
 * Hito 11B Anti-MapHack sanitizer for multi-tile bosses:
 * - Completely omits bosses whose silhouette has NOT been revealed yet.
 * - Strips true core `power`/`stealth`/`abilities` while core is not yet `'full'` (Phase 1 / locked).
 */
export function sanitizeMultiTileBossesForClient(
  bosses: readonly MultiTileBossState[] | undefined,
): MultiTileBossState[] | undefined {
  if (!bosses || bosses.length === 0) return undefined;
  const visible = bosses.filter((b) => b.silhouetteRevealed);
  if (visible.length === 0) return [];
  return visible.map((b) => ({
    ...b,
    flanks: b.flanks.map((f) => ({ ...f })),
    coreMonster:
      b.coreMonster.revealLevel === 'full' || b.defeated
        ? {
            ...b.coreMonster,
            abilities: [...b.coreMonster.abilities],
            bossAltarTraits: b.coreMonster.bossAltarTraits
              ? [...b.coreMonster.bossAltarTraits]
              : undefined,
          }
        : sanitizeShadowMonster(b.coreMonster),
  }));
}

/**
 * Anti-MapHack Single-Tile Sanitizer (shared by both full `game:state` snapshots and `state_delta` tiles).
 * Strips every hidden secret (`trap`, `monster`, `powerup`, `magicWell`, `specialFeature`, `secretAnnex`,
 * `portalHidden`, and hidden signals) without traversing or cloning unrelated tiles.
 */
export function sanitizeTileForClient(tile: Tile): Tile {
  // Hito 9A Anti-MapHack: NEVER leak `secretAnnex` metadata on unopened VOID walls!
  if (tile.category === 'VOID') {
    return {
      id: tile.id,
      row: tile.row,
      col: tile.col,
      category: 'VOID',
      visibility: 'hidden',
      sealed: false,
      disarmed: false,
      destroyed: false,
      collected: false,
      radarScanned: false,
      runeVariant: tile.runeVariant,
      crackVariant: tile.crackVariant,
      signals: { ...EMPTY_SIGNAL },
    };
  }

  // 1. Hidden tiles
  if (tile.visibility === 'hidden') {
    // 1a. Scanned by Runa de Exploración / Radar Scroll (exposes trapVariant ONLY when scanned; strips roomId!)
    if (tile.radarScanned && tile.category === 'DANGER' && tile.dangerSubtype) {
      return {
        id: tile.id,
        row: tile.row,
        col: tile.col,
        category: 'DANGER',
        dangerSubtype: tile.dangerSubtype,
        trapVariant:
          tile.dangerSubtype === 'TRAP' ? (tile.trapVariant ?? 'NORMAL') : undefined,
        trapmasterUpgraded:
          tile.dangerSubtype === 'TRAP' && tile.trapmasterUpgraded ? true : undefined,
        visibility: 'hidden',
        sealed: tile.sealed,
        disarmed: false,
        destroyed: false,
        collected: false,
        radarScanned: true,
        runeVariant: tile.runeVariant,
        crackVariant: tile.crackVariant,
        signals: { ...EMPTY_SIGNAL },
      };
    }

    // 1b. Unrevealed & unscanned hidden tile: strip secret category, trap, monster, powerup, magicWell, specialFeature, portalHidden, droppedItem & signals!
    return {
      id: tile.id,
      row: tile.row,
      col: tile.col,
      category: 'EMPTY',
      visibility: 'hidden',
      sealed: tile.sealed,
      disarmed: false,
      destroyed: false,
      collected: false,
      radarScanned: false,
      justUnlocked: tile.justUnlocked ? true : undefined,
      runeVariant: tile.runeVariant,
      crackVariant: tile.crackVariant,
      signals: { ...EMPTY_SIGNAL },
    };
  }

  // 1c. Hito 9A Anti-MapHack: Revealed tile that actually contains an unrevealed hidden EXIT portal
  // MUST appear as plain EMPTY floor over WebSocket until the Vision Obelisk reveals it!
  if (tile.category === 'EXIT' && tile.portalHidden) {
    return {
      ...tile,
      category: 'EMPTY',
      portalHidden: undefined,
      secretAnnex: undefined,
      mirrorDir: tile.mirrorDir,
      mirrorSource: undefined,
      lavaStealth: undefined,
      signals: { ...tile.signals },
    };
  }

  // 2. Revealed tile with a Shadow Monster: strip true power, stealth, name, tier & abilities
  if (
    tile.category === 'DANGER' &&
    tile.dangerSubtype === 'MONSTER' &&
    tile.monster &&
    !tile.monster.defeated &&
    tile.monster.revealLevel === 'shadow'
  ) {
    return {
      ...tile,
      secretAnnex: undefined,
      mirrorDir: tile.mirrorDir,
      mirrorSource: undefined,
      lavaStealth: undefined,
      monster: sanitizeShadowMonster(tile.monster),
      signals: { ...tile.signals },
    };
  }

  // 3. Fully revealed tile (NEVER leak mirrorSource or lavaStealth; mirrorDir is safe UI metadata when revealed)
  return {
    ...tile,
    secretAnnex: undefined,
    mirrorDir: tile.mirrorDir,
    mirrorSource: undefined,
    lavaStealth: undefined,
    multiTileRef: tile.multiTileRef ? { ...tile.multiTileRef } : undefined,
    monster: tile.monster
      ? {
          ...tile.monster,
          abilities: [...tile.monster.abilities],
          bossAltarTraits: tile.monster.bossAltarTraits
            ? [...tile.monster.bossAltarTraits]
            : undefined,
        }
      : undefined,
    powerup: tile.powerup ? { ...tile.powerup } : undefined,
    magicWell: tile.magicWell ? { ...tile.magicWell } : undefined,
    specialFeature: tile.specialFeature ? { ...tile.specialFeature } : undefined,
    signals: { ...tile.signals },
  };
}

export function sanitizeHeroForClient(h: HeroState): HeroState {
  return {
    ...h,
    inventory: sanitizeInventory(h.inventory),
  };
}

export function sanitizeExitCoordForClient(state: GameState): Coord {
  const exitTile = state.grid[state.exitCoord.row]?.[state.exitCoord.col];
  const isExitRevealed = Boolean(
    exitTile && exitTile.visibility === 'revealed' && !exitTile.portalHidden,
  );
  return isExitRevealed ? { ...state.exitCoord } : { row: -1, col: -1 };
}

export function sanitizeGridForClient(grid: Tile[][]): Tile[][] {
  return grid.map((row) => row.map(sanitizeTileForClient));
}

function areStringArraysEqual(a: readonly string[], b: readonly string[]): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function areNumberArraysEqual(a: readonly number[], b: readonly number[]): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function areTilesFieldEqual(a: Tile, b: Tile): boolean {
  if (a === b) return true;
  if (
    a.category !== b.category ||
    a.visibility !== b.visibility ||
    a.dangerSubtype !== b.dangerSubtype ||
    a.trapVariant !== b.trapVariant ||
    a.trapmasterUpgraded !== b.trapmasterUpgraded ||
    a.iceDurability !== b.iceDurability ||
    a.brokenIce !== b.brokenIce ||
    a.isMirrorTile !== b.isMirrorTile ||
    a.mirrorDir !== b.mirrorDir ||
    a.roomId !== b.roomId ||
    a.multiTileRef?.bossId !== b.multiTileRef?.bossId ||
    a.multiTileRef?.role !== b.multiTileRef?.role ||
    a.multiTileRef?.flankId !== b.multiTileRef?.flankId ||
    a.sealed !== b.sealed ||
    a.disarmed !== b.disarmed ||
    a.destroyed !== b.destroyed ||
    a.collected !== b.collected ||
    a.radarScanned !== b.radarScanned ||
    a.droppedItem !== b.droppedItem ||
    a.portalHidden !== b.portalHidden ||
    a.justUnlocked !== b.justUnlocked ||
    a.signals.total !== b.signals.total ||
    a.signals.color !== b.signals.color ||
    a.signals.danger !== b.signals.danger ||
    a.signals.exit !== b.signals.exit ||
    a.signals.powerup !== b.signals.powerup
  ) {
    return false;
  }

  const ma = a.monster;
  const mb = b.monster;
  if (ma !== mb) {
    if (
      !ma ||
      !mb ||
      ma.definitionId !== mb.definitionId ||
      ma.revealLevel !== mb.revealLevel ||
      ma.power !== mb.power ||
      ma.stealth !== mb.stealth ||
      ma.defeated !== mb.defeated ||
      ma.isGuardian !== mb.isGuardian ||
      ma.holdsSeal !== mb.holdsSeal ||
      ma.isBoss !== mb.isBoss ||
      ma.bossBasePower !== mb.bossBasePower ||
      ma.bossAltarPowerBonus !== mb.bossAltarPowerBonus ||
      ma.bossAltarPowerCount !== mb.bossAltarPowerCount ||
      ma.bossAltarStealthBonus !== mb.bossAltarStealthBonus ||
      ma.basePower !== mb.basePower ||
      ma.baseStealth !== mb.baseStealth ||
      ma.permanentWeakening !== mb.permanentWeakening ||
      ma.affixPowerBonus !== mb.affixPowerBonus ||
      ma.commanderPowerBonus !== mb.commanderPowerBonus ||
      ma.avatarPowerBonus !== mb.avatarPowerBonus ||
      ma.ambusherStealthBonus !== mb.ambusherStealthBonus ||
      ma.biomeStealthBonus !== mb.biomeStealthBonus ||
      ma.hasSpecialTraits !== mb.hasSpecialTraits ||
      !areStringArraysEqual(ma.abilities, mb.abilities) ||
      !areStringArraysEqual(ma.bossAltarTraits ?? [], mb.bossAltarTraits ?? [])
    ) {
      return false;
    }
  }

  const pa = a.powerup;
  const pb = b.powerup;
  if (pa !== pb) {
    if (!pa || !pb || pa.kind !== pb.kind) return false;
    if (pa.kind === 'lockpicks' && pb.kind === 'lockpicks' && pa.amount !== pb.amount) return false;
    if (pa.kind === 'gold' && pb.kind === 'gold' && pa.amount !== pb.amount) return false;
    if (pa.kind === 'passive' && pb.kind === 'passive' && pa.itemId !== pb.itemId) return false;
    if (pa.kind === 'consumable' && pb.kind === 'consumable' && pa.itemId !== pb.itemId) return false;
  }

  const wa = a.magicWell;
  const wb = b.magicWell;
  if (wa !== wb) {
    if (!wa || !wb || wa.hp !== wb.hp || wa.mana !== wb.mana || wa.used !== wb.used) return false;
  }

  const sa = a.specialFeature;
  const sb = b.specialFeature;
  if (sa !== sb) {
    if (!sa || !sb || sa.kind !== sb.kind || sa.activated !== sb.activated) {
      return false;
    }
    if (sa.kind === 'ritual_altar' && sb.kind === 'ritual_altar' && sa.altarKind !== sb.altarKind) {
      return false;
    }
  }

  return true;
}

function hasHeroChanged(a: HeroState, b: HeroState): boolean {
  if (a === b) return false;
  if (
    a.name !== b.name ||
    a.job !== b.job ||
    a.position.row !== b.position.row ||
    a.position.col !== b.position.col ||
    a.facing !== b.facing ||
    a.hp !== b.hp ||
    a.maxHp !== b.maxHp ||
    a.shield !== b.shield ||
    a.mana !== b.mana ||
    a.maxMana !== b.maxMana ||
    a.power !== b.power ||
    a.tempPowerBonus !== b.tempPowerBonus ||
    a.powerInfusionActive !== b.powerInfusionActive ||
    a.itemTempPowerBonus !== b.itemTempPowerBonus ||
    a.powerElixirActive !== b.powerElixirActive ||
    a.perception !== b.perception ||
    a.itemTempPerceptionBonus !== b.itemTempPerceptionBonus ||
    a.clarityElixirActive !== b.clarityElixirActive ||
    a.lockpicks !== b.lockpicks ||
    a.gold !== b.gold ||
    a.shopReady !== b.shopReady ||
    a.pendingPhoenixShopRevive !== b.pendingPhoenixShopRevive ||
    (a.equipment?.sword ?? 0) !== (b.equipment?.sword ?? 0) ||
    (a.equipment?.lenses ?? 0) !== (b.equipment?.lenses ?? 0) ||
    (a.equipment?.armor ?? 0) !== (b.equipment?.armor ?? 0) ||
    (a.equipment?.crown ?? 0) !== (b.equipment?.crown ?? 0) ||
    (a.shopInventory?.length ?? 0) !== (b.shopInventory?.length ?? 0) ||
    a.level !== b.level ||
    a.xp !== b.xp ||
    a.xpToNextLevel !== b.xpToNextLevel ||
    a.pendingLevelUps !== b.pendingLevelUps ||
    a.inventorySlots !== b.inventorySlots ||
    a.steps !== b.steps ||
    a.isGhost !== b.isGhost ||
    a.isCursed !== b.isCursed ||
    a.isBlinded !== b.isBlinded ||
    a.shadowCloakActive !== b.shadowCloakActive ||
    a.shadowCloakCharges !== b.shadowCloakCharges ||
    a.atExitPortal !== b.atExitPortal ||
    a.campfirePicked !== b.campfirePicked ||
    a.campfireChoices.length !== b.campfireChoices.length ||
    !areNumberArraysEqual(a.pendingLevelUpLevels, b.pendingLevelUpLevels) ||
    !areStringArraysEqual(a.inventory, b.inventory) ||
    !areStringArraysEqual(a.pendingFloorDrops, b.pendingFloorDrops)
  ) {
    return true;
  }

  for (let i = 0; i < a.campfireChoices.length; i += 1) {
    if (a.campfireChoices[i].id !== b.campfireChoices[i].id) return true;
  }
  const saList = a.shopInventory ?? [];
  const sbList = b.shopInventory ?? [];
  for (let i = 0; i < saList.length; i += 1) {
    if (saList[i].offerId !== sbList[i]?.offerId || saList[i].sold !== sbList[i]?.sold) {
      return true;
    }
  }
  return false;
}

/**
 * Computes a minimal Anti-MapHack sanitized `GameStateDelta` between `prevState` and `nextState`
 * within the same floor. Sanitizes ONLY tiles that actually changed (0 tiles on revealed-floor walks!).
 * Returns `null` when a full `game:state` snapshot must be sent instead (floor change, wipe, or no cache).
 */
export function computeGameStateDelta(
  prevState: GameState,
  nextState: GameState,
  cachedSanitizedGrid: Tile[][] | null,
  nextVersion: number,
): GameStateDelta | null {
  if (!cachedSanitizedGrid) return null;
  if (nextState.floor !== prevState.floor) return null;
  if (nextState.status === 'lost' && prevState.status !== 'lost') return null;
  if (nextState.grid.length !== prevState.grid.length) return null;

  // 1. Minimal Tile Diff + Single-Tile Anti-MapHack Sanitization
  const tilesDelta: TileDeltaEntry[] = [];
  if (prevState.grid !== nextState.grid) {
    const rows = nextState.grid.length;
    for (let r = 0; r < rows; r += 1) {
      const prevRow = prevState.grid[r];
      const nextRow = nextState.grid[r];
      if (prevRow === nextRow) continue;
      const sanRow = cachedSanitizedGrid[r];
      if (!sanRow || prevRow.length !== nextRow.length) return null;

      for (let c = 0; c < nextRow.length; c += 1) {
        const prevRaw = prevRow[c];
        const nextRaw = nextRow[c];
        if (areTilesFieldEqual(prevRaw, nextRaw)) continue;

        // Sanitize ONLY this single modified tile (never touches/clones unchanged tiles!)
        const nextSan = sanitizeTileForClient(nextRaw);
        const prevSan = sanRow[c];
        if (!prevSan || !areTilesFieldEqual(prevSan, nextSan)) {
          sanRow[c] = nextSan;
          tilesDelta.push({ x: c, y: r, tile: nextSan });
        }
      }
    }
  }

  // 2. Players Diff (only heroes whose fields actually changed + removed IDs)
  const prevById = new Map<string, HeroState>();
  for (const h of prevState.party) prevById.set(h.id, h);
  const nextById = new Set<string>();

  const playersDelta: HeroState[] = [];
  for (const nextHero of nextState.party) {
    nextById.add(nextHero.id);
    const prevHero = prevById.get(nextHero.id);
    if (!prevHero || hasHeroChanged(prevHero, nextHero)) {
      playersDelta.push(sanitizeHeroForClient(nextHero));
    }
  }

  const removedPlayerIds: string[] = [];
  for (const prevHero of prevState.party) {
    if (!nextById.has(prevHero.id)) {
      removedPlayerIds.push(prevHero.id);
    }
  }

  // 3. Incremental Logs Diff (only newly generated entries)
  const prevLastLogId =
    prevState.logs.length > 0 ? prevState.logs[prevState.logs.length - 1].id : 0;
  const logsDelta =
    nextState.logs === prevState.logs
      ? []
      : nextState.logs.filter((entry) => entry.id > prevLastLogId);

  // 4. Meta Diff (only global fields that changed)
  const metaDelta: GameStateMetaDelta = {
    events: nextState.events,
  };
  if (nextState.status !== prevState.status) metaDelta.status = nextState.status;
  if (nextState.turn !== prevState.turn) metaDelta.turn = nextState.turn;
  if (nextState.playerCount !== prevState.playerCount) {
    metaDelta.playerCount = nextState.playerCount;
  }
  if (nextState.expeditionLength !== prevState.expeditionLength) {
    metaDelta.expeditionLength = nextState.expeditionLength;
  }
  if (nextState.infiniteMode !== prevState.infiniteMode) {
    metaDelta.infiniteMode = nextState.infiniteMode;
  }
  if (nextState.lastFloorClearXp !== prevState.lastFloorClearXp) {
    metaDelta.lastFloorClearXp = nextState.lastFloorClearXp;
  }
  if (nextState.lastFloorClearGold !== prevState.lastFloorClearGold) {
    metaDelta.lastFloorClearGold = nextState.lastFloorClearGold;
  }

  const prevExit = sanitizeExitCoordForClient(prevState);
  const nextExit = sanitizeExitCoordForClient(nextState);
  if (prevExit.row !== nextExit.row || prevExit.col !== nextExit.col) {
    metaDelta.exitCoord = nextExit;
  }

  const prevFm = prevState.floorMechanics;
  const nextFm = nextState.floorMechanics;
  if (
    prevFm !== nextFm &&
    (prevFm.biomeId !== nextFm.biomeId ||
      prevFm.biomeTier !== nextFm.biomeTier ||
      !areStringArraysEqual(prevFm.activeBiomeEffects, nextFm.activeBiomeEffects) ||
      prevFm.portalSealed !== nextFm.portalSealed ||
      prevFm.portalSealsBroken !== nextFm.portalSealsBroken ||
      prevFm.portalSealsTotal !== nextFm.portalSealsTotal ||
      prevFm.portalKeyCollected !== nextFm.portalKeyCollected ||
      prevFm.portalHidden !== nextFm.portalHidden ||
      prevFm.portalRevealed !== nextFm.portalRevealed ||
      prevFm.hasSecretSwitch !== nextFm.hasSecretSwitch ||
      prevFm.secretPassageOpened !== nextFm.secretPassageOpened ||
      prevFm.secretSwitchCount !== nextFm.secretSwitchCount ||
      prevFm.secretPassagesOpened !== nextFm.secretPassagesOpened ||
      prevFm.isBossFloor !== nextFm.isBossFloor ||
      prevFm.bossDefeated !== nextFm.bossDefeated ||
      prevFm.bossName !== nextFm.bossName ||
      prevFm.bossDefinitionId !== nextFm.bossDefinitionId ||
      prevFm.ritualAltarsTotal !== nextFm.ritualAltarsTotal ||
      prevFm.ritualAltarsRemaining !== nextFm.ritualAltarsRemaining ||
      prevFm.hasMinorRitualAltar !== nextFm.hasMinorRitualAltar ||
      prevFm.minorRitualAltarActive !== nextFm.minorRitualAltarActive)
  ) {
    metaDelta.floorMechanics = { ...nextFm };
  }

  const roomsChanged =
    prevState.rooms !== nextState.rooms &&
    (prevState.rooms.length !== nextState.rooms.length ||
      prevState.rooms.some((r, idx) => {
        const nr = nextState.rooms[idx];
        return !nr || r.roomId !== nr.roomId || r.effectActive !== nr.effectActive;
      }));
  if (roomsChanged) {
    metaDelta.rooms = nextState.rooms.filter((room) => {
      if (room.role !== 'SECRET') return true;
      for (let r = room.row; r < room.row + room.height; r += 1) {
        for (let c = room.col; c < room.col + room.width; c += 1) {
          const t = nextState.grid[r]?.[c];
          if (t && t.category !== 'VOID') return true;
        }
      }
      return false;
    });
  }

  const prevRs = prevState.runStats;
  const nextRs = nextState.runStats;
  if (
    prevRs !== nextRs &&
    (prevRs.monstersDefeated !== nextRs.monstersDefeated ||
      prevRs.trapsDisarmed !== nextRs.trapsDisarmed ||
      prevRs.deathCause !== nextRs.deathCause)
  ) {
    metaDelta.runStats = { ...nextRs };
  }

  // Hito 11B: Sync sanitized multiTileBosses when visibility, phase, defeat, or core stats change
  const prevMt = sanitizeMultiTileBossesForClient(prevState.multiTileBosses);
  const nextMt = sanitizeMultiTileBossesForClient(nextState.multiTileBosses);
  const mtChanged =
    (prevMt?.length ?? 0) !== (nextMt?.length ?? 0) ||
    Boolean(
      nextMt?.some((nb, idx) => {
        const pb = prevMt?.[idx];
        return (
          !pb ||
          pb.id !== nb.id ||
          pb.phase !== nb.phase ||
          pb.defeated !== nb.defeated ||
          pb.silhouetteRevealed !== nb.silhouetteRevealed ||
          pb.coreMonster.revealLevel !== nb.coreMonster.revealLevel ||
          pb.coreMonster.power !== nb.coreMonster.power ||
          pb.coreMonster.stealth !== nb.coreMonster.stealth ||
          !areStringArraysEqual(pb.coreMonster.abilities, nb.coreMonster.abilities)
        );
      }),
    );
  if (mtChanged) {
    metaDelta.multiTileBosses = nextMt ?? [];
  }

  return {
    version: nextVersion,
    floor: nextState.floor,
    tilesDelta,
    playersDelta,
    ...(removedPlayerIds.length > 0 ? { removedPlayerIds } : {}),
    logsDelta,
    metaDelta,
  };
}

/**
 * Anti-MapHack Board Sanitizer (Hito 7A):
 * Projects `gameState` for `playerId` and strips all unrevealed secret tile data
 * (`trap`, `monster`, `powerup`, `exitCoord`, and hidden radar numbers) from the JSON
 * sent over Socket.io, reusing `sanitizeTileForClient` for full snapshots.
 */
export function sanitizeStateForPlayer(
  gameState: GameState,
  playerId: string,
  preSanitizedGrid?: Tile[][] | null,
): GameState {
  const projected = projectGameStateForPlayer(gameState, playerId);

  // After party wipe, post-mortem board is already revealed for inspection
  if (projected.status === 'lost') {
    return {
      ...projected,
      hero: sanitizeHeroForClient(projected.hero),
      party: projected.party.map(sanitizeHeroForClient),
    };
  }

  const sanitizedGrid = preSanitizedGrid ?? sanitizeGridForClient(projected.grid);
  const sanitizedRooms = projected.rooms.filter((room) => {
    if (room.role !== 'SECRET') return true;
    // Anti-MapHack: hide unopened SECRET rooms until at least one interior cell is no longer VOID
    for (let r = room.row; r < room.row + room.height; r += 1) {
      for (let c = room.col; c < room.col + room.width; c += 1) {
        const t = projected.grid[r]?.[c];
        if (t && t.category !== 'VOID') return true;
      }
    }
    return false;
  });

  return {
    ...projected,
    rooms: sanitizedRooms,
    multiTileBosses: sanitizeMultiTileBossesForClient(projected.multiTileBosses),
    hero: sanitizeHeroForClient(projected.hero),
    party: projected.party.map(sanitizeHeroForClient),
    grid: sanitizedGrid,
    exitCoord: sanitizeExitCoordForClient(projected),
  };
}

/**
 * Lightweight per-socket sliding-window rate limiter (default 20 events/second).
 */
export class SocketRateLimiter {
  private buckets = new Map<string, number[]>();
  private maxPerWindow: number;
  private windowMs: number;

  constructor(maxPerSecond = SOCKET_MAX_EVENTS_PER_SEC, windowMs = 1000) {
    this.maxPerWindow = maxPerSecond;
    this.windowMs = windowMs;
  }

  public allow(socketId: string, now = Date.now()): boolean {
    const cutoff = now - this.windowMs;
    const prev = this.buckets.get(socketId);
    const active = prev ? prev.filter((ts) => ts > cutoff) : [];
    if (active.length >= this.maxPerWindow) {
      this.buckets.set(socketId, active);
      return false;
    }
    active.push(now);
    this.buckets.set(socketId, active);
    return true;
  }

  public remove(socketId: string): void {
    this.buckets.delete(socketId);
  }
}

/** Per-socket cooldown for expensive requests such as full game-state resyncs. */
export class SocketCooldownLimiter {
  private lastAcceptedAt = new Map<string, number>();
  private cooldownMs: number;

  constructor(cooldownMs: number) {
    this.cooldownMs = cooldownMs;
  }

  public allow(socketId: string, now = Date.now()): boolean {
    const previous = this.lastAcceptedAt.get(socketId);
    if (previous !== undefined && now - previous < this.cooldownMs) return false;
    this.lastAcceptedAt.set(socketId, now);
    return true;
  }

  public remove(socketId: string): void {
    this.lastAcceptedAt.delete(socketId);
  }
}
