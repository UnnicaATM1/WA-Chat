# Bot de Auto-Resposta
> SDD gerado pelo Reversa Writer · 2026-06-02
> Componentes: `WaAutoReplyForm.cs` + `AddRule.cs` (namespace `WaAutoReplyBot`)

## Visão Geral
Bot que monitora mensagens recebidas no WhatsApp Web e responde automaticamente com base em regras configuradas (trigger palavra-chave → resposta). Funciona em background enquanto o browser WA está ativo.

## Responsabilidades

- Monitorar mensagens recebidas via WAPI/WPP 🟡
- Verificar cada mensagem contra a lista de regras (trigger matching) 🟢
- Enviar resposta configurada quando trigger é detectado 🟡
- Gerenciar CRUD de regras de auto-reply 🟢
- Suportar Key Markers nas respostas (`{{nome}}`, `{{RANDOM}}`) 🟡
- Persistir regras no SQLite 🟡
- Suportar restart automático após campanha WA 🟢

## Interface

### `AutoReplyRule` (inferida)
| Campo | Tipo | Descrição |
|---|---|---|
| `Id` | `integer` | PK auto-increment |
| `trigger` | `string` | Palavra/frase que dispara a resposta |
| `response` | `string` | Mensagem de resposta (suporta Key Markers) |
| `sessionId` | `string` FK | Sessão à qual a regra pertence |

## Regras de Negócio

- **Matching: case-insensitive + substring** — "preço", "PREÇO" e "Qual é o preço?" disparam a mesma regra. 🟡 [Confirmado pelo usuário como comportamento desejado no WA Chat — verificar se WA Sender atual é case-sensitive]
- **Escopo: por conta/sessão** — cada sessão tem seu próprio conjunto de regras. Regras globais causariam conflitos em multi-conta. 🟡 [Confirmado pelo usuário]
- Após campanha de envio, `WaSenderForm.reEnableAutoReply()` aguarda 5s e reabre WaAutoReplyForm 🟢
- Regras persistidas no SQLite com FK para sessão (inferido + confirmado por usuário) 🟡
- Suporte a Key Markers nas respostas: `{{campo}}` substituído por parâmetros 🟡

## Fluxo Principal

```
1. WaAutoReplyForm inicializa com browser WA (WAPI ou WPP)
2. Inicia polling/listener de mensagens recebidas
3. Para cada mensagem recebida:
   a. Lê regras do SQLite
   b. Verifica se mensagem contém algum trigger
   c. SE match: envia resposta correspondente via WAPI/WPP
4. Loop contínuo enquanto form está aberto
```

## Fluxos Alternativos

- **Múltiplas regras com mesmo trigger**: 🔴 comportamento não determinístico (sem evidência de prioridade)
- **Sem match**: ignora mensagem silenciosamente
- **Restart pós-campanha**: `Thread.Sleep(5s)` → reabre `WaAutoReplyForm(this, true)`

## Dependências

- `WAPIHelper/WPPHelper` — receber e enviar mensagens 🟡
- `SqLiteBaseRepository` — CRUD de regras 🟡
- `AddRule` — dialog de criação de nova regra 🟢
- `WaSenderForm.reEnableAutoReply()` — restart após campanha 🟢

## Critérios de Aceitação

```gherkin
Dado regra configurada: trigger="preço" resposta="Nosso preço é R$ 50"
Quando alguém envia "qual o preço do produto?"
Então o bot responde automaticamente "Nosso preço é R$ 50"

Dado que uma campanha foi executada
Quando campaign_completed() é chamado
Então após 5 segundos o bot é reativado automaticamente
```

## Prioridade (MoSCoW)

| Requisito | MoSCoW | Justificativa |
|---|---|---|
| Matching de trigger e resposta | Must | Core do bot |
| CRUD de regras | Must | Sem regras, bot é inútil |
| Persistência SQLite | Must | Regras devem sobreviver ao restart |
| Key Markers nas respostas | Should | Personalização |
| Restart automático pós-campanha | Should | UX conveniente |
| Múltiplas contas no bot | Could | Raro na prática |

## Rastreabilidade de Código

| Arquivo | Classe | Cobertura |
|---|---|---|
| `CodeHere/WASender/WaAutoReplyForm.cs` | `WaAutoReplyForm` | 🟡 (não lido completamente) |
| `CodeHere/WASender/AddRule.cs` | `AddRule` | 🟡 |
| `CodeHere/WASender/WaSenderForm.cs` | `reEnableAutoReply()` | 🟢 |
