import { Skill } from './types';
import { Player } from './Player';

/** Manages skills and cooldowns */
export class SkillSystem {
  skills: Skill[] = [];

  constructor() {
    this.skills = [
      {
        id: 'quick_strike',
        name: 'Golpe Rápido',
        type: 'attack',
        damage: 30,
        cooldown: 3000,
        energyCost: 15,
        range: 1,
        lastUsed: 0,
        icon: '⚡',
        hotkey: '1',
      },
      {
        id: 'star_punch',
        name: 'Star Punch',
        type: 'attack',
        damage: 50,
        cooldown: 6000,
        energyCost: 25,
        range: 1,
        lastUsed: 0,
        icon: '⭐',
        hotkey: '2',
      },
      {
        id: 'ora_rush',
        name: 'ORA Rush',
        type: 'attack',
        damage: 80,
        cooldown: 12000,
        energyCost: 40,
        range: 1,
        lastUsed: 0,
        icon: '🔥',
        hotkey: '3',
      },
      {
        id: 'time_stop',
        name: 'Time Stop',
        type: 'buff',
        damage: 0,
        cooldown: 20000,
        energyCost: 45,
        range: 0,
        lastUsed: 0,
        icon: '⏳',
        hotkey: '4',
      },
      {
        id: 'stand_guard',
        name: 'Stand Guard',
        type: 'buff',
        damage: 0,
        cooldown: 15000,
        energyCost: 20,
        range: 0,
        lastUsed: 0,
        icon: '🛡️',
        hotkey: '5',
      },
    ];
  }

  getSkill(id: string): Skill | undefined {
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

  useSkill(skillId: string, player: Player, now: number): number {
    const skill = this.getSkill(skillId);
    if (!skill) return -1;
    if (!this.isReady(skillId, now)) return -1;
    if (!player.spendEnergy(skill.energyCost)) return -1;

    skill.lastUsed = now;
    return skill.damage + player.stats.attack;
  }
}
