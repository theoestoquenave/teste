#!/usr/bin/env node
// sync-api.mjs — sincroniza o cache local usando SÓ a Public API da TecPet (release 23/08/2026).
// Só agendamentos: esta chave não lê faturas, clientes nem pacotes.
// Paginação por CHAVE (lastId) · janela máx. 92 dias por chamada · chamadas sequenciais e espaçadas.
//
//   node scripts/sync-api.mjs booking   --from 2026-08-01 --to 2026-08-31 [--shop all]
import path from 'node:path';
import { get } from './tecpet.mjs';
import { readJson, writeJson, appendJsonl, parseArgs, CONFIG_DIR, DATA_DIR, sleep } from './util.mjs';

const args = parseArgs(process.argv.slice(2));
const recurso = args._[0];
const lojas = readJson(path.join(CONFIG_DIR, 'lojas.json'), []).filter(l => !l.master);
const alvo = String(args.shop || 'all');
const seleção = alvo === 'all' ? lojas : lojas.filter(l => String(l.shopId) === alvo);
const LIMIT = Number(args.limit || 500);

// Varre um recurso e grava JSONL por loja. Duas estratégias de paginação:
//
//  • KEYSET (booking, client, pet, pet-plan) — id numérico. Começar SEMPRE com lastId=0:
//    sem o parâmetro a API não ordena por id e a varredura pula registros em silêncio.
//  • PAGE (invoice) — o id é UUID. A API rejeita lastId=0 (HTTP 400) e, pior, a ordem NÃO é
//    a dos UUIDs: usar o UUID da última linha como cursor perde ~40% dos registros sem erro
//    (medido 01/09: 123 de 203). Aqui a paginação por página é a única correta.
//
// Em qualquer caso, ao final comparamos o baixado com `pagination.count` e avisamos se faltar.
async function varrer(shop, pathname, params, arquivo, modo = 'keyset', pasta = shop) {
  const out = path.join(DATA_DIR, 'api', String(pasta), `${arquivo}.jsonl`);
  const vistos = new Set();
  let lastId = 0, page = 1, pag = 0, declarado = null;
  for (;;) {
    const q = { ...params, limit: LIMIT };
    if (modo === 'keyset') q.lastId = lastId; else q.page = page;
    const body = await get(pathname, { shop, params: q });
    // /pet-plan devolve os registros em `list` (os demais em `data`)
    const rows = body.data || body.list || [];
    if (declarado === null) declarado = body.pagination?.count ?? null;
    if (!rows.length) break;
    const novos = rows.filter(r => !vistos.has(r.id));
    novos.forEach(r => vistos.add(r.id));
    if (novos.length) appendJsonl(out, novos);
    pag++;
    if (modo === 'keyset') {
      const ult = rows[rows.length - 1].id;
      if (typeof ult !== 'number') throw new Error(`${pathname}: id não é numérico — use modo 'page'`);
      lastId = ult;
    } else page++;
    if (!body.pagination?.hasMore) break;
    if (pag > 500) { console.error('  ⚠ limite de páginas atingido'); break; }
  }
  // guarda de completude: nunca deixar faltar registro em silêncio
  if (declarado !== null && vistos.size < declarado) {
    console.error(`  ⚠ ATENÇÃO ${pathname} loja ${shop}: baixados ${vistos.size} de ${declarado} — verifique a paginação`);
  }
  return { baixados: vistos.size, declarado };
}

// quebra o período em janelas de 92 dias (limite da API)
function janelas(de, ate, dias = 92) {
  const out = [], d0 = new Date(de), d1 = new Date(ate);
  let ini = d0;
  while (ini <= d1) {
    const fim = new Date(Math.min(+d1, +ini + (dias - 1) * 86400000));
    out.push([ini.toISOString().slice(0, 10), fim.toISOString().slice(0, 10)]);
    ini = new Date(+fim + 86400000);
  }
  return out;
}

const HOJE = new Date().toISOString().slice(0, 10);
const recursos = {
  // agendamentos executados/previstos/cancelados COM executor (employeeDid)
  async booking(l) {
    const de = args.from || `${HOJE.slice(0, 7)}-01`, ate = args.to || HOJE;
    let t = 0;
    for (const [a, b] of janelas(de, ate)) {
      t += (await varrer(l.shopId, '/booking', { startDate: a, endDate: b, ...(args.status ? { status: args.status } : {}) }, `booking-${de}_${ate}`, 'keyset')).baixados;
    }
    return t;
  },
};

if (!recurso || !recursos[recurso]) {
  console.error('Recursos: ' + Object.keys(recursos).join(', '));
  process.exit(2);
}
// recursos que a API devolve para a rede inteira: uma única varredura
const REDE_INTEIRA = new Set([]);
const alvos = REDE_INTEIRA.has(recurso) ? [{ ...seleção[0], nome: 'Rede inteira' }] : seleção;
const res = [];
for (const l of alvos) {
  try {
    const n = await recursos[recurso](l);
    res.push({ loja: l.nome, shopId: l.shopId, registros: n });
    process.stderr.write(`  ${l.nome}: ${n}\n`);
  } catch (e) {
    res.push({ loja: l.nome, shopId: l.shopId, erro: e.message.slice(0, 140) });
    process.stderr.write(`  ${l.nome}: FALHA ${e.message.slice(0, 90)}\n`);
  }
}
writeJson(path.join(DATA_DIR, 'api', `_meta-${recurso}.json`), { recurso, args, quando: new Date().toISOString(), res });
console.log(JSON.stringify(res, null, 1));
