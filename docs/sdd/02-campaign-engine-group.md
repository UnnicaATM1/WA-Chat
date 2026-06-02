# Campaign Engine — Envio para Grupos (Group Sender)
> SDD gerado pelo Reversa Writer · 2026-06-02
> Componente: `RunGroup.cs` + `GroupLauncher.cs`

## Visão Geral
Motor de execução de campanhas para envio de mensagens a grupos WhatsApp. Análogo ao Campaign Engine Single, porém opera sobre `GroupModel` (nome + GroupId) em vez de `ContactModel`. Suporta os mesmos tipos de mídia e dual-mode WAPI/WPP, mas sem multi-conta por grupo.

## Responsabilidades

- Receber configuração de campanha `WASenderGroupTransModel` 🟢
- Iterar lista de grupos e enviar mensagens via identificador de grupo (`GroupId`) 🟢
- Substituir Key Markers nos textos por parâmetros dos grupos 🟡
- Aplicar delays configuráveis entre envios 🟢
- Suportar Pause / Stop em tempo real 🟢
- Gerar relatório HTML ao final 🟢
- Verificar permissão de envio por grupo (`CanSend`) 🟢
- Atualizar agendamento no SQLite quando executado via Schedule 🟢

## Interface

### Entrada — `WASenderGroupTransModel`
| Campo | Tipo | Descrição |
|---|---|---|
| `groupList` | `List<GroupModel>` | Grupos alvos com Name, GroupId, CanSend |
| `messages` | `List<MesageModel>` (5 slots) | Mensagens (null = slot vazio) |
| `settings` | `SingleSettingModel` | Delays de envio |
| `CampaignName` | `string` | Nome exibido no relatório |
| `validationFailures` | `IList<ValidationFailure>` | Erros de validação |

### `GroupModel`
| Campo | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `Name` | `string` | Sim | Nome de exibição do grupo |
| `GroupId` | `string` | Sim | ID interno WA do grupo |
| `CanSend` | `bool?` | Não | `null`=não verificado, `true`=pode, `false`=não pode |
| `sendStatusModel` | `SendStatusModel` | Sim | `isDone=false` na criação |

### Saída — `SendStatusEnum` por grupo
`Success` | `Failed`

## Regras de Negócio

- `GroupId` é o identificador real usado no envio — nome é apenas display 🟢
- `CanSend=false` indica grupo onde o remetente não tem permissão de envio. **Comportamento no WA Chat: PULAR o grupo e registrar como status `SKIPPED`** (não FAILED — SKIPPED é semanticamente correto, evita alarme falso). 🟢 [Confirmado pelo usuário]
- Mesmos tipos de mídia suportados que o Single: text, image, video, audio, sticker, videoNote, location, contact, poll 🟢
- ⚠️ Bug confirmado: `fillGroupDetails()` verifica `messages[2].polls` ao preencher `messages[3]` — pode causar NullReferenceException silenciado 🟢
- Botões interativos: DEPRECATED — `EnableButtons=false` 🟢
- Relatório HTML gerado com ícones ✅/❌ por grupo 🟢

## Fluxo Principal

1. Recebe `WASenderGroupTransModel` do `GroupLauncher`
2. Inicializa browser (WAPI ou WPP) via `initBaseWA()`
3. Aguarda WA carregado via `timerInitChecker` (1s poll)
4. Ao inicializado:
   - Loop por grupo em `groupList`
   - Para cada grupo: `SendMessage(mesageModel, group, wv)`
   - Aplica delay após `delayAfterMessages` grupos
   - Status: `Success` / `Failed`
5. `campaign_completed()` → HTML report → abre no browser

## Fluxos Alternativos

- **`CanSend=false`**: 🟡 grupo pode ser pulado (comportamento exato depende do RunGroup não lido completamente)
- **Campanha agendada**: após conclusão, `UpdateScheduleCompleted()` + fecha app
- **Browser WAPI (tipo 1)**: Selenium com `driver`; single-conta
- **Browser WPP (tipo 2)**: WebView2 multi-conta

## Dependências

- `WAPIHelper.dll` / `WPPHelper.dll` — envio para grupos 🟢
- `AutomationCommon.GenerateReport(WASenderGroupTransModel)` — relatório 🟢
- `SqLiteBaseRepository` — agendamentos 🟢
- `GroupModelValidator` — validação via FluentValidation 🟢
- `WASenderGroupTransModelValidator` — validação completa 🟢

## Requisitos Não Funcionais

| Tipo | Requisito | Evidência | Confiança |
|---|---|---|---|
| Performance | Delays configuráveis entre grupos | `SingleSettingModel` compartilhado | 🟢 |
| Confiabilidade | Pause/Stop funcionam igual ao Single | `IsPaused`, `IsStopped` por analogia | 🟡 |

## Critérios de Aceitação

```gherkin
Dado que o usuário carregou 5 grupos e configurou 1 mensagem de texto
  E a conta WA está inicializada
Quando o usuário clica em "Start Campaign"
Então o sistema envia a mensagem para cada um dos 5 grupos em sequência
  E o relatório mostra 5 grupos com status "Success"

Dado que um grupo tem GroupId inválido ou expirado
Quando o sistema tenta enviar para esse grupo
Então o status é "Failed" no relatório
  E o loop continua para o próximo grupo

Dado que a campanha é agendada para grupo
Quando chega o horário e ScheduleChecker spawna WASender.exe
Então a campanha de grupo é executada automaticamente
  E o schedule é atualizado para "COMPLETED" no SQLite
```

## Prioridade (MoSCoW)

| Requisito | MoSCoW | Justificativa |
|---|---|---|
| Loop de envio para grupos | Must | Funcionalidade core do Group Sender |
| Envio de texto simples para grupos | Must | Tipo mais básico |
| Relatório HTML | Must | Feedback de campanha |
| Pause / Stop | Must | Controle de fluxo |
| Envio de mídia para grupos | Should | Importante mas grupo funciona com texto |
| CanSend check | Could | Proteção opcional de envio |
| Botões interativos | Won't | DEPRECATED |

## Rastreabilidade de Código

| Arquivo | Classe / Função | Cobertura |
|---|---|---|
| `CodeHere/WASender/RunGroup.cs` | `RunGroup` | 🟡 (inferido por analogia com RunSingle) |
| `CodeHere/WASender/GroupLauncher.cs` | `GroupLauncher` | 🟡 |
| `CodeHere/WASender/WaSenderForm.cs` | `ValidateControlsGroup()` | 🟢 |
| `CodeHere/WASender/WaSenderForm.cs` | `fillGroupDetails()` — bug L3553 | 🟢 |
| `CodeHere/WASender/Validators/WASenderGroupTransModelValidator.cs` | Validator | 🟡 |
