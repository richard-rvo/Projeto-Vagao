# Planilha do report

O site lê e grava numa planilha Google por meio de um app da Web do Apps Script.

**Atenção:** o acesso é aberto. Quem tiver o endereço do app consegue ler e alterar os dados, e o
endereço fica no código do site. Se algo for apagado, recupere em **Arquivo › Histórico de versões**.

## Instalação (uma vez)

1. Crie uma planilha em branco no Google Sheets.
2. Abra **Extensões › Apps Script**, apague o conteúdo e cole o [`Code.gs`](Code.gs). Salve.
3. No alto do editor, escolha a função `preparar`, clique em **Executar** e autorize. Ela cria as
   abas `Chapas` e `Diario` e lança o realizado de 07 a 11/12.
4. **Implantar › Nova implantação › App da Web**, com *Executar como: eu* e
   *Quem pode acessar: qualquer pessoa*.
5. Copie a URL terminada em `/exec` e coloque como padrão em `src/app/planilha.ts`. É o que vale para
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
