import { Player } from './Player';
import { Enemy } from './Enemy';
import { TrainingDummy } from './TrainingDummy';
import { CriticalSystem, CriticalStats } from './systems/CriticalSystem';
import { TILE_SIZE, BASIC_ATTACK_ENERGY_GAIN } from './types';

export type CombatLogCallback = (message: string) => void;

export class CombatSystem {
  private onLog: CombatLogCallback;

  constructor(onLog: CombatLogCallback) {
    this.onLog = onLog;
  }

  /** Basic attack on a regular enemy — no energy cost, generates energy on hit */
  playerAttack(player: Player, enemy: Enemy, scene: Phaser.Scene): boolean {
    if (!enemy.alive || !enemy.isAdjacentTo(player.position)) return false;

    const critStats: CriticalStats = {
      baseCritChance: 0.15,
      critDamageMultiplier: 1.5,
    };
    const critResult = CriticalSystem.calculateCritical(player.stats.attack, critStats);
    const damage = enemy.takeDamage(critResult.damage, scene);

    if (critResult.isCritical) {
      CriticalSystem.showCriticalEffect(scene, enemy.sprite?.x || 0, enemy.sprite?.y || 0, damage);
      this.onLog(`⚔️ Ataque básico CRÍTICO: ${damage}!`);
    } else {
      this.onLog(`⚔️ Ataque básico: ${damage} de dano`);
    }

    // Generate energy on hit
    player.gainEnergy(BASIC_ATTACK_ENERGY_GAIN);

    if (!enemy.alive) this.onLog(`💀 Inimigo derrotado!`);
    return true;
  }

  /** Basic attack on the training dummy — no energy cost, generates energy */
  playerAttackDummy(player: Player, dummy: TrainingDummy, scene: Phaser.Scene): boolean {
    if (!dummy.isAdjacentTo(player.position)) return false;

    const critStats: CriticalStats = {
      baseCritChance: 0.15,
      critDamageMultiplier: 1.5,
    };
    const critResult = CriticalSystem.calculateCritical(player.stats.attack, critStats);
    dummy.takeDamage(critResult.damage, critResult.isCritical, scene);

    if (critResult.isCritical) {
      this.onLog(`⚔️ [ALVO] Ataque básico CRÍTICO: ${critResult.damage}!`);
    } else {
      this.onLog(`⚔️ [ALVO] Ataque básico: ${critResult.damage} de dano`);
    }

    player.gainEnergy(BASIC_ATTACK_ENERGY_GAIN);
    return true;
  }

  /** Skill attack on a regular enemy (used by skill system internally) */
  playerSkillAttack(player: Player, enemy: Enemy, scene: Phaser.Scene, skillDamage: number, skillName: string): boolean {
    if (!enemy.alive || !enemy.isAdjacentTo(player.position)) return false;

    const damage = enemy.takeDamage(skillDamage, scene);
    this.onLog(`🌟 ${skillName}: ${damage} de dano!`);

    this.showSkillFlash(scene, enemy.sprite?.x || 0, enemy.sprite?.y || 0);
    this.showDamageNumber(scene, enemy.sprite, damage, '#ffcc00');

    if (!enemy.alive) this.onLog(`💀 Inimigo derrotado!`);
    return true;
  }

  private showSkillFlash(scene: Phaser.Scene, x: number, y: number): void {
    const flash = scene.add.rectangle(x, y, TILE_SIZE + 8, TILE_SIZE + 8, 0x8b5cf6, 0.6);
    flash.setDepth(18);
    scene.tweens.add({
      targets: flash,
      alpha: 0,
      scale: 1.5,
      duration: 400,
      onComplete: () => flash.destroy(),
    });
  }

  private showDamageNumber(
    scene: Phaser.Scene,
    sprite: (Phaser.GameObjects.GameObject & { x: number; y: number }) | null,
    damage: number,
    color: string
  ): void {
    if (!sprite) return;
    const dmgText = scene.add.text(
      sprite.x + (Math.random() * 10 - 5),
      sprite.y - 14,
      `${damage}`,
      {
        fontFamily: 'Arial Black, Arial',
        fontSize: '12px',
        color,
        stroke: '#000000',
        strokeThickness: 3,
        fontStyle: 'bold',
      }
    );
    dmgText.setDepth(25);
    dmgText.setOrigin(0.5);
    scene.tweens.add({
      targets: dmgText,
      y: dmgText.y - 24,
      alpha: 0,
      duration: 900,
      ease: 'Cubic.easeOut',
      onComplete: () => dmgText.destroy(),
    });
  }

  enemyAttack(enemy: Enemy, player: Player, scene: Phaser.Scene, now: number): boolean {
    if (!enemy.alive || !enemy.canAttack(now) || !enemy.isAdjacentTo(player.position)) return false;

    enemy.lastAttackTime = now;
    const damage = player.takeDamage(enemy.stats.attack);
    this.onLog(`👊 Inimigo atacou: ${damage} de dano!`);

    if (player.sprite) {
      scene.tweens.add({
        targets: player.sprite,
        alpha: 0.3,
        duration: 80,
        yoyo: true,
        repeat: 1,
      });

      const dmgText = scene.add.text(
        player.sprite.x,
        player.sprite.y - 20,
        `-${damage}`,
        { fontFamily: "'Press Start 2P'", fontSize: '10px', color: '#f97316' }
      );
      dmgText.setDepth(20);
      dmgText.setOrigin(0.5);
      scene.tweens.add({
        targets: dmgText,
        y: dmgText.y - 20,
        alpha: 0,
        duration: 800,
        onComplete: () => dmgText.destroy(),
      });
    }

    if (!player.isAlive()) this.onLog(`💀 Você foi derrotado!`);
    return true;
  }
}
