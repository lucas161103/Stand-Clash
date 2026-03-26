/**
 * Sistema de Parar o Tempo
 * Gerencia mecânica de time stop com efeitos visuais
 */

import Phaser from 'phaser';

export interface TimeStopState {
  isActive: boolean;
  duration: number;
  remainingTime: number;
  maxActions: number;
  actionsUsed: number;
  startTime: number;
  queuedDamage: Array<{
    targetId: string;
    damage: number;
    x: number;
    y: number;
  }>;
}

export class TimeStopSystem {
  private state: TimeStopState | null = null;
  private grayscaleFilter: Phaser.FX.ColorMatrix | null = null;
  private particles: Phaser.GameObjects.Particles.ParticleEmitter[] = [];
  private originalCameraAlpha = 1;

  activate(duration: number, maxActions: number, scene: Phaser.Scene): void {
    this.state = {
      isActive: true,
      duration: duration * 1000,
      remainingTime: duration * 1000,
      maxActions,
      actionsUsed: 0,
      startTime: Date.now(),
      queuedDamage: [],
    };

    this.applyVisualEffects(scene);
  }

  private applyVisualEffects(scene: Phaser.Scene): void {
    const camera = scene.cameras.main;

    if (camera.postFX) {
      const colorMatrix = camera.postFX.addColorMatrix();
      colorMatrix.grayscale(0.8);
      this.grayscaleFilter = colorMatrix;
    }

    const clockParticle = scene.add.particles(0, 0, 'jotaro', {
      frame: 0,
      lifespan: 2000,
      speed: { min: 10, max: 30 },
      scale: { start: 0.1, end: 0 },
      alpha: { start: 0.6, end: 0 },
      tint: 0xffffff,
      blendMode: 'ADD',
      frequency: 100,
      emitting: true,
    });
    clockParticle.setDepth(100);
    this.particles.push(clockParticle);

    const width = camera.width;
    const height = camera.height;

    for (let i = 0; i < 20; i++) {
      const px = Math.random() * width;
      const py = Math.random() * height;
      const particle = scene.add.rectangle(px, py, 2, 2, 0xffffff, 0.8);
      particle.setDepth(99);
      particle.setScrollFactor(0);
    }
  }

  canUseAction(): boolean {
    if (!this.state || !this.state.isActive) return false;
    return this.state.actionsUsed < this.state.maxActions;
  }

  useAction(): boolean {
    if (!this.canUseAction()) return false;
    this.state!.actionsUsed++;
    return true;
  }

  queueDamage(targetId: string, damage: number, x: number, y: number): void {
    if (!this.state) return;
    this.state.queuedDamage.push({ targetId, damage, x, y });
  }

  update(delta: number): boolean {
    if (!this.state || !this.state.isActive) return false;

    this.state.remainingTime -= delta;

    if (this.state.remainingTime <= 0 || this.state.actionsUsed >= this.state.maxActions) {
      return true;
    }

    return false;
  }

  deactivate(scene: Phaser.Scene): Array<{ targetId: string; damage: number; x: number; y: number }> {
    if (!this.state) return [];

    this.removeVisualEffects(scene);

    scene.cameras.main.shake(200, 0.005);
    scene.cameras.main.flash(150, 255, 255, 255);

    const queuedDamage = [...this.state.queuedDamage];
    this.state = null;

    return queuedDamage;
  }

  private removeVisualEffects(scene: Phaser.Scene): void {
    if (this.grayscaleFilter && scene.cameras.main.postFX) {
      scene.cameras.main.postFX.clear();
      this.grayscaleFilter = null;
    }

    this.particles.forEach(p => p.destroy());
    this.particles = [];
  }

  isActive(): boolean {
    return this.state?.isActive ?? false;
  }

  getState(): TimeStopState | null {
    return this.state;
  }
}
