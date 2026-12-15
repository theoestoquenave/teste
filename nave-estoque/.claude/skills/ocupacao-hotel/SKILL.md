---
name: ocupacao-hotel
description: Ocupação do hotel e da creche da rede por unidade e por dia — pets hospedados, entradas, saídas, pico e o que ainda está só agendado. Sem valores. Use quando perguntarem "quantos pets no hotel", "ocupação", "entradas e saídas", "pico do fim de ano", "escala do hotel" ou "vagas".
---

# Ocupação do hotel e da creche

```
node exemplos/ocupacao-hotel.mjs --de AAAA-MM-DD --ate AAAA-MM-DD [--shop <id>] [--csv]
```

- Hotel = serviço de pernoite ("Diária 24 horas", "Pernoite Avulso"…); creche = só o dia. A
  classificação de cada nome aparece em `servicos_classificados`; se estiver errada para alguma
  unidade, ajuste a regra `PERNOITE` no topo do script.
- Para planejar (fim de ano, feriado), rode para frente: o que ainda está agendado conta, e aparece
  em `ainda_agendados`. Agendamento removido não conta.
- Entrega: pico de pets por unidade e dia, entradas e saídas por dia, e a lista de estadias (pet,
  entrada, último dia, noites).
- **Não há valor de diária nem faturamento** neste pacote: se pedirem, diga que é com a gestão.
