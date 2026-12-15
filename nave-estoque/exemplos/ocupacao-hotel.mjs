#!/usr/bin/env node
// ocupacao-hotel.mjs — OCUPAÇÃO do hotel e da creche por unidade e por dia (sem valores).
// Fonte: plataforma tecpet, /v1/booking no segmento DAY_CARE. Na NAVE a hospedagem fica no
// segmento de creche: cada dia de estadia é um agendamento ("Diária 24 horas", "Pernoite Avulso").
// "Diária Avulsa" e afins são creche de dia (o pet vai embora no fim do dia).
//
//   node exemplos/ocupacao-hotel.mjs --de 2026-12-15 --ate 2026-12-31 [--shop all|<id>] [--csv]
//
// Conta: pets no hotel (pernoite) e na creche (só o dia), por unidade e por dia, incluindo o que
// ainda está agendado. Agendamentos removidos não contam. Entradas e saídas: 1º e último dia
// seguido do mesmo pet na mesma unidade.
import path from 'node:path';
import { get } from '../scripts/tecpet.mjs';
import { readJson, writeJson, parseArgs, CONFIG_DIR, ROOT } from '../scripts/util.mjs';

const args = parseArgs(process.argv.slice(2));
const DE = args.de, ATE = args.ate;
if (!DE || !ATE) { console.error('uso: --de AAAA-MM-DD --ate AAAA-MM-DD [--shop all|<id>] [--csv]'); process.exit(2); }
const lojas = readJson(path.join(CONFIG_DIR, 'lojas.json'), []).filter(l => !l.master)
  .filter(l => !args.shop || args.shop === 'all' || String(l.shopId) === String(args.shop));

const PERNOITE = /24 ?h|pernoite|hosped|hotel/i;   // ajuste aqui se a unidade usar outro nome
const FORA = new Set(['REMOVED', 'CANCELED', 'CANCELLED']);

function janelas(de, ate) {
  const out = []; let a = new Date(de + 'T00:00:00'); const fim = new Date(ate + 'T00:00:00');
  while (a <= fim) {
    const b = new Date(Math.min(fim, new Date(a).setDate(a.getDate() + 91)));
    out.push([a.toISOString().slice(0, 10), b.toISOString().slice(0, 10)]);
    a = new Date(b); a.setDate(a.getDate() + 1);
  }
  return out;
}
const umDia = d => { const x = new Date(d + 'T00:00:00'); x.setDate(x.getDate() + 1); return x.toISOString().slice(0, 10); };

const dias = [];          // linhas unidade × dia
const servicos = new Map(); // nomes vistos, para conferir a regra PERNOITE
const estadias = [];
for (const l of lojas) {
  const porDia = new Map();   // dia → {hotel:Set, creche:Set}
  const noites = new Map();   // petId → Set(dias) só de pernoite
  for (const [a, b] of janelas(DE, ATE)) {
    let lastId = 0;
    while (true) {
      const body = await get('/booking', { shop: l.shopId, params: { startDate: a, endDate: b, limit: 500, lastId } });
      const rows = body.data || [];
      for (const bk of rows) {
        if (bk.segmentType !== 'DAY_CARE' || FORA.has(bk.status)) continue;
        const dia = (bk.dateIso || '').slice(0, 10);
        const nomes = (bk.services || []).map(s => s.name);
        nomes.forEach(n => servicos.set(n, PERNOITE.test(n) ? 'hotel' : 'creche'));
        const hotel = nomes.some(n => PERNOITE.test(n));
        if (!porDia.has(dia)) porDia.set(dia, { hotel: new Set(), creche: new Set(), agendado: 0 });
        const d = porDia.get(dia);
        (hotel ? d.hotel : d.creche).add(bk.petId);
        if (['SCHEDULED', 'CONFIRMED'].includes(bk.status)) d.agendado++;
        if (hotel) { if (!noites.has(bk.petId)) noites.set(bk.petId, { nome: bk.petName, dias: new Set() }); noites.get(bk.petId).dias.add(dia); }
      }
      if (!body.pagination?.hasMore || rows.length === 0) break;
      lastId = rows[rows.length - 1].id;
    }
  }
  // estadias = dias seguidos de pernoite do mesmo pet
  const entradas = new Map(), saidas = new Map();
  for (const [petId, { nome, dias: ds }] of noites) {
    const ord = [...ds].sort(); let ini = ord[0], ant = ord[0];
    for (const d of ord.slice(1).concat([null])) {
      if (d && d === umDia(ant)) { ant = d; continue; }
      estadias.push({ unidade: l.nome, pet: nome, petId, entrada: ini, ultimo_dia: ant, noites: ord.filter(x => x >= ini && x <= ant).length });
      entradas.set(ini, (entradas.get(ini) || 0) + 1); saidas.set(ant, (saidas.get(ant) || 0) + 1);
      ini = ant = d;
    }
  }
  for (const [dia, d] of [...porDia.entries()].sort()) {
    dias.push({ shopId: l.shopId, unidade: l.nome, dia, pets_hotel: d.hotel.size, pets_creche: d.creche.size,
      entradas_hotel: entradas.get(dia) || 0, saidas_hotel: saidas.get(dia) || 0, ainda_agendados: d.agendado });
  }
  console.error(`  ${l.nome}: ${porDia.size} dias com movimento`);
}

const resumo = {};
for (const r of dias) {
  const k = r.unidade; resumo[k] ??= { unidade: k, pico_hotel: 0, dia_pico: null, diarias_hotel: 0, diarias_creche: 0 };
  resumo[k].diarias_hotel += r.pets_hotel; resumo[k].diarias_creche += r.pets_creche;
  if (r.pets_hotel > resumo[k].pico_hotel) { resumo[k].pico_hotel = r.pets_hotel; resumo[k].dia_pico = r.dia; }
}
const out = {
  periodo: { de: DE, ate: ATE }, extraido_em: new Date().toISOString(),
  fonte: 'plataforma tecpet /v1/booking, segmento DAY_CARE, sem removidos — ocupação, sem valores',
  regra_hotel: String(PERNOITE), servicos_classificados: Object.fromEntries([...servicos].sort()),
  resumo_por_unidade: Object.values(resumo).sort((a, b) => b.diarias_hotel - a.diarias_hotel),
  por_dia: dias, estadias: estadias.sort((a, b) => a.entrada.localeCompare(b.entrada)),
};
const arq = path.join(ROOT, 'relatorios', `ocupacao-hotel-${DE}_${ATE}.json`);
writeJson(arq, out);
console.error(`\n→ ${arq}`);
if (args.csv) {
  const cols = ['shopId', 'unidade', 'dia', 'pets_hotel', 'pets_creche', 'entradas_hotel', 'saidas_hotel', 'ainda_agendados'];
  console.log(cols.join(','));
  for (const r of dias) console.log(cols.map(c => JSON.stringify(r[c] ?? '')).join(','));
} else {
  console.log(JSON.stringify({ ...out, por_dia: dias.slice(0, 20), estadias: out.estadias.slice(0, 10) }, null, 2));
}
