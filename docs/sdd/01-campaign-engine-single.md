# Campaign Engine — Envio Individual (Contact Sender)
> SDD gerado pelo Reversa Writer · 2026-06-02
> Componente: `RunSingle.cs` + `SingleLauncher.cs`

## Visão Geral
Motor de execução de campanhas de envio individual de mensagens WhatsApp para listas de contatos (números de telefone). Responsável por iterar os contatos, verificar validade, enviar mensagens de múltiplos tipos e registrar o status de cada envio. Suporta dual-mode de browser (WAPI/Selenium e WPP/WebView2) e multi-conta.

## Responsabilidades

- Receber e validar a configuração de campanha (`WASenderSingleTransModel`) 🟢
- Configurar seleção e rotação de contas (multi-conta, load balance por `usedCount`) 🟢
- Verificar block list antes de cada envio 🟢
- Verificar validade do número WA (quando filterNumbers ativo) 🟢
- Aplicar normalização especial por país (BR/55, CI/225, AR/54) 🟢
- Verificar autenticação da conta antes de cada mensagem 🟢
- Enviar mensagens de múltiplos tipos: texto, mídia, áudio, vídeo, sticker, localização, contato vCard, enquetes 🟢
- Substituir Key Markers (`{{campo}}`) pelos dados do contato 🟢
- Aplicar delays configuráveis (entre mensagens, após N envios) 🟢
- Suportar Pause / Stop em tempo real 🟢
- Gerar relatório HTML ao final da campanha 🟢
- Atualizar agendamento no SQLite quando executado via Schedule 🟢

## Interface

### Entrada — `WASenderSingleTransModel`
| Campo | Tipo | Descrição |
|---|---|---|
| `contactList` | `List<ContactModel>` | Alvos do envio (número, nome, parâmetros extras) |
| `messages` | `List<MesageModel>` (5 slots) | Mensagens a enviar (null = slot vazio) |
| `settings` | `SingleSettingModel` | Configurações de delay |
| `selectedAccounts` | `List<ConnectedAccountModel>` | Contas WA ativas (modo WPP) |
| `swipeAccountAfterMessages` | `int` | Troca de conta a cada N envios |
| `IsRotateMessages` | `bool` | Envia UMA mensagem aleatória vs todas em sequência |
| `isSafeMode` | `bool` | Só envia para contatos com chat existente |
| `friendlyNumbers` | `List<string>` | Números camuflagem anti-spam |
| `sendTofriendlyNumbersAfterMessages` | `int` | Frequência de inserção de friendly numbers |
| `CampaignName` | `string` | Nome exibido no relatório |
| `generalSettingsModel` | `GeneralSettingsModel` | Configurações globais (browserType, etc.) |

### `SingleSettingModel`
| Campo | Tipo | Descrição |
|---|---|---|
| `delayAfterMessages` | `int` | Pausa após cada N envios |
| `delayAfterMessagesFrom` | `int` | Mínimo do delay de pausa (segundos) |
| `delayAfterMessagesTo` | `int` | Máximo do delay de pausa (segundos) |
| `delayAfterEveryMessageFrom` | `int` | Delay mínimo entre mensagens de um contato |
| `delayAfterEveryMessageTo` | `int` | Delay máximo entre mensagens de um contato |

### Saída — `SendStatusEnum` por contato
`Success` | `Failed` | `BlockListed_Ignored` | `SafeMode_Ignored` | `ContactNotFound` | `LoggedOut`

## Regras de Negócio

- **RN-002** Número normalizado antes do envio: remove `+`, espaço, hífen 🟢
- **RN-003** Brasil (55), Costa do Marfim (225) e Argentina (54): `queryExists()` corrige formato antes do envio 🟢
- **RN-004** Block list tem prioridade sobre todos os filtros 🟢
- **RN-005** Safe Mode: `getChat(number)` antes de cada envio; ContactNotFound → skip 🟢
- **RN-008** FriendlyNumbers intercalados a cada N contatos reais na lista 🟢
- **RN-009** Load balancing multi-conta: sempre atribui conta com menor `usedCount` 🟢
- **RN-013** `IsRotateMessages=true` → seleciona UMA mensagem aleatória; `false` → envia todas em sequência 🟢
- Números com sufixo `@uid` pulam verificação de status WA 🟢
- Delay aleatório entre mensagens: `getRandom(delayFrom * 1000, delayTo * 1000)` ms 🟢
- ⚠️ Bug: `delayAfterMessages` usa `From*1000` para ambos min e max — delay fixo em vez de range 🟢 (bug confirmado)
- Autenticação dupla-verificada antes de cada mensagem no modo WPP (isAuthenticated → isWPPinjected fallback) 🟢
- WPP injection verificada e reaplicada se necessário a cada iteração de conta 🟢

## Fluxo Principal (doStartWork)

1. **Atribuição de contas** (WPP apenas): para cada contato, calcula `Min(usedCount)` → atribui conta; após `swipeAccountAfterMessages`, incrementa `usedCount` e recalcula
2. **Loop por contato:**
   a. Verificar `IsPaused` → `while(IsPaused) await 1s`
   b. Verificar `IsStopped` → `return`
   c. Obter WebView2 correto pelo `senderId`
   d. Verificar/injetar WPP script
   e. Normalizar número (remove `+`, espaço, hífen)
   f. Verificar `blockList` → `BlockListed_Ignored`
   g. Normalização especial por país (55, 225, 54) → `queryExists()`
   h. Verificar `@uid` → bypass de validação
   i. `SafeMode=true` → `getChat(number)` → `SafeMode_Ignored` se false
   j. Verificar autenticação → `LoggedOut` se false
   k. Selecionar mensagem(ns): rotate vs all
   l. Para cada mensagem → `SendMessageSync()`
   m. Aplicar delay após `delayAfterMessages` envios
   n. Atualizar status: `Success` / `Failed`
3. `campaign_completed()` → gerar HTML report → abrir no browser padrão

## Fluxo — SendMessageSync

Para cada arquivo em `mesageModel.files`:
- `media` (imagem/doc): `ReadAllBytes` → base64 → `SendAttachment()` ou `SendVideo()`
- `.mp4`: `contentType = video/mp4` → `SendVideo()`
- `.ogg`: remapeia para `audio/mp3` base64 → `SendAudio()`
- `audio`: `sendAudioFile()`
- `videoNote` (vídeo bolha): `data:video/mp4;base64,...` → `sendVideoNote()`
- `sticker`: `sendSticker()`
- `location`: `SendLocationMessage(lat, lng, name, address, url)`
- `contact` (vCard): `SendsendVCardContactMessage(number, name)`

Após arquivos — texto principal:
- Se contém URL e `!disableLinkPreview` → `sendTextMessageWithPreview()`
- Senão → `SendMessage()`

Polls (cada poll em `mesageModel.polls`):
- `sendCreatePollMessageToNumber(poll)` → delay 500ms entre polls

## Fluxos Alternativos

- **`IsStopped=true`**: loop interrompido imediatamente → **relatório HTML É gerado** (btnStartClick chama `campaign_completed()` após `doStartWork()` independente do motivo de parada) 🟢 [Revisão: corrigido — spec anterior incorreta]
- **Campanha via agendamento**: `schedulesModel != null` → após `campaign_completed()`, `UpdateScheduleCompleted(scheduleId)` + fecha app
- **Browser WAPI (tipo 1)**: substitui todas as chamadas WPP por WAPI, sem multi-conta
- **`filterNumbersBeforeSendingMessage=true`**: abre `QuickFilter` antes de iniciar → lista filtrada retorna via `returnFromQuickFilter()`
- **`attachWithMainMessage=true`**: arquivo enviado junto com texto principal em vez de separado

## Dependências

- `WAPIHelper.dll` — envio e JS injection (WAPI mode) 🟢
- `WPPHelper.dll` — envio e WPP injection (WebView2 mode) 🟢
- `ProjectCommon.ReplaceKeyMarker()` — substituição de `{{campo}}` nos textos 🟢
- `Config.getAllBlockListes()` — lista de números bloqueados 🟢
- `AutomationCommon.GenerateReport()` — geração do relatório HTML 🟢
- `SqLiteBaseRepository.UpdateScheduleCompleted()` — ao executar agendamento 🟢
- `Logger("RunSingle")` — logging de debug por arquivo de texto 🟢

## Requisitos Não Funcionais

| Tipo | Requisito inferido | Evidência | Confiança |
|---|---|---|---|
| Performance | Delay mínimo entre mensagens configurável (0+s) | `SingleSettingModel.delayAfterEveryMessageFrom` | 🟢 |
| Performance | Timeout de inicialização WA: timer 1s × indefinido | `timerInitChecker.Interval = 1000` | 🟢 |
| Confiabilidade | Pausa/Stop em tempo real sem perda de progresso do relatório | `IsPaused`, `IsStopped` flags + `item.logged` | 🟢 |
| Segurança | Verificação de licença na abertura de cada campanha | `CheckForActivationInternal()` via BackgroundWorker | 🟢 |
| Disponibilidade | Re-injeção automática de WPP se perdida entre envios | `isWPPinjected` check a cada iteração | 🟢 |

## Critérios de Aceitação

```gherkin
Dado que o usuário configurou uma campanha com 3 contatos e 2 mensagens
  E a conta WA está inicializada (InitStatusEnum.Initialised)
  E nenhum número está na block list
Quando o usuário clica em "Start Campaign"
Então o sistema envia as 2 mensagens para cada um dos 3 contatos em sequência
  E o relatório HTML mostra 3 entradas com status "Success"
  E o relatório é aberto automaticamente no browser padrão

Dado que o usuário configurou uma campanha com contato na block list
Quando o sistema processa esse contato
Então o envio é pulado
  E o status do contato é "BlockListed_Ignored" no relatório

Dado que Safe Mode está ativo
  E o número-alvo não tem histórico de chat com a conta remetente
Quando o sistema processa esse contato
Então o envio é pulado com status "SafeMode_Ignored"

Dado que a conta WA deslogou durante o envio
Quando o sistema detecta `isAuthenticated=false` para um contato
Então esse contato recebe status "LoggedOut"
  E o loop continua para o próximo contato

Dado que a campanha foi pausada com materialButton1
Quando o usuário clica em "Start" novamente
Então o envio retoma do próximo contato não processado
```

## Prioridade (MoSCoW)

| Requisito | MoSCoW | Justificativa |
|---|---|---|
| Loop de envio com block list + safe mode | Must | Caminho crítico de toda campanha |
| Envio de texto simples | Must | Tipo mais básico de mensagem |
| Normalização de número | Must | Sem isso, número inválido quebra o WA |
| Pause / Stop em tempo real | Must | Sem controle de fluxo, usuário fica preso |
| Relatório HTML | Must | Feedback essencial após campanha |
| Envio de mídia (imagem, vídeo, doc) | Must | Funcionalidade core esperada |
| Multi-conta com load balance | Should | Importante mas funciona com 1 conta |
| FriendlyNumbers anti-ban | Should | Mitiga ban mas não é obrigatório |
| Enquetes (polls) | Should | Feature popular mas contornável |
| Normalização especial por país | Should | Necessário para BR, CI, AR |
| Rotate messages | Could | Útil mas raro na prática |
| Vídeo nota / Sticker / vCard | Could | Tipos de mídia avançados |
| Botões interativos | Won't | DEPRECATED — WA removeu suporte (v3.6) |

## Rastreabilidade de Código

| Arquivo | Função / Classe | Cobertura |
|---|---|---|
| `CodeHere/WASender/RunSingle.cs` | `RunSingle.doStartWork()` | 🟢 |
| `CodeHere/WASender/RunSingle.cs` | `RunSingle.SendMessageSync()` | 🟢 |
| `CodeHere/WASender/RunSingle.cs` | `RunSingle.campaign_completed()` | 🟢 |
| `CodeHere/WASender/SingleLauncher.cs` | `SingleLauncher.prepareCampaign()` | 🟢 |
| `CodeHere/WASender/AutomationCommon.cs` | `AutomationCommon.GenerateReport()` | 🟢 |
| `CodeHere/ProjectCommon/ProjectCommon.cs` | `ProjectCommon.ReplaceKeyMarker()` | 🟡 |
