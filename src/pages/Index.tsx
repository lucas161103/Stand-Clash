import { useEffect, useRef, useState, useCallback } from 'react';
import Phaser from 'phaser';
import { GameScene } from '@/game/GameScene';
import { GameState, MAP_WIDTH, MAP_HEIGHT, TILE_SIZE, EquipmentSlots } from '@/game/types';
import GameHUD from '@/components/GameHUD';
import GachaPanel from '@/components/GachaPanel';
import CharacterMenu from '@/components/CharacterMenu';

const INITIAL_STATE: GameState = {
  playerHp: 120,
  playerMaxHp: 120,
  playerEnergy: 100,
  playerMaxEnergy: 100,
  playerLevel: 1,
  playerXp: 0,
  playerMaxXp: 100,
  playerName: 'Jotaro',
  playerAttack: 18,
  playerDefense: 10,
  skills: [],
  attackCooldownRemaining: 0,
  attackCooldownTotal: 1000,
  enemyHp: 60,
  enemyMaxHp: 60,
  enemyAlive: true,
  combatLog: ['🎮 Carregando...'],
  inventory: [],
  equipment: { weapon: null, armor: null, accessory: null },
  gold: 0,
  autoAttack: false,
  currentTargetName: null,
};

const Index = () => {
  const gameRef = useRef<Phaser.Game | null>(null);
  const sceneRef = useRef<GameScene | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [gameState, setGameState] = useState<GameState>(INITIAL_STATE);
  const [showGacha, setShowGacha] = useState(false);
  const [showCharMenu, setShowCharMenu] = useState(false);
  const [gold, setGold] = useState(50);

  const handleStateChange = useCallback((state: GameState) => {
    setGameState(state);
    setGold(state.gold);
  }, []);

  const handleSpendGold = useCallback((amount: number) => {
    if (sceneRef.current) {
      (sceneRef.current as any).gold -= amount;
    }
    setGold(prev => prev - amount);
  }, []);

  useEffect(() => {
    if (!containerRef.current || gameRef.current) return;

    const scene = new GameScene(handleStateChange, () => setShowCharMenu(prev => !prev));
    sceneRef.current = scene;

    const config: Phaser.Types.Core.GameConfig = {
      type: Phaser.AUTO,
      width: MAP_WIDTH * TILE_SIZE,
      height: MAP_HEIGHT * TILE_SIZE,
      parent: containerRef.current,
      backgroundColor: '#0a0a1a',
      scene: scene,
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
      pixelArt: true,
    };

    gameRef.current = new Phaser.Game(config);

    return () => {
      gameRef.current?.destroy(true);
      gameRef.current = null;
      sceneRef.current = null;
    };
  }, [handleStateChange]);

  const handleAttack = useCallback(() => {
    sceneRef.current?.performAttack();
  }, []);

  const handleSkill = useCallback((skillId: string) => {
    sceneRef.current?.performSkill(skillId);
  }, []);

  const handleToggleAutoAttack = useCallback(() => {
    sceneRef.current?.toggleAutoAttack();
  }, []);

  return (
    <div className="w-full h-screen relative bg-background overflow-hidden">
      <div ref={containerRef} className="w-full h-full" />

      <GameHUD
        state={gameState}
        onAttack={handleAttack}
        onSkill={handleSkill}
        onOpenGacha={() => setShowGacha(true)}
        onOpenCharMenu={() => setShowCharMenu(prev => !prev)}
        onToggleAutoAttack={handleToggleAutoAttack}
      />

      {showGacha && (
        <GachaPanel
          gold={gold}
          onSpendGold={handleSpendGold}
          onClose={() => setShowGacha(false)}
        />
      )}

      {showCharMenu && (
        <CharacterMenu
          state={gameState}
          onClose={() => setShowCharMenu(false)}
        />
      )}
    </div>
  );
};

export default Index;
