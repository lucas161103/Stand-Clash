import Phaser from 'phaser';
import { MapSystem } from './MapSystem';
import { Player } from './Player';
import { Enemy } from './Enemy';
import { TrainingDummy } from './TrainingDummy';
import { CombatSystem } from './CombatSystem';
import { JotaroSkillSystem } from './systems/JotaroSkillSystem';
import {
  Direction,
  GameState,
  SkillState,
  EquipmentSlots,
  TILE_SIZE,
  MAP_WIDTH,
  MAP_HEIGHT,
  ATTACK_COOLDOWN,
  ENERGY_REGEN_PER_SECOND,
  InventoryItem,
} from './types';

type StateCallback = (state: GameState) => void;
type VoidCallback = () => void;

export class GameScene extends Phaser.Scene {
  private map!: MapSystem;
  private player!: Player;
  private enemies: Enemy[] = [];
  private trainingDummy!: TrainingDummy;
  private combat!: CombatSystem;
  private jotaroSkills!: JotaroSkillSystem;
  private keyW!: Phaser.Input.Keyboard.Key;
  private keyA!: Phaser.Input.Keyboard.Key;
  private keyS!: Phaser.Input.Keyboard.Key;
  private keyD!: Phaser.Input.Keyboard.Key;
  private tabKey!: Phaser.Input.Keyboard.Key;
  private charMenuKey!: Phaser.Input.Keyboard.Key;
  private skillKeys: Phaser.Input.Keyboard.Key[] = [];
  private onStateChange: StateCallback;
  private onToggleCharMenu: VoidCallback;
  private combatLog: string[] = [];
  private energyRegenTimer = 0;
  private respawnTimer = 0;
  private lastAttackTime = 0;
  private inventory: InventoryItem[] = [];
  private equipment: EquipmentSlots = { weapon: null, armor: null, accessory: null };
  private gold = 50;
  private playerLevel = 1;
  private playerXp = 0;
  private playerMaxXp = 100;
  // Targeting & auto-attack
  private autoAttackEnabled = false;
  private currentTarget: Enemy | TrainingDummy | null = null;
  private targetGraphic!: Phaser.GameObjects.Graphics;
  private pulseTime = 0;
  private tabFlashEnd = 0;

  constructor(onStateChange: StateCallback, onToggleCharMenu: VoidCallback = () => {}) {
    super({ key: 'GameScene' });
    this.onStateChange = onStateChange;
    this.onToggleCharMenu = onToggleCharMenu;
  }

  preload(): void {
    Player.preload(this);
    MapSystem.preload(this);
  }

  create(): void {
    Player.createAnimations(this);
    this.map = new MapSystem();
    this.combat = new CombatSystem((msg) => {
      this.combatLog.unshift(msg);
      if (this.combatLog.length > 12) this.combatLog.pop();
      this.emitState();
    });
    this.jotaroSkills = new JotaroSkillSystem();

    this.map.render(this);

    this.player = new Player({ x: 12, y: 8 });
    this.player.createSprite(this);

    // Training dummy — placed near spawn so the player can reach it immediately
    this.trainingDummy = new TrainingDummy({ x: 14, y: 8 });
    this.trainingDummy.createSprite(this);

    this.spawnEnemies();

    this.keyW = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.W);
    this.keyA = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.A);
    this.keyS = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.S);
    this.keyD = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.D);
    this.charMenuKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.C);
    this.tabKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.TAB);
    this.input.keyboard!.addCapture(Phaser.Input.Keyboard.KeyCodes.TAB);

    this.targetGraphic = this.add.graphics();
    this.targetGraphic.setDepth(8);

    const keyCodes = [
      Phaser.Input.Keyboard.KeyCodes.ONE,
      Phaser.Input.Keyboard.KeyCodes.TWO,
      Phaser.Input.Keyboard.KeyCodes.THREE,
      Phaser.Input.Keyboard.KeyCodes.FOUR,
      Phaser.Input.Keyboard.KeyCodes.FIVE,
      Phaser.Input.Keyboard.KeyCodes.SIX,
      Phaser.Input.Keyboard.KeyCodes.SEVEN,
      Phaser.Input.Keyboard.KeyCodes.EIGHT,
      Phaser.Input.Keyboard.KeyCodes.NINE,
    ];
    this.skillKeys = keyCodes.map(k => this.input.keyboard!.addKey(k));

    this.inventory = [
      { id: 'potion_hp', name: 'Poção de Vida', icon: '❤️', quantity: 5, rarity: 'common' },
      { id: 'potion_mp', name: 'Poção de Energia', icon: '💎', quantity: 3, rarity: 'common' },
      { id: 'scroll', name: 'Pergaminho', icon: '📜', quantity: 1, rarity: 'rare' },
    ];

    this.cameras.main.setBounds(0, 0, MAP_WIDTH * TILE_SIZE, MAP_HEIGHT * TILE_SIZE);
    if (this.player.sprite) {
      this.cameras.main.startFollow(this.player.sprite, true, 0.08, 0.08);
    }

    this.combatLog = [
      '🎮 Bem-vindo ao JoJo Quest!',
      '⚡ Use WASD para mover (8 direções)',
      '⚔️ Tecla 1: Ataque ORA (gera energia)',
      '🌟 2-9 para habilidades Jotaro',
      '🎯 [ALVO] está à direita — teste skills!',
      '📊 C para abrir ficha do personagem',
    ];
    this.emitState();
  }

  private spawnEnemies(): void {
    const positions = [
      { x: 16, y: 5 },
      { x: 8, y: 9 },
      { x: 18, y: 16 },
      { x: 5, y: 12 },
      { x: 25, y: 16 },
    ];
    positions.forEach(pos => {
      if (this.map.isWalkable(pos.x, pos.y)) {
        const enemy = new Enemy(pos);
        enemy.createSprite(this);
        this.enemies.push(enemy);
      }
    });
  }

  update(_time: number, delta: number): void {
    if (!this.player.isAlive()) return;

    const now = Date.now();
    this.pulseTime += delta;

    this.jotaroSkills.updateBuffs(now);
    this.jotaroSkills.updateAnimation(now);

    if (this.jotaroSkills.timeStopSystem.update(delta)) {
      const queuedDamage = this.jotaroSkills.timeStopSystem.deactivate(this);
      queuedDamage.forEach(({ targetId, damage }) => {
        const target = this.enemies.find(e => e.alive);
        if (target) {
          target.takeDamage(damage, this);
          this.checkKillRewards(target);
        }
      });
      this.combatLog.unshift('⏱️ Tempo retomado!');
    }

    if (!this.jotaroSkills.timeStopSystem.isActive()) {
      this.handleMovement();
    }

    // Clear dead target
    if (this.currentTarget instanceof Enemy && !this.currentTarget.alive) {
      this.currentTarget = null;
    }
    // Auto-select nearest if no target
    if (!this.currentTarget) {
      this.autoSelectTarget();
    }

    // TAB — cycle target
    if (Phaser.Input.Keyboard.JustDown(this.tabKey)) {
      this.cycleTarget();
    }

    // Update red target circle
    this.updateTargetIndicator();

    // Key 1 = basic attack (ORA)
    if (Phaser.Input.Keyboard.JustDown(this.skillKeys[0])) {
      if (now - this.lastAttackTime >= ATTACK_COOLDOWN) {
        this.handleAttack();
        this.lastAttackTime = now;
      }
    }

    // Auto-attack: fires automatically when toggled on
    if (
      this.autoAttackEnabled &&
      !this.jotaroSkills.timeStopSystem.isActive() &&
      !this.jotaroSkills.currentAnimation &&
      now - this.lastAttackTime >= ATTACK_COOLDOWN &&
      this.currentTarget?.isAdjacentTo(this.player.position)
    ) {
      this.handleAttack();
      this.lastAttackTime = now;
    }

    // Keys 2-9 = Jotaro skills (skills[0] through skills[7])
    for (let i = 1; i < this.skillKeys.length; i++) {
      if (Phaser.Input.Keyboard.JustDown(this.skillKeys[i])) {
        const skillId = this.jotaroSkills.skills[i - 1]?.id;
        if (skillId) this.handleJotaroSkill(skillId);
      }
    }

    // C — toggle character menu
    if (Phaser.Input.Keyboard.JustDown(this.charMenuKey)) {
      this.onToggleCharMenu();
    }

    if (!this.jotaroSkills.timeStopSystem.isActive()) {
      this.enemies.forEach(enemy => {
        this.combat.enemyAttack(enemy, this.player, this, now);
      });
    }

    // Energy regeneration: 5 per second
    this.energyRegenTimer += delta;
    const regenInterval = 1000 / ENERGY_REGEN_PER_SECOND;
    while (this.energyRegenTimer >= regenInterval) {
      this.energyRegenTimer -= regenInterval;
      this.player.regenEnergy(1);
    }

    const allDead = this.enemies.every(e => !e.alive);
    if (allDead) {
      this.respawnTimer += delta;
      if (this.respawnTimer >= 8000) {
        this.respawnTimer = 0;
        this.enemies = [];
        this.spawnEnemies();
        this.currentTarget = null;
        this.combatLog.unshift('⚡ Inimigos respawnaram!');
      }
    }

    this.emitState();
  }

  private handleMovement(): void {
    if (this.player.isMoving) return;
    const dx = (this.keyD.isDown ? 1 : 0) - (this.keyA.isDown ? 1 : 0);
    const dy = (this.keyS.isDown ? 1 : 0) - (this.keyW.isDown ? 1 : 0);
    if (dx !== 0 || dy !== 0) {
      this.player.moveDelta(dx, dy, this.map, this);
    }
  }

  private handleAttack(): void {
    // Determine the attack target: prefer currentTarget if adjacent
    let target: Enemy | TrainingDummy | null = null;

    if (this.currentTarget?.isAdjacentTo(this.player.position)) {
      target = this.currentTarget;
    } else if (this.trainingDummy.isAdjacentTo(this.player.position)) {
      target = this.trainingDummy;
    } else {
      target = this.enemies.find(e => e.alive && e.isAdjacentTo(this.player.position)) ?? null;
    }

    if (target instanceof TrainingDummy) {
      this.combat.playerAttackDummy(this.player, this.trainingDummy, this);
      this.emitState();
      return;
    }

    if (target instanceof Enemy) {
      this.combat.playerAttack(this.player, target, this);
      this.checkKillRewards(target);
    } else {
      this.combatLog.unshift('❌ Nenhum inimigo ao alcance!');
    }
    this.emitState();
  }

  // ── Targeting helpers ─────────────────────────────────────────────────────

  private getAliveSortedTargets(): Array<Enemy | TrainingDummy> {
    const all: Array<Enemy | TrainingDummy> = [
      ...this.enemies.filter(e => e.alive),
      this.trainingDummy,
    ];
    return all.sort((a, b) => {
      const dist = (t: Enemy | TrainingDummy) =>
        Math.abs(t.position.x - this.player.position.x) +
        Math.abs(t.position.y - this.player.position.y);
      return dist(a) - dist(b);
    });
  }

  private autoSelectTarget(): void {
    const targets = this.getAliveSortedTargets();
    this.currentTarget = targets[0] ?? null;
  }

  private cycleTarget(): void {
    const targets = this.getAliveSortedTargets();
    if (targets.length === 0) { this.currentTarget = null; return; }
    const idx = targets.indexOf(this.currentTarget as Enemy | TrainingDummy);
    this.currentTarget = targets[(idx + 1) % targets.length];
    this.tabFlashEnd = this.pulseTime + 350;
    const name = this.currentTarget instanceof TrainingDummy ? 'ALVO (boneco)' : 'Inimigo';
    this.combatLog.unshift(`🎯 Alvo → ${name}`);
    this.emitState();
  }

  private updateTargetIndicator(): void {
    this.targetGraphic.clear();
    if (!this.currentTarget) return;

    const sprite = this.currentTarget.sprite;
    if (!sprite) return;

    const sx = sprite.x;
    const sy = sprite.y;

    const sin = Math.sin(this.pulseTime / 240);
    const baseAlpha = 0.5 + sin * 0.2;
    const radius = 15 + sin * 2;

    // TAB flash bonus
    const flashFrac = Math.max(0, (this.tabFlashEnd - this.pulseTime) / 350);
    const flashAlpha = flashFrac * 0.55;
    const flashRadius = flashFrac * 5;

    const finalAlpha = Math.min(1, baseAlpha + flashAlpha);
    const finalRadius = radius + flashRadius;
    const lineWidth = 2 + flashFrac * 2;

    this.targetGraphic.lineStyle(lineWidth, 0xff2222, finalAlpha);
    this.targetGraphic.strokeCircle(sx, sy + 8, finalRadius);
    this.targetGraphic.fillStyle(0xff0000, finalAlpha * 0.18);
    this.targetGraphic.fillCircle(sx, sy + 8, finalRadius);
  }

  public toggleAutoAttack(): void {
    this.autoAttackEnabled = !this.autoAttackEnabled;
    this.combatLog.unshift(this.autoAttackEnabled ? '🤖 Auto-ataque ATIVO' : '🖐️ Auto-ataque DESATIVO');
    this.emitState();
  }

  private handleJotaroSkill(skillId: string): void {
    const now = Date.now();
    const skill = this.jotaroSkills.getSkill(skillId);
    if (!skill) return;

    if (!this.jotaroSkills.canUseSkill(skillId, this.player, now)) {
      const remaining = Math.ceil(this.jotaroSkills.getCooldownRemaining(skillId, now) / 1000);
      if (remaining > 0) {
        this.combatLog.unshift(`⏳ ${skill.name}: ${remaining}s`);
      } else if (this.player.stats.energy < skill.energyCost) {
        this.combatLog.unshift('⚡ Energia insuficiente!');
      } else {
        this.combatLog.unshift('⏳ Aguarde animação terminar');
      }
      this.emitState();
      return;
    }

    // Pass both enemies and training dummy as targets
    const allTargets = [...this.enemies, this.trainingDummy];
    const success = this.jotaroSkills.useSkill(skillId, this.player, allTargets, this, now);
    if (success) {
      this.combatLog.unshift(`🌟 ${skill.name}!`);
    }
    this.emitState();
  }

  private checkKillRewards(enemy: Enemy): void {
    if (!enemy.alive) {
      const xpGain = 25;
      this.playerXp += xpGain;
      this.gold += 10;
      this.combatLog.unshift(`✨ +${xpGain} XP | +10 Gold`);

      while (this.playerXp >= this.playerMaxXp) {
        this.playerXp -= this.playerMaxXp;
        this.playerLevel++;
        this.playerMaxXp = Math.floor(this.playerMaxXp * 1.5);
        this.player.applyLevelUp();
        this.combatLog.unshift(`🎉 LEVEL UP! Nível ${this.playerLevel}! HP/Energia restaurados!`);
      }

      if (Math.random() < 0.3) {
        const lootTable = [
          { id: 'potion_hp', name: 'Poção de Vida', icon: '❤️', rarity: 'common' as const },
          { id: 'gem_blue', name: 'Gema Azul', icon: '💎', rarity: 'rare' as const },
          { id: 'fragment', name: 'Fragmento Stand', icon: '⭐', rarity: 'epic' as const },
        ];
        const loot = lootTable[Math.floor(Math.random() * lootTable.length)];
        const existing = this.inventory.find(i => i.id === loot.id);
        if (existing) existing.quantity++;
        else this.inventory.push({ ...loot, quantity: 1 });
        this.combatLog.unshift(`🎁 Loot: ${loot.icon} ${loot.name}`);
      }
    }
  }

  public performAttack(): void {
    const now = Date.now();
    if (now - this.lastAttackTime >= ATTACK_COOLDOWN) {
      this.handleAttack();
      this.lastAttackTime = now;
    }
  }

  public performSkill(skillId: string): void {
    this.handleJotaroSkill(skillId);
  }

  private emitState(): void {
    const now = Date.now();
    const skillStates: SkillState[] = this.jotaroSkills.skills.map(s => ({
      id: s.id,
      name: s.name,
      icon: s.icon,
      hotkey: s.hotkey,
      cooldownRemaining: this.jotaroSkills.getCooldownRemaining(s.id, now),
      cooldownTotal: s.cooldown,
      energyCost: s.energyCost,
    }));

    const attackCdRemaining = Math.max(0, ATTACK_COOLDOWN - (now - this.lastAttackTime));

    let currentTargetName: string | null = null;
    if (this.currentTarget instanceof TrainingDummy) {
      currentTargetName = 'ALVO (boneco)';
    } else if (this.currentTarget instanceof Enemy) {
      currentTargetName = 'Inimigo';
    }

    this.onStateChange({
      playerHp: this.player.stats.hp,
      playerMaxHp: this.player.stats.maxHp,
      playerEnergy: Math.floor(this.player.stats.energy),
      playerMaxEnergy: this.player.stats.maxEnergy,
      playerLevel: this.playerLevel,
      playerXp: this.playerXp,
      playerMaxXp: this.playerMaxXp,
      playerName: 'Jotaro',
      playerAttack: this.player.stats.attack,
      playerDefense: this.player.stats.defense,
      skills: skillStates,
      attackCooldownRemaining: attackCdRemaining,
      attackCooldownTotal: ATTACK_COOLDOWN,
      enemyHp: this.enemies.find(e => e.alive)?.stats.hp ?? 0,
      enemyMaxHp: this.enemies.find(e => e.alive)?.stats.maxHp ?? 60,
      enemyAlive: this.enemies.some(e => e.alive),
      combatLog: [...this.combatLog],
      inventory: [...this.inventory],
      equipment: { ...this.equipment },
      gold: this.gold,
      autoAttack: this.autoAttackEnabled,
      currentTargetName,
    });
  }
}
