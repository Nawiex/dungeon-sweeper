/**
 * Frontend-only Indie Dungeon Hero Name Pool & LocalStorage Memory.
 * Replaces the hardcoded `Kaelen` default across Single Player, Create Room, and Join Game.
 */
export const HERO_NAME_POOL: readonly string[] = [
  'Bram',
  'Vex',
  'Orin',
  'Sable',
  'Korr',
  'Tamsin',
  'Riven',
  'Mirek',
  'Dax',
  'Nyx',
  'Cinder',
  'Fen',
  'Bramble',
  'Onyx',
  'Pip',
  'Rook',
  'Vesper',
  'Grit',
  'Mote',
  'Quill',
  'Flint',
  'Soot',
  'Tarn',
  'Wren',
] as const;

const HERO_NAME_STORAGE_KEY = 'dungeon_sweeper_hero_name';
const LEGACY_MP_NAME_KEY = 'dungeon_sweeper_mp_player_name';
const LEGACY_HARDCODED_DEFAULT = 'kaelen';

export function rollRandomHeroName(current?: string): string {
  const normalized = (current ?? '').trim().toLowerCase();
  const candidates = HERO_NAME_POOL.filter((n) => n.toLowerCase() !== normalized);
  const pool = candidates.length > 0 ? candidates : HERO_NAME_POOL;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function getSavedHeroName(): string {
  if (typeof window === 'undefined') return HERO_NAME_POOL[0];
  try {
    const primary = window.localStorage.getItem(HERO_NAME_STORAGE_KEY)?.trim() ?? '';
    if (primary.length > 0 && primary.toLowerCase() !== LEGACY_HARDCODED_DEFAULT) {
      return primary.slice(0, 20);
    }
    const legacy = window.localStorage.getItem(LEGACY_MP_NAME_KEY)?.trim() ?? '';
    if (legacy.length > 0 && legacy.toLowerCase() !== LEGACY_HARDCODED_DEFAULT) {
      const migrated = legacy.slice(0, 20);
      window.localStorage.setItem(HERO_NAME_STORAGE_KEY, migrated);
      return migrated;
    }
  } catch {
    // Ignore storage access errors
  }
  return '';
}

export function saveHeroName(raw: string): string {
  const clean = raw.trim().slice(0, 20);
  if (typeof window !== 'undefined' && clean.length > 0) {
    try {
      window.localStorage.setItem(HERO_NAME_STORAGE_KEY, clean);
      window.localStorage.setItem(LEGACY_MP_NAME_KEY, clean);
    } catch {
      // Ignore storage access errors
    }
  }
  return clean;
}

/**
 * Returns the persisted hero name if present; otherwise rolls a random name from the
 * 24-name pool and stores it so Single Player, Create Room, and Join Game stay consistent.
 */
export function getOrInitHeroName(): string {
  const saved = getSavedHeroName();
  if (saved.length > 0) return saved;
  const picked = rollRandomHeroName();
  saveHeroName(picked);
  return picked;
}
