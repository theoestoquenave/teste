---
name: consumo-insumos
description: Consumo de insumo por unidade e por serviço — estimativa a partir dos serviços executados, comparação com a contagem física e sugestão de compra. Use quando pedirem "quanto gastamos de shampoo", "consumo por unidade", "quanto deveria ter saído", "fechar o mês do estoque", "o que comprar" ou "por que a loja X gasta mais".
---

# Consumo de insumos

## A conta
Serviços executados (plataforma) × ficha de consumo (`config/consumo-por-servico.json`).

```
node exemplos/servicos-executados.mjs --de X --ate Y
node exemplos/consumo-estimado.mjs    --de X --ate Y [--csv]
```

## Como apresentar
1. **Custo estimado por insumo**, do maior para o menor — é por aí que a conversa começa.
2. **Consumo por atendimento, por unidade** (não o total): `quantidade ÷ serviços daquela
   unidade`. Uma loja que gasta 45 ml de shampoo por banho onde a média é 30 tem um problema de
   processo, de diluição ou de perda — e isso só aparece normalizado.
3. **Serviços sem ficha**: a fila de trabalho. Ordene por volume.

## Comparar com a contagem física
Quando ele trouxer a contagem (inventário), compare três números por insumo:
**saldo inicial + entradas − consumo estimado = saldo esperado**, contra o **saldo contado**.
A diferença é perda, erro de ficha ou saída não registrada — diga qual das três é mais provável,
com base no tamanho e no sinal da diferença, e **nunca chame a estimativa de saldo**.

## Sugestão de compra
Com consumo por dia (consumo do período ÷ dias) e o prazo de reposição do fornecedor:
`compra sugerida = consumo diário × (dias de cobertura desejados + prazo de entrega) − saldo contado`.
Apresente por unidade e por fornecedor, que é como a compra acontece de verdade.

## Entrega
HTML ou planilha em `relatorios/`, período no título, fonte de cada número, e fecho com as 3
ações mais caras de não fazer.
