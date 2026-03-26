/**
 * Sistema de Crítico
 * Gerencia chance e dano de acertos críticos
 */

export interface CriticalResult {
  isCritical: boolean;
  multiplier: number;
  damage: number;
}

export interface CriticalStats {
  baseCritChance: number;
  critDamageMultiplier: number;
  guaranteedCrit?: boolean;
}

export class CriticalSystem {
  private static readonly BASE_CRIT_MULTIPLIER = 1.5;

  static calculateCritical(
    baseDamage: number,
    stats: CriticalStats
  ): CriticalResult {
    const isCritical = stats.guaranteedCrit || Math.random() < stats.baseCritChance;
    const multiplier = isCritical ? (stats.critDamageMultiplier || this.BASE_CRIT_MULTIPLIER) : 1.0;
    const damage = Math.floor(baseDamage * multiplier);

    return { isCritical, multiplier, damage };
  }

  static showCriticalEffect(
    scene: Phaser.Scene,
    x: number,
    y: number,
    damage: number
  ): void {
    const critText = scene.add.text(x, y - 24, `${damage}`, {
      fontFamily: 'Arial Black',
      fontSize: '18px',
      color: '#ff0000',
      stroke: '#ffff00',
      strokeThickness: 4,
    });
    critText.setDepth(30);
    critText.setOrigin(0.5);

    const bang = scene.add.text(x, y - 40, 'CRITICAL!', {
      fontFamily: 'Arial Black',
      fontSize: '10px',
      color: '#ffff00',
      stroke: '#ff0000',
      strokeThickness: 2,
    });
    bang.setDepth(30);
    bang.setOrigin(0.5);

    scene.tweens.add({
      targets: critText,
      y: critText.y - 40,
      scale: 1.5,
      alpha: 0,
      duration: 1000,
      ease: 'Back.easeOut',
      onComplete: () => critText.destroy(),
    });

    scene.tweens.add({
      targets: bang,
      y: bang.y - 30,
      alpha: 0,
      duration: 800,
      ease: 'Cubic.easeOut',
      onComplete: () => bang.destroy(),
    });
  }
}
