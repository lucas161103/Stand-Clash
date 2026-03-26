import { Position, EntityStats, TILE_SIZE } from './types';

/** Enemy entity with basic AI */
export class Enemy {
  position: Position;
  stats: EntityStats;
  sprite: Phaser.GameObjects.Rectangle | null = null;
  hpBar: Phaser.GameObjects.Rectangle | null = null;
  hpBarBg: Phaser.GameObjects.Rectangle | null = null;
  alive = true;
  lastAttackTime = 0;
  attackCooldown = 1500; // ms

  constructor(startPos: Position) {
    this.position = { ...startPos };
    this.stats = {
      hp: 60,
      maxHp: 60,
      energy: 0,
      maxEnergy: 0,
      attack: 8,
      defense: 2,
      speed: 300,
    };
  }

  /** Create Phaser visual representation */
  createSprite(scene: Phaser.Scene): void {
    const px = this.position.x * TILE_SIZE + TILE_SIZE / 2;
    const py = this.position.y * TILE_SIZE + TILE_SIZE / 2;

    // Enemy body (red tinted)
    this.sprite = scene.add.rectangle(px, py, TILE_SIZE - 4, TILE_SIZE - 4, 0xc0392b);
    this.sprite.setDepth(10);
    this.sprite.setStrokeStyle(2, 0xe74c3c);

    // HP bar background
    this.hpBarBg = scene.add.rectangle(px, py - TILE_SIZE / 2 - 6, TILE_SIZE - 4, 4, 0x4a1a1a);
    this.hpBarBg.setDepth(15);

    // HP bar
    this.hpBar = scene.add.rectangle(px, py - TILE_SIZE / 2 - 6, TILE_SIZE - 4, 4, 0xe74c3c);
    this.hpBar.setDepth(16);
  }

  /** Take damage, returns actual damage taken */
  takeDamage(amount: number, scene: Phaser.Scene): number {
    const actual = Math.max(1, amount - this.stats.defense);
    this.stats.hp = Math.max(0, this.stats.hp - actual);

    // Update HP bar
    if (this.hpBar) {
      const ratio = this.stats.hp / this.stats.maxHp;
      this.hpBar.setScale(ratio, 1);
    }

    // Flash red
    if (this.sprite) {
      scene.tweens.add({
        targets: this.sprite,
        alpha: 0.3,
        duration: 80,
        yoyo: true,
        repeat: 1,
      });
    }

    // Show damage number
    if (this.sprite) {
      const dmgText = scene.add.text(
        this.sprite.x,
        this.sprite.y - 20,
        `-${actual}`,
        { fontFamily: "'Press Start 2P'", fontSize: '10px', color: '#ef4444' }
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

    if (this.stats.hp <= 0) {
      this.die(scene);
    }

    return actual;
  }

  /** Kill enemy and clean up */
  die(scene: Phaser.Scene): void {
    this.alive = false;
    if (this.sprite) {
      scene.tweens.add({
        targets: [this.sprite, this.hpBar, this.hpBarBg],
        alpha: 0,
        duration: 500,
        onComplete: () => {
          this.sprite?.destroy();
          this.hpBar?.destroy();
          this.hpBarBg?.destroy();
        },
      });
    }
  }

  /** Check if player is adjacent (within 1 tile) */
  isAdjacentTo(pos: Position): boolean {
    const dx = Math.abs(this.position.x - pos.x);
    const dy = Math.abs(this.position.y - pos.y);
    return (dx + dy) === 1;
  }

  /** Check if can attack (cooldown) */
  canAttack(now: number): boolean {
    return this.alive && (now - this.lastAttackTime) >= this.attackCooldown;
  }
}
