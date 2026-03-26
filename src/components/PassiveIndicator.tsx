interface PassiveIndicatorProps {
  hitCounter: number;
  bonusActive: boolean;
}

export default function PassiveIndicator({ hitCounter, bonusActive }: PassiveIndicatorProps) {
  const progress = (hitCounter / 5) * 100;

  return (
    <div className="bg-card/90 border border-border rounded shadow-lg backdrop-blur-sm overflow-hidden">
      <div className="px-2 py-1 bg-muted/40 border-b border-border flex items-center gap-1.5">
        <img
          src="/icons/passive.png"
          alt="Passiva Joestar"
          className="w-5 h-5 object-cover rounded-sm"
          style={{ imageRendering: 'pixelated' }}
        />
        <span className="text-[7px] text-secondary tracking-wider flex-1">PASSIVA</span>
        <span className="text-[6px] text-muted-foreground">{hitCounter}/5</span>
      </div>
      <div className="p-2">
        <div className="h-2 w-full rounded-full bg-muted/40 overflow-hidden relative">
          <div
            className="h-full transition-all duration-300"
            style={{
              width: `${progress}%`,
              background: bonusActive
                ? 'linear-gradient(90deg, hsl(45 90% 55%), hsl(30 85% 50%))'
                : 'linear-gradient(90deg, hsl(280 70% 55%), hsl(260 65% 50%))',
            }}
          />
          {bonusActive && (
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-pulse" />
          )}
        </div>
        {bonusActive && (
          <div className="text-[7px] text-gold font-bold text-center mt-1 animate-pulse">
            +50% DANO PRONTO!
          </div>
        )}
      </div>
    </div>
  );
}
