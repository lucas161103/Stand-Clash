/** Gacha system configuration — all values are tunable */

export type Rarity = 'bronze' | 'silver' | 'gold' | 'diamond';

/** Drop rates (must sum to 1.0) */
export const DROP_RATES: Record<Rarity, number> = {
  bronze: 0.60,
  silver: 0.30,
  gold: 0.08,
  diamond: 0.02,
};

/** Fragment count range per rarity [min, max] */
export const FRAGMENT_RANGES: Record<Rarity, [number, number]> = {
  bronze: [15, 30],
  silver: [8, 18],
  gold: [3, 8],
  diamond: [1, 5],
};

/** Star evolution costs (fragments needed to go from star N to N+1) */
export const STAR_EVOLUTION_COSTS: Record<number, number> = {
  1: 40,   // 1★ → 2★
  2: 60,   // 2★ → 3★
  3: 80,   // 3★ → 4★
  4: 100,  // 4★ → 5★
};

/** Fragments needed to unlock a character */
export const UNLOCK_THRESHOLD = 100;

/** Max star level */
export const MAX_STARS = 5;

/** Pity system config */
export const PITY_CONFIG = {
  /** Pulls without gold+ to guarantee gold */
  goldPityThreshold: 50,
  /** Pulls without diamond to guarantee diamond */
  diamondPityThreshold: 100,
  /** Guaranteed fragments on pity */
  goldPityFragments: 100,
  diamondPityFragments: 20,
};

/** Stat multiplier per star level */
export const STAR_STAT_MULTIPLIER: Record<number, number> = {
  1: 1.0,
  2: 1.15,
  3: 1.35,
  4: 1.60,
  5: 2.0,
};

/** Summon costs */
export const SUMMON_COST_1X = 100;
export const SUMMON_COST_10X = 900; // discount

/** Rarity display config */
export const RARITY_DISPLAY: Record<Rarity, { label: string; color: string; emoji: string }> = {
  bronze: { label: 'Bronze', color: '#cd7f32', emoji: '🥉' },
  silver: { label: 'Prata', color: '#c0c0c0', emoji: '🥈' },
  gold: { label: 'Ouro', color: '#ffd700', emoji: '🥇' },
  diamond: { label: 'Diamante', color: '#b9f2ff', emoji: '💎' },
};
