/**
 * Sistema de Esquiva
 * Gerencia evasão de ataques
 */

export interface EvasionStats {
  evasionChance: number;
  ignoreEvasion?: boolean;
}

export class EvasionSystem {
  static checkEvasion(
    attackerStats: EvasionStats,
    defenderStats: EvasionStats
  ): boolean {
    if (attackerStats.ignoreEvasion) {
      return false;
    }

    return Math.random() < defenderStats.evasionChance;
  }

  static showEvasionEffect(
    scene: Phaser.Scene,
    x: number,
    y: number
  ): void {
    const evadeText = scene.add.text(x, y - 20, 'EVADIU!', {
      fontFamily: 'Arial Black',
      fontSize: '12px',
      color: '#00ffff',
      stroke: '#000000',
      strokeThickness: 3,
    });
    evadeText.setDepth(30);
    evadeText.setOrigin(0.5);

    scene.tweens.add({
      targets: evadeText,
      y: evadeText.y - 30,
      x: evadeText.x + (Math.random() * 20 - 10),
      alpha: 0,
      duration: 800,
      ease: 'Cubic.easeOut',
      onComplete: () => evadeText.destroy(),
    });
  }
}
