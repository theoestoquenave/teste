# Plataforma tecpet — o que esta chave lê (14/12/2026)

- **Chave**: "Nave - Estoque e Hotel (leitura)", rede NAVE, somente consulta, válida até 14/12/2029.
- **Auth**: `Authorization: Bearer <chave>` + `x-shop: <id da loja>` (ids em `config/lojas.json`).
- **Liberado**: lojas (`/v1/shop`), agendamentos (`/v1/booking`), serviços (`/v1/service`),
  categorias (`/v1/serviceCategory`), funcionários (`/v1/employee/list`), pets, espécies e raças.
- **Bloqueado (403)**: faturas, clientes, pacotes/planos, transações, carteira de crédito e preços.
  Nos agendamentos o bloco `invoice` vem **nulo**, e a tabela de preços dos serviços vem vazia.

## /v1/booking
- `startDate`/`endDate` (AAAA-MM-DD, até 92 dias por chamada), `status` (ex.: `DONE,DELIVERED`),
  `lastId` (comece em 0 e use o id do último registro), `limit`.
- Campos úteis: `dateIso`, `start`/`stop`, `entryTime`/`leaveTime`, `segmentType`, `status`,
  `petId`, `petName`, `hasTakeAndBring`, `services[]` (`name`, `categoryName`, `employee`,
  `durationInMinutes`).
- O parâmetro de segmento é ignorado pela API: filtre `segmentType` do nosso lado.
- Hotel = segmento `DAY_CARE` (creche), um agendamento por dia de estadia.
