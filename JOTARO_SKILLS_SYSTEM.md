# Sistema de Habilidades do Jotaro Kujo

Sistema completo de combate inspirado em Jotaro Kujo com 9 habilidades, passiva, critico, esquiva e time stop.

## Arquitetura

### Sistemas Base

#### 1. CriticalSystem (`src/game/systems/CriticalSystem.ts`)
- Calcula dano critico com chance e multiplicador configuravel
- Chance base: 15% (passiva do Jotaro)
- Multiplicador: 150% do dano base
- Efeitos visuais: texto amarelo com "CRITICAL!"

#### 2. EvasionSystem (`src/game/systems/EvasionSystem.ts`)
- Gerencia esquiva de ataques
- Jotaro tem passiva que ignora esquiva (nunca erra)
- Inimigos tem 10% de chance de esquiva base
- Efeito visual: "EVADIU!" em cyan

#### 3. TimeStopSystem (`src/game/systems/TimeStopSystem.ts`)
- Para o tempo completamente
- Aplica filtro grayscale na tela
- Congela inimigos e animacoes
- Conta acoes usadas (maximo configuravel)
- Dano aplicado ao final quando tempo retoma
- Efeitos: shake camera, flash branco, particulas congeladas

#### 4. JotaroSkillSystem (`src/game/systems/JotaroSkillSystem.ts`)
- Sistema principal que gerencia todas as 9 skills
- Controla cooldowns individuais
- Gerencia buffs ativos
- Bloqueia uso de multiplas skills simultaneamente
- Integra com passiva

---

## Passiva: PRECISAO ABSOLUTA

```typescript
+15% chance critica
Ataques nao erram (ignora esquiva)
A cada 5 hits:
  → Proximo ataque causa +50% dano
```

**Implementacao:**
- Contador interno incrementa a cada hit
- Ao atingir 5 hits, flag `bonusDamageReady` ativa
- Proximo ataque consome o bonus e reseta contador
- Visual: barra de progresso no HUD

---

## Skills

### SKILL 1: ORA!
```
Tipo: Instant
Dano: 100%
Cooldown: 1s
Custo: 0 energia
```
Soco rapido basico, sem custo.

### SKILL 2: ORA ORA
```
Tipo: Channeled
Hits: 3x 60% dano
Cooldown: 3s
Custo: 10 energia
Duracao: 0.8s
```
Tres socos rapidos em sequencia. Total: 180% dano.

### SKILL 3: IMPACTO
```
Tipo: Instant
Dano: 180%
Cooldown: 5s
Custo: 15 energia
Efeitos: Knockback
```
Soco poderoso que empurra o inimigo para tras.

### SKILL 4: VELOCIDADE SUPERSONICA
```
Tipo: Buff
Duracao: 4s
Cooldown: 10s
Custo: 20 energia
Efeitos: +40% velocidade de ataque
```
Buff de velocidade que reduz cooldowns durante duracao.

### SKILL 5: BARRAGEM ORA ORA ORA
```
Tipo: Channeled
Hits: 10x 35% dano
Cooldown: 12s
Custo: 30 energia
Duracao: 3s
Restricoes: Nao pode se mover
```
Barragem devastadora. Total: 350% dano. Player fica parado durante execucao.

### SKILL 6: REFLEXO PERFEITO
```
Tipo: Buff
Duracao: 3s
Cooldown: 14s
Custo: 20 energia
Efeitos:
  - 40% reducao de dano recebido
  - 50% chance de refletir 50% do dano
```
Defesa perfeita que reduz e pode refletir dano.

### SKILL 7: GOLPE PRECISO
```
Tipo: Instant
Dano: 220%
Cooldown: 8s
Custo: 25 energia
Efeitos:
  - Critico garantido (sem RNG)
  - Ignora 30% da defesa do inimigo
```
Golpe preciso e mortal com critico garantido.

### SKILL 8: PARAR O TEMPO (CURTO)
```
Tipo: TimeStop
Duracao: 1.5s
Cooldown: 20s
Custo: 40 energia
Restricoes:
  - Maximo 3 acoes durante time stop
  - Ignora bloqueio de animacao
```
Para o tempo brevemente. Permite 3 ataques antes de retomar.

### SKILL 9: THE WORLD (ULTIMATE)
```
Tipo: TimeStop
Duracao: 4s
Cooldown: 45s
Custo: 60 energia
Restricoes:
  - Maximo 8 acoes durante time stop
  - Dano acumulado aplicado ao final
  - Ignora bloqueio de animacao
```
Ultimate! Para o tempo completamente. 8 acoes livres com todo dano aplicado simultaneamente ao final.

---

## Mecanicas Avancadas

### Bloqueio de Animacao
- Apenas 1 skill pode ser executada por vez
- Proxima skill so pode ser usada apos termino da anterior
- Excecao: time stop ignora essa regra

### Sistema de Critico
- Chance base: 15% (passiva)
- Multiplicador: 150%
- Skills podem ter critico garantido
- Visual diferenciado para hits criticos

### Sistema de Esquiva
- Inimigos: 10% esquiva base
- Jotaro: ignora esquiva (passiva)
- Visual: texto "EVADIU!" quando ocorre

### Time Stop
Quando ativado:
1. Tela fica grayscale
2. Particulas param no ar
3. Inimigos congelam
4. Player pode se mover livremente
5. Dano acumulado em fila
6. Ao terminar: flash + shake + dano simultaneo

### Buffs
Buffs ativos sao armazenados com tempo de expiracao:
```typescript
Map<skillId, { endTime: number, effect: any }>
```
Sistema atualiza e remove buffs expirados automaticamente.

---

## Interface

### JotaroSkillBar Component
- Tooltips com descricao completa
- Feedback visual ao hover
- Animacao de clique
- Cooldown circular (conic-gradient)
- Indicador de energia insuficiente
- Bloqueio visual quando nao pode usar

### Tooltip Info
Cada skill mostra:
- Nome e hotkey
- Descricao
- Dano (se aplicavel)
- Efeitos especiais
- Cooldown em segundos
- Custo de energia

### Estados Visuais
- **Normal**: hover com borda primary
- **Cooldown**: grayscale + contador + sweep
- **Sem energia**: overlay vermelho com "!"
- **Pressionado**: scale 90% + bg primary
- **Bloqueado**: opacity 50%

---

## Integracao com GameScene

### Update Loop
```typescript
1. Atualizar buffs ativos
2. Atualizar animacoes em progresso
3. Verificar time stop
4. Processar input de skills
5. Aplicar dano acumulado ao fim do time stop
```

### Skill Execution Flow
```
User Press → canUseSkill() → Check:
  ├─ Cooldown ready?
  ├─ Energia suficiente?
  ├─ Animacao terminada? (exceto time stop)
  └─ Se OK → useSkill()
       ├─ Gastar energia
       ├─ Marcar cooldown
       ├─ Executar tipo:
       │   ├─ Instant: dano imediato
       │   ├─ Channeled: hits em intervalo
       │   ├─ Buff: adicionar ao mapa
       │   └─ TimeStop: ativar sistema
       └─ Incrementar contador passiva
```

---

## Balanceamento

### Curva de Poder
- Early: Skill 1-3 (baixo custo, CD curto)
- Mid: Skill 4-7 (buffs e dano alto)
- Late: Skill 8-9 (ultimates, CD longo)

### Economia de Energia
- Regeneracao: 5 energia a cada 2s
- Maxima: 50
- Gestao importante: ultimate custa 60% do pool

### Cooldowns
Escalonados para evitar spam:
- Basico: 1s
- Rapidas: 3-5s
- Medias: 8-14s
- Ultimates: 20-45s

---

## Expansao Futura

### Facil de Adicionar
1. Nova skill: adicionar em `initializeSkills()`
2. Nova mecanica: criar sistema em `src/game/systems/`
3. Novo efeito visual: adicionar em `JotaroSkillBar`

### Sugestoes
- Combo system (skill chains)
- Charge system (hold para carregar)
- Transformation (evolucao de skills)
- Co-op (multiplayer com outros JoJos)

---

## Debug e Testes

### Testar Skills
```typescript
// No console do navegador
game.scene.scenes[0].performSkill('the_world')
```

### Verificar Estado
```typescript
const scene = game.scene.scenes[0];
console.log(scene.jotaroSkills.passiveState);
console.log(scene.jotaroSkills.activeBuffs);
```

### Ajustar Valores
Todos os valores sao configurados diretamente nas skills:
```typescript
// Em JotaroSkillSystem.ts
damage: 100,      // Ajustar dano
cooldown: 1000,   // Ajustar CD (ms)
energyCost: 0,    // Ajustar custo
```

---

## Performance

### Otimizacoes
- Cooldowns calculados sob demanda (nao tick constante)
- Buffs armazenados em Map (O(1) lookup)
- Time stop usa postFX nativo do Phaser
- Tooltips com delay para evitar spam

### Memory Management
- Particulas destruidas ao fim do time stop
- Textos de dano destruidos apos animacao
- Event listeners limpos no cleanup

---

## Conclusao

Sistema completo, modular e expansivel para habilidades de combate estilo JoJo. Todas as mecanicas solicitadas foram implementadas:

- Sistema de critico
- Sistema de esquiva (com bypass)
- Bloqueio de animacao
- Passiva com contador
- 9 skills completas
- Time stop funcional
- Interface rica com tooltips
- Feedback visual em todas as acoes

Pronto para jogo e facil de expandir com novas mecanicas!
