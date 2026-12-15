---
name: preparar-ambiente
description: Prepara um computador novo para rodar o Analista de Estoque e Hotel da Rede NAVE — verifica o Node.js e roda a verificação final. Use quando o pacote foi copiado para uma máquina nova, quando `bash instalar.sh` acusar programa ausente, ou quando o usuário disser que nada funciona.
---

# Preparar o computador

Objetivo: `bash instalar.sh` passando em todas as verificações. Não precisa de git nem de
`npm install` — os scripts usam só a biblioteca padrão do Node.

| Programa | Para quê | Mínimo |
|---|---|---|
| **Claude Code** | é onde você está | — |
| **Node.js** | `scripts/*.mjs` e `exemplos/*.mjs` — conversam com a plataforma TecPet | 18+ |

1. Rode `bash instalar.sh` e leia o que falta.
2. Node ausente: Mac → `brew install node` ou https://nodejs.org (LTS); Windows → https://nodejs.org
   (LTS). **Mostre o comando e peça o "pode rodar" antes de instalar** — pode pedir a senha de
   administrador, que só a pessoa digita.
3. Rode `bash instalar.sh` de novo e siga para `/primeiro-uso`.
