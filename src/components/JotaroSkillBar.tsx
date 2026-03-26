import { useState } from 'react';
import { SkillState } from '@/game/types';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

interface JotaroSkillBarProps {
  skills: SkillState[];
  playerEnergy: number;
  onSkill: (skillId: string) => void;
}

const skillDescriptions: Record<string, { desc: string; damage?: string; effects?: string }> = {
  star_combo: {
    desc: 'Combo rápido de 2 socos',
    damage: '2x 70% dano',
    effects: 'Total: 140%',
  },
  ora_ora: {
    desc: '5 socos rápidos consecutivos',
    damage: '5x 50% dano',
    effects: 'Total: 250%',
  },
  dash: {
    desc: 'Avanço rápido com knockback',
    damage: '160% dano',
    effects: 'Empurra o inimigo',
  },
  yare_yare: {
    desc: 'Aumenta velocidade de ataque',
    effects: '+40% velocidade por 5s',
  },
  star_finger: {
    desc: 'Golpe preciso com penetração de armadura',
    damage: '200% dano',
    effects: 'Ignora 30% da defesa',
  },
  star_break: {
    desc: 'Golpe devastador com crítico garantido',
    damage: '280% dano',
    effects: 'Crítico garantido | Ignora 20% defesa',
  },
  perfect_reflect: {
    desc: 'Defesa perfeita contra ataques',
    effects: '-40% dano | 50% chance refletir 50%',
  },
  timestop_short: {
    desc: 'Para o tempo brevemente',
    effects: '1.5s parados | Máximo 3 ações',
  },
  the_world: {
    desc: 'ULTIMATE! Para o tempo completamente',
    damage: 'Dano acumulado ao final',
    effects: '4s parados | Máximo 8 ações',
  },
};

export default function JotaroSkillBar({ skills, playerEnergy, onSkill }: JotaroSkillBarProps) {
  const [hoveredSkill, setHoveredSkill] = useState<string | null>(null);
  const [pressedSkill, setPressedSkill] = useState<string | null>(null);

  const handleSkillClick = (skillId: string, energyCost: number) => {
    if (playerEnergy < energyCost) return;
    setPressedSkill(skillId);
    onSkill(skillId);
    setTimeout(() => setPressedSkill(null), 150);
  };

  return (
    <TooltipProvider delayDuration={200}>
      <div className="bg-card/90 border border-border rounded-lg shadow-xl backdrop-blur-sm p-1.5 flex items-center gap-1">
        {skills.map((skill) => {
          const cdPercent = skill.cooldownRemaining > 0 ? (skill.cooldownRemaining / skill.cooldownTotal) * 100 : 0;
          const onCooldown = cdPercent > 0;
          const notEnoughEnergy = playerEnergy < skill.energyCost;
          const disabled = onCooldown || notEnoughEnergy;
          const isHovered = hoveredSkill === skill.id;
          const isPressed = pressedSkill === skill.id;
          const skillInfo = skillDescriptions[skill.id];

          return (
            <Tooltip key={skill.id}>
              <TooltipTrigger asChild>
                <button
                  className={`relative w-12 h-12 bg-muted/60 border rounded flex flex-col items-center justify-center transition-all group ${
                    disabled
                      ? 'opacity-50 cursor-not-allowed border-border'
                      : 'hover:bg-accent/40 hover:border-primary/50 hover:shadow-md hover:shadow-primary/20 active:scale-95 border-border hover:scale-105'
                  } ${isHovered && !disabled ? 'border-primary/70 shadow-sm shadow-primary/30' : ''} ${
                    isPressed ? 'scale-90 bg-primary/20' : ''
                  }`}
                  onClick={() => handleSkillClick(skill.id, skill.energyCost)}
                  onMouseEnter={() => setHoveredSkill(skill.id)}
                  onMouseLeave={() => setHoveredSkill(null)}
                  disabled={disabled}
                  data-testid={`skill-btn-${skill.id}`}
                >
                  {skill.icon.startsWith('/') ? (
                    <img
                      src={skill.icon}
                      alt={skill.name}
                      className="w-8 h-8 object-cover rounded-sm"
                      style={{ imageRendering: 'pixelated' }}
                    />
                  ) : (
                    <span className="text-base leading-none mb-0.5">{skill.icon}</span>
                  )}
                  <span className="text-[5px] text-muted-foreground font-mono leading-none mt-0.5">{skill.hotkey}</span>

                  {onCooldown && (
                    <>
                      <div className="absolute inset-0 bg-background/70 rounded flex items-center justify-center">
                        <span className="text-[8px] text-foreground font-bold font-mono">
                          {Math.ceil(skill.cooldownRemaining / 1000)}
                        </span>
                      </div>
                      <div
                        className="absolute inset-0 rounded overflow-hidden pointer-events-none"
                        style={{
                          background: `conic-gradient(transparent ${100 - cdPercent}%, hsl(var(--background) / 0.6) ${100 - cdPercent}%)`,
                        }}
                      />
                    </>
                  )}

                  {notEnoughEnergy && !onCooldown && (
                    <div className="absolute inset-0 bg-destructive/20 rounded flex items-center justify-center">
                      <span className="text-[7px] text-destructive font-bold">!</span>
                    </div>
                  )}

                  {!disabled && isHovered && (
                    <div className="absolute -inset-0.5 border-2 border-primary/50 rounded animate-pulse pointer-events-none" />
                  )}
                </button>
              </TooltipTrigger>
              <TooltipContent side="top" className="max-w-xs">
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-primary text-sm">{skill.name}</span>
                    <span className="text-xs text-muted-foreground">{skill.hotkey}</span>
                  </div>
                  {skillInfo && (
                    <>
                      <p className="text-xs text-foreground">{skillInfo.desc}</p>
                      {skillInfo.damage && (
                        <div className="text-xs text-destructive font-semibold">{skillInfo.damage}</div>
                      )}
                      {skillInfo.effects && (
                        <div className="text-xs text-secondary">{skillInfo.effects}</div>
                      )}
                    </>
                  )}
                  <div className="flex items-center gap-2 pt-1 border-t border-border/50">
                    <span className="text-[10px] text-muted-foreground">Cooldown:</span>
                    <span className="text-[10px] text-foreground font-mono">{skill.cooldownTotal / 1000}s</span>
                    <span className="text-[10px] text-muted-foreground ml-auto">Custo:</span>
                    <span className="text-[10px] text-blue-400 font-mono">{skill.energyCost}⚡</span>
                  </div>
                </div>
              </TooltipContent>
            </Tooltip>
          );
        })}
      </div>
    </TooltipProvider>
  );
}
