# Visualizador 3D — Reparo das chapas de desgaste do Carro de Apagamento

Data: 2026-12-09 · Status: aprovado

## 1. Intenção

O usuário (responsável pelo reparo) vai trocar ou reparar **todas** as chapas de
desgaste (wear panels) do desenho do carro de apagamento de coque (Quenching Car) da
CSP — Companhia Siderúrgica do Pecém. Ele quer um app 3D para **acompanhar o
progresso**: ver o carro inteiro, entrar numa seção, ver cada chapa e marcar as que
já foram feitas, com visual e animações que deixem o andamento evidente de relance.

Uso: **só ele**, no próprio computador (desktop, mouse). Não é ferramenta de equipe
nem de campo.

## 2. Referências (em `docs/referencias/`)

- `CSP-1-AC-351-EM132-04932-wear-panel-GA.pdf` — desenho geral, vista explodida
  (POSCO E&C / CSP, "Quenching Car – Wear Panel – General Drawing").
- `lista-chapas.csv` — **lista oficial** do usuário: seção, posição, modelo, quantidade
  (Comportas, Galerias, Lados). **Fonte da verdade** para quantidades; onde diverge
  do desenho, vale a lista.
- `rotulos-desenho.json` — todos os rótulos do PDF com posição (pt, origem inferior
  esquerda, página 1191×842), gerado por `extrair_rotulos.py`. Usado para derivar o
  arranjo (linhas/colunas) de cada seção.
- `foto-carro-2025-04-26.png` — foto real do carro carregado (aparência).

## 3. Escopo — o que é acompanhado

O número no desenho (ex.: 826, P831) é o **modelo** da chapa e se repete; cada chapa
física recebe um ID próprio pela sua posição numa matriz.

| Seção (no app) | Composição | Qtd. | Ação |
|---|---|---|---|
| Comporta 01 | P832 ×1, P831 ×11 | 12 | troca |
| Comporta 02 | P834 ×1, P835 ×1, P831 ×10 | 12 | troca |
| Comporta 03 | P832 ×1, P831 ×11 | 12 | troca |
| Galeria 01 | Superior: P852 ×1, P851 ×11 · Inferior: P841 ×1, P840 ×11 | 24 | troca |
| Galeria 02 | Superior: P854 ×1, P851 ×10 · Inferior: P840 ×10, P841 ×2 | 23 | troca |
| Galeria 03 | Superior: P853 ×1, P851 ×11 · Inferior: P841 ×1, P840 ×11 | 24 | troca |
| Lado esquerdo | P857 ×2, P816 ×12, P817 ×5, P818 ×1, P821 ×5, P823 ×6, P828 ×1 | 32 | troca |
| Lado direito | P857 ×2, P816 ×12, P819 ×5, P820 ×1, P822 ×5, P823 ×6, P829 ×1 | 32 | troca |
| Piso inclinado | 826 ×128, 827 ×28, 808 ×16, 810 ×16, 809 ×4, 811 ×4 + borda superior 814 ×16, 815 ×2 | 214 | **reparo** |
| **Total** | | **385** | |

- **Frente do carro** = 3 módulos; cada módulo tem a **Galeria** em cima (fileiras
  Superior e Inferior) e a **Comporta** embaixo.
- **Lados** = as duas pontas do carro (no desenho, as peças à esquerda e à direita).
- **Piso inclinado**: todas as chapas recebem reparo — troca das fixações que ficam
  abaixo dele, nas vigas. No app, cada chapa do piso é marcada inteira como
  "reparada". A fileira da borda superior do piso (814/815, encostada na parede
  longa) entra no reparo do piso (confirmado pelo usuário). A quantidade (214, revisão 2) vem da contagem de rótulos do desenho; não há
  lista oficial do piso — **conferir** quando a tabela do piso for montada.
- **Fora do acompanhamento** (aparecem no 3D como estrutura, sem clique, sem contar
  no progresso): parede longa (806, 804, 805, 807, 802), divisores do piso e peças
  em volta (801, 845–848), peças 860/861, chassi/rodas. Confirmado pelo usuário.

## 4. Objetivos

1. Ver o carro inteiro em 3D (girar, zoom) desde a primeira versão.
2. Clicar no carro → câmera se aproxima; seções realçam ao passar o mouse.
3. Clicar em **qualquer seção** (piso, cada galeria, cada comporta, cada lado) →
   abre uma vista só das chapas dela.
4. Cada chapa mostra o status por cor/efeito; ao passar o mouse, um cartão mostra
   ID, modelo, status e **data** da troca/reparo.
5. Marcar/desmarcar uma chapa; a data é registrada (editável).
6. Progresso: total (x/377) e por seção.
7. Dados persistem entre sessões e podem ir para um arquivo de backup.

## 5. Não-objetivos

- Multiusuário, login, servidor, sincronização, uso em celular.
- Precisão dimensional de engenharia (o modelo é representativo, não para fabricação).
- Gestão de material, custos, horas, fotos por chapa (pode vir depois).
- Chassi, rodas e trilhos com fidelidade — só o suficiente para reconhecer o carro.

## 6. Anti-objetivos (falharia mesmo "funcionando")

- Marcar uma chapa e ela **sumir** porque o navegador limpou os dados → exportar/
  importar backup e aviso claro.
- Uma chapa no app não corresponder a uma posição identificável no carro.
- Quantidade por seção no app diferente da lista oficial.
- Animações que atrasam a marcação: marcar é instantâneo; animação é confirmação.

## 7. Restrições

- Desktop, navegador moderno, um usuário.
- Sem arquivo 3D do CAD: modelo **gerado por código** a partir das matrizes.
- Pasta do projeto: `/Users/richardvieira/Developer/Reparo do Vagão`.

## 8. Abordagens consideradas

| | Abordagem | Trade-off |
|---|---|---|
| **A (escolhida)** | React + React Three Fiber (+ drei) + GSAP | Mais dependências; ligação natural entre UI (cartões, progresso, lista) e cenas 3D; skill `gsap-react` disponível. |
| B | Three.js puro + GSAP | Mais enxuto; UI ligada ao 3D à mão, cresce mal com 9+ seções. |
| C | Modelo GLB vindo do CAD | Fiel ao real, mas **não existe arquivo 3D**. Fica como troca futura: o carro gerado pode ser substituído por um GLB sem mudar UI nem dados. |

Escolha do usuário: **A**.

## 9. Design

### 9.1 Dados — matrizes por seção

Pedido do usuário: estrutura de matriz. `src/data/carro.ts` (ou JSON) descreve cada
seção como uma matriz de células; cada célula é uma chapa e guarda seu modelo.

```ts
{
  id: "GALERIA-02", nome: "Galeria 02", grupo: "frente", acao: "troca",
  sub: [
    { id: "SUP", nome: "Superior",
      matriz: [["P854","P851","P851", /* … */ ]] },
    { id: "INF", nome: "Inferior",
      matriz: [["P841","P840", /* … */ ,"P841"]] }
  ]
}
```

- **ID da chapa** = `<SECAO>[-<SUB>]-L<linha>-C<coluna>`, ex.: `GALERIA-02-SUP-L1-C03`,
  `PISO-L4-C12`, `LADO-ESQ-L2-C05`.
- **Origem** de cada matriz: canto superior esquerdo como aparece no desenho
  (*decisão minha*, o usuário não tem numeração de campo; ele pode corrigir).
- Arranjo (linhas × colunas e posição de cada modelo) derivado dos rótulos do
  desenho; **contagens por modelo e seção têm de bater com `lista-chapas.csv`**
  (teste automático).
- Células vazias (`null`) permitidas para matrizes irregulares (pontas, divisores).
- Cada matriz tem geometria simples: tamanho da célula e posição/rotação da seção
  no carro, em proporções aproximadas do desenho.

Estado salvo separado da estrutura (`localStorage`, chave versionada, com campo
`carro`, ex.: `"QC-01"`, para permitir outro carro no futuro — *decisão minha*):

```json
{ "versao": 1, "carro": "QC-01",
  "chapas": { "PISO-L4-C12": { "status": "concluida", "data": "2026-12-03", "obs": "" } } }
```

- Status: `pendente` (padrão) · `em-andamento` · `concluida`.
  O rótulo exibido segue a ação da seção: "Trocada" (troca) ou "Reparada" (piso).
- Ao concluir, grava a data de hoje (editável).
- Exportar/Importar JSON; aviso de "último backup há N dias".

### 9.2 Cenas e navegação

```
1. CENA GERAL            2. CARRO EM FOCO           3. SEÇÃO ABERTA
   carro 3D (orbitar) →     câmera aproxima (GSAP) →  a seção "sai" do carro e
   progresso geral          seções realçam no hover    gira de frente para a câmera;
                            clique numa seção          matriz de chapas; hover →
                                                       cartão; clique → muda status
   ← voltar (Esc) em qualquer nível
```

- Transições de câmera e abertura de seção com timelines GSAP (interrompíveis).
- Na cena 3, as chapas se separam levemente (stagger) para evidenciar as juntas.
- Na cena 2, cada seção pode mostrar um pequeno indicador de % flutuante.

### 9.3 Visual

- Aço escuro como na foto; cenário neutro (piso de usina, luz quente lateral).
- `pendente`: aço escuro com tom quente **estático** — sem pulsar (o usuário não gostou do
  fogo pulsante no protótipo; o visual final do pendente será ajustado depois).
- `em-andamento`: âmbar com faixa de destaque.
- `concluida`: aço novo limpo, animação curta de "assentamento" ao marcar.
  No piso (reparo), um detalhe visual diferente — ex.: parafusos/fixações acendendo
  sob a chapa — para distinguir reparo de troca.
- Respeitar `prefers-reduced-motion`.

### 9.4 Interface 2D

- Painel lateral: progresso total e por seção (agrupado: Frente / Lados / Piso),
  filtros por status, lista pesquisável (clicar na lista foca a chapa no 3D).
- Cartão de hover: ID, modelo, status, data, observação.

### 9.5 Stack

Vite + React + TypeScript, `three`, `@react-three/fiber`, `@react-three/drei`,
`gsap` + `@gsap/react`, Vitest para a lógica. Sem backend. `git init` no projeto.

## 10. Deixado para quem constrói

- Estrutura de pastas, componentes, nomes internos.
- Derivar as matrizes dos rótulos (agrupamento por linhas) e ajustar à mão,
  respeitando as contagens da lista.
- Materiais, iluminação, pós-processamento — dentro do clima de 9.3.
- Testes: estado, persistência, importação/exportação e contagens com testes
  unitários; 3D verificado visualmente (capturas de tela).

## 11. Em aberto

- Contagem do piso revisada para 214 (revisão 2, seção 12).

## 12. Revisão 2 (2026-12-09) — geometria corrigida pelas fotos e pelo desenho

Pedido do usuário, com fotos reais e recortes do desenho: "as chapas são só dessa
lateral inclinada, quero mostrar só elas, o resto seria estrutural"; o divisor deve
ser como o real; "faltou essas chapas" (buraco na última fileira do piso).

- **Lados**: cada ponta é a parede **acima da rampa**, cortada na diagonal. Lida do
  desenho: 12 colunas na largura do carro; no topo, a tampa P857 ×2 (6 colunas cada).
  Abaixo, em cada coluna, uma pilha de chapas retas (P816 = 1 faixa, P823 = ½ faixa)
  e, por último, a chapa de corte, que vai até a rampa. A pilha cresce ½ faixa a cada
  2 colunas, da traseira (alta) para a frente (baixa): [—], [823], [816], [816, 823],
  [816, 816], [816, 816, 823]. As chapas de corte alternam (817/821 à esq.,
  819/822 à dir.); nos cantos ficam 828/829 (traseira) e 818/820 (frente). Bate com a
  lista oficial (32 por lado). Abaixo da rampa: parede estrutural, sem marcação.
- **Rampa** mais íngreme, coerente com o corte das pontas: a rampa desce 3 faixas de
  um lado ao outro (alto ≈ 2,3 m atrás, baixo ≈ 0,35 m na frente).
- **Piso**: as 4 fileiras do meio são completas (40 chapas cada; os rótulos que
  faltavam no desenho estavam escondidos atrás dos divisores). A última fileira tem
  vão só sob a sapata de cada divisor (2 colunas, peça 856, estrutural):
  809 ×2, 827 ×10, —, —, 827 ×4, 811 ×4, 827 ×4, —, —, 827 ×10, 809 ×2. Piso = 214.
- **Divisores** (estrutura): no limite das colunas 13|14 e 27|28 do piso; corpo em
  cunha encostado na frente (face 801 + laterais triangulares subindo a rampa) e
  sapata 856 sobre a última fileira, como na foto.
- IDs dos Lados mudam (nova grade); dados salvos de IDs que deixaram de existir são
  descartados com cópia em `:antes-limpeza` (comportamento já existente).

## 13. Revisão 3 (2026-12-09) — chapas de fundo em 3 seções

Pedido do usuário: renomear "Piso inclinado" para **Chapas de fundo** e separá-las em
3 seções, como as comportas, para facilitar a análise.

- O fundo é cortado nos divisores (limite das colunas 13|14 e 27|28): **Fundo 01**
  (colunas 1–13, 70 chapas), **Fundo 02** (14–27, 74) e **Fundo 03** (28–40, 70). A
  borda superior (814/815, 18 chapas) fica 6 por seção; a 815 ×2 cai no Fundo 02. Cada
  seção mantém o vão sob a sapata do seu lado. Total continua 214; ação continua reparo.
- Cada divisor aparece (meio apagado) nas duas seções vizinhas.
- IDs `PISO-L{l}-C{c}` viram `FUNDO-0{n}-L{l}-C{c}`. Dados salvos e backups antigos são
  migrados ao carregar/importar (sem perda); o texto original fica em `:antes-migracao`.

## 14. Revisão 4 (2026-12-10) — fundo conferido, substituídas, gráficos e Vagão 02

Pedidos do usuário, com as decisões confirmadas na conversa:

- **Borda superior do fundo:** 20 chapas largas, como no desenho: `812, 814 ×8, 815 ×2,
  814 ×8, 812` (faltavam as duas 812 das pontas). Cada uma cobre 2 colunas. Fundo 01 =
  812 + 814 ×5; Fundo 02 = 8 (as 815 e as duas 814 na linha da capota 801 de cada
  divisor); Fundo 03 = 814 ×5 + 812.
- **Calotas:** 2 colunas sob cada divisor (colunas 13–14 e 27–28). Só as 3 fileiras de
  cima têm chapa (6 por calota, 826); a calota/sapata (856) cobre as 2 de baixo. O
  desenho mostra 120 chapas 826 visíveis; com as escondidas atrás dos divisores, 124.
- **Seções:** Fundo 01 = 12 colunas × 5 fileiras (66 com a borda); Fundo 02 = calota 01
  + 12 colunas + calota 02 (80); Fundo 03 = 12 × 5 (66). Fundo = 212; carro = 383.
- **Migração:** os dados passam a `versao: 2`. IDs do fundo da versão 1 (cortes 13|14|13,
  borda de 18) e os `PISO-…` antigos vão para a mesma chapa física. As 4 chapas da 5ª
  fileira sob as calotas deixaram de existir: são descartadas com aviso e cópia em
  `:antes-limpeza`, nunca caem em outra chapa.
- **Status Substituída** (só chapas de fundo, tecla `4`): conta como terminada. Cores:
  reparada em cinza metálico, substituída em aço escuro (no lugar do verde); pendente
  ficou mais alaranjada no 3D para não se confundir com o aço escuro.
- **Painel à direita** em qualquer largura acima de 600 px, com abas Modelo 3D / Gráficos
  e seletores (dropdown) de vagão e de seção.
- **Página de gráficos:** resumo, evolução acumulada por data de conclusão (SVG próprio,
  sem biblioteca), cartões por seção com minicurva, desvios por bloco de trabalho (seção),
  com data e texto, guardados no backup, e tabela de resultados/comentários das chapas.
- **Vagão 02:** só chapas de fundo; a frente e os lados aparecem como estrutura. Dados em
  chave própria (`reparo-vagao-02:v1`, carro QC-02); o Vagão 01 mantém a chave original.
  Endereços `#/vagao-01[/graficos]` e `#/vagao-02[/graficos]`.

## 15. Revisão 5 (2026-12-10) — vagões lado a lado e histórico diário

- **Vagões lado a lado** (opção escolhida pelo usuário entre "trilhos paralelos" e
  "engatados no mesmo trilho"): cada vagão tem um `z` na cena (`dados/vagoes.ts`,
  trilhos a 7 m entre centros). O vagão aberto é o interativo (seções, ficha, processo do
  coque); o outro mostra o andamento salvo dele (`outros` no store) sem nomes de objeto
  nem destaque, e um clique nele abre esse vagão já aproximado. Só aparece na vista
  geral: aproximando, ficaria entre a câmera e o vagão aberto. Etiquetas com nome e % de
  cada vagão na vista geral.
- **Histórico diário** na página de gráficos: agrupa as chapas terminadas pela data de
  conclusão (sem mudar o formato salvo), do dia mais recente ao mais antigo, com
  substituídas, reparadas, trocadas, total do dia, acumulado e as chapas do dia. Filtro
  "Só substituídas" e CSV (`;`, UTF-8 com BOM, uma linha por chapa, ordem cronológica).
  Limite conhecido: uma chapa que volta a pendente sai do dia dela.

## 16. Revisão 6 (2026-12-10) — seções ligadas por vagão

- Demanda: reparar também as chapas laterais do Vagão 02. Decisão do usuário: só um
  interruptor liga/desliga por seção (o tipo de serviço continua o da seção: lados são
  troca, fundo é reparo).
- A lista de seções ligadas fica no estado de cada vagão (`secoes`, opcional; ausente =
  padrão do vagão em `dados/vagoes.ts`) e vai no backup. Não desliga a última seção.
- Desligar não apaga nada: os dados de todos os vagões aceitam todas as chapas do modelo,
  então as marcações de uma seção desligada continuam salvas e voltam ao religar.
  Desligar a seção aberta volta para a vista do carro.
- Histórico diário ganhou **Avanço do dia** e **Avanço acumulado** em % do total de chapas
  do escopo (vagão ou seção), com 1 casa decimal. Com "Só substituídas", o % conta só as
  substituídas sobre o mesmo total. O CSV continua com uma linha por chapa.
