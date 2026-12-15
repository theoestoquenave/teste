#!/usr/bin/env bash
# Instalador do Analista de Estoque e Hotel da Rede NAVE.
# Verifica pré-requisitos, valida as credenciais e prepara o ambiente.
# Uso:  bash instalar.sh
set -uo pipefail
cd "$(dirname "$0")"
ok=0; erro=0
azul="\033[1;34m"; verde="\033[0;32m"; vermelho="\033[0;31m"; amarelo="\033[0;33m"; fim="\033[0m"
titulo() { echo -e "\n${azul}▸ $1${fim}"; }
pass()   { echo -e "  ${verde}✓${fim} $1"; ok=$((ok+1)); }
fail()   { echo -e "  ${vermelho}✗${fim} $1"; erro=$((erro+1)); }
warn()   { echo -e "  ${amarelo}!${fim} $1"; }

echo -e "${azul}═══════════════════════════════════════════════════${fim}"
echo -e "${azul}  Rede NAVE · Analista de Estoque e Hotel — instalação${fim}"
echo -e "${azul}═══════════════════════════════════════════════════${fim}"

titulo "1. Node.js (necessário para os scripts)"
NODE=""
for c in node /opt/homebrew/bin/node /usr/local/bin/node; do
  if command -v "$c" >/dev/null 2>&1; then
    v=$("$c" --version 2>/dev/null | tr -d 'v' | cut -d. -f1)
    if [ -n "${v:-}" ] && [ "$v" -ge 18 ] 2>/dev/null; then NODE="$c"; break; fi
  fi
done
if [ -n "$NODE" ]; then pass "Node $($NODE --version) encontrado em $NODE"
else fail "Node 18+ não encontrado. Instale em https://nodejs.org (versão LTS) e rode de novo."; fi
[ -n "$NODE" ] && echo "NODE_BIN=$NODE" > .node-path

titulo "2. Arquivos de configuração"
for f in .env config/lojas.json config/consumo-por-servico.json; do
  [ -f "$f" ] && pass "$f" || fail "$f ausente"
done
grep -q "TECPET_API_TOKEN=." .env 2>/dev/null && pass "token da plataforma preenchido" || fail "TECPET_API_TOKEN vazio no .env"
LOJAS=$(grep '"shopId"' config/lojas.json 2>/dev/null | grep -vc '"master"' || echo 0)
pass "$LOJAS unidades cadastradas (fora a Master)"

if [ -n "$NODE" ]; then
  titulo "3. Conexão com a plataforma TecPet"
  if OUT=$("$NODE" scripts/tecpet.mjs check 2>&1); then
    N=$(echo "$OUT" | grep -o '"lojas": *[0-9]*' | grep -o '[0-9]*' || echo "?")
    pass "autenticado com a chave de estoque e hotel (somente leitura, sem financeiro) — $N unidades visíveis"
  else fail "falha na plataforma: $(echo "$OUT" | tail -1)"; fi

  titulo "4. Ficha de consumo"
  if grep -q '"insumos"' config/consumo-por-servico.json 2>/dev/null; then
    REGRAS=$(grep -c '"insumos"' config/consumo-por-servico.json)
    pass "$REGRAS regra(s) na ficha — troque os números de exemplo pelos seus em /primeiro-uso"
  else warn "config/consumo-por-servico.json sem regras — peça /primeiro-uso para montar"; fi
fi

titulo "5. Pastas de trabalho"
mkdir -p data relatorios && pass "data/ e relatorios/ prontas"
chmod 600 .env 2>/dev/null && pass "arquivo de credenciais protegido"

echo -e "\n${azul}───────────────────────────────────────────────────${fim}"
if [ "$erro" -eq 0 ]; then
  echo -e "${verde}  Tudo pronto ($ok verificações).${fim}"
  echo -e "  Abra esta pasta no Claude Code e peça:  ${azul}/primeiro-uso${fim}"
else
  echo -e "${vermelho}  $erro item(ns) com problema — resolva e rode de novo.${fim}"
  echo -e "  Se precisar de ajuda, abra a pasta no Claude Code e peça: ${azul}/configurar-acesso${fim}"
fi
echo -e "${azul}───────────────────────────────────────────────────${fim}\n"
