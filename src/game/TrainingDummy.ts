import { Position, TILE_SIZE } from './types';

/** Training dummy — infinite HP, no damage, no movement, no AI.
 *  Exists purely for skill testing. */
export class TrainingDummy {
  position: Position;
  sprite: Phaser.GameObjects.Container | null = null;
  private bodyRect: Phaser.GameObjects.Rectangle | null = null;
  private labelText: Phaser.GameObjects.Text | null = null;
  readonly alive = true;

  constructor(startPos: Position) {
    this.position = { ...startPos };
  }

  createSprite(scene: Phaser.Scene): void {
    const px = this.position.x * TILE_SIZE + TILE_SIZE / 2;
    const py = this.position.y * TILE_SIZE + TILE_SIZE / 2;

    this.bodyRect = scene.add.rectangle(0, 0, TILE_SIZE - 4, TILE_SIZE - 4, 0x2ecc71);
    this.bodyRect.setStrokeStyle(2, 0x27ae60);

    this.labelText = scene.add.text(0, -TILE_SIZE / 2 - 8, '🎯 ALVO', {
      fontFamily: "'Press Start 2P'",
      fontSize: '5px',
      color: '#2ecc71',
    });
    this.labelText.setOrigin(0.5);

    this.sprite = scene.add.container(px, py, [this.bodyRect, this.labelText]);
    this.sprite.setDepth(10);
  }

  /** Training dummy never dies — just shows damage */
  takeDamage(amount: number, isCrit: boolean, scene: Phaser.Scene): number {
    if (!this.sprite) return amount;

    const color = isCrit ? '#ffd700' : '#ef4444';
    const fontSize = isCrit ? '12px' : '9px';
    const prefix = isCrit ? '★CRIT! ' : '';

    const dmgText = scene.add.text(
      this.sprite.x + (Math.random() * 16 - 8),
      this.sprite.y - 24,
      `${prefix}${amount}`,
      {
        fontFamily: "'Press Start 2P'",
        fontSize,
        color,
        stroke: '#000000',
        strokeThickness: 3,
      }
    );
    dmgText.setDepth(30);
    dmgText.setOrigin(0.5);

    scene.tweens.add({
      targets: dmgText,
      y: dmgText.y - 28,
      alpha: 0,
      duration: 1000,
      ease: 'Cubic.easeOut',
      onComplete: () => dmgText.destroy(),
    });

    // Brief green flash
    if (this.bodyRect) {
      scene.tweens.add({
        targets: this.bodyRect,
        alpha: 0.4,
        duration: 60,
        yoyo: true,
      });
    }

    return amount;
  }

  /** Used so skill system can target it */
  isAdjacentTo(pos: Position): boolean {
    const dx = Math.abs(this.position.x - pos.x);
    const dy = Math.abs(this.position.y - pos.y);
    return (dx + dy) <= 2;
  }
}
