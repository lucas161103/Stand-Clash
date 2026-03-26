import { Position, EntityStats, Direction, TILE_SIZE, MOVE_DURATION, BASE_STATS, LEVEL_GAIN } from './types';
import { MapSystem } from './MapSystem';

const DIRECTION_ANIMS: Record<Direction, string> = {
  [Direction.DOWN]: 'player_walk_down',
  [Direction.UP]: 'player_walk_up',
  [Direction.LEFT]: 'player_walk_left',
  [Direction.RIGHT]: 'player_walk_right',
};

const DIRECTION_IDLE_FRAME: Record<Direction, number> = {
  [Direction.DOWN]: 0,
  [Direction.UP]: 4,
  [Direction.LEFT]: 8,
  [Direction.RIGHT]: 12,
};

export class Player {
  position: Position;
  stats: EntityStats;
  sprite: Phaser.GameObjects.Sprite | null = null;
  isMoving = false;
  facing: Direction = Direction.DOWN;

  constructor(startPos: Position) {
    this.position = { ...startPos };
    this.stats = {
      hp: BASE_STATS.hp,
      maxHp: BASE_STATS.hp,
      energy: BASE_STATS.energy,
      maxEnergy: BASE_STATS.energy,
      attack: BASE_STATS.attack,
      defense: BASE_STATS.defense,
      speed: MOVE_DURATION,
    };
  }

  static preload(scene: Phaser.Scene): void {
    scene.load.spritesheet('jotaro', '/sprites/jotaro_sheet.png', {
      frameWidth: 64,
      frameHeight: 64,
      margin: 0,
      spacing: 0,
    });
  }

  static createAnimations(scene: Phaser.Scene): void {
    const dirs: { key: string; start: number; end: number }[] = [
      { key: 'player_walk_down', start: 0, end: 3 },
      { key: 'player_walk_up', start: 4, end: 7 },
      { key: 'player_walk_left', start: 8, end: 11 },
      { key: 'player_walk_right', start: 12, end: 15 },
    ];
    dirs.forEach(({ key, start, end }) => {
      if (!scene.anims.exists(key)) {
        scene.anims.create({
          key,
          frames: scene.anims.generateFrameNumbers('jotaro', { start, end }),
          frameRate: 6,
          repeat: -1,
        });
      }
    });
  }

  createSprite(scene: Phaser.Scene): void {
    const px = this.position.x * TILE_SIZE + TILE_SIZE / 2;
    const py = this.position.y * TILE_SIZE + TILE_SIZE / 2;
    this.sprite = scene.add.sprite(px, py, 'jotaro', DIRECTION_IDLE_FRAME[this.facing]);
    this.sprite.setDepth(10);
    this.sprite.setScale(0.55);
  }

  move(direction: Direction, map: MapSystem, scene: Phaser.Scene): boolean {
    const dxMap: Record<Direction, number> = {
      [Direction.LEFT]: -1, [Direction.RIGHT]: 1,
      [Direction.UP]: 0, [Direction.DOWN]: 0,
    };
    const dyMap: Record<Direction, number> = {
      [Direction.UP]: -1, [Direction.DOWN]: 1,
      [Direction.LEFT]: 0, [Direction.RIGHT]: 0,
    };
    return this.moveDelta(dxMap[direction], dyMap[direction], map, scene);
  }

  /**
   * Move by a grid delta (supports 8-directional input).
   * Diagonal moves take 1.414× longer to normalize speed.
   */
  moveDelta(dx: number, dy: number, map: MapSystem, scene: Phaser.Scene): boolean {
    if (this.isMoving) return false;
    if (dx === 0 && dy === 0) return false;

    const newPos = { x: this.position.x + dx, y: this.position.y + dy };
    if (!map.isWalkable(newPos.x, newPos.y)) return false;

    // Determine facing (horizontal wins for diagonals)
    if (dx < 0) this.facing = Direction.LEFT;
    else if (dx > 0) this.facing = Direction.RIGHT;
    else if (dy < 0) this.facing = Direction.UP;
    else this.facing = Direction.DOWN;

    const isDiagonal = dx !== 0 && dy !== 0;
    const duration = isDiagonal ? Math.round(this.stats.speed * 1.414) : this.stats.speed;

    this.isMoving = true;
    this.position = newPos;

    this.sprite?.play(DIRECTION_ANIMS[this.facing], true);

    const targetX = newPos.x * TILE_SIZE + TILE_SIZE / 2;
    const targetY = newPos.y * TILE_SIZE + TILE_SIZE / 2;

    scene.tweens.add({
      targets: [this.sprite],
      x: targetX,
      y: targetY,
      duration,
      ease: 'Linear',
      onComplete: () => {
        this.isMoving = false;
        this.sprite?.stop();
        this.sprite?.setFrame(DIRECTION_IDLE_FRAME[this.facing]);
      },
    });

    return true;
  }

  takeDamage(amount: number): number {
    const actual = Math.max(1, amount - this.stats.defense);
    this.stats.hp = Math.max(0, this.stats.hp - actual);
    return actual;
  }

  isAlive(): boolean {
    return this.stats.hp > 0;
  }

  spendEnergy(amount: number): boolean {
    if (this.stats.energy < amount) return false;
    this.stats.energy -= amount;
    return true;
  }

  gainEnergy(amount: number): void {
    this.stats.energy = Math.min(this.stats.maxEnergy, this.stats.energy + amount);
  }

  regenEnergy(amount: number): void {
    this.stats.energy = Math.min(this.stats.maxEnergy, this.stats.energy + amount);
  }

  /** Apply level-up: increase stats and fully restore HP/Energy */
  applyLevelUp(): void {
    this.stats.maxHp += LEVEL_GAIN.hp;
    this.stats.maxEnergy += LEVEL_GAIN.energy;
    this.stats.attack += LEVEL_GAIN.attack;
    this.stats.defense += LEVEL_GAIN.defense;
    this.stats.hp = this.stats.maxHp;
    this.stats.energy = this.stats.maxEnergy;
  }
}
