---
name: primeiro-uso
description: Roteiro da primeira execução do pacote de estoque e hotel — confere o ambiente, tira a primeira base de serviços executados, começa a ficha de consumo (com custo) e mostra a ocupação do hotel. Use quando a pessoa disser "primeiro uso", "comecei agora", "acabei de instalar" ou quando não existir nada em relatorios/.
---

# Primeiro uso — estoque e hotel

A pessoa é da operação, não de tecnologia. Uma frase por passo, mostrando progresso.

## Passo 1 — Ambiente
`bash instalar.sh`. Resuma. Node ausente → instalar o LTS em https://nodejs.org.

## Passo 2 — A base que ele puxava à mão
```
node exemplos/servicos-executados.mjs --de <1º do mês> --ate <hoje> --csv
```
Mostre o total da rede e os 10 serviços mais executados. Diga a frase que importa: **isto saiu
das 13 unidades num comando só, sem entrar em nenhuma conta.**

## Passo 3 — Começar a ficha de consumo
Abra `config/consumo-por-servico.json`, explique que os números são exemplo e **pergunte os reais**
item a item — quantidade por atendimento e **custo unitário** (das notas de compra) —, começando
pelos serviços de maior volume do passo 2. Grave o que ele disser. Depois rode:
```
node exemplos/consumo-estimado.mjs --de <mesmo período> --ate <mesmo período>
```
e mostre o consumo e o custo estimado por insumo. Termine com a lista de **serviços sem ficha**.

## Passo 4 — Hotel
```
node exemplos/ocupacao-hotel.mjs --de <hoje> --ate <hoje + 15 dias>
```
Mostre o pico de pets no hotel por unidade e as entradas e saídas dos próximos dias. Confira com
ele a classificação dos serviços (`servicos_classificados`) e ajuste a regra se precisar.

## Passo 5 — Combinar a rotina
Ofereça deixar agendado (`/rotinas`).

## Passo 6 — Fechar
Diga o que foi gerado, onde está e o que ele pode pedir em português. Lembre que este pacote não
mostra nada financeiro além do custo que ele mesmo cadastrar na ficha.
