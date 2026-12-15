#!/usr/bin/env node
// consumo-estimado.mjs — quanto de INSUMO saiu, estimado a partir dos serviços executados.
// Multiplica os serviços executados (plataforma) pela FICHA DE CONSUMO de `config/consumo-por-servico.json`.
//
//   node exemplos/servicos-executados.mjs --de X --ate Y     # gera a base, antes
//   node exemplos/consumo-estimado.mjs --de X --ate Y [--shop all] [--csv]
//
// A ficha é sua: cada serviço aponta os insumos e a quantidade por atendimento. Comece pelos
// 10 itens que mais doem no bolso — não tente mapear o catálogo inteiro de uma vez.
import path from 'node:path';
import { readJson, writeJson, parseArgs, CONFIG_DIR, ROOT } from '../scripts/util.mjs';

const args = parseArgs(process.argv.slice(2));
const DE = args.de, ATE = args.ate;
if (!DE || !ATE) { console.error('uso: --de AAAA-MM-DD --ate AAAA-MM-DD [--shop all|<id>] [--csv]'); process.exit(2); }

const base = readJson(path.join(ROOT, 'relatorios', `servicos-executados-${DE}_${ATE}.json`));
if (!base) {
  console.error(`ERRO: falta a base do período. Rode antes:\n  node exemplos/servicos-executados.mjs --de ${DE} --ate ${ATE}`);
  process.exit(2);
}
const ficha = readJson(path.join(CONFIG_DIR, 'consumo-por-servico.json'), { regras: [] });
if (!ficha.regras?.length) { console.error('ERRO: config/consumo-por-servico.json está vazio — preencha a ficha primeiro.'); process.exit(2); }

// casa serviço da base com a regra: por nome exato, por "contém" ou por categoria
function regrasDoServico(servico, categoria) {
  return ficha.regras.filter(r => {
    if (r.servico && r.servico.toLowerCase() === (servico || '').toLowerCase()) return true;
    if (r.contem && (servico || '').toLowerCase().includes(r.contem.toLowerCase())) return true;
    if (r.categoria && (categoria || '').toLowerCase() === r.categoria.toLowerCase()) return true;
    return false;
  });
}

const linhas = (args.shop && args.shop !== 'all')
  ? base.por_unidade_servico.filter(r => String(r.shopId) === String(args.shop))
  : base.por_unidade_servico;

const consumo = new Map();   // unidade|insumo
const semRegra = new Map();
for (const r of linhas) {
  const rs = regrasDoServico(r.servico, r.categoria);
  if (!rs.length) { semRegra.set(r.servico, (semRegra.get(r.servico) || 0) + r.quantidade); continue; }
  for (const regra of rs) {
    for (const ins of regra.insumos || []) {
      const k = `${r.unidade}|${ins.insumo}`;
      if (!consumo.has(k)) consumo.set(k, {
        shopId: r.shopId, unidade: r.unidade, insumo: ins.insumo, unidade_medida: ins.unidade || '',
        quantidade: 0, custo_estimado: 0, servicos_que_usam: new Set() });
      const c = consumo.get(k);
      c.quantidade += r.quantidade * Number(ins.por_atendimento || 0);
      c.custo_estimado += r.quantidade * Number(ins.por_atendimento || 0) * Number(ins.custo_unitario || 0);
      c.servicos_que_usam.add(r.servico);
    }
  }
}

const saida = [...consumo.values()].map(c => ({
  ...c, quantidade: +c.quantidade.toFixed(3), custo_estimado: +c.custo_estimado.toFixed(2),
  servicos_que_usam: [...c.servicos_que_usam].slice(0, 6),
})).sort((a, b) => b.custo_estimado - a.custo_estimado || b.quantidade - a.quantidade);

const porInsumo = new Map();
for (const c of saida) {
  const k = c.insumo;
  if (!porInsumo.has(k)) porInsumo.set(k, { insumo: k, unidade_medida: c.unidade_medida, quantidade: 0, custo_estimado: 0 });
  const r = porInsumo.get(k);
  r.quantidade = +(r.quantidade + c.quantidade).toFixed(3);
  r.custo_estimado = +(r.custo_estimado + c.custo_estimado).toFixed(2);
}

const out = {
  periodo: { de: DE, ate: ATE }, extraido_em: new Date().toISOString(),
  fonte: 'serviços executados (plataforma) × ficha de consumo (config/consumo-por-servico.json)',
  aviso: 'ESTIMATIVA. Não é baixa de estoque: é o que a operação deveria ter consumido. A diferença contra a contagem física é o que você vai investigar.',
  insumos_rede: [...porInsumo.values()].sort((a, b) => b.custo_estimado - a.custo_estimado),
  por_unidade: saida,
  servicos_sem_ficha: Object.fromEntries([...semRegra.entries()].sort((a, b) => b[1] - a[1]).slice(0, 30)),
};
const arq = path.join(ROOT, 'relatorios', `consumo-estimado-${DE}_${ATE}.json`);
writeJson(arq, out);
console.error(`\n→ ${arq}`);
if (args.csv) {
  const cols = ['shopId', 'unidade', 'insumo', 'unidade_medida', 'quantidade', 'custo_estimado'];
  console.log(cols.join(','));
  for (const c of saida) console.log(cols.map(k => JSON.stringify(c[k] ?? '')).join(','));
} else {
  console.log(JSON.stringify({ ...out, por_unidade: saida.slice(0, 15) }, null, 2));
}
