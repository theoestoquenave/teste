#!/usr/bin/env node
// servicos-executados.mjs — a BASE DE SAÍDA DE SERVIÇO da rede, por unidade e por serviço.
// É o relatório que hoje se puxa à mão, loja por loja: aqui sai das 13 unidades num comando.
// Fonte: plataforma tecpet, /v1/booking com status DONE,DELIVERED (executado de verdade).
//
//   node exemplos/servicos-executados.mjs --de 2026-11-01 --ate 2026-11-10 [--shop all] [--csv]
//
// Use isto como base de CONSUMO: quantos banhos, tosas, hidratações etc. cada unidade executou
// no período. Multiplicando pela sua ficha de consumo (ex.: 30 ml de shampoo por banho), você
// tem a saída esperada de insumo — e compara com a sua contagem física.
import path from 'node:path';
import { get } from '../scripts/tecpet.mjs';
import { readJson, writeJson, parseArgs, CONFIG_DIR, ROOT } from '../scripts/util.mjs';

const args = parseArgs(process.argv.slice(2));
const DE = args.de, ATE = args.ate;
if (!DE || !ATE) { console.error('uso: --de AAAA-MM-DD --ate AAAA-MM-DD [--shop all|<id>] [--csv]'); process.exit(2); }
const lojas = readJson(path.join(CONFIG_DIR, 'lojas.json'), []).filter(l => !l.master)
  .filter(l => !args.shop || args.shop === 'all' || String(l.shopId) === String(args.shop));

function janelas(de, ate) {            // a API aceita no máximo 92 dias por chamada
  const out = []; let a = new Date(de + 'T00:00:00'); const fim = new Date(ate + 'T00:00:00');
  while (a <= fim) {
    const b = new Date(Math.min(fim, new Date(a).setDate(a.getDate() + 91)));
    out.push([a.toISOString().slice(0, 10), b.toISOString().slice(0, 10)]);
    a = new Date(b); a.setDate(a.getDate() + 1);
  }
  return out;
}

const porServico = new Map();   // unidade|serviço
const porDia = new Map();       // unidade|data  (para ver pico de consumo)
let totalBookings = 0, totalServicos = 0;

for (const l of lojas) {
  let n = 0;
  for (const [a, b] of janelas(DE, ATE)) {
    let lastId = 0;
    while (true) {
      const body = await get('/booking', { shop: l.shopId, params: {
        startDate: a, endDate: b, status: 'DONE,DELIVERED', limit: 500, lastId } });
      const rows = body.data || [];
      for (const bk of rows) {
        totalBookings++;
        const dia = (bk.dateIso || '').slice(0, 10);
        porDia.set(`${l.nome}|${dia}`, (porDia.get(`${l.nome}|${dia}`) || 0) + (bk.services || []).length);
        for (const s of bk.services || []) {
          totalServicos++; n++;
          const k = `${l.nome}|${s.name}`;
          if (!porServico.has(k)) porServico.set(k, {
            shopId: l.shopId, unidade: l.nome, servico: s.name,
            categoria: s.categoryName || '', segmento: bk.segmentType || '', quantidade: 0, pets: new Set() });
          const r = porServico.get(k);
          r.quantidade++; if (bk.petId) r.pets.add(bk.petId);
        }
      }
      if (!body.pagination?.hasMore || rows.length === 0) break;
      lastId = rows[rows.length - 1].id;
    }
  }
  console.error(`  ${l.nome}: ${n} serviços executados`);
}

const linhas = [...porServico.values()]
  .map(r => ({ ...r, pets_distintos: r.pets.size, pets: undefined }))
  .sort((a, b) => b.quantidade - a.quantidade);

const rede = new Map();
for (const r of linhas) {
  const k = r.servico;
  rede.set(k, { servico: r.servico, categoria: r.categoria, quantidade: (rede.get(k)?.quantidade || 0) + r.quantidade });
}

const out = {
  periodo: { de: DE, ate: ATE }, extraido_em: new Date().toISOString(),
  fonte: 'plataforma tecpet /v1/booking (status DONE,DELIVERED) — serviço EXECUTADO',
  unidades: lojas.length, agendamentos: totalBookings, servicos: totalServicos,
  por_servico_rede: [...rede.values()].sort((a, b) => b.quantidade - a.quantidade),
  por_unidade_servico: linhas,
  por_dia: Object.fromEntries([...porDia.entries()].sort()),
};
const arq = path.join(ROOT, 'relatorios', `servicos-executados-${DE}_${ATE}.json`);
writeJson(arq, out);
console.error(`\n→ ${arq}`);
if (args.csv) {
  const cols = ['shopId', 'unidade', 'servico', 'categoria', 'segmento', 'quantidade', 'pets_distintos'];
  console.log(cols.join(','));
  for (const r of linhas) console.log(cols.map(c => JSON.stringify(r[c] ?? '')).join(','));
} else {
  console.log(JSON.stringify({ ...out, por_unidade_servico: linhas.slice(0, 15), por_dia: undefined }, null, 2));
}
