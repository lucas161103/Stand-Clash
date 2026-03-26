/** Core game types — shared across all modules */

export interface Position {
  x: number;
  y: number;
}

export enum TileType {
  FLOOR_STONE = 0,
  WALL = 1,
  WATER = 2,
  FLOOR_WOOD = 3,
  FLOOR_GRASS = 4,
  DOCK = 5,
}

export interface Tile {
  position: Position;
  type: TileType;
  collision: boolean;
  decoration?: string;
}

export interface EntityStats {
  hp: number;
  maxHp: number;
  energy: number;
  maxEnergy: number;
  attack: number;
  defense: number;
  speed: number;
}

export interface Skill {
  id: string;
  name: string;
  type: 'attack' | 'buff' | 'debuff';
  damage: number;
  cooldown: number;
  energyCost: number;
  range: number;
  lastUsed: number;
  icon: string;
  hotkey: string;
}

export enum Direction {
  UP = 'up',
  DOWN = 'down',
  LEFT = 'left',
  RIGHT = 'right',
}

export interface InventoryItem {
  id: string;
  name: string;
  icon: string;
  quantity: number;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
}

export interface EquipmentSlots {
  weapon: InventoryItem | null;
  armor: InventoryItem | null;
  accessory: InventoryItem | null;
}

export interface GameState {
  playerHp: number;
  playerMaxHp: number;
  playerEnergy: number;
  playerMaxEnergy: number;
  playerLevel: number;
  playerXp: number;
  playerMaxXp: number;
  playerName: string;
  playerAttack: number;
  playerDefense: number;
  skills: SkillState[];
  attackCooldownRemaining: number;
  attackCooldownTotal: number;
  enemyHp: number;
  enemyMaxHp: number;
  enemyAlive: boolean;
  combatLog: string[];
  inventory: InventoryItem[];
  equipment: EquipmentSlots;
  gold: number;
  autoAttack: boolean;
  currentTargetName: string | null;
}

export interface SkillState {
  id: string;
  name: string;
  icon: string;
  hotkey: string;
  cooldownRemaining: number;
  cooldownTotal: number;
  energyCost: number;
}

/** Base player stats at level 1 */
export const BASE_STATS = {
  hp: 120,
  energy: 100,
  attack: 18,
  defense: 10,
} as const;

/** Attribute gain per level-up */
export const LEVEL_GAIN = {
  hp: 20,
  energy: 10,
  attack: 4,
  defense: 2,
} as const;

/** Energy regeneration per second */
export const ENERGY_REGEN_PER_SECOND = 5;

/** Energy gained from landing a basic attack */
export const BASIC_ATTACK_ENERGY_GAIN = 5;

export const TILE_SIZE = 32;
export const MAP_WIDTH = 30;
export const MAP_HEIGHT = 22;
export const MOVE_DURATION = 280;
export const ATTACK_COOLDOWN = 1000;
