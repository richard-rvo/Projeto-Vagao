# Planilha do report

O site lê e grava numa planilha Google por meio de um app da Web do Apps Script.

**Acesso:** qualquer pessoa com o endereço lê os dados, mas só grava quem souber a **senha**, que fica
na aba `Config` da própria planilha. O site começa bloqueado e pede a senha ao tentar editar (ou pelo
cadeado do menu). O script confere a senha em cada gravação e, depois de 10 erros seguidos, espera
10 minutos. Se algo for apagado, recupere em **Arquivo › Histórico de versões**.

## Senha de edição

1. Rode `preparar` no editor (de novo, se já tinha rodado): ele cria a aba `Config` com a linha `senha`.
2. Digite a senha na célula **B2** da aba `Config`. Para trocar, é só mudar a célula; quem estiver com a
   senha antiga é bloqueado na próxima gravação e o site pede a nova (o que ficou pendente não se perde).
3. Sem senha na célula, ninguém consegue gravar.

A senha é guardada em texto na planilha e no navegador de quem liberou a edição; serve para evitar
alterações sem querer, não para proteger dado sigiloso.

## Instalação (uma vez)

1. Crie uma planilha em branco no Google Sheets.
2. Abra **Extensões › Apps Script**, apague o conteúdo e cole o [`Code.gs`](Code.gs). Salve.
3. No alto do editor, escolha a função `preparar`, clique em **Executar** e autorize. Ela cria as
   abas `Chapas`, `Diario` e `Config` e lança o realizado de 07 a 11/12.
4. Defina a senha (seção "Senha de edição", acima).
5. **Implantar › Nova implantação › App da Web**, com *Executar como: eu* e
   *Quem pode acessar: qualquer pessoa*.
6. Copie a URL terminada em `/exec` e coloque como padrão em `src/app/planilha.ts`. É o que vale para
   o site publicado; o arquivo `.env.local` (`VITE_SHEETS_URL`) só funciona no seu computador.

Ao mudar o script, use **Implantar › Gerenciar implantações › editar › Nova versão**; a URL continua
a mesma.

## Abas

| Aba | Colunas | Observação |
|---|---|---|
| `Chapas` | vagao, chapa, status, data, obs | status: `pendente`, `em-andamento`, `concluida`, `substituida` |
| `Diario` | vagao, dia, planejado, desvio | `planejado` vazio = usa o previsto do cronograma |

Pode editar à mão: datas como `16/12/2026` são aceitas. Não mude o nome nem a ordem das colunas.
Para "desfazer" uma chapa, mude o status para `pendente` em vez de apagar a linha.
