import { projectGameStateForPlayer, sanitizeInventory } from '../src/engine/index';
import type {
  AbilityId,
  CampfireSupplyId,
  Coord,
  GameState,
  HeroFacing,
  JobId,
  LevelUpChoice,
  Tile,
  TileMonsterInstance,
} from '../src/engine/types';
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
  'trap_master',
  'rogue_sweep',
  'mage_dispel',
  'mage_far_sight',
  'mage_teleport',
  'cleric_heal',
  'blessing_of_luck',
  'power_infusion',
]);

const VALID_SUPPLY_IDS: ReadonlySet<string> = new Set<CampfireSupplyId>([
  'heal_2_hp',
  'add_2_lockpicks',
  'add_1_shield',
  'give_health_potion',
  'give_mana_potion',
  'give_radar_scroll',
  'give_power_elixir',
  'give_clarity_elixir',
  'give_cleanse_elixir',
  'give_phoenix_scroll',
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

/**
 * Creates a sanitized placeholder for a Shadow Monster (`revealLevel === 'shadow'`)
 * so WebSocket traffic NEVER exposes real `power`, `stealth`, `tier`, `name`, or `abilities`.
 */
function sanitizeShadowMonster(source?: TileMonsterInstance): TileMonsterInstance {
  return {
    definitionId: 'shadow_unknown',
    name: source?.isGuardian ? 'Guardián Sombrío' : 'Monstruo Sombrío',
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
    hasSpecialTraits: Boolean(source && source.abilities.length > 0),
  };
}

/**
 * Anti-MapHack Board Sanitizer (Hito 7A):
 * Projects `gameState` for `playerId` and strips all unrevealed secret tile data
 * (`trap`, `monster`, `powerup`, `exitCoord`, and hidden radar numbers) from the JSON
 * sent over Socket.io, while preserving:
 * - Revealed tiles & radar numbers
 * - Hidden tiles marked with Runa de Exploración (`sealed`) or scanned by Radar Scroll / Runa (`radarScanned`)
 * - Shadow Monsters (`revealLevel === 'shadow'`) with real stats & traits stripped
 * - Full post-mortem visibility once `status === 'lost'`
 */
export function sanitizeStateForPlayer(gameState: GameState, playerId: string): GameState {
  const projected = projectGameStateForPlayer(gameState, playerId);

  const sanitizeHeroInv = (h: GameState['hero']): GameState['hero'] => ({
    ...h,
    inventory: sanitizeInventory(h.inventory),
  });

  // After party wipe, post-mortem board is already revealed for inspection
  if (projected.status === 'lost') {
    return {
      ...projected,
      hero: sanitizeHeroInv(projected.hero),
      party: projected.party.map(sanitizeHeroInv),
    };
  }

  const sanitizedGrid: Tile[][] = projected.grid.map((row) =>
    row.map((tile): Tile => {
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
        // 1a. Scanned by Runa de Exploración / Radar Scroll / Sweep (exposes trapVariant ONLY when scanned)
        if (tile.radarScanned && tile.category === 'DANGER' && tile.dangerSubtype) {
          return {
            id: tile.id,
            row: tile.row,
            col: tile.col,
            category: 'DANGER',
            dangerSubtype: tile.dangerSubtype,
            trapVariant:
              tile.dangerSubtype === 'TRAP' ? (tile.trapVariant ?? 'NORMAL') : undefined,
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

        // 1b. Unrevealed & unscanned hidden tile: strip category secret, trap, monster, powerup, magicWell, specialFeature, portalHidden, droppedItem & signals!
        // Preserve `justUnlocked` outline glow on opened secret-room interior tiles (never leaking their contents!).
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
          signals: { ...tile.signals },
        };
      }

      // 2. Revealed tile with a Shadow Monster: strip true power, stealth, name, tier & abilities
      //    (preserve Guardian blue aura flag for Shadow Guardians!).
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
          monster: sanitizeShadowMonster(tile.monster),
          signals: { ...tile.signals },
        };
      }

      // 3. Fully revealed tile (safe, visible exit, powerup, magic well, special feature, disarmed trap, or fully detected monster)
      return {
        ...tile,
        secretAnnex: undefined,
        monster: tile.monster ? { ...tile.monster, abilities: [...tile.monster.abilities] } : undefined,
        powerup: tile.powerup ? { ...tile.powerup } : undefined,
        magicWell: tile.magicWell ? { ...tile.magicWell } : undefined,
        specialFeature: tile.specialFeature ? { ...tile.specialFeature } : undefined,
        signals: { ...tile.signals },
      };
    }),
  );

  // Hide exitCoord until the EXIT tile is revealed AND no longer hidden by `hiddenPortal`!
  const exitTile = projected.grid[projected.exitCoord.row]?.[projected.exitCoord.col];
  const isExitRevealed = Boolean(
    exitTile && exitTile.visibility === 'revealed' && !exitTile.portalHidden,
  );

  return {
    ...projected,
    hero: sanitizeHeroInv(projected.hero),
    party: projected.party.map(sanitizeHeroInv),
    grid: sanitizedGrid,
    exitCoord: isExitRevealed ? { ...projected.exitCoord } : { row: -1, col: -1 },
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
