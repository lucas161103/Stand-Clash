import { useState, useCallback, useEffect, useRef } from 'react';
import {
  GachaState,
  PullResult,
  createInitialGachaState,
  performPull,
  performMultiPull,
  canEvolve,
  evolveStar,
  getEffectiveStats,
  getSummonCost,
} from '@/game/gacha/GachaSystem';
import { CHARACTER_DATABASE, CharacterDef } from '@/game/gacha/CharacterDatabase';
import {
  Rarity,
  RARITY_DISPLAY,
  UNLOCK_THRESHOLD,
  MAX_STARS,
  STAR_EVOLUTION_COSTS,
} from '@/game/gacha/GachaConfig';

interface GachaPanelProps {
  gold: number;
  onSpendGold: (amount: number) => void;
  onClose: () => void;
}

const RARITY_BG: Record<Rarity, string> = {
  bronze: 'from-amber-900/40 to-amber-800/20',
  silver: 'from-slate-400/30 to-slate-500/20',
  gold: 'from-yellow-500/40 to-amber-400/20',
  diamond: 'from-cyan-300/40 to-blue-400/20',
};

const RARITY_BORDER: Record<Rarity, string> = {
  bronze: 'border-amber-700',
  silver: 'border-slate-400',
  gold: 'border-yellow-400',
  diamond: 'border-cyan-300',
};

const RARITY_GLOW: Record<Rarity, string> = {
  bronze: '',
  silver: 'shadow-slate-400/20',
  gold: 'shadow-yellow-400/40 shadow-lg',
  diamond: 'shadow-cyan-300/60 shadow-xl',
};

type Tab = 'summon' | 'collection' | 'result';

export default function GachaPanel({ gold, onSpendGold, onClose }: GachaPanelProps) {
  const [gachaState, setGachaState] = useState<GachaState>(() => {
    const saved = localStorage.getItem('gacha_state');
    return saved ? JSON.parse(saved) : createInitialGachaState();
  });
  const [tab, setTab] = useState<Tab>('summon');
  const [results, setResults] = useState<PullResult[]>([]);
  const [revealIndex, setRevealIndex] = useState(-1);
  const [isAnimating, setIsAnimating] = useState(false);
  const timerRef = useRef<number | null>(null);

  // Persist
  useEffect(() => {
    localStorage.setItem('gacha_state', JSON.stringify(gachaState));
  }, [gachaState]);

  // Cleanup timers
  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current); }, []);

  const doSummon = useCallback((count: 1 | 10) => {
    const cost = getSummonCost(count);
    if (gold < cost) return;
    onSpendGold(cost);

    let newState: GachaState;
    let pullResults: PullResult[];

    if (count === 1) {
      const { state, result } = performPull(gachaState);
      newState = state;
      pullResults = [result];
    } else {
      const { state, results: r } = performMultiPull(gachaState, 10);
      newState = state;
      pullResults = r;
    }

    setGachaState(newState);
    setResults(pullResults);
    setRevealIndex(-1);
    setTab('result');
    setIsAnimating(true);

    // Reveal animation
    let idx = 0;
    const reveal = () => {
      setRevealIndex(idx);
      idx++;
      if (idx < pullResults.length) {
        timerRef.current = window.setTimeout(reveal, 300);
      } else {
        timerRef.current = window.setTimeout(() => setIsAnimating(false), 500);
      }
    };
    timerRef.current = window.setTimeout(reveal, 600);
  }, [gachaState, gold, onSpendGold]);

  const handleEvolve = useCallback((charId: string) => {
    const newState = evolveStar(gachaState, charId);
    if (newState) setGachaState(newState);
  }, [gachaState]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm font-pixel">
      <div className="w-[700px] max-h-[85vh] bg-card border border-border rounded-lg shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-2 bg-muted/60 border-b border-border">
          <div className="flex gap-2">
            <TabBtn active={tab === 'summon'} onClick={() => setTab('summon')}>🎰 Invocar</TabBtn>
            <TabBtn active={tab === 'collection'} onClick={() => setTab('collection')}>📖 Coleção</TabBtn>
            {results.length > 0 && (
              <TabBtn active={tab === 'result'} onClick={() => setTab('result')}>✨ Resultado</TabBtn>
            )}
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[8px] text-gold">🪙 {gold}</span>
            <button onClick={onClose} className="text-[10px] text-muted-foreground hover:text-foreground transition-colors">✕</button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          {tab === 'summon' && <SummonTab gold={gold} gachaState={gachaState} onSummon={doSummon} />}
          {tab === 'collection' && <CollectionTab gachaState={gachaState} onEvolve={handleEvolve} />}
          {tab === 'result' && <ResultTab results={results} revealIndex={revealIndex} isAnimating={isAnimating} />}
        </div>
      </div>
    </div>
  );
}

/* ─── Tab Button ─── */
function TabBtn({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`text-[7px] px-2 py-1 rounded transition-colors ${
        active ? 'bg-primary/30 text-primary border border-primary/40' : 'text-muted-foreground hover:text-foreground'
      }`}
    >
      {children}
    </button>
  );
}

/* ─── Summon Tab ─── */
function SummonTab({ gold, gachaState, onSummon }: { gold: number; gachaState: GachaState; onSummon: (count: 1 | 10) => void }) {
  const cost1 = getSummonCost(1);
  const cost10 = getSummonCost(10);

  return (
    <div className="flex flex-col items-center gap-4">
      {/* Banner area */}
      <div className="w-full h-40 bg-gradient-to-br from-primary/20 via-accent/10 to-secondary/20 rounded-lg border border-border flex items-center justify-center relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-primary/10 via-transparent to-transparent animate-pulse" />
        <div className="text-center z-10">
          <div className="text-[14px] text-secondary font-bold mb-1">⭐ GACHA ⭐</div>
          <div className="text-[7px] text-muted-foreground">Invoque heróis e colete fragmentos!</div>
          <div className="text-[6px] text-muted-foreground mt-1">
            Pity: 🥇 {gachaState.pityCounterGold}/50 | 💎 {gachaState.pityCounterDiamond}/100
          </div>
        </div>
      </div>

      {/* Drop rates */}
      <div className="flex gap-2">
        {(['bronze', 'silver', 'gold', 'diamond'] as Rarity[]).map(r => (
          <div key={r} className={`text-[6px] px-2 py-1 rounded border ${RARITY_BORDER[r]} bg-gradient-to-b ${RARITY_BG[r]}`}>
            {RARITY_DISPLAY[r].emoji} {RARITY_DISPLAY[r].label}
          </div>
        ))}
      </div>

      {/* Summon buttons */}
      <div className="flex gap-3">
        <button
          onClick={() => onSummon(1)}
          disabled={gold < cost1}
          className={`px-6 py-3 rounded-lg border text-[8px] font-bold transition-all ${
            gold >= cost1
              ? 'bg-gradient-to-b from-secondary/80 to-secondary/60 border-secondary text-secondary-foreground hover:from-secondary hover:to-secondary/80 hover:shadow-lg hover:shadow-secondary/30 active:scale-95'
              : 'bg-muted/40 border-border text-muted-foreground cursor-not-allowed'
          }`}
        >
          Invocar 1x<br />
          <span className="text-[6px] font-normal">🪙 {cost1}</span>
        </button>
        <button
          onClick={() => onSummon(10)}
          disabled={gold < cost10}
          className={`px-6 py-3 rounded-lg border text-[8px] font-bold transition-all ${
            gold >= cost10
              ? 'bg-gradient-to-b from-primary/80 to-primary/60 border-primary text-primary-foreground hover:from-primary hover:to-primary/80 hover:shadow-lg hover:shadow-primary/30 active:scale-95'
              : 'bg-muted/40 border-border text-muted-foreground cursor-not-allowed'
          }`}
        >
          Invocar 10x<br />
          <span className="text-[6px] font-normal">🪙 {cost10} (10% OFF)</span>
        </button>
      </div>

      {/* Universal fragments */}
      <div className="w-full mt-2">
        <div className="text-[7px] text-muted-foreground mb-1">🧬 Fragmentos Universais</div>
        <div className="flex gap-2">
          {(['bronze', 'silver', 'gold', 'diamond'] as Rarity[]).map(r => (
            <div key={r} className={`text-[6px] px-2 py-1 rounded border ${RARITY_BORDER[r]}`}>
              {RARITY_DISPLAY[r].emoji} {gachaState.universalFragments[r]}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ─── Result Tab ─── */
function ResultTab({ results, revealIndex, isAnimating }: { results: PullResult[]; revealIndex: number; isAnimating: boolean }) {
  return (
    <div className="grid grid-cols-5 gap-2">
      {results.map((r, i) => {
        const revealed = i <= revealIndex;
        return (
          <div
            key={i}
            className={`relative rounded-lg border p-2 flex flex-col items-center gap-1 transition-all duration-500 ${
              revealed
                ? `${RARITY_BORDER[r.rarity]} bg-gradient-to-b ${RARITY_BG[r.rarity]} ${RARITY_GLOW[r.rarity]} scale-100 opacity-100`
                : 'border-border bg-muted/30 scale-90 opacity-40'
            }`}
          >
            {revealed ? (
              <>
                <span className="text-lg">{r.character.icon}</span>
                <span className="text-[6px] text-foreground text-center leading-tight">{r.character.name}</span>
                <span className="text-[7px] font-bold" style={{ color: RARITY_DISPLAY[r.rarity].color }}>
                  +{r.fragmentsGained} 🧩
                </span>
                {r.isPity && <span className="text-[5px] text-secondary">★ PITY</span>}
                {r.newlyUnlocked && (
                  <span className="text-[5px] text-green-400 animate-pulse">🔓 DESBLOQUEADO!</span>
                )}
                {r.convertedToUniversal > 0 && (
                  <span className="text-[5px] text-cyan-300">🧬 +{r.convertedToUniversal}</span>
                )}
              </>
            ) : (
              <span className="text-lg">❓</span>
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ─── Collection Tab ─── */
function CollectionTab({ gachaState, onEvolve }: { gachaState: GachaState; onEvolve: (id: string) => void }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const grouped = {
    diamond: CHARACTER_DATABASE.filter(c => c.rarity === 'diamond'),
    gold: CHARACTER_DATABASE.filter(c => c.rarity === 'gold'),
    silver: CHARACTER_DATABASE.filter(c => c.rarity === 'silver'),
    bronze: CHARACTER_DATABASE.filter(c => c.rarity === 'bronze'),
  };

  const selected = selectedId ? CHARACTER_DATABASE.find(c => c.id === selectedId) : null;
  const selectedState = selectedId ? gachaState.characters[selectedId] : null;

  return (
    <div className="flex gap-3 h-full">
      {/* Character grid */}
      <div className="flex-1 space-y-3 overflow-y-auto max-h-[55vh]">
        {(['diamond', 'gold', 'silver', 'bronze'] as Rarity[]).map(rarity => (
          <div key={rarity}>
            <div className="text-[7px] mb-1" style={{ color: RARITY_DISPLAY[rarity].color }}>
              {RARITY_DISPLAY[rarity].emoji} {RARITY_DISPLAY[rarity].label}
            </div>
            <div className="grid grid-cols-4 gap-1">
              {grouped[rarity].map(char => {
                const cs = gachaState.characters[char.id];
                const progress = Math.min(cs.fragments / UNLOCK_THRESHOLD * 100, 100);
                const isNearUnlock = !cs.unlocked && cs.fragments >= 80;

                return (
                  <button
                    key={char.id}
                    onClick={() => setSelectedId(char.id)}
                    className={`relative rounded border p-1.5 flex flex-col items-center gap-0.5 transition-all hover:scale-105 ${
                      selectedId === char.id ? 'ring-1 ring-primary' : ''
                    } ${
                      cs.unlocked
                        ? `${RARITY_BORDER[rarity]} bg-gradient-to-b ${RARITY_BG[rarity]}`
                        : 'border-border/50 bg-muted/20 opacity-60'
                    } ${isNearUnlock ? 'animate-pulse border-secondary' : ''}`}
                  >
                    <span className={`text-sm ${cs.unlocked ? '' : 'grayscale'}`}>{char.icon}</span>
                    <span className="text-[5px] text-foreground">{char.name.split(' ')[0]}</span>

                    {/* Fragment progress bar */}
                    {!cs.unlocked && (
                      <div className="w-full h-1 rounded-full bg-muted/40 overflow-hidden">
                        <div
                          className="h-full transition-all duration-300"
                          style={{
                            width: `${progress}%`,
                            backgroundColor: RARITY_DISPLAY[rarity].color,
                          }}
                        />
                      </div>
                    )}

                    {/* Stars */}
                    {cs.unlocked && (
                      <div className="text-[5px] text-secondary">
                        {'⭐'.repeat(cs.stars)}{'☆'.repeat(MAX_STARS - cs.stars)}
                      </div>
                    )}

                    <span className="text-[5px] text-muted-foreground">
                      🧩 {cs.fragments}{!cs.unlocked ? `/${UNLOCK_THRESHOLD}` : ''}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Detail panel */}
      {selected && selectedState && (
        <div className={`w-48 rounded-lg border p-3 ${RARITY_BORDER[selected.rarity]} bg-gradient-to-b ${RARITY_BG[selected.rarity]}`}>
          <div className="text-center mb-2">
            <span className="text-2xl">{selected.icon}</span>
            <div className="text-[8px] font-bold text-foreground mt-1">{selected.name}</div>
            <div className="text-[6px]" style={{ color: RARITY_DISPLAY[selected.rarity].color }}>
              {RARITY_DISPLAY[selected.rarity].label}
            </div>
            {selectedState.unlocked && (
              <div className="text-[7px] text-secondary mt-0.5">
                {'⭐'.repeat(selectedState.stars)}{'☆'.repeat(MAX_STARS - selectedState.stars)}
              </div>
            )}
          </div>

          <div className="text-[6px] text-muted-foreground mb-2 text-center">{selected.description}</div>

          {/* Stats */}
          {selectedState.unlocked && (
            <div className="space-y-1 mb-2">
              {(() => {
                const stats = getEffectiveStats(selected.id, selectedState.stars);
                if (!stats) return null;
                return (
                  <>
                    <StatBar label="HP" value={stats.hp} max={260} color="hsl(0 72% 50%)" />
                    <StatBar label="ATK" value={stats.attack} max={80} color="hsl(30 80% 55%)" />
                    <StatBar label="DEF" value={stats.defense} max={45} color="hsl(210 70% 55%)" />
                    <StatBar label="SPD" value={stats.speed} max={30} color="hsl(120 60% 45%)" />
                  </>
                );
              })()}
            </div>
          )}

          {/* Fragments */}
          <div className="text-[6px] text-center text-muted-foreground mb-1">
            🧩 Fragmentos: {selectedState.fragments}
          </div>

          {/* Evolve button */}
          {selectedState.unlocked && selectedState.stars < MAX_STARS && (
            <button
              onClick={() => onEvolve(selected.id)}
              disabled={!canEvolve(selectedState)}
              className={`w-full py-1.5 rounded text-[7px] font-bold transition-all ${
                canEvolve(selectedState)
                  ? 'bg-secondary/80 text-secondary-foreground hover:bg-secondary active:scale-95'
                  : 'bg-muted/40 text-muted-foreground cursor-not-allowed'
              }`}
            >
              ⬆ Evoluir ({STAR_EVOLUTION_COSTS[selectedState.stars]} 🧩)
            </button>
          )}

          {!selectedState.unlocked && (
            <div className="text-center">
              <div className="text-[6px] text-muted-foreground">
                Faltam <span className="text-secondary font-bold">{UNLOCK_THRESHOLD - selectedState.fragments}</span> fragmentos
              </div>
              <div className="w-full h-2 rounded-full bg-muted/40 overflow-hidden mt-1">
                <div
                  className="h-full transition-all duration-500"
                  style={{
                    width: `${(selectedState.fragments / UNLOCK_THRESHOLD) * 100}%`,
                    backgroundColor: RARITY_DISPLAY[selected.rarity].color,
                  }}
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ─── Stat Bar ─── */
function StatBar({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  return (
    <div className="flex items-center gap-1">
      <span className="text-[5px] text-muted-foreground w-6">{label}</span>
      <div className="flex-1 h-1.5 rounded-full bg-muted/40 overflow-hidden">
        <div className="h-full rounded-full transition-all" style={{ width: `${(value / max) * 100}%`, backgroundColor: color }} />
      </div>
      <span className="text-[5px] text-foreground w-5 text-right">{value}</span>
    </div>
  );
}
