# Visualizador 3D de Reparo de Chapas — Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** App web local que mostra o carro de apagamento em 3D, abre cada seção como uma matriz de chapas e registra status/data da troca ou reparo de ~377 chapas, com progresso e animações.

**Architecture:** Núcleo de domínio puro em TypeScript (matrizes das seções → lista de chapas com ID; estado; progresso; persistência), testado com Vitest. Uma store Zustand liga o domínio à UI. A cena 3D (React Three Fiber) gera o carro a partir das matrizes; GSAP faz as transições de câmera e abertura de seção. A UI 2D (painel, cartão) é React comum sobre o canvas.

**Tech Stack:** Vite, React 18+, TypeScript, three, @react-three/fiber, @react-three/drei, gsap, @gsap/react, zustand, Vitest (+ jsdom).

**Spec:** `docs/superpowers/specs/2026-12-09-visualizador-reparo-chapas-design.md`

**Protótipo aprovado (referência visual e de fluxo, descartável):** `prototipo/index.html`

## Global Constraints

- Um usuário, desktop, navegador moderno. Sem backend, sem login.
- Persistência só em `localStorage`, chave `reparo-vagao:v1`; formato `EstadoSalvo` com `versao: 1` e `carro: "QC-01"`.
- Status: `pendente` (padrão, nunca armazenado explicitamente é ok) · `em-andamento` · `concluida`. Rótulo exibido: "Trocada" quando `acao === "troca"`, "Reparada" quando `acao === "reparo"`; "Pendente", "Em andamento".
- ID da chapa: `<SECAO>[-<SUB>]-L<linha>-C<coluna>`, linha/coluna começando em 1, origem no canto superior esquerdo como no desenho. Ex.: `GALERIA-02-SUP-L1-C03`, `PISO-L4-C12`.
- IDs das seções: `COMPORTA-01..03`, `GALERIA-01..03` (subs `SUP`, `INF`), `LADO-ESQ`, `LADO-DIR`, `PISO`.
- Modelos sempre com prefixo `P` (`P826`, `P831`), também os do piso que no desenho aparecem sem prefixo.
- Contagens por seção e modelo devem bater **exatamente** com `docs/referencias/lista-chapas.csv`; piso com as contagens do desenho (seção 3 do spec).
- Fora do acompanhamento (só estrutura 3D, sem clique): parede longa (806…), divisores e peças em volta (801, 845–848), 860/861, chassi/rodas.
- Datas guardadas como `YYYY-MM-DD` **no fuso local**; exibidas `dd/mm/aaaa`.
- Interface em português do Brasil.
- Marcar é instantâneo; animações nunca bloqueiam a mudança de estado. Respeitar `prefers-reduced-motion`.

## Review Focus

1. **`localStorage` corrompido ou de versão desconhecida** → app abre com estado vazio, mostra aviso, e guarda o texto bruto em `reparo-vagao:v1:corrompido` (não perde os dados). Teste na Task 4.
2. **Importar backup inválido** (JSON quebrado, `versao` ≠ 1, status desconhecido) → recusa sem alterar o estado atual; IDs que não existem mais são ignorados com aviso "N chapas desconhecidas ignoradas". Teste na Task 4.
3. **Data “hoje” à noite no Brasil** (UTC−3): marcar às 22h deve gravar a data local, não a de amanhã em UTC. Teste na Task 3.
4. **Desmarcar uma chapa concluída** → volta a `pendente`/`em-andamento` e a data é apagada; progresso cai. Teste na Task 3.
5. **Cliques/Esc durante uma transição de câmera** → a transição em curso é interrompida (`tl.kill()`) e a nova começa do ponto atual; nunca fica preso entre níveis. Teste na Task 6 (lógica de navegação pura).

---

## Estrutura de arquivos

```
package.json, vite.config.ts, tsconfig.json, index.html, .gitignore
scripts/rotulos-por-regiao.mjs   # apoio para montar as matrizes (não é produto)
src/
  main.tsx, App.tsx, estilos.css
  dominio/
    tipos.ts          # tipos compartilhados
    chapas.ts         # matrizes → lista de chapas com ID
    estado.ts         # operações puras sobre EstadoSalvo + hojeISO
    progresso.ts      # contagens/percentuais
    persistencia.ts   # localStorage, exportar/importar
    navegacao.ts      # máquina de níveis (geral/carro/secao)
  dados/
    secoes.ts         # as 9 seções: matriz + geometria
    estrutura.ts      # dimensões do carro e peças não acompanhadas
  app/store.ts        # Zustand: estado + navegação + seleção
  cena/
    Cena.tsx          # Canvas, luzes, ambiente, controles
    Carro.tsx         # estrutura + seções
    SecaoMalha.tsx    # chapas de uma seção (hover/clique)
    materiais.ts      # materiais por status
    useCamera.ts      # timelines GSAP de câmera/abertura
    Efeitos.tsx       # brasa, assentamento, fixações, % flutuante
  ui/
    PainelLateral.tsx, CartaoChapa.tsx, Backup.tsx, Avisos.tsx
tests/ (ao lado: src/**/*.test.ts)
```

---

### Task 1: Projeto base

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `.gitignore`, `src/main.tsx`, `src/App.tsx`, `src/estilos.css`, `src/dominio/smoke.test.ts`

**Interfaces:**
- Produces: scripts `npm run dev`, `npm test` (vitest run), `npm run build`.

- [ ] **Step 1:** `git init` na raiz; `.gitignore` com `node_modules`, `dist`, `.DS_Store`.
- [ ] **Step 2:** Criar app Vite React-TS na raiz (sem apagar `docs/`); instalar `three @react-three/fiber @react-three/drei gsap @gsap/react zustand` e dev `vitest jsdom @types/three`. Vitest com `environment: 'jsdom'` em `vite.config.ts`.
- [ ] **Step 3:** Teste `smoke.test.ts`: `expect(1 + 1).toBe(2)`. Run: `npm test` → PASS.
- [ ] **Step 4:** `App.tsx` mostra só "Reparo do Vagão" sobre fundo escuro. Run: `npm run build` → sem erros.
- [ ] **Step 5:** Commit `chore: projeto base vite + react + r3f + gsap`.

---

### Task 2: Domínio — tipos e lista de chapas

**Files:**
- Create: `src/dominio/tipos.ts`, `src/dominio/chapas.ts`, `src/dominio/chapas.test.ts`

**Interfaces:**
- Produces (`tipos.ts`):
  ```ts
  export type Status = 'pendente' | 'em-andamento' | 'concluida';
  export type Acao = 'troca' | 'reparo';
  export type Grupo = 'frente' | 'lados' | 'piso';
  export type Vec3 = [number, number, number];
  export interface SubSecao { id: string | null; nome: string; matriz: (string | null)[][]; offset?: Vec3 }
  export interface Secao {
    id: string; nome: string; grupo: Grupo; acao: Acao;
    celula: { larg: number; alt: number };       // metros
    transform: { pos: Vec3; rot: Vec3 };          // no sistema do carro
    sub: SubSecao[];
  }
  export interface Chapa { id: string; secaoId: string; subId: string | null; linha: number; coluna: number; modelo: string }
  export interface RegistroChapa { status: Status; data: string | null; obs: string }
  export interface EstadoSalvo { versao: 1; carro: string; chapas: Record<string, RegistroChapa>; ultimoBackup: string | null }
  ```
- Produces (`chapas.ts`): `idChapa(secaoId: string, subId: string | null, linha: number, coluna: number): string`; `listarChapas(secoes: Secao[]): Chapa[]` (ignora células `null`; ordem: seção, sub, linha, coluna).

- [ ] **Step 1: Testes** em `chapas.test.ts`:
  - `idChapa('GALERIA-02','SUP',1,3) === 'GALERIA-02-SUP-L1-C03'`; `idChapa('PISO',null,4,12) === 'PISO-L4-C12'` (coluna com 2 dígitos, linha sem preenchimento).
  - Seção fictícia com sub `null`, matriz `[['P1',null],['P2','P2']]` → 3 chapas, a segunda é `{id:'X-L2-C01', linha:2, coluna:1, modelo:'P2'}`.
  - IDs únicos: `new Set(ids).size === ids.length`.
- [ ] **Step 2:** `npm test` → FAIL (módulo não existe).
- [ ] **Step 3:** Implementar `tipos.ts` e `chapas.ts`.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `feat: tipos de domínio e lista de chapas`.

---

### Task 3: Domínio — estado e progresso

**Files:**
- Create: `src/dominio/estado.ts`, `src/dominio/progresso.ts`, `src/dominio/estado.test.ts`, `src/dominio/progresso.test.ts`

**Interfaces:**
- Consumes: tipos da Task 2.
- Produces:
  ```ts
  export function estadoVazio(carro?: string): EstadoSalvo             // carro default 'QC-01'
  export function hojeISO(agora?: Date): string                        // data LOCAL YYYY-MM-DD
  export function registro(e: EstadoSalvo, id: string): RegistroChapa  // default {status:'pendente',data:null,obs:''}
  export function definirStatus(e: EstadoSalvo, id: string, s: Status, hoje: string): EstadoSalvo
  export function definirData(e: EstadoSalvo, id: string, data: string | null): EstadoSalvo
  export function definirObs(e: EstadoSalvo, id: string, obs: string): EstadoSalvo
  export interface Progresso { concluidas: number; emAndamento: number; total: number; pct: number }
  export function progresso(chapas: Chapa[], e: EstadoSalvo): Progresso
  export function progressoPorSecao(chapas: Chapa[], e: EstadoSalvo): Record<string, Progresso>
  export function rotuloStatus(s: Status, acao: Acao): string
  ```
  Todas as funções de estado são imutáveis (retornam novo objeto).

- [ ] **Step 1: Testes**:
  - `definirStatus(vazio,'A','concluida','2026-12-03')` → registro `{status:'concluida', data:'2026-12-03'}`.
  - Já concluída com data `'2026-12-01'`, chamar de novo com `'concluida'` mantém `'2026-12-01'`.
  - Concluída → `definirStatus(...,'pendente',...)` → `data === null` (Review Focus 4). Idem para `'em-andamento'`.
  - `hojeISO(new Date(2026, 11, 9, 22, 30))` → `'2026-12-09'` (Review Focus 3; construtor local, não UTC).
  - `progresso` com 4 chapas, 1 concluída, 1 em andamento → `{concluidas:1, emAndamento:1, total:4, pct:25}`; total 0 → `pct:0`. `pct` = `Math.round(concluidas/total*100)`.
  - `rotuloStatus('concluida','reparo') === 'Reparada'`, `rotuloStatus('concluida','troca') === 'Trocada'`, `rotuloStatus('em-andamento','troca') === 'Em andamento'`.
  - Estado original não é mutado (`Object.freeze` no vazio e chamar as funções).
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `feat: estado e progresso das chapas`.

---

### Task 4: Domínio — persistência e backup

**Files:**
- Create: `src/dominio/persistencia.ts`, `src/dominio/persistencia.test.ts`

**Interfaces:**
- Consumes: `EstadoSalvo`, `estadoVazio`.
- Produces:
  ```ts
  export const CHAVE = 'reparo-vagao:v1';
  export function carregar(storage: Storage, ids: Set<string>): { estado: EstadoSalvo; aviso?: string }
  export function salvar(storage: Storage, e: EstadoSalvo): void
  export function exportar(e: EstadoSalvo, agoraISO: string): { texto: string; estado: EstadoSalvo } // estado com ultimoBackup = agoraISO
  export function importar(texto: string, ids: Set<string>): { ok: true; estado: EstadoSalvo; aviso?: string } | { ok: false; erro: string }
  export function diasDesdeBackup(e: EstadoSalvo, hoje: string): number | null
  ```
  Nome do arquivo exportado (usado na Task 8): `reparo-vagao-QC-01-<YYYY-MM-DD>.json`.

- [ ] **Step 1: Testes** (usar `localStorage` do jsdom, limpo em `beforeEach`):
  - Vazio → `carregar` devolve `estadoVazio()` sem aviso.
  - `salvar` + `carregar` → igual (round-trip).
  - Texto inválido em `CHAVE` → estado vazio, `aviso` definido, e `localStorage.getItem(CHAVE + ':corrompido')` igual ao texto bruto (Review Focus 1). `versao: 2` → mesmo comportamento.
  - `importar('{oops')` → `{ok:false}`; `importar` com status `'feito'` → `{ok:false}`; com `versao: 2` → `{ok:false}` (Review Focus 2).
  - `importar` com 2 IDs válidos e 1 desconhecido → `ok:true`, estado com 2 chapas, `aviso` contém `'1 chapa'`.
  - `diasDesdeBackup` com `ultimoBackup:'2026-12-01'`, hoje `'2026-12-09'` → `8`; sem backup → `null`.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implementar; validação manual de forma (sem biblioteca de schema).
- [ ] **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `feat: persistência local e backup`.

---

### Task 5: Dados — matrizes das 9 seções

**Files:**
- Create: `scripts/rotulos-por-regiao.mjs`, `src/dados/secoes.ts`, `src/dados/estrutura.ts`, `src/dados/secoes.test.ts`

**Interfaces:**
- Consumes: `Secao`, `listarChapas`.
- Produces: `export const SECOES: Secao[]` (ordem: COMPORTA-01..03, GALERIA-01..03, LADO-ESQ, LADO-DIR, PISO); `export const CARRO = { comprimento: 16, largura: 4.2, altura: 2.6 }` e `export const ESTRUTURA: { id: string; tipo: 'caixa'; tamanho: Vec3; pos: Vec3; rot: Vec3 }[]` (parede longa, divisores, vigas, chassi, rodas — formas simples).

- [ ] **Step 1: Teste de contagens** `secoes.test.ts`: lê `docs/referencias/lista-chapas.csv` com `fs` e, para cada (seção, posição, modelo), compara com a contagem de `listarChapas(SECOES)`. Mapeamento CSV → IDs: `Comporta 0N` → `COMPORTA-0N`; `Galeria 0N`+`Superior`/`Inferior` → `GALERIA-0N` sub `SUP`/`INF`; `Lado esquerdo`/`direito` → `LADO-ESQ`/`LADO-DIR`. Mais:
  - Nenhum modelo extra numa seção (conjuntos iguais, não só ⊇).
  - Totais: frente 107, lados 64, `PISO` = 206 com `{P826:120,P827:28,P808:16,P810:16,P809:4,P811:4,P814:16,P815:2}`; total 377.
  - `acao` de `PISO` é `'reparo'`; das demais, `'troca'`. Grupos: comportas/galerias `frente`, lados `lados`, piso `piso`.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Script de apoio `scripts/rotulos-por-regiao.mjs <rotulos.json>`: filtra rótulos `8\d\d`, separa por região (mesmos limites usados na análise: topo `y > 540`, esquerda `x < 300`, direita `x > 760`, inferior `y < 383 && x > 390`, piso o resto entre `280<x<830, 300<y<600`) e imprime, por região, os rótulos agrupados em fileiras (projeção perpendicular à direção das fileiras) e ordenados ao longo delas. Serve para ler a ordem dos modelos; não roda no app.
- [ ] **Step 4:** Escrever `secoes.ts` à mão a partir da saída do script e do PDF:
  - Frente: cada módulo = 1 fileira por sub (Galeria SUP, Galeria INF, Comporta), peças especiais (P852/P853/P854, P841, P832/P834/P835) na posição em que aparecem no desenho; se ambíguo, nas pontas. Na Galeria 02 INF os dois especiais são `P841` (a lista manda, mesmo o desenho mostrando 843).
  - Lados: matriz irregular com `null` onde não há chapa.
  - Piso: linha 1 = borda superior (814/815); demais linhas paralelas ao comprimento, com `null` sob os divisores.
  - Geometria inicial (sistema do carro: x = comprimento, y = cima, z = largura, frente em +z): módulos da frente lado a lado em x (≈5,3 m cada) na face z = +2,1, comporta embaixo (y 0–1,2) e galeria em cima (y 1,2–2,6); lados nas faces x = ±8; piso inclinado de z = −2,1 (y ≈ 1,6) até z = +2,1 (y ≈ 0,3). Tamanho de célula = dimensão da face ÷ colunas/linhas. Ajustes visuais livres.
- [ ] **Step 5:** `npm test` → PASS.
- [ ] **Step 6:** Commit `feat: matrizes das seções conferidas com a lista oficial`.

---

### Task 6: Store e navegação

**Files:**
- Create: `src/dominio/navegacao.ts`, `src/dominio/navegacao.test.ts`, `src/app/store.ts`

**Interfaces:**
- Consumes: Tasks 2–5.
- Produces:
  ```ts
  // navegacao.ts (puro)
  export type Nivel = 'geral' | 'carro' | 'secao';
  export interface Nav { nivel: Nivel; secaoId: string | null }
  export type EventoNav = { tipo: 'clicarCarro' } | { tipo: 'clicarSecao'; secaoId: string } | { tipo: 'voltar' } | { tipo: 'irPara'; secaoId: string };
  export function navegar(n: Nav, ev: EventoNav): Nav
  // store.ts (Zustand)
  useApp: {
    estado: EstadoSalvo; nav: Nav; selecionada: string | null; hover: string | null;
    filtro: Status | 'todas'; aviso: string | null;
    enviar(ev: EventoNav): void; selecionar(id: string | null): void; setHover(id: string | null): void;
    definirStatus(id: string, s: Status): void; definirData(id: string, d: string | null): void; definirObs(id: string, o: string): void;
    exportar(): { nome: string; texto: string }; importar(texto: string): boolean; setFiltro(f: Status | 'todas'): void;
  }
  export const CHAPAS: Chapa[]; export const IDS: Set<string>; export const SECAO_DE: Record<string, Secao> // por id de chapa
  ```
  A store carrega com `carregar(localStorage, IDS)` e chama `salvar` a cada mudança de `estado` (subscribe).

- [ ] **Step 1: Testes** `navegacao.test.ts`:
  - `geral` + `clicarCarro` → `carro`; `carro` + `clicarSecao('PISO')` → `{secao,'PISO'}`; `secao` + `voltar` → `carro`; `carro` + `voltar` → `geral`; `geral` + `voltar` → `geral`.
  - `geral` + `clicarSecao` → inalterado (só seção a partir do nível carro).
  - `irPara('GALERIA-02')` de qualquer nível → `{secao,'GALERIA-02'}` (usado pela lista do painel).
  - Sequência rápida `clicarCarro, clicarSecao, voltar, voltar` → `geral` (Review Focus 5, lado lógico).
- [ ] **Step 2:** `npm test` → FAIL. **Step 3:** Implementar `navegacao.ts` e `store.ts`. **Step 4:** `npm test` → PASS.
- [ ] **Step 5:** Commit `feat: store e navegação entre níveis`.

---

### Task 7: Cena 3D — carro, seções e chapas

**Files:**
- Create: `src/cena/Cena.tsx`, `src/cena/Carro.tsx`, `src/cena/SecaoMalha.tsx`, `src/cena/materiais.ts`
- Modify: `src/App.tsx`

**Interfaces:**
- Consumes: `SECOES`, `ESTRUTURA`, `CARRO`, `useApp`.
- Produces: `<Cena />`; `materialPara(status: Status): THREE.Material` (instâncias compartilhadas, 3 materiais); em cada mesh de chapa `userData.chapaId`; cada seção é um `<group name={secao.id}>` (usado pela Task 8 para animar).

- [ ] **Step 1:** `Cena.tsx`: `<Canvas shadows>` com `OrbitControls` (drei), luz ambiente fraca + direcional quente lateral, `Environment` neutro, chão escuro. Clique no fundo vazio não faz nada.
- [ ] **Step 2:** `Carro.tsx`: estrutura em aço escuro (`#2b2d30`, metalness 0.8, roughness 0.6) + cada seção posicionada por `transform`; cada chapa uma caixa fina (`celula` × 0,03 m) com junta de 1 cm entre células.
- [ ] **Step 3:** `materiais.ts`: pendente = `#2a2522` com emissive `#ff4a12` intensidade 0.2 (estático); em andamento = âmbar `#f5a623`; concluída = aço claro `#9aa3ab`, metalness 0.9, roughness 0.35.
- [ ] **Step 4:** Verificação visual: `npm run dev`, abrir no Chrome, capturar tela; o carro inteiro é reconhecível (comparar com `docs/referencias/foto-carro-2025-04-26.png`), seções nos lugares, nenhuma chapa sobreposta. Marcar 3 chapas via console da store e ver as cores mudarem.
- [ ] **Step 5:** `npm test` e `npm run build` → PASS. Commit `feat: cena 3D do carro gerada pelas matrizes`.

---

### Task 8: Navegação animada e interação com chapas

**Files:**
- Create: `src/cena/useCamera.ts`, `src/ui/CartaoChapa.tsx`
- Modify: `src/cena/Carro.tsx`, `src/cena/SecaoMalha.tsx`, `src/App.tsx`

**Interfaces:**
- Consumes: `useApp`, grupos nomeados da Task 7.
- Produces: `useCamera(nav: Nav)` — ao mudar `nav`, mata a timeline anterior (`tl.kill()`) e cria nova a partir do estado atual (Review Focus 5).

- [ ] **Step 1:** Comportamento por nível:
  - `geral`: câmera orbital distante; clique em qualquer parte do carro → `clicarCarro`.
  - `carro`: câmera aproxima (≈1,0 s, `power2.inOut`); hover numa seção realça borda/emissive da seção inteira e mostra nome + % (drei `Html`); clique → `clicarSecao`.
  - `secao`: a seção desloca-se ~1,5 m para fora do carro na direção da sua normal e gira de frente para a câmera; demais seções esmaecem (opacidade 0,15); chapas separam juntas com `stagger` 0,01 s; `OrbitControls` limitado. Hover numa chapa → `setHover`; clique → `selecionar`.
  - `Esc` → `voltar` (listener global).
- [ ] **Step 2:** `CartaoChapa.tsx`: segue o cursor no hover (ID, modelo, status, data `dd/mm/aaaa`, obs). Com chapa selecionada, o cartão fica fixo com 3 botões (Pendente / Em andamento / Trocada|Reparada), campo de data (`<input type=date>`) e observação. Teclas `1`/`2`/`3` definem status da selecionada; a mudança aparece no 3D no mesmo frame.
- [ ] **Step 3:** Verificação visual no Chrome: geral → carro → PISO → marcar 2 chapas → Esc → Esc; clicar rápido seção/Esc/seção sem travar; recarregar a página e as marcações continuam. Gravar GIF curto.
- [ ] **Step 4:** `npm test` e `npm run build` → PASS. Commit `feat: transições GSAP e marcação de chapas`.

---

### Task 9: Painel lateral, lista e backup

**Files:**
- Create: `src/ui/PainelLateral.tsx`, `src/ui/Backup.tsx`, `src/ui/Avisos.tsx`
- Modify: `src/App.tsx`

**Interfaces:**
- Consumes: `progresso`, `progressoPorSecao`, `diasDesdeBackup`, `useApp`.

- [ ] **Step 1:** Painel à direita: total `x/377` com barra; grupos Frente / Lados / Piso, cada seção com barra e `x/y`; clicar numa seção → `irPara`. Filtro por status; busca por ID ou modelo; clicar num item → `irPara(secao)` + `selecionar(id)`.
- [ ] **Step 2:** `Backup.tsx`: botão Exportar (baixa `reparo-vagao-QC-01-<data>.json`) e Importar (`<input type=file>`; erro aparece em `Avisos`, estado não muda). Selo "Último backup há N dias" (≥7 dias em âmbar; nunca → "Sem backup").
- [ ] **Step 3:** `Avisos.tsx`: faixa discreta para `useApp.aviso` (inclui o aviso de dados corrompidos), fechável.
- [ ] **Step 4:** Verificação no Chrome: exportar, limpar `localStorage`, importar → progresso volta igual. Importar arquivo quebrado → aviso, nada muda.
- [ ] **Step 5:** `npm test` e `npm run build` → PASS. Commit `feat: painel de progresso, busca e backup`.

---

### Task 10: Efeitos e acabamento

**Files:**
- Create: `src/cena/Efeitos.tsx`
- Modify: `src/cena/materiais.ts`, `src/cena/SecaoMalha.tsx`

- [ ] **Step 1:** Pendentes: **sem pulso** (decisão do usuário após o protótipo). Tom quente estático: color `#2a2522`, emissive `#ff4a12` intensidade fixa 0.2. Visual final do pendente será revisto com o usuário.
- [ ] **Step 2:** Ao concluir: chapa sobe 3 cm e assenta (`back.out`, 0,4 s) com breve flash; o estado já mudou antes da animação.
- [ ] **Step 3:** Piso concluído ("Reparada"): pontos de fixação (pequenos cilindros) sob a chapa acendem em verde-aço, para diferenciar de troca.
- [ ] **Step 4:** Nível `carro`: % flutuante por seção (drei `Html`), aparece em stagger.
- [ ] **Step 5:** `prefers-reduced-motion`: sem stagger, transições de câmera em 0,2 s (via `gsap.matchMedia`).
- [ ] **Step 6:** Verificação visual no Chrome (capturas nos 3 níveis); FPS estável com as ~377 chapas (Chrome Performance, sem quedas sustentadas abaixo de 50 fps).
- [ ] **Step 7:** `npm test` e `npm run build` → PASS. Commit `feat: efeitos de status e movimento reduzido`.
