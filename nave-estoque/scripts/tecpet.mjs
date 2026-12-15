#!/usr/bin/env node
// tecpet.mjs — cliente da TecPet Public API (https://api.tec.pet/v1)
// Auth: Authorization: Bearer <TECPET_API_TOKEN> (+ header x-shop para recursos de loja)
//
// Uso:
//   node scripts/tecpet.mjs shops                          # lojas da rede (chainId do .env)
//   node scripts/tecpet.mjs categories --shop 1885         # categorias de serviço
//   node scripts/tecpet.mjs services --shop 1885 [--sync]  # catálogo (--sync grava em data/)
//   node scripts/tecpet.mjs employees --shop 1885          # profissionais (todas as categorias)
//   node scripts/tecpet.mjs booking --shop 1885 --client 123
//   node scripts/tecpet.mjs check                          # valida token e conectividade
import path from 'node:path';
import { loadEnv, fetchRetry, parseArgs, appendJsonl, writeJson, DATA_DIR, sleep } from './util.mjs';

const env = loadEnv();
const BASE = env.TECPET_API_BASE || 'https://api.tec.pet/v1';
const TOKEN = env.TECPET_API_TOKEN;
const CHAIN = env.TECPET_CHAIN_ID || '';
// API de PRODUÇÃO: nunca paralelizar; espaçar TODAS as chamadas (throttle global)
const PACE_MS = Number(env.TECPET_PACE_MS || 600);
let _lastCall = 0;
async function pace() {
  const wait = _lastCall + PACE_MS - Date.now();
  if (wait > 0) await sleep(wait);
  _lastCall = Date.now();
}

if (!TOKEN) {
  console.error('ERRO: TECPET_API_TOKEN ausente no .env — rode a skill /configurar-acesso');
  process.exit(2);
}

function headers(shop) {
  const h = { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' };
  if (shop) h['x-shop'] = String(shop);
  return h;
}

export async function get(pathname, { shop, params } = {}) {
  const url = new URL(BASE + pathname);
  for (const [k, v] of Object.entries(params || {})) {
    if (Array.isArray(v)) v.forEach(x => url.searchParams.append(`${k}[]`, x));
    else if (v !== undefined && v !== null) url.searchParams.set(k, v);
  }
  await pace();
  const res = await fetchRetry(url, { headers: headers(shop) });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`GET ${url.pathname} -> HTTP ${res.status}: ${JSON.stringify(body).slice(0, 300)}`);
  return body;
}

// pagina um recurso {data, pagination:{hasMore}} até acabar (ou maxPages)
export async function paginate(pathname, { shop, params = {}, maxPages = Infinity, limit = 100 } = {}) {
  const out = [];
  let page = 1;
  while (page <= maxPages) {
    const body = await get(pathname, { shop, params: { ...params, page, limit } });
    const rows = body.data || [];
    out.push(...rows);
    if (!body.pagination?.hasMore || rows.length === 0) break;
    page++; // o throttle global (pace) já espaça a próxima chamada
  }
  return out;
}

const cmds = {
  async check() {
    const shops = await get('/shop', { params: { chainId: CHAIN || undefined, limit: 50 } });
    const n = (shops.data || []).length;
    console.log(JSON.stringify({ ok: true, chainId: CHAIN || '(sem filtro)', lojas: n }, null, 2));
  },

  async shops() {
    const body = await get('/shop', { params: { chainId: CHAIN || undefined, limit: 100 } });
    console.log(JSON.stringify(body.data, null, 2));
  },

  async categories(args) {
    const body = await get('/serviceCategory', { shop: req(args, 'shop') });
    console.log(JSON.stringify(body.data ?? body, null, 2));
  },

  async services(args) {
    const shop = req(args, 'shop');
    const rows = await paginate('/service', { shop, limit: 200 });
    if (args.sync) {
      const f = path.join(DATA_DIR, 'tecpet', String(shop), 'services.json');
      writeJson(f, rows);
      console.log(`OK ${rows.length} serviços -> ${f}`);
    } else console.log(JSON.stringify(rows.slice(0, Number(args.head || 20)), null, 2));
  },



  async employees(args) {
    const shop = req(args, 'shop');
    const cats = (await get('/serviceCategory', { shop })).data || [];
    const ids = cats.map(c => c.id);
    const body = await get('/employee/list', { shop, params: { serviceCategoryIds: ids, limit: 200 } });
    console.log(JSON.stringify(body.data ?? body, null, 2));
  },

  async booking(args) {
    const body = await get('/booking', { shop: req(args, 'shop'), params: { clientId: req(args, 'client'), limit: 100 } });
    console.log(JSON.stringify(body.data, null, 2));
  },




};

function req(args, k) {
  if (!args[k]) { console.error(`ERRO: faltou --${k}`); process.exit(2); }
  return args[k];
}

// executa só quando chamado como CLI (o módulo também é importável)
import { pathToFileURL } from 'node:url';
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = parseArgs(process.argv.slice(2));
  const cmd = args._[0];
  if (!cmd || !cmds[cmd]) {
    console.error('Comandos: ' + Object.keys(cmds).join(', '));
    process.exit(2);
  }
  cmds[cmd](args).catch(e => { console.error('FALHA:', e.message); process.exit(1); });
}
