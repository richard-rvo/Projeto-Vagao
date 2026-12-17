/**
 * Banco do report no Google Sheets (instalação: planilha/README.md).
 * Leitura aberta; gravação só com a senha da aba Config (célula B2). Mesmo com a senha, só entra o
 * que passa em validarOp, e todo texto é gravado como texto (nunca como fórmula).
 *
 * A linha abaixo limita a autorização do script a esta planilha.
 * @OnlyCurrentDoc
 */
const ABAS = {
  Chapas: ['vagao', 'chapa', 'status', 'data', 'obs'],
  Diario: ['vagao', 'dia', 'planejado', 'desvio'],
  Config: ['chave', 'valor'],
}
const MAX_FALHAS = 10 // senhas erradas seguidas antes de esperar
const ESPERA_S = 600
const STATUS = ['pendente', 'em-andamento', 'concluida', 'substituida']
const MAX_OPS = 500
const MAX_TEXTO = 500

/** O apóstrofo força texto: "=..." não vira fórmula e datas não viram Date. */
function comoTexto(s) {
  return s ? "'" + s : ''
}

function validarOp(op) {
  if (!op || (op.vagao !== 'vagao-01' && op.vagao !== 'vagao-02')) return false
  const texto = v => typeof v === 'string' && v.length <= MAX_TEXTO
  const dia = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)
  if (op.aba === 'Chapas')
    return /^[A-Z]+(-[A-Z0-9]+)*-L\d+-C\d{2}$/.test(op.chapa) && STATUS.indexOf(op.status) >= 0
      && (op.data === null || dia(op.data)) && texto(op.obs)
  if (op.aba === 'Diario')
    return dia(op.dia) && texto(op.desvio)
      && (op.planejado === null || (Number.isInteger(op.planejado) && op.planejado >= 0 && op.planejado <= 1000))
  return false
}

/** A senha da planilha pode ser número: compara como texto, sem espaços nas pontas. */
function senhaConfere(guardada, enviada) {
  const g = String(guardada === null || guardada === undefined ? '' : guardada).trim()
  return g !== '' && typeof enviada === 'string' && enviada.trim() === g
}

function paraLinha(op) {
  return op.aba === 'Chapas'
    ? [comoTexto(op.vagao), comoTexto(op.chapa), comoTexto(op.status), comoTexto(op.data), comoTexto(op.obs)]
    : [comoTexto(op.vagao), comoTexto(op.dia), op.planejado === null ? '' : op.planejado, comoTexto(op.desvio)]
}

/** Data digitada à mão vem como Date: volta como AAAA-MM-DD. */
function celula(v, formatar) {
  return v instanceof Date ? formatar(v) : v
}

/** Realizado antes da contingência: 32 chapas do Vagão 02 (colunas 1 a 4) e os desvios dos dias. */
function sementes() {
  const ids = []
  for (let k = 1; k <= 4; k++) {
    ids.push('FUNDO-01-L1-C0' + k)
    for (let l = 2; l <= 5; l++) ids.push('FUNDO-01-L' + l + '-C0' + (2 * k - 1), 'FUNDO-01-L' + l + '-C0' + 2 * k)
  }
  const data = i => (i < 9 ? '2026-12-07' : i < 23 ? '2026-12-09' : '2026-12-10')
  return {
    chapas: ids.slice(0, 32).map((id, i) => ['vagao-02', id, 'substituida', data(i), '']),
    diario: [
      ['vagao-02', '2026-12-07', null, 'Atraso na mobilização e início das atividades'],
      ['vagao-02', '2026-12-08', null, 'Emergência na Locomotiva 01'],
      ['vagao-02', '2026-12-11', null, 'Emergência na Locomotiva 01'],
    ],
  }
}

/* ---------- daqui para baixo usa os serviços do Google ---------- */

function aba(nome) {
  const ss = SpreadsheetApp.getActive()
  let folha = ss.getSheetByName(nome)
  if (!folha) folha = ss.insertSheet(nome)
  if (folha.getLastRow() === 0) {
    folha.appendRow(ABAS[nome])
    if (nome === 'Config') folha.appendRow(['senha', ''])
  }
  return folha
}

/** Senha de edição: aba Config, linha "senha". Vazia = ninguém grava. */
function senhaGuardada() {
  const l = aba('Config').getDataRange().getValues().filter(r => String(r[0]).trim().toLowerCase() === 'senha')[0]
  return l ? l[1] : ''
}

/** Barra quem erra a senha muitas vezes (a senha é simples e o endereço é público). */
function autorizar(enviada) {
  const cache = CacheService.getScriptCache()
  const falhas = Number(cache.get('falhas') || 0)
  if (falhas >= MAX_FALHAS) return 'Muitas tentativas. Aguarde alguns minutos.'
  const guardada = senhaGuardada()
  if (String(guardada).trim() === '') return 'Defina a senha na aba Config da planilha.'
  if (senhaConfere(guardada, enviada)) return null
  cache.put('falhas', String(falhas + 1), ESPERA_S)
  Utilities.sleep(1000)
  return 'Senha incorreta.'
}

/** Linhas da aba (sem o cabeçalho), com datas em AAAA-MM-DD. */
function linhas(nome) {
  const fuso = SpreadsheetApp.getActive().getSpreadsheetTimeZone()
  const formatar = d => Utilities.formatDate(d, fuso, 'yyyy-MM-dd')
  return aba(nome).getDataRange().getValues().slice(1).map(l => l.map(v => celula(v, formatar)))
}

const objetos = nome => linhas(nome).map(l => Object.fromEntries(ABAS[nome].map((c, i) => [c, l[i]])))

/** Grava linha a linha pela chave (vagão + chapa ou dia). `soNovas`: não mexe no que já existe. */
function gravar(ops, soNovas) {
  Object.keys(ABAS).forEach(nome => {
    const daAba = ops.filter(o => o.aba === nome)
    if (!daAba.length) return
    const folha = aba(nome)
    const onde = {}
    linhas(nome).forEach((l, i) => { onde[l[0] + '|' + l[1]] = i + 2 })
    daAba.forEach(op => {
      const chave = op.vagao + '|' + (op.chapa || op.dia)
      const linha = paraLinha(op)
      if (!onde[chave]) {
        folha.appendRow(linha)
        onde[chave] = folha.getLastRow()
      } else if (!soNovas) folha.getRange(onde[chave], 1, 1, linha.length).setValues([linha])
    })
  })
}

function comTrava(fn) {
  const trava = LockService.getScriptLock()
  trava.waitLock(20000)
  try { return fn() } finally { trava.releaseLock() }
}

const json = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON)

function doGet() {
  return json(comTrava(() => ({ chapas: objetos('Chapas'), diario: objetos('Diario') })))
}

function doPost(e) {
  try {
    const corpo = JSON.parse(e.postData.contents)
    const negado = autorizar(corpo.senha)
    if (negado) return json({ erro: negado })
    if (corpo.acao === 'entrar') return json({ ok: true })
    const ops = corpo.ops
    if (!Array.isArray(ops) || ops.length > MAX_OPS || !ops.every(validarOp)) return json({ erro: 'Pedido inválido.' })
    comTrava(() => gravar(ops, false))
    return json({ ok: true })
  } catch (erro) {
    return json({ erro: String(erro) })
  }
}

/** Rode no editor: cria as abas (a Config com a linha da senha) e lança o realizado de 07 a 11/12 (não sobrescreve nada). */
function preparar() {
  const s = sementes()
  const op = nome => l => Object.fromEntries([['aba', nome]].concat(ABAS[nome].map((c, i) => [c, l[i]])))
  comTrava(() => {
    Object.keys(ABAS).forEach(aba)
    gravar(s.chapas.map(op('Chapas')).concat(s.diario.map(op('Diario'))), true)
  })
}
