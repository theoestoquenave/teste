# Analista de Estoque e Hotel da Rede NAVE — instalação

Este pacote transforma o Claude Code no analista de estoque e de hotel da rede: ele lê a
plataforma tecpet e responde, em português, sobre serviços executados, consumo de insumo (com o
custo que você cadastrar) e ocupação do hotel e da creche — nas 13 unidades, sem entrar conta por
conta. **Não mostra faturamento, preços nem nada financeiro.**

**Já vem com o acesso configurado.** Você só precisa instalar os programas e abrir a pasta.

> **Tem a versão anterior (10/11)?** Apague a pasta `nave-estoque` antiga inteira — inclusive
> `config/` e o `.env` — antes de colocar esta. Se quiser guardar a sua ficha de consumo, copie
> só o arquivo `config/consumo-por-servico.json` para a pasta nova.

## Passo 1 — Instalar os programas (uma vez só)
1. **Claude Code** — https://claude.com/claude-code
2. **Node.js LTS** — https://nodejs.org. É o que conversa com a plataforma.
3. **Só no Windows:** **Git Bash** — https://git-scm.com/downloads.

> Não precisa de `npm install`: os scripts usam só o que já vem no Node.

## Passo 2 — Colocar a pasta no computador
Descompacte `nave-estoque` em um lugar estável (ex.: Documentos). Evite pasta sincronizada em
nuvem pública: o pacote contém a chave de acesso.

## Passo 3 — Conferir a instalação
No **Terminal** (Mac) ou no **Git Bash** (Windows), **dentro da pasta**:
```
bash instalar.sh
```
No fim tem de aparecer "Tudo pronto". Se algo falhar, abra a pasta no Claude Code e peça
`/preparar-ambiente`.

## Passo 4 — Abrir no Claude Code
Abra **a pasta** no Claude Code e digite `/primeiro-uso`.

## O que pedir depois, em português
- "quantos banhos cada unidade fez em novembro"
- "quanto de shampoo a rede deveria ter consumido no mês, e quanto custou"
- "qual unidade gasta mais hidratação por banho"
- "quantos pets vamos ter no hotel do Tatuapé entre o Natal e o Ano Novo"
- "entradas e saídas do hotel nesta semana, por unidade"

## Dois avisos
1. **O estoque nasce do consumo.** O pacote calcula o que a operação deveria ter consumido pela
   sua ficha. A diferença contra a contagem física é o que vale investigar.
2. **No hotel, conta ocupação, não valor.** A hospedagem fica no segmento de creche; o pacote
   separa pernoite de creche pelo nome do serviço e mostra como classificou cada um.

## Problemas comuns
- **"command not found: node"** → o Node não foi instalado ou o terminal precisa ser reaberto.
- **403 "Permissões insuficientes"** → é o bloqueio do financeiro funcionando; não é erro.
