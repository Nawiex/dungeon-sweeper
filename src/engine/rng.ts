export interface SeededRNG {
  readonly seed: number;
  /** Returns a float in [0, 1). */
  next: () => number;
  /** Returns an integer in [0, maxExclusive). */
  nextInt: (maxExclusive: number) => number;
  /** Returns a shuffled copy of the input array using Fisher-Yates. */
  shuffle: <T>(items: readonly T[]) => T[];
}

/**
 * Deterministic Mulberry32 PRNG.
 * Keeps dungeon generation reproducible for unit tests, replays, and daily seeds.
 */
export function createSeededRNG(seed?: number): SeededRNG {
  const normalizedSeed =
    seed !== undefined ? seed >>> 0 : (Math.floor(Math.random() * 0xffffffff) >>> 0);
  let state = normalizedSeed;

  const next = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const nextInt = (maxExclusive: number): number => {
    if (maxExclusive <= 0) return 0;
    return Math.floor(next() * maxExclusive);
  };

  const shuffle = <T>(items: readonly T[]): T[] => {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = nextInt(i + 1);
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  };

  return {
    seed: normalizedSeed,
    next,
    nextInt,
    shuffle,
  };
}
