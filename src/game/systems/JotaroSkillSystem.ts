/**
 * Sistema de Habilidades do Jotaro — rebalanceado
 */

import { Player } from '../Player';
import { Enemy } from '../Enemy';
import { TrainingDummy } from '../TrainingDummy';
import { CriticalSystem, CriticalStats } from './CriticalSystem';
import { EvasionSystem } from './EvasionSystem';
import { TimeStopSystem } from './TimeStopSystem';
import Phaser from 'phaser';

export interface JotaroSkill {
  id: string;
  name: string;
  description: string;
  damage: number;
  cooldown: number;         // ms
  energyCost: number;
  icon: string;
  hotkey: string;
  lastUsed: number;
  type: 'instant' | 'channeled' | 'buff' | 'timestop';
  duration?: number;
  hits?: number;
  effects?: {
    knockback?: boolean;
    attackSpeedBoost?: number;
    damageReduction?: number;
    reflectChance?: number;
    reflectPercent?: number;
    guaranteedCrit?: boolean;
    ignoreDefensePercent?: number;
    maxActions?: number;
  };
}

export interface PassiveState {
  hitCounter: number;
  bonusDamageReady: boolean;
  critChanceBonus: number;
}

type AnyTarget = Enemy | TrainingDummy;

export class JotaroSkillSystem {
  skills: JotaroSkill[] = [];
  passiveState: PassiveState = {
    hitCounter: 0,
    bonusDamageReady: false,
    critChanceBonus: 0.15,
  };
  activeBuffs: Map<string, { endTime: number; effect: any }> = new Map();
  currentAnimation: { skillId: string; endTime: number } | null = null;
  timeStopSystem: TimeStopSystem = new TimeStopSystem();

  constructor() {
    this.initializeSkills();
  }

  private initializeSkills(): void {
    this.skills = [
      // Slot 2 — STAR COMBO
      {
        id: 'star_combo',
        name: 'STAR COMBO',
        description: 'Combo rápido de 2 socos',
        damage: 70,
        cooldown: 4000,
        energyCost: 15,
        icon: '/icons/skill1.png',
        hotkey: '2',
        lastUsed: 0,
        type: 'channeled',
        hits: 2,
        duration: 400,
      },
      // Slot 3 — ORA ORA
      {
        id: 'ora_ora',
        name: 'ORA ORA',
        description: '5 socos rápidos consecutivos',
        damage: 50,
        cooldown: 8000,
        energyCost: 25,
        icon: '/icons/skill2.png',
        hotkey: '3',
        lastUsed: 0,
        type: 'channeled',
        hits: 5,
        duration: 1500,
      },
      // Slot 4 — DASH
      {
        id: 'dash',
        name: 'DASH',
        description: 'Avanço rápido com knockback',
        damage: 160,
        cooldown: 6000,
        energyCost: 20,
        icon: '/icons/skill3.png',
        hotkey: '4',
        lastUsed: 0,
        type: 'instant',
        effects: { knockback: true },
      },
      // Slot 5 — YARE YARE
      {
        id: 'yare_yare',
        name: 'YARE YARE',
        description: '+40% velocidade de ataque por 5s',
        damage: 0,
        cooldown: 14000,
        energyCost: 20,
        icon: '/icons/skill4.png',
        hotkey: '5',
        lastUsed: 0,
        type: 'buff',
        duration: 5000,
        effects: { attackSpeedBoost: 0.4 },
      },
      // Slot 6 — STAR FINGER
      {
        id: 'star_finger',
        name: 'STAR FINGER',
        description: 'Golpe preciso, ignora 30% defesa',
        damage: 200,
        cooldown: 7000,
        energyCost: 25,
        icon: '/icons/skill5.png',
        hotkey: '6',
        lastUsed: 0,
        type: 'instant',
        effects: { ignoreDefensePercent: 0.3 },
      },
      // Slot 7 — STAR BREAK
      {
        id: 'star_break',
        name: 'STAR BREAK',
        description: 'Golpe devastador com crítico garantido',
        damage: 280,
        cooldown: 10000,
        energyCost: 30,
        icon: '/icons/skill6.png',
        hotkey: '7',
        lastUsed: 0,
        type: 'instant',
        effects: { guaranteedCrit: true, ignoreDefensePercent: 0.2 },
      },
      // Slot 8 — PERFECT REFLECT
      {
        id: 'perfect_reflect',
        name: 'REFLEXO PERFEITO',
        description: '-40% dano recebido, 50% chance refletir',
        damage: 0,
        cooldown: 14000,
        energyCost: 30,
        icon: '/icons/skill7.png',
        hotkey: '8',
        lastUsed: 0,
        type: 'buff',
        duration: 3000,
        effects: { damageReduction: 0.4, reflectChance: 0.5, reflectPercent: 0.5 },
      },
      // Slot 9 — THE WORLD (Time Stop)
      {
        id: 'timestop_short',
        name: 'PARAR O TEMPO',
        description: '1.5s congelados, 3 ações',
        damage: 0,
        cooldown: 20000,
        energyCost: 40,
        icon: '/icons/skill8.png',
        hotkey: '9',
        lastUsed: 0,
        type: 'timestop',
        duration: 1500,
        effects: { maxActions: 3 },
      },
    ];
  }

  getSkill(id: string): JotaroSkill | undefined {
    return this.skills.find(s => s.id === id);
  }

  isReady(skillId: string, now: number): boolean {
    const skill = this.getSkill(skillId);
    if (!skill) return false;
    return (now - skill.lastUsed) >= skill.cooldown;
  }

  getCooldownRemaining(skillId: string, now: number): number {
    const skill = this.getSkill(skillId);
    if (!skill) return 0;
    return Math.max(0, skill.cooldown - (now - skill.lastUsed));
  }

  canUseSkill(skillId: string, player: Player, now: number): boolean {
    const skill = this.getSkill(skillId);
    if (!skill) return false;
    if (!this.isReady(skillId, now)) return false;
    if (player.stats.energy < skill.energyCost) return false;
    if (skill.type === 'timestop') return true;
    if (this.currentAnimation && this.currentAnimation.endTime > now) return false;
    return true;
  }

  useSkill(
    skillId: string,
    player: Player,
    targets: AnyTarget[],
    scene: Phaser.Scene,
    now: number
  ): boolean {
    if (!this.canUseSkill(skillId, player, now)) return false;

    const skill = this.getSkill(skillId);
    if (!skill) return false;

    player.spendEnergy(skill.energyCost);
    skill.lastUsed = now;

    if (skill.type === 'timestop') {
      this.activateTimeStop(skill, scene);
      return true;
    }

    if (skill.duration && skill.type !== 'channeled') {
      this.currentAnimation = { skillId, endTime: now + skill.duration };
    }

    switch (skill.type) {
      case 'instant':
        this.executeInstantSkill(skill, player, targets, scene);
        break;
      case 'channeled':
        this.executeChanneledSkill(skill, player, targets, scene, now);
        break;
      case 'buff':
        this.applyBuff(skill, now);
        break;
    }

    return true;
  }

  private findTarget(player: Player, targets: AnyTarget[]): AnyTarget | undefined {
    return targets.find(t => {
      if (t instanceof TrainingDummy) return t.isAdjacentTo(player.position);
      return (t as Enemy).alive && (t as Enemy).isAdjacentTo(player.position);
    });
  }

  private executeInstantSkill(
    skill: JotaroSkill,
    player: Player,
    targets: AnyTarget[],
    scene: Phaser.Scene
  ): void {
    const target = this.findTarget(player, targets);
    if (!target) return;

    let finalDamage = skill.damage + player.stats.attack;

    if (this.passiveState.bonusDamageReady) {
      finalDamage = Math.floor(finalDamage * 1.5);
      this.passiveState.bonusDamageReady = false;
      this.passiveState.hitCounter = 0;
    }

    // Evasion only for real enemies
    if (target instanceof Enemy) {
      const evaded = EvasionSystem.checkEvasion(
        { evasionChance: 0, ignoreEvasion: true },
        { evasionChance: 0.1 }
      );
      if (evaded) {
        EvasionSystem.showEvasionEffect(scene, target.sprite?.x || 0, target.sprite?.y || 0);
        return;
      }
    }

    const critStats: CriticalStats = {
      baseCritChance: this.passiveState.critChanceBonus,
      critDamageMultiplier: 1.5,
      guaranteedCrit: skill.effects?.guaranteedCrit,
    };
    const critResult = CriticalSystem.calculateCritical(finalDamage, critStats);

    const defenseIgnore = skill.effects?.ignoreDefensePercent || 0;
    const defenseMultiplier = 1 - defenseIgnore;
    const rawDamage = Math.floor(critResult.damage * defenseMultiplier);

    if (target instanceof TrainingDummy) {
      target.takeDamage(rawDamage, critResult.isCritical, scene);
    } else {
      const actual = (target as Enemy).takeDamage(rawDamage, scene);
      if (critResult.isCritical) {
        CriticalSystem.showCriticalEffect(scene, target.sprite?.x || 0, target.sprite?.y || 0, actual);
      }
      if (skill.effects?.knockback) {
        this.applyKnockback(target as Enemy, player, scene);
      }
    }

    this.incrementPassiveCounter();
  }

  private executeChanneledSkill(
    skill: JotaroSkill,
    player: Player,
    targets: AnyTarget[],
    scene: Phaser.Scene,
    now: number
  ): void {
    const target = this.findTarget(player, targets);
    if (!target) return;

    const hits = skill.hits || 1;
    const duration = skill.duration || 1000;
    const hitInterval = duration / hits;

    this.currentAnimation = { skillId: skill.id, endTime: now + duration };

    for (let i = 0; i < hits; i++) {
      scene.time.delayedCall(i * hitInterval, () => {
        if (target instanceof Enemy && !target.alive) return;

        let finalDamage = skill.damage + player.stats.attack;

        if (target instanceof Enemy) {
          const evaded = EvasionSystem.checkEvasion(
            { evasionChance: 0, ignoreEvasion: true },
            { evasionChance: 0.1 }
          );
          if (evaded) {
            EvasionSystem.showEvasionEffect(scene, target.sprite?.x || 0, target.sprite?.y || 0);
            return;
          }
        }

        const critStats: CriticalStats = {
          baseCritChance: this.passiveState.critChanceBonus,
          critDamageMultiplier: 1.5,
        };
        const critResult = CriticalSystem.calculateCritical(finalDamage, critStats);

        if (target instanceof TrainingDummy) {
          target.takeDamage(critResult.damage, critResult.isCritical, scene);
        } else {
          const actual = (target as Enemy).takeDamage(critResult.damage, scene);
          if (critResult.isCritical) {
            CriticalSystem.showCriticalEffect(
              scene,
              target.sprite?.x || 0,
              target.sprite?.y || 0,
              actual
            );
          }
        }

        this.incrementPassiveCounter();
      });
    }
  }

  private applyBuff(skill: JotaroSkill, now: number): void {
    const endTime = now + (skill.duration || 0);
    this.activeBuffs.set(skill.id, { endTime, effect: skill.effects });
  }

  private applyKnockback(target: Enemy, player: Player, scene: Phaser.Scene): void {
    if (!target.sprite) return;
    const dx = target.position.x - player.position.x;
    const dy = target.position.y - player.position.y;
    const dist = Math.sqrt(dx * dx + dy * dy) || 1;
    scene.tweens.add({
      targets: target.sprite,
      x: target.sprite.x + (dx / dist) * 32,
      y: target.sprite.y + (dy / dist) * 32,
      duration: 200,
      ease: 'Back.easeOut',
    });
  }

  private activateTimeStop(skill: JotaroSkill, scene: Phaser.Scene): void {
    const duration = (skill.duration || 1500) / 1000;
    const maxActions = skill.effects?.maxActions || 3;
    this.timeStopSystem.activate(duration, maxActions, scene);
  }

  private incrementPassiveCounter(): void {
    this.passiveState.hitCounter++;
    if (this.passiveState.hitCounter >= 5) {
      this.passiveState.bonusDamageReady = true;
    }
  }

  updateBuffs(now: number): void {
    for (const [buffId, buff] of this.activeBuffs.entries()) {
      if (now >= buff.endTime) this.activeBuffs.delete(buffId);
    }
  }

  updateAnimation(now: number): void {
    if (this.currentAnimation && now >= this.currentAnimation.endTime) {
      this.currentAnimation = null;
    }
  }

  getActiveBuff(type: string): any | null {
    for (const [_, buff] of this.activeBuffs.entries()) {
      if (buff.effect) return buff.effect;
    }
    return null;
  }
}
