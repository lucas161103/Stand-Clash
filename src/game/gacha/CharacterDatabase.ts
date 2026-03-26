/** Character definitions for the gacha system */
import { Rarity } from './GachaConfig';

export interface CharacterDef {
  id: string;
  name: string;
  rarity: Rarity;
  icon: string;
  baseStats: {
    hp: number;
    attack: number;
    defense: number;
    speed: number;
  };
  description: string;
}

export const CHARACTER_DATABASE: CharacterDef[] = [
  // Bronze
  { id: 'speedwagon', name: 'Speedwagon', rarity: 'bronze', icon: '🎩', baseStats: { hp: 60, attack: 8, defense: 5, speed: 6 }, description: 'Fiel companheiro com coração nobre.' },
  { id: 'poco', name: 'Poco', rarity: 'bronze', icon: '🎵', baseStats: { hp: 50, attack: 5, defense: 4, speed: 8 }, description: 'Bardo corajoso com voz poderosa.' },
  { id: 'smokey', name: 'Smokey', rarity: 'bronze', icon: '🏃', baseStats: { hp: 45, attack: 4, defense: 3, speed: 10 }, description: 'Rápido e esperto nas ruas.' },
  { id: 'tonpetty', name: 'Tonpetty', rarity: 'bronze', icon: '🧘', baseStats: { hp: 70, attack: 10, defense: 6, speed: 4 }, description: 'Mestre de Hamon ancestral.' },

  // Silver
  { id: 'caesar', name: 'Caesar Zeppeli', rarity: 'silver', icon: '🫧', baseStats: { hp: 85, attack: 18, defense: 12, speed: 9 }, description: 'Mestre das bolhas de Hamon.' },
  { id: 'lisa_lisa', name: 'Lisa Lisa', rarity: 'silver', icon: '🌊', baseStats: { hp: 80, attack: 20, defense: 10, speed: 11 }, description: 'Treinadora suprema de Hamon.' },
  { id: 'polnareff', name: 'Polnareff', rarity: 'silver', icon: '⚔️', baseStats: { hp: 90, attack: 22, defense: 14, speed: 8 }, description: 'Espadachim com Silver Chariot.' },
  { id: 'kakyoin', name: 'Kakyoin', rarity: 'silver', icon: '🍒', baseStats: { hp: 75, attack: 20, defense: 8, speed: 10 }, description: 'Estrategista com Hierophant Green.' },

  // Gold
  { id: 'joseph', name: 'Joseph Joestar', rarity: 'gold', icon: '🧣', baseStats: { hp: 100, attack: 25, defense: 15, speed: 12 }, description: 'Mestre da estratégia e Hamon.' },
  { id: 'josuke', name: 'Josuke Higashikata', rarity: 'gold', icon: '💎', baseStats: { hp: 110, attack: 28, defense: 18, speed: 10 }, description: 'Crazy Diamond restaura tudo.' },
  { id: 'giorno', name: 'Giorno Giovanna', rarity: 'gold', icon: '🌟', baseStats: { hp: 95, attack: 30, defense: 14, speed: 13 }, description: 'Sonho dourado com Gold Experience.' },

  // Diamond
  { id: 'jotaro', name: 'Jotaro Kujo', rarity: 'diamond', icon: '⭐', baseStats: { hp: 120, attack: 35, defense: 20, speed: 14 }, description: 'Star Platinum: The World!' },
  { id: 'dio', name: 'DIO', rarity: 'diamond', icon: '🧛', baseStats: { hp: 130, attack: 38, defense: 22, speed: 15 }, description: 'The World! Pare o tempo!' },
];
