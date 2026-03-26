import { GameState } from '@/game/types';
import JotaroSkillBar from './JotaroSkillBar';

interface GameHUDProps {
  state: GameState;
  onAttack: () => void;
  onSkill: (skillId: string) => void;
  onOpenGacha: () => void;
  onOpenCharMenu: () => void;
}

const RARITY_COLORS: Record<string, string> = {
  common: 'border-common',
  rare: 'border-rare',
  epic: 'border-epic',
  legendary: 'border-legendary',
};

const GameHUD = ({ state, onAttack, onSkill, onOpenGacha, onOpenCharMenu }: GameHUDProps) => {
  const hpPercent = (state.playerHp / state.playerMaxHp) * 100;
  const energyPercent = (state.playerEnergy / state.playerMaxEnergy) * 100;
  const xpPercent = (state.playerXp / state.playerMaxXp) * 100;
  const attackOnCooldown = state.attackCooldownRemaining > 0;

  return (
    <div className="absolute inset-0 pointer-events-none z-10 font-pixel">
      {/* ═══ TOP LEFT — Event Log ═══ */}
      <div className="absolute top-2 left-2 pointer-events-auto">
        <div className="w-64 bg-card/85 border border-border rounded backdrop-blur-sm shadow-lg">
          <div className="px-2 py-1 bg-muted/60 border-b border-border">
            <span className="text-[7px] text-secondary tracking-wider">📢 EVENTOS</span>
          </div>
          <div className="p-2 space-y-0.5 max-h-32 overflow-hidden">
            {state.combatLog.slice(0, 8).map((msg, i) => (
              <div
                key={`${i}-${msg.slice(0, 10)}`}
                className="text-[7px] font-mono text-foreground leading-tight"
                style={{ opacity: 1 - i * 0.1 }}
              >
                {msg}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ═══ TOP RIGHT — Player Status Panel ═══ */}
      <div className="absolute top-2 right-2 pointer-events-auto">
        <div className="w-56 bg-card/90 border border-border rounded shadow-lg backdrop-blur-sm overflow-hidden">
          {/* Portrait + Name */}
          <div className="flex items-center gap-2 p-2 bg-muted/40 border-b border-border">
            <div className="w-12 h-12 border-2 border-secondary rounded bg-accent/30 overflow-hidden shadow-inner">
              <img src="/images/jotaro_portrait.png" alt="Jotaro" className="w-full h-full object-cover" />
            </div>
            <div className="flex-1">
              <div className="text-[8px] text-secondary font-bold tracking-wide">{state.playerName}</div>
              <div className="text-[7px] text-muted-foreground">Lv. {state.playerLevel}</div>
              <div className="mt-1 h-1.5 w-full rounded-sm overflow-hidden" style={{ background: 'hsl(var(--muted))' }}>
                <div
                  className="h-full transition-all duration-500"
                  style={{ width: `${xpPercent}%`, background: 'hsl(var(--xp-bar))' }}
                />
              </div>
              <div className="text-[6px] text-muted-foreground mt-0.5">
                XP: {state.playerXp}/{state.playerMaxXp}
              </div>
            </div>
          </div>

          {/* Bars */}
          <div className="p-2 space-y-1.5">
            <div>
              <div className="flex justify-between text-[6px] text-muted-foreground mb-0.5">
                <span className="text-hp">❤ HP</span>
                <span>{state.playerHp}/{state.playerMaxHp}</span>
              </div>
              <div className="h-3 w-full rounded-sm overflow-hidden bg-hp-bg shadow-inner relative">
                <div
                  className="h-full transition-all duration-300"
                  style={{ width: `${hpPercent}%`, background: 'linear-gradient(180deg, hsl(0 80% 55%), hsl(0 72% 45%))' }}
                />
                <div className="absolute inset-0 bg-gradient-to-b from-foreground/10 to-transparent h-1/2" />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[6px] text-muted-foreground mb-0.5">
                <span className="text-energy">⚡ ENERGIA</span>
                <span>{state.playerEnergy}/{state.playerMaxEnergy}</span>
              </div>
              <div className="h-3 w-full rounded-sm overflow-hidden bg-energy-bg shadow-inner relative">
                <div
                  className="h-full transition-all duration-300"
                  style={{ width: `${energyPercent}%`, background: 'linear-gradient(180deg, hsl(210 85% 60%), hsl(210 80% 45%))' }}
                />
                <div className="absolute inset-0 bg-gradient-to-b from-foreground/10 to-transparent h-1/2" />
              </div>
            </div>
          </div>

          {/* Gold */}
          <div className="px-2 pb-2 flex items-center gap-1">
            <span className="text-[8px]">🪙</span>
            <span className="text-[7px] text-gold font-bold">{state.gold}</span>
          </div>
        </div>

        {/* Mini action buttons */}
        <div className="flex gap-1 mt-1 justify-end">
          {[
            { icon: '⚙️', label: 'Config', action: undefined },
            { icon: '📊', label: 'Personagem (C)', action: onOpenCharMenu },
            { icon: '🎰', label: 'Gacha', action: onOpenGacha },
            { icon: '🎒', label: 'Inventário', action: undefined },
            { icon: '☰', label: 'Menu', action: undefined },
          ].map(({ icon, label, action }, i) => (
            <button
              key={i}
              className="w-7 h-7 bg-card/80 border border-border rounded text-[10px] pointer-events-auto hover:bg-accent/40 transition-colors shadow-sm"
              title={label}
              onClick={action}
              data-testid={`hud-btn-${label.split(' ')[0].toLowerCase()}`}
            >
              {icon}
            </button>
          ))}
        </div>
      </div>

      {/* ═══ BOTTOM CENTER — Skill Bar ═══ */}
      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 pointer-events-auto">
        <div className="flex items-center gap-2">
          {/* Basic attack */}
          <button
            className={`relative w-12 h-12 bg-muted/60 border border-border rounded flex flex-col items-center justify-center transition-all ${
              attackOnCooldown
                ? 'opacity-60 cursor-not-allowed'
                : 'hover:bg-accent/40 hover:border-primary/50 hover:shadow-md hover:shadow-primary/20 active:scale-95'
            }`}
            onClick={onAttack}
            title="Ataque ORA (Tecla 1) — Gera +5 Energia"
            data-testid="btn-basic-attack"
          >
            <span className="text-sm leading-none">⚔️</span>
            <span className="text-[5px] text-muted-foreground mt-0.5">1</span>
            {attackOnCooldown && (
              <>
                <div className="absolute inset-0 bg-background/60 rounded flex items-center justify-center">
                  <span className="text-[9px] text-foreground font-bold">
                    {Math.ceil(state.attackCooldownRemaining / 1000)}
                  </span>
                </div>
                <div
                  className="absolute inset-0 rounded overflow-hidden pointer-events-none"
                  style={{
                    background: `conic-gradient(transparent ${100 - (state.attackCooldownRemaining / state.attackCooldownTotal) * 100}%, hsl(var(--background) / 0.5) ${100 - (state.attackCooldownRemaining / state.attackCooldownTotal) * 100}%)`,
                  }}
                />
              </>
            )}
          </button>

          {/* Jotaro Skills */}
          <JotaroSkillBar skills={state.skills} playerEnergy={state.playerEnergy} onSkill={onSkill} />
        </div>
      </div>

      {/* ═══ BOTTOM RIGHT — Inventory ═══ */}
      <div className="absolute bottom-2 right-2 pointer-events-auto">
        <div className="bg-card/90 border border-border rounded shadow-lg backdrop-blur-sm">
          <div className="px-2 py-1 bg-muted/40 border-b border-border">
            <span className="text-[7px] text-secondary tracking-wider">🎒 INVENTÁRIO</span>
          </div>
          <div className="p-1.5 grid grid-cols-4 gap-1 w-[140px]">
            {Array.from({ length: 12 }).map((_, i) => {
              const item = state.inventory[i];
              return (
                <div
                  key={i}
                  className={`w-8 h-8 bg-muted/50 border rounded-sm flex items-center justify-center relative hover:bg-accent/30 transition-colors cursor-pointer ${
                    item ? RARITY_COLORS[item.rarity] || 'border-border' : 'border-border/50'
                  }`}
                  title={item?.name}
                  data-testid={`inventory-slot-${i}`}
                >
                  {item && (
                    <>
                      <span className="text-[10px]">{item.icon}</span>
                      {item.quantity > 1 && (
                        <span className="absolute bottom-0 right-0.5 text-[6px] text-foreground font-bold font-mono">
                          {item.quantity}
                        </span>
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ═══ Controls hint (bottom-left) ═══ */}
      <div className="absolute bottom-2 left-2 pointer-events-auto">
        <div className="bg-card/70 border border-border rounded px-2 py-1.5 text-[6px] text-muted-foreground space-y-0.5">
          <div><span className="text-secondary">WASD</span> Mover (8 direções)</div>
          <div><span className="text-secondary">1</span> Ataque ORA</div>
          <div><span className="text-secondary">2-9</span> Habilidades Jotaro</div>
          <div><span className="text-secondary">C</span> Ficha do Personagem</div>
          <div className="pt-0.5 border-t border-border/50 mt-1">
            <div className="text-[5px] text-secondary">Passiva: +15% crítico</div>
            <div className="text-[5px] text-secondary">5 hits = +50% dano</div>
            <div className="text-[5px] text-green-400">⚔️ Ataque básico: +5 energia</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GameHUD;
