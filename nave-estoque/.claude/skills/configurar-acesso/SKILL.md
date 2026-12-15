---
name: configurar-acesso
description: Conferir, corrigir ou trocar a chave de acesso à plataforma TecPet. Use quando algum script falhar por credencial, quando a TecPet enviar uma chave nova ou quando o usuário pedir para "configurar acesso"/"trocar chave".
---

# Acesso

O pacote **já vem configurado**: a chave da plataforma está no `.env`. Esta skill é para conferir
e corrigir.

A chave é a **"Nave - Estoque e Hotel (leitura)"** — exclusiva deste pacote, **somente consulta**,
válida até **14/12/2029**. Lê lojas, agendamentos, serviços, categorias, funcionários, pets,
espécies e raças. Nada financeiro.

## Diagnóstico rápido
```bash
bash instalar.sh
```

## Se a plataforma falhar
- **401** = chave inválida, desativada ou vencida → pedir à equipe TecPet uma nova chave
  **"Nave - Estoque e Hotel (leitura)"** e substituir a linha `TECPET_API_TOKEN=` do `.env`.
- **403 "Permissões insuficientes"** = o recurso não é liberado nesta chave. É esperado para
  faturas, clientes, pacotes, preços e qualquer dado financeiro: **não peça para liberar**.
- **403 "Necessário Id da Loja (x-shop)"** = faltou o código da loja na chamada.
- **403 "Loja não autorizada"** = a unidade não é da rede — confira `config/lojas.json`.

## Segurança
- Nunca exiba o conteúdo do `.env` na conversa nem em relatórios.
- Ao confirmar uma chave nova, mostre apenas os 4 primeiros caracteres.
