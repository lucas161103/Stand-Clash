import { useState } from 'react';
import { GameState } from '@/game/types';

interface CharacterMenuProps {
  state: GameState;
  onClose: () => void;
}

const TABS = ['STATUS', 'EQUIPAMENTOS'] as const;
type Tab = typeof TABS[number];

const EQUIPMENT_SLOTS = [
  { key: 'weapon', label: 'ARMA', icon: '⚔️' },
  { key: 'armor', label: 'ARMADURA', icon: '🛡️' },
  { key: 'accessory', label: 'ACESSÓRIO', icon: '💍' },
] as const;

export default function CharacterMenu({ state, onClose }: CharacterMenuProps) {
  const [activeTab, setActiveTab] = useState<Tab>('STATUS');

  const hpPercent = (state.playerHp / state.playerMaxHp) * 100;
  const energyPercent = (state.playerEnergy / state.playerMaxEnergy) * 100;
  const xpPercent = (state.playerXp / state.playerMaxXp) * 100;

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center"
      style={{ background: 'rgba(0,0,0,0.75)' }}
      onClick={onClose}
      data-testid="char-menu-backdrop"
    >
      <div
        className="relative w-80 bg-card border-2 border-border rounded shadow-2xl overflow-hidden font-pixel"
        onClick={e => e.stopPropagation()}
        data-testid="char-menu-panel"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-3 py-2 bg-muted/60 border-b border-border">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 border border-secondary rounded overflow-hidden">
              <img src="/images/jotaro_portrait.png" alt="Jotaro" className="w-full h-full object-cover" />
            </div>
            <div>
              <div className="text-[8px] text-secondary font-bold">{state.playerName}</div>
              <div className="text-[6px] text-muted-foreground">Nível {state.playerLevel}</div>
            </div>
          </div>
          <button
            className="text-muted-foreground hover:text-foreground text-xs transition-colors"
            onClick={onClose}
            data-testid="char-menu-close"
          >
            ✕
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-border">
          {TABS.map(tab => (
            <button
              key={tab}
              className={`flex-1 py-1.5 text-[7px] tracking-wide transition-colors ${
                activeTab === tab
                  ? 'bg-primary/20 text-primary border-b-2 border-primary'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted/40'
              }`}
              onClick={() => setActiveTab(tab)}
              data-testid={`tab-${tab.toLowerCase()}`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="p-3">
          {activeTab === 'STATUS' && (
            <div className="space-y-3">
              {/* Bars */}
              <div className="space-y-2">
                {/* HP */}
                <div>
                  <div className="flex justify-between text-[6px] text-muted-foreground mb-0.5">
                    <span className="text-red-400">❤ HP</span>
                    <span data-testid="status-hp">{state.playerHp} / {state.playerMaxHp}</span>
                  </div>
                  <div className="h-2.5 w-full rounded-sm overflow-hidden" style={{ background: 'hsl(var(--hp-bar-bg))' }}>
                    <div
                      className="h-full transition-all duration-300"
                      style={{ width: `${hpPercent}%`, background: 'hsl(var(--hp-bar))' }}
                    />
                  </div>
                </div>

                {/* Energy */}
                <div>
                  <div className="flex justify-between text-[6px] text-muted-foreground mb-0.5">
                    <span className="text-blue-400">⚡ ENERGIA</span>
                    <span data-testid="status-energy">{state.playerEnergy} / {state.playerMaxEnergy}</span>
                  </div>
                  <div className="h-2.5 w-full rounded-sm overflow-hidden" style={{ background: 'hsl(var(--energy-bar-bg))' }}>
                    <div
                      className="h-full transition-all duration-300"
                      style={{ width: `${energyPercent}%`, background: 'hsl(var(--energy-bar))' }}
                    />
                  </div>
                </div>

                {/* XP */}
                <div>
                  <div className="flex justify-between text-[6px] text-muted-foreground mb-0.5">
                    <span className="text-green-400">✨ XP</span>
                    <span data-testid="status-xp">{state.playerXp} / {state.playerMaxXp}</span>
                  </div>
                  <div className="h-2 w-full rounded-sm overflow-hidden" style={{ background: 'hsl(var(--muted))' }}>
                    <div
                      className="h-full transition-all duration-300"
                      style={{ width: `${xpPercent}%`, background: 'hsl(var(--xp-bar))' }}
                    />
                  </div>
                </div>
              </div>

              {/* Divider */}
              <div className="border-t border-border/50" />

              {/* Stat grid */}
              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: 'NÍVEL', value: state.playerLevel, icon: '⭐', color: 'text-yellow-400' },
                  { label: 'GOLD', value: state.gold, icon: '🪙', color: 'text-yellow-500' },
                  { label: 'ATAQUE', value: state.playerAttack, icon: '⚔️', color: 'text-red-400' },
                  { label: 'DEFESA', value: state.playerDefense, icon: '🛡️', color: 'text-blue-400' },
                ].map(({ label, value, icon, color }) => (
                  <div
                    key={label}
                    className="bg-muted/40 border border-border/50 rounded px-2 py-1.5 flex items-center justify-between"
                    data-testid={`status-${label.toLowerCase()}`}
                  >
                    <span className={`text-[7px] ${color}`}>{icon} {label}</span>
                    <span className="text-[9px] font-bold text-foreground font-mono">{value}</span>
                  </div>
                ))}
              </div>

              {/* Per-level gain hint */}
              <div className="bg-muted/20 border border-border/30 rounded px-2 py-1.5">
                <div className="text-[5px] text-muted-foreground text-center tracking-wide">
                  GANHO POR NÍVEL: +20 HP • +10 Energia • +4 ATK • +2 DEF
                </div>
              </div>
            </div>
          )}

          {activeTab === 'EQUIPAMENTOS' && (
            <div className="space-y-2">
              <div className="text-[6px] text-muted-foreground text-center mb-3 tracking-wide">
                SLOTS DE EQUIPAMENTO
              </div>
              {EQUIPMENT_SLOTS.map(({ key, label, icon }) => {
                const item = state.equipment[key as keyof typeof state.equipment];
                return (
                  <div
                    key={key}
                    className="flex items-center gap-3 bg-muted/30 border border-border/50 rounded px-3 py-2"
                    data-testid={`equip-slot-${key}`}
                  >
                    <div className="w-10 h-10 bg-muted/60 border border-border rounded flex items-center justify-center text-base">
                      {item ? item.icon : icon}
                    </div>
                    <div className="flex-1">
                      <div className="text-[7px] text-muted-foreground">{label}</div>
                      {item ? (
                        <div className="text-[8px] text-foreground font-bold">{item.name}</div>
                      ) : (
                        <div className="text-[7px] text-muted-foreground/50 italic">— vazio —</div>
                      )}
                    </div>
                  </div>
                );
              })}
              <div className="text-[5px] text-muted-foreground/50 text-center pt-1">
                Itens de equipamento em breve...
              </div>
            </div>
          )}
        </div>

        {/* Footer hint */}
        <div className="px-3 pb-2 text-center">
          <span className="text-[5px] text-muted-foreground/60 tracking-wider">
            Pressione <span className="text-secondary">C</span> ou clique fora para fechar
          </span>
        </div>
      </div>
    </div>
  );
}
