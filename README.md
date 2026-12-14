<p align="center">
  <img src="public/favicon.svg" width="88" alt="" />
</p>

<h1 align="center">Reparo do Vagão</h1>

<p align="center">
  Projeto de estudo: acompanhamento do reparo das chapas de desgaste de um vagão industrial,<br />
  com modelo 3D, report de avanço (curva S) e banco de dados na nuvem.
</p>

<p align="center">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-20232a?logo=react&logoColor=61dafb" />
  <img alt="Three.js" src="https://img.shields.io/badge/Three.js-R3F-20232a?logo=threedotjs&logoColor=white" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-20232a?logo=typescript&logoColor=3178c6" />
  <img alt="Supabase" src="https://img.shields.io/badge/Supabase-Postgres-20232a?logo=supabase&logoColor=3ecf8e" />
  <img alt="Vitest" src="https://img.shields.io/badge/testes-Vitest-20232a?logo=vitest&logoColor=6da13f" />
</p>

> [!IMPORTANT]
> **Projeto educativo e de teste.** Nomes, quantidades, datas, planos e resultados são
> **ilustrativos e não verificados**. O projeto não representa dados oficiais e não tem vínculo
> com nenhuma empresa. O modelo 3D é aproximado e **não serve para fabricação nem para
> decisões de manutenção**.

![Visão geral do vagão, com o progresso por seção no painel lateral](docs/imagens/visao-geral.jpg)

---

## O que o projeto demonstra

- **Report de acompanhamento** no estilo de uma apresentação gerencial: situação (atrasado,
  no prazo ou adiantado), avanço real × previsto, desvio, tendência de término, curva S,
  leitura diária e mapa de chapas.
- **Modelo 3D gerado por código** (sem CAD): cada chapa tem um lugar e um ID; clique e marque.
- **Banco na nuvem com escrita protegida**: qualquer pessoa com o link lê; só quem entra
  com e-mail e senha grava.
- **Funciona sem rede**: a alteração fica no aparelho como pendente e sobe quando a
  conexão volta.
- **Export**: PDF do report (A4 paisagem) e CSV para Excel.
- **Site estático** no GitHub Pages, publicado a cada push.

## Páginas

| Página | Endereço | O que mostra |
|---|---|---|
| **Report** (inicial) | `#/vagao-02/report` | Indicadores, curva S, plano diário editável e mapa de chapas |
| **Modelo 3D** | `#/vagao-02/modelo` | O vagão em 3D: abra uma seção, selecione a chapa e marque o status |
| **Gráficos** | `#/vagao-02/graficos` | Evolução, histórico diário, desvios por seção e comentários |

O painel lateral troca de página, de vagão e de seção. Cada vagão tem dados próprios.

### Como o report calcula

| Indicador | Cálculo |
|---|---|
| Avanço real | chapas concluídas ÷ total do escopo |
| Previsto | soma do plano diário até hoje ÷ total |
| Desvio | real − previsto, em pontos percentuais e em chapas |
| Média real | chapas concluídas ÷ dias úteis decorridos desde o início do plano |
| Tendência de término | hoje + (chapas restantes ÷ média real), em dias úteis |
| Ritmo necessário | chapas restantes ÷ dias úteis até o fim do plano |

O **real** vem das datas de conclusão marcadas em cada chapa. O **plano** (chapas por dia e
ocorrência) é cadastrado na própria tela do report. No exemplo do Vagão 02, a fileira mais
baixa do fundo, que fica sob a comporta, está fora do escopo: o report conta 176 de 212 chapas.

### Status das chapas

| Status | Quando |
|---|---|
| Pendente | Ainda não foi mexida |
| Em andamento | Trabalho começado |
| Trocada / Reparada | Concluída (troca nas seções da frente e dos lados; reparo no fundo) |
| Substituída | Chapa de fundo trocada por nova |

Atalhos no Modelo 3D: `1` `2` `3` (`4` no fundo) definem o status da chapa selecionada;
`Esc` fecha a ficha ou volta um nível.

## Dados e acesso

- **Leitura pública, escrita com login.** As regras ficam no próprio banco (Row Level Security),
  não no navegador. Por isso uma página estática pode ter edição protegida.
- **Cópia local.** O navegador guarda uma cópia (`localStorage`) e a fila do que falta enviar.
  O painel mostra a situação: salvo, salvando, pendente ou sem conexão.
- **Backup.** Exportar e importar `.json` continua disponível no painel lateral.

## Rodando localmente

Requer **Node 20.19+ ou 22.12+**.

```bash
npm install
npm run dev        # http://localhost:5173
```

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm test` | Testes (Vitest): domínio, report, persistência, contagens e geometria |
| `npm run lint` | Lint (oxlint) |
| `npm run build` | Checagem de tipos e build de produção em `dist/` |

## Montando o seu banco (Supabase, plano free)

1. Crie um projeto em [supabase.com](https://supabase.com).
2. Em **SQL Editor**, rode [`supabase/schema.sql`](supabase/schema.sql). Ele cria as tabelas
   `estados` e `plano`, as regras de acesso e um plano de exemplo.
3. Em **Authentication › Users › Add user**, crie o usuário que vai editar
   (marque *Auto confirm*).
4. Aponte o app para o seu projeto com variáveis de ambiente (arquivo `.env.local`):

   ```bash
   VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co
   VITE_SUPABASE_KEY=sb_publishable_...
   ```

   A chave *publishable* pode ficar no front: ela só lê. Quem garante a escrita são o login
   e as regras do banco.

## Publicando no GitHub Pages

O workflow [`.github/workflows/pages.yml`](.github/workflows/pages.yml) testa, faz o build e
publica a cada push na `main`. Para ativar, vá em **Settings › Pages › Source** e escolha
**GitHub Actions**. Em conta gratuita, o Pages exige repositório público.

## Como é feito

**Stack:** React 19 · TypeScript · React Three Fiber + drei · GSAP · Zustand ·
Supabase (Postgres + Auth) · Vite · Vitest.

```
src/
├── app/        estado global (Zustand) e sincronização com o banco (nuvem.ts)
├── dominio/    regras puras: chapas, status, progresso, report (curva S), persistência
├── dados/      matrizes das seções, layout das chapas e estrutura do vagão
├── cena/       cena 3D: vagão, seções, materiais, câmera e animações
└── ui/         report, login, painel lateral, ficha da chapa, gráficos
supabase/       schema do banco e regras de acesso
```

Cada seção do vagão é uma matriz de modelos de chapa. Dela saem a malha 3D, os IDs e as
contagens. O ID segue `<SEÇÃO>[-<SUB>]-L<linha>-C<coluna>`, por exemplo `FUNDO-02-L4-C11`.

## Licença e uso

Material para fins educativos. Os dados são ilustrativos e não verificados. Não use este
projeto como fonte para decisões reais de engenharia, manutenção ou segurança.
