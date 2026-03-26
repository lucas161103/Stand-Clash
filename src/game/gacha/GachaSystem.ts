/**
 * Core Gacha System — handles pulls, pity, fragments, and character progression.
 * All state is stored in a single serializable object.
 */
import {
  Rarity,
  DROP_RATES,
  FRAGMENT_RANGES,
  PITY_CONFIG,
  UNLOCK_THRESHOLD,
  MAX_STARS,
  STAR_EVOLUTION_COSTS,
  STAR_STAT_MULTIPLIER,
  SUMMON_COST_1X,
  SUMMON_COST_10X,
} from './GachaConfig';
import { CHARACTER_DATABASE, CharacterDef } from './CharacterDatabase';

/* ─── Types ─── */

export interface CharacterState {
  characterId: string;
  fragments: number;
  stars: number;
  unlocked: boolean;
}

export interface GachaState {
  characters: Record<string, CharacterState>;
  universalFragments: Record<Rarity, number>;
  pityCounterGold: number;
  pityCounterDiamond: number;
  totalPulls: number;
}

export interface PullResult {
  character: CharacterDef;
  fragmentsGained: number;
  rarity: Rarity;
  isPity: boolean;
  newlyUnlocked: boolean;
  convertedToUniversal: number;
}

/* ─── Helpers ─── */

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickRarity(pityGold: number, pityDiamond: number): { rarity: Rarity; isPity: boolean } {
  // Check pity first
  if (pityDiamond >= PITY_CONFIG.diamondPityThreshold) {
    return { rarity: 'diamond', isPity: true };
  }
  if (pityGold >= PITY_CONFIG.goldPityThreshold) {
    return { rarity: 'gold', isPity: true };
  }

  // Normal weighted roll
  const roll = Math.random();
  let cumulative = 0;
  for (const r of ['diamond', 'gold', 'silver', 'bronze'] as Rarity[]) {
    cumulative += DROP_RATES[r];
    if (roll < cumulative) return { rarity: r, isPity: false };
  }
  return { rarity: 'bronze', isPity: false };
}

function pickCharacterOfRarity(rarity: Rarity): CharacterDef {
  const pool = CHARACTER_DATABASE.filter(c => c.rarity === rarity);
  return pool[Math.floor(Math.random() * pool.length)];
}

/* ─── System ─── */

export function createInitialGachaState(): GachaState {
  const characters: Record<string, CharacterState> = {};
  CHARACTER_DATABASE.forEach(c => {
    characters[c.id] = { characterId: c.id, fragments: 0, stars: 0, unlocked: false };
  });
  return {
    characters,
    universalFragments: { bronze: 0, silver: 0, gold: 0, diamond: 0 },
    pityCounterGold: 0,
    pityCounterDiamond: 0,
    totalPulls: 0,
  };
}

export function performPull(state: GachaState): { state: GachaState; result: PullResult } {
  const { rarity, isPity } = pickRarity(state.pityCounterGold, state.pityCounterDiamond);
  const character = pickCharacterOfRarity(rarity);

  let fragmentsGained: number;
  if (isPity) {
    fragmentsGained = rarity === 'diamond'
      ? PITY_CONFIG.diamondPityFragments
      : PITY_CONFIG.goldPityFragments;
  } else {
    const [min, max] = FRAGMENT_RANGES[rarity];
    fragmentsGained = randomInt(min, max);
  }

  // Update pity counters
  let newPityGold = state.pityCounterGold + 1;
  let newPityDiamond = state.pityCounterDiamond + 1;
  if (rarity === 'gold' || rarity === 'diamond') newPityGold = 0;
  if (rarity === 'diamond') newPityDiamond = 0;

  // Apply fragments
  const charState = { ...state.characters[character.id] };
  let convertedToUniversal = 0;
  let newlyUnlocked = false;

  if (charState.unlocked && charState.stars >= MAX_STARS) {
    // Max stars — convert to universal
    convertedToUniversal = fragmentsGained;
  } else {
    charState.fragments += fragmentsGained;
    if (!charState.unlocked && charState.fragments >= UNLOCK_THRESHOLD) {
      charState.unlocked = true;
      charState.stars = 1;
      charState.fragments -= UNLOCK_THRESHOLD;
      newlyUnlocked = true;
    }
  }

  const newUniversal = { ...state.universalFragments };
  if (convertedToUniversal > 0) {
    newUniversal[rarity] += convertedToUniversal;
  }

  return {
    state: {
      ...state,
      characters: { ...state.characters, [character.id]: charState },
      universalFragments: newUniversal,
      pityCounterGold: newPityGold,
      pityCounterDiamond: newPityDiamond,
      totalPulls: state.totalPulls + 1,
    },
    result: {
      character,
      fragmentsGained,
      rarity,
      isPity,
      newlyUnlocked,
      convertedToUniversal,
    },
  };
}

export function performMultiPull(state: GachaState, count: number): { state: GachaState; results: PullResult[] } {
  const results: PullResult[] = [];
  let current = state;
  for (let i = 0; i < count; i++) {
    const { state: newState, result } = performPull(current);
    current = newState;
    results.push(result);
  }
  return { state: current, results };
}

export function canEvolve(charState: CharacterState): boolean {
  if (!charState.unlocked || charState.stars >= MAX_STARS) return false;
  const cost = STAR_EVOLUTION_COSTS[charState.stars];
  return charState.fragments >= cost;
}

export function evolveStar(state: GachaState, characterId: string): GachaState | null {
  const charState = state.characters[characterId];
  if (!charState || !canEvolve(charState)) return null;
  const cost = STAR_EVOLUTION_COSTS[charState.stars];
  return {
    ...state,
    characters: {
      ...state.characters,
      [characterId]: {
        ...charState,
        fragments: charState.fragments - cost,
        stars: charState.stars + 1,
      },
    },
  };
}

export function getEffectiveStats(characterId: string, stars: number) {
  const def = CHARACTER_DATABASE.find(c => c.id === characterId);
  if (!def) return null;
  const mult = STAR_STAT_MULTIPLIER[stars] || 1;
  return {
    hp: Math.floor(def.baseStats.hp * mult),
    attack: Math.floor(def.baseStats.attack * mult),
    defense: Math.floor(def.baseStats.defense * mult),
    speed: Math.floor(def.baseStats.speed * mult),
  };
}

export function getSummonCost(count: 1 | 10): number {
  return count === 1 ? SUMMON_COST_1X : SUMMON_COST_10X;
}
