# MIA Agenda Visitas API

API REST para gerenciamento de visitas imobiliárias, desenvolvida como parte do desafio técnico de Suporte N2 da Morada.ai.

A aplicação representa a agenda consultada pela assistente virtual MIA depois que ela identifica, durante uma conversa, o corretor, o imóvel, a data e a duração desejada. A API verifica as regras de atendimento e responde com a confirmação da visita ou com até três alternativas válidas.

## Funcionalidades

- criação de agendamentos;
- consulta da agenda por corretor e dia;
- validação dos dados de entrada;
- controle da janela de atendimento;
- detecção de sobreposição total, parcial e de borda;
- intervalo de deslocamento entre imóveis diferentes;
- encaixe imediato para visitas no mesmo imóvel;
- sugestões de horários alternativos;
- normalização das datas para o timezone `America/Sao_Paulo`;
- persistência em memória;
- testes unitários e de integração.

## Tecnologias

- Node.js
- TypeScript
- Express
- Zod
- date-fns e date-fns-tz
- Jest
- Supertest

## Requisitos

- Node.js 18 ou superior;
- npm.

## Instalação

Depois de clonar o repositório, entre na pasta do projeto e instale as dependências:

```bash
cd mia-agenda-visitas-api
npm install
```

## Executando localmente

Durante o desenvolvimento:

```bash
npm run dev
```

No Windows, caso o PowerShell não reconheça corretamente o comando `npm`, também é possível usar:

```powershell
npm.cmd run dev
```

A aplicação ficará disponível em:

```text
http://localhost:3000
```

O projeto é uma API e não possui uma página inicial. Portanto, acessar somente a URL acima retorna `404 Rota não encontrada`. Os endpoints disponíveis começam com `/api/agendamentos`.

Para gerar e executar a versão compilada:

```bash
npm run build
npm start
```

## Endpoints

### Criar agendamento

```http
POST /api/agendamentos
```

Payload:

```json
{
  "corretorId": "c-101",
  "imovelId": "im-553",
  "inicio": "2026-06-10T14:00:00-03:00",
  "duracaoMinutos": 60
}
```

Resposta de sucesso - `201 Created`:

```json
{
  "agendamentoId": "ag-001",
  "corretorId": "c-101",
  "imovelId": "im-553",
  "inicio": "2026-06-10T14:00:00-03:00",
  "fim": "2026-06-10T15:00:00-03:00",
  "status": "confirmado"
}
```

Resposta de conflito - `409 Conflict`:

```json
{
  "status": "conflito",
  "motivo": "Corretor indisponível devido ao tempo de deslocamento necessário",
  "sugestoes": [
    "2026-06-10T15:30:00-03:00",
    "2026-06-10T16:00:00-03:00",
    "2026-06-10T12:30:00-03:00"
  ]
}
```

As sugestões dependem dos horários que já estão ocupados e podem ser diferentes das apresentadas acima.

### Listar agendamentos por corretor e dia

```http
GET /api/agendamentos?corretorId=c-101&data=2026-06-10
```

Resposta - `200 OK`:

```json
[
  {
    "agendamentoId": "ag-001",
    "corretorId": "c-101",
    "imovelId": "im-553",
    "inicio": "2026-06-10T14:00:00-03:00",
    "fim": "2026-06-10T15:00:00-03:00",
    "status": "confirmado"
  }
]
```

Os parâmetros `corretorId` e `data` são obrigatórios. O resultado é ordenado cronologicamente.

## Exemplos de uso

### Linux, macOS ou Git Bash

```bash
curl -X POST http://localhost:3000/api/agendamentos \
  -H "Content-Type: application/json" \
  -d '{
    "corretorId": "c-101",
    "imovelId": "im-553",
    "inicio": "2026-06-10T14:00:00-03:00",
    "duracaoMinutos": 60
  }'
```

Consulta:

```bash
curl "http://localhost:3000/api/agendamentos?corretorId=c-101&data=2026-06-10"
```

### Windows PowerShell

```powershell
$body = @{
  corretorId = "c-101"
  imovelId = "im-553"
  inicio = "2026-06-10T14:00:00-03:00"
  duracaoMinutos = 60
} | ConvertTo-Json

Invoke-RestMethod `
  -Method Post `
  -Uri "http://localhost:3000/api/agendamentos" `
  -ContentType "application/json" `
  -Body $body
```

Para visualizar respostas de erro no Windows PowerShell 5.1 sem perder a formatação do JSON:

```powershell
$body | curl.exe -i -X POST `
  "http://localhost:3000/api/agendamentos" `
  -H "Content-Type: application/json" `
  --data-binary "@-"
```

Consulta:

```powershell
Invoke-RestMethod `
  -Method Get `
  -Uri "http://localhost:3000/api/agendamentos?corretorId=c-101&data=2026-06-10"
```

## Regras de negócio

### Janela de atendimento

Todos os cálculos são feitos no horário de Brasília, usando `America/Sao_Paulo`.

- a visita não pode começar antes das 08:00;
- a visita precisa terminar até as 19:00;
- terminar exatamente às 19:00 é permitido;
- início e fim devem pertencer ao mesmo dia local.

Por exemplo, uma visita às 18:30 com duração de 30 minutos é aceita. Com duração de 60 minutos, é rejeitada com `400 Bad Request`.

### Duração

A duração precisa:

- ter no mínimo 30 minutos;
- ter no máximo 180 minutos;
- ser um múltiplo de 30.

Os valores permitidos são `30`, `60`, `90`, `120`, `150` e `180`.

### Colisão temporal

Cada novo intervalo é comparado com todos os agendamentos do mesmo corretor no mesmo dia.

Existe conflito quando os intervalos possuem qualquer sobreposição. A comparação considera tanto compromissos anteriores quanto posteriores ao horário solicitado.

### Deslocamento

Quando duas visitas consecutivas são no mesmo imóvel, a segunda pode começar exatamente no término da primeira.

Quando os imóveis são diferentes, deve existir um intervalo mínimo de 30 minutos. A regra é aplicada nos dois sentidos:

- entre uma visita anterior e a nova visita;
- entre a nova visita e uma visita posterior.

### Sugestões de horários

Em caso de conflito, o serviço percorre a janela de atendimento em intervalos de 30 minutos.

Cada candidato passa pelas mesmas verificações utilizadas na criação:

1. término até as 19:00;
2. ausência de sobreposição;
3. intervalo de deslocamento;
4. mesmo corretor e mesmo dia.

Depois da validação, os candidatos são ordenados da seguinte forma:

1. horários do mesmo turno da solicitação original;
2. horários mais próximos do pedido;
3. ordem cronológica em caso de empate.

São retornadas no máximo três sugestões. Manhã é considerada de 08:00 até antes de 12:00; tarde, de 12:00 até 19:00.

## Validações e códigos HTTP

| Código | Situação |
| --- | --- |
| `200 OK` | consulta realizada com sucesso |
| `201 Created` | agendamento criado |
| `400 Bad Request` | payload, data, duração, janela ou query inválida |
| `409 Conflict` | sobreposição ou falta de tempo para deslocamento |
| `404 Not Found` | rota inexistente |
| `500 Internal Server Error` | erro inesperado |

IDs ausentes, nulos ou vazios são rejeitados. O campo `inicio` precisa ser uma data ISO 8601 válida com offset explícito, como `-03:00` ou `Z`.

## Arquitetura

```text
src/
├── app.ts
├── server.ts
├── controllers/
│   └── agendamentos.controller.ts
├── repositories/
│   └── agendamentos.repository.ts
├── routes/
│   └── agendamentos.routes.ts
├── services/
│   └── agendamentos.service.ts
├── types/
│   └── agendamento.ts
├── utils/
│   └── datas.ts
└── validators/
    └── agendamentos.validator.ts
```

Responsabilidades:

- `routes`: associa os endpoints aos controllers;
- `controllers`: traduz requisições e respostas HTTP;
- `validators`: centraliza a validação com Zod;
- `services`: concentra as regras de negócio;
- `repositories`: simula a persistência em memória;
- `utils`: reúne operações de data e timezone;
- `types`: define os contratos TypeScript.

Optei por manter as regras no service e a persistência atrás de um repository. Dessa forma, a implementação em memória pode ser substituída por um banco de dados sem levar regras de agenda para a camada de armazenamento.

## Testes

Para executar todos os testes:

```bash
npm test
```

No Windows:

```powershell
npm.cmd test
```

Para gerar o relatório de cobertura:

```bash
npm run test:coverage
```

A suíte possui:

- testes de integração HTTP com Supertest;
- testes unitários diretos da camada de serviço.

Os cenários cobertos incluem:

- criação e listagem;
- payload e query inválidos;
- limites e múltiplos da duração;
- início antes das 08:00;
- término depois e exatamente às 19:00;
- sobreposição;
- encaixe no mesmo imóvel;
- deslocamento antes e depois de imóveis diferentes;
- validade das sugestões;
- entrada com outro offset;
- normalização para o horário de Brasília.

## Decisões e casos de borda

- A persistência é propositalmente volátil: reiniciar o processo limpa a agenda.
- As respostas de data são normalizadas para `America/Sao_Paulo`.
- Um timestamp com outro offset é aceito quando representa um instante válido; a regra de atendimento é aplicada depois da conversão para Brasília.
- Datas inexistentes e timestamps sem offset são rejeitados.
- A geração de sugestões reutiliza a mesma verificação de disponibilidade da criação, evitando oferecer um horário que seria recusado depois.

## Melhorias futuras

Para uma versão de produção, eu consideraria:

- banco de dados e controle de concorrência;
- autenticação e autorização;
- logs estruturados e rastreabilidade;
- paginação e filtros adicionais;
- documentação OpenAPI/Swagger;
- configuração de CI para build e testes.
