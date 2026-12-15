---
name: rotinas
description: Configura (ou revisa) as rotinas automáticas de estoque e hotel — consumo do mês no dia 1º e ocupação do hotel toda segunda. Use quando pedirem "agendar relatórios", "rotina automática", "quero receber sozinho" ou perguntarem como automatizar.
---

# Rotinas automáticas

| Quando | O que roda |
|---|---|
| **Segunda, 8h** | Ocupação do hotel dos próximos 14 dias (`ocupacao-hotel.mjs`), com picos e entradas/saídas |
| **Dia 1º, 8h** | Serviços executados e consumo estimado do mês que fechou (`servicos-executados.mjs` + `consumo-estimado.mjs`) |

## Como configurar
1. Confirme com a pessoa quais rotinas quer ligar.
2. Para cada uma, crie uma **tarefa agendada do Claude Code** com prompt explícito, por exemplo:
   > "Rode node exemplos/ocupacao-hotel.mjs de hoje até daqui a 14 dias e me diga em duas frases
   > os dias de pico por unidade."
3. Se o Claude Code instalado não tiver agendamento, ofereça um lembrete no calendário com o
   comando pronto para colar.

## Regras
- API de produção: nada de paralelismo (o espaçamento já está nos scripts).
- Se uma unidade falhar, seguir com as demais e listar a pendência no fim.
- Relatório fica local, em `relatorios/`; avisar o caminho.
