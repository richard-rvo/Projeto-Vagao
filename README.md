<p align="center">
  <img src="public/favicon.svg" width="88" alt="" />
</p>

<h1 align="center">Reparo do Vagão</h1>

<p align="center">
  Acompanhamento em 3D da troca e do reparo das chapas de desgaste<br />
  de um carro de apagamento de coque: chapa por chapa, seção por seção.
</p>

<p align="center">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-20232a?logo=react&logoColor=61dafb" />
  <img alt="Three.js" src="https://img.shields.io/badge/Three.js-R3F-20232a?logo=threedotjs&logoColor=white" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-20232a?logo=typescript&logoColor=3178c6" />
  <img alt="Vite" src="https://img.shields.io/badge/Vite-8-20232a?logo=vite&logoColor=ffc517" />
  <img alt="Vitest" src="https://img.shields.io/badge/testes-Vitest-20232a?logo=vitest&logoColor=6da13f" />
</p>

![Visão geral do carro, com o progresso por seção no painel lateral](docs/imagens/visao-geral.jpg)

---

## Por que existe

O carro tem **383 chapas de desgaste** espalhadas pela frente, pelas pontas e pelo
fundo inclinado. Muitas têm o mesmo modelo e ficam lado a lado, então uma planilha
não diz *qual* chapa já foi feita. Aqui cada chapa física tem um lugar no modelo 3D e
um ID próprio. Basta abrir a seção, clicar na chapa e marcar. O andamento fica claro
de relance: no carro inteiro, em cada seção e em cada chapa.

## Como usar

A navegação tem três níveis. `Esc` volta um nível em qualquer um deles.

| Nível | O que se vê | Como interagir |
|---|---|---|
| **Visão geral** | O carro inteiro, com as chapas pintadas pelo status | Arraste para girar, use a roda para zoom e clique no carro para aproximar |
| **Carro em foco** | As seções se destacam ao passar o mouse, com etiquetas de % | Clique numa seção para abri-la |
| **Seção aberta** | A seção se separa do carro e vira de frente; as chapas se afastam para mostrar as juntas | Passe o mouse para ver o cartão da chapa e clique para abrir a ficha |

![Seção Fundo 02 aberta, com a ficha de uma chapa selecionada](docs/imagens/secao-aberta.jpg)

**Na ficha da chapa** você define o status, a data (preenchida com a data de hoje ao
concluir, e editável) e uma observação livre. Nas chapas de fundo há um quarto status:
**Substituída** (chapa trocada por nova em vez de reparada).

**Atalhos de teclado**

| Tecla | Ação |
|---|---|
| `1` · `2` · `3` | Marca a chapa selecionada como pendente · em andamento · concluída |
| `4` | Marca a chapa de fundo selecionada como substituída |
| `Esc` | Fecha a ficha ou volta um nível |

**Painel lateral (à direita):** no topo, a troca entre **Modelo 3D** e **Gráficos** e os
seletores de **vagão** e de **seção**. A seção escolhida vale nas duas páginas. Abaixo, o
progresso geral e o de cada seção, a busca por ID ou modelo (por exemplo, `831` ou
`FUNDO-02-L3`) e os filtros por status. Ao clicar num resultado, o app abre a seção e
seleciona a chapa.

**Página de gráficos** (`#/vagao-01/graficos`): resumo (terminadas, reparadas,
substituídas, em andamento, pendentes, desvios), a evolução acumulada por data de
conclusão, o **histórico diário** (uma linha por dia com as chapas substituídas,
reparadas e trocadas naquele dia, o acumulado e o avanço do dia e acumulado em % do
total de chapas; filtro "Só substituídas"; **Baixar CSV**
para planilha), um cartão por seção com uma minicurva, os **desvios por bloco de
trabalho** (registro com data, por seção) e a tabela de resultados e comentários de cada
chapa. Com uma seção escolhida no painel, tudo se restringe a ela. Nas tabelas, clicar
numa chapa abre ela no Modelo 3D.

**Vagões:** o **Vagão 01** acompanha todas as seções. No **Vagão 02** entram, de início,
só as chapas de fundo (reparo ou substituição). Em **Seções › Configurar**, no painel, cada
seção do vagão aberto pode ser ligada ou desligada; a desligada aparece só como estrutura
no 3D e sai do progresso e dos gráficos, mas as marcações dela ficam guardadas e voltam ao
religar. A configuração é de cada vagão e vai junto no backup. Cada
vagão tem dados, backup e endereço próprios (`#/vagao-01`, `#/vagao-02`). Na vista
geral os dois aparecem lado a lado, em trilhos paralelos, cada um com seu nome e %; o
aberto é o interativo e clicar no outro abre esse vagão. Ao aproximar, só o aberto fica
na cena.

### Status e cores

| Status | Cor | Quando |
|---|---|---|
| Pendente | 🟠 laranja | Ainda não foi mexida (padrão) |
| Em andamento | 🟡 âmbar | Trabalho começado |
| Trocada | ⚪ aço claro | Concluída numa seção de **troca** |
| Reparada | 🔘 cinza metálico | Concluída nas **chapas de fundo** (reparo das fixações) |
| Substituída | ⚫ aço escuro | Chapa de fundo trocada por nova |

## O que é acompanhado

São 11 seções e 383 chapas. O número do desenho (por exemplo, `P831`) é o **modelo**
e se repete; cada chapa ganha um ID pela sua posição na matriz da seção.

| Grupo | Seções | Chapas | Ação |
|---|---|---:|---|
| **Frente** | Comporta 01 · 02 · 03 | 12 + 12 + 12 | troca |
| | Galeria 01 · 02 · 03 (fileiras superior e inferior) | 24 + 23 + 24 | troca |
| **Lados** | Lado esquerdo · Lado direito (pontas, cortadas pela rampa) | 32 + 32 | troca |
| **Chapas de fundo** | Fundo 01 · 02 · 03 (piso inclinado) | 66 + 80 + 66 | reparo ou substituição |
| | | **383** | |

**Chapas de fundo:** a borda superior tem 20 chapas largas (`812, 814 ×8, 815 ×2, 814 ×8,
812`), 6 no Fundo 01, 8 no Fundo 02 (as 815 e as duas da linha da capota 801) e 6 no
Fundo 03. Fundo 01 e 03 têm 5 fileiras × 12 colunas (808, 809, 826, 827). O Fundo 02 tem
6 chapas acima de cada calota (2 colunas × 3 fileiras; a calota cobre as 2 de baixo) e
5 × 12 no meio (810, 811, 826, 827).

Parede longa, divisores, chassi, truques e rodas aparecem no 3D apenas como
estrutura: não dá para clicar neles e eles não entram no progresso.

**Formato do ID:** `<SEÇÃO>[-<SUB>]-L<linha>-C<coluna>`. A origem fica no canto
superior esquerdo, como no desenho.

```
COMPORTA-02-L1-C07     GALERIA-01-SUP-L1-C03     LADO-ESQ-L3-C05     FUNDO-02-L4-C11
```

## Seus dados

- Tudo fica **no próprio navegador** (`localStorage`). Não há servidor nem login.
- Use **Exportar backup** com frequência: ele baixa um `.json` com todas as marcações.
  O painel avisa quando não há backup ou quando o último tem 7 dias ou mais.
- **Importar** restaura um backup. Chapas desconhecidas são ignoradas, com aviso.
- Cada vagão guarda os dados numa chave própria; um backup só é importado no vagão de
  onde saiu (o app avisa se o carro for outro).
- Quando a divisão das seções muda (por exemplo, o antigo "Piso inclinado" virou
  Fundo 01/02/03, ou a revisão das calotas do fundo), os IDs antigos são **migrados
  automaticamente** ao abrir o app ou importar um backup. Chapas que deixaram de existir
  (as 4 da 5ª fileira sob as calotas) são descartadas com aviso. O conteúdo original fica guardado no navegador, na chave
  `reparo-vagao:v1:antes-migracao`.
- Dados corrompidos nunca são apagados em silêncio: uma cópia fica em `:corrompido`.

## Rodando localmente

Requer **Node 20.19+ ou 22.12+**.

```bash
npm install
npm run dev        # http://localhost:5173
```

> A porta é fixa de propósito: o navegador guarda os dados por endereço, então
> abrir o app em outra porta pareceria perda de dados.

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento com recarga instantânea |
| `npm test` | Testes (Vitest): domínio, persistência, contagens e geometria |
| `npm run lint` | Lint (oxlint) |
| `npm run build` | Checagem de tipos + build de produção em `dist/` |
| `npm run preview` | Serve o build localmente |

## Como é feito

**Stack:** React 19 · TypeScript · [React Three Fiber](https://r3f.docs.pmnd.rs/) +
drei (Three.js) · GSAP (câmera, abertura das seções, animação ao marcar) · Zustand
(estado) · Vite · Vitest.

O modelo 3D **é gerado por código**, sem arquivo CAD. Cada seção é uma matriz de
modelos de chapa, com tamanho de célula e posição no carro. Daí saem a malha 3D, os
IDs e as contagens:

```ts
// src/dados/secoes.ts (trecho)
const COMPORTAS = [
  linha(R(832, 1), R(831, 11)),                         // Comporta 01
  linha(R(831, 5), R(834, 1), R(835, 1), R(831, 5)),    // Comporta 02
  linha(R(831, 11), R(832, 1)),                         // Comporta 03
]
```

**A lista oficial manda.** Um teste confere, seção por seção e modelo por modelo, as
matrizes contra [`docs/referencias/lista-chapas.csv`](docs/referencias/lista-chapas.csv).
Se alguém mudar uma matriz e a quantidade deixar de bater, o teste falha.

```
src/
├── app/        estado global (Zustand) e ligação com o navegador
├── dominio/    regras puras: chapas, status, progresso, navegação, persistência
├── dados/      matrizes das seções, layout das chapas e estrutura do carro
├── cena/       cena 3D: carro, seções, materiais, câmera e animações
└── ui/         painel lateral, cartão/ficha da chapa, etiquetas, backup, avisos
docs/
├── referencias/   desenho geral (PDF), lista oficial de chapas, foto do carro
└── superpowers/   especificação e plano de implementação
scripts/           extração do arranjo das chapas a partir dos rótulos do desenho
```

O modelo é representativo, nas proporções do desenho, e **não serve para fabricação**.

## Deploy

O deploy é estático, na Vercel (`npm run build` gera `dist/`). A pasta `docs/` e o
protótipo ficam fora do deploy (veja `.vercelignore`).
