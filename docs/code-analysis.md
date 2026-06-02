# Code Analysis — WA Cha
> Gerado pelo Reversa Archaeologist · 2026-06-02
> doc_level: completo

---

## Módulo: `main`

**Arquivos analisados:** `Program.cs`, `WaSenderForm.cs` (4366 linhas), `NewUI.cs`, `WaSenderBrowser.cs`, `Config.cs` (_Config)

**Complexidade:** 🔴 ALTA — WaSenderForm é uma God Class de 4366 linhas centralizando toda a lógica da UI e orquestração.

---

### 1. Fluxo de Controle Principal

#### `Program.Main` → `WaSenderForm`
- `[STAThread]` → `Application.Run(new WaSenderForm(args))`
- Aceita `args[0]` como `ScheduleId` para execução direta de agendamento

#### `WaSenderForm.Form1_Load` — sequência de inicialização
```
_Config.KillChromeDriverProcess()   // limpa instâncias anteriores de chromedriver
init()                               // carrega idioma, esquema de cores, dropdown de idiomas
setTooltips()
CHeckForActivation()                 // se não ativado → abre Activate.cs e oculta main form
lblSection.Hide()
LoadDocument()                       // carrega Dashboard.html no webBrowser11
checkForPendingSchedules(false)      // verifica agendamentos pendentes → spawna ScheduleChecker.exe
  OR
runSchedule()                        // se ScheduleId foi passado via args
checkForInternalUpdate()             // async: verifica e baixa atualizações internas
Blink()                              // async: verifica nova versão no GitHub
```

#### `WaSenderForm.ValidateControls` — fluxo de envio Single
```
Coleta contacts do gridTargets
  └─ Normaliza número: remove "+", espaços
  └─ Coleta parameterModelList (colunas extras do Excel)
  └─ Valida via ContactModelValidator
Coleta settings (delays)
  └─ Valida via SingleSettingModelValidator
Coleta 5 messages via CheckAndSendtoMessageModel(txtMsg, grid, polls, buttons)
  └─ Valida via MesageModelValidator
Valida transação via WASenderSingleTransModelValidator
showValidationErrorIfAny()
  └─ SE válido → abre SingleLauncher.ShowDialog()
```

#### `WaSenderForm.ValidateControlsGroup` — fluxo de envio Group
```
Idêntico ao Single, mas usa GroupModel em vez de ContactModel
Validação via GroupModelValidator e WASenderGroupTransModelValidator
  └─ SE válido → abre GroupLauncher.ShowDialog()
```

#### `WaSenderForm.Body_MouseDown11` — dispatcher do dashboard
Mapeia `data-id` do HTML para abertura de formulários:
| data-id | Formulário aberto |
|---|---|
| GrabGroupMembers | GetGroupMember |
| WhatsAppAutoreplyBot | WaAutoReplyForm |
| ContactListGrabber | ContactGrabber |
| GoogleMagDataExtractor | GmExtractorForm |
| AutoGroupJoiner | GroupsJoiner |
| WhatsAppNumberFilter | NumberFilter |
| GrabActiveGroupMembers | GrabGroupActiveMembers |
| GrabChatList | GrabChatList |
| BulkAddGroupMembers | GroupMemberAdder |
| GroupFinder | GroupFinder |
| BulkGroupGenerator | GroupGenerator |
| WebsiteEmailMobileExtractor | WebScrapper |
| WhatsAppWarmer | Warmer(this) |
| WhatsAppWarmerGroup | Warmer(this, true) |
| PollReport | GetPollResults |
| SocialMediaExtractor | SocialMediaExtractor |
| Scheduler | AllSchedules |
| GroupLinkVerify | GroupLinkVerify |

---

### 2. Algoritmos e Lógica Não-Trivial

#### Normalização de número de telefone 🟢 CONFIRMADO
```csharp
MobileNumber = MobileNumber.Replace("+", "");
MobileNumber = MobileNumber.Replace(" ", "");   // espaço normal
MobileNumber = MobileNumber.Replace(" ", "");   // espaço não-quebrável (diferente!)
```
> Nota: dois Replace diferentes — um para ` ` e um para ` `.

#### Verificação de versão via GitHub 🟢 CONFIRMADO
```
URL: https://github.com/bracketsApps007/NewRepo/releases/download/1.0.0/productv.txt
Conteúdo: versão em Base64
Decodifica: Utils.Base64Decode(stream) → "3.7.x"
Compara: Version latestV > Version currentV → pisca label vermelho infinitamente
```

#### Auto-update interno 🟡 INFERIDO (HTTP não-seguro)
```
1. Consulta: https://github.com/.../internalupdateversion.txt (número inteiro)
2. SE remoto > generalSettingsModel.internalUpdateVersion:
   3. Baixa: http://shivjagar.in/update.zip (⚠️ HTTP sem TLS)
   4. Extrai para: Config.WAPIFolderFolder()
   5. Atualiza generalSettingsModel.internalUpdateVersion
   6. Salva GeneralSettings.json
```
> **🔴 LACUNA de segurança:** download via HTTP sem verificação de integridade (sem hash/assinatura).

#### Deduplicação de números 🟢 CONFIRMADO
```csharp
List<string> AllNumbers = gridTargets.Rows → Cells[0]
List<string> newList = AllNumbers.Distinct().ToList()
// Recarrega grid com lista deduplicada
```

#### Formatação de texto WhatsApp 🟢 CONFIRMADO
Insere marcadores nos pontos de seleção do texto:
| Botão | Marcador | Significado WA |
|---|---|---|
| Negrito | `*texto*` | Bold |
| Itálico | `_texto_` | Italic |
| Tachado | `~texto~` | Strikethrough |
| Citação | `> texto` | Blockquote |

#### ScheduleChecker inter-processo 🟢 CONFIRMADO
```csharp
// Spawna ScheduleChecker.exe com parâmetros JSON:
[colorScheme, "ScheduleChecker", "Running", texts..., appPath]
ProcessStartInfo(Actualpath + "\\ScheduleChecker.exe", sParams)
// Mata processo existente se forceRestart=true
```

#### NewUI — extração multi-query com counter 🟢 CONFIRMADO
```
inputs[] = lista de queries Google Maps
totalCounter = 0
loop: b.start(inputs[totalCounter].searchQuery)
  → b_on_DataItem_GoogleMap → addtoRow()
  → doCounerIncremet():
    totalCounter++
    SE inputs.Count > totalCounter → próxima query
    ELSE → fecha Browser
      SE materialCheckbox1.Checked → startcheckingEMailIds()
      ELSE → ChangeCampStatus(Finish)
```

---

### 3. Estruturas de Dados do Módulo

#### `WASenderSingleTransModel` 🟢 CONFIRMADO (uso inferido pela forma de uso)
| Campo | Tipo | Observação |
|---|---|---|
| `contactList` | `List<ContactModel>` | Alvos do envio |
| `messages` | `List<MesageModel>` | Array de 5 mensagens |
| `settings` | `SingleSettingModel` | Delays de envio |
| `friendlyNumbers` | `List<string>` | Números amigáveis (FriendlyNumbers feature) |
| `sendTofriendlyNumbersAfterMessages` | `int` | Intervalo para envio amigável |
| `validationFailures` | `IList<ValidationFailure>` | Erros do FluentValidation |

#### `WASenderGroupTransModel` 🟢 CONFIRMADO
| Campo | Tipo | Observação |
|---|---|---|
| `groupList` | `List<GroupModel>` | Grupos alvos |
| `messages` | `List<MesageModel>` | 5 mensagens |
| `settings` | `SingleSettingModel` | Delays |
| `validationFailures` | `IList<ValidationFailure>` | Erros |

#### `SingleSettingModel` 🟢 CONFIRMADO (por uso)
| Campo | Tipo | Observação |
|---|---|---|
| `delayAfterMessages` | `int` | Delay após N mensagens (segundos) |
| `delayAfterMessagesFrom` | `int` | Delay mínimo após mensagens |
| `delayAfterMessagesTo` | `int` | Delay máximo após mensagens |
| `delayAfterEveryMessageFrom` | `int` | Delay mínimo entre mensagens |
| `delayAfterEveryMessageTo` | `int` | Delay máximo entre mensagens |

#### `GeneralSettingsModel` 🟢 CONFIRMADO (campos usados)
| Campo | Tipo | Observação |
|---|---|---|
| `selectedLanguage` | `string` | Ex: "Portuguese.json" |
| `internalUpdateVersion` | `int` | Controla auto-update |
| `browserType` | `int` | 1 = WebView2, 2 = Selenium |
| `scollDelay` | `int` | Delay de scroll no Google Maps |

#### `_DataItem_GoogleMap` 🟢 CONFIRMADO (por uso em NewUI)
| Campo | Tipo |
|---|---|
| `Business_name` | string |
| `Phone` | string |
| `Review` | string |
| `Rating` | string |
| `Category` | string |
| `Address` | string |
| `Website_url` | string |
| `Email` | string |
| `Lat` | string |
| `Long` | string |
| `State` | string |
| `City` | string |

---

### 4. Feature Flags e Constantes

| Flag | Tipo | Efeito |
|---|---|---|
| `Strings.EnableButtons` | bool | Mostra/oculta painel de botões interativos WA |
| `Strings.Allow_Users_to_Change_Language` | bool | Mostra/oculta dropdown de idioma |
| `Strings.Blink_Version_Number_after_new_Version_available` | bool | Ativa verificação de nova versão |
| `settings.browserType == 1` | int | 1=WebView2 (oculta botões Accounts/Browser), 2=Selenium |

---

### 5. Bugs e Anomalias Identificados

| # | Arquivo | Linha aprox. | Tipo | Descrição |
|---|---|---|---|---|
| B001 | `WaSenderForm.cs` | ~3553 | 🔴 BUG | `fillGroupDetails`: referência incorreta `messages[2].polls` ao verificar `messages[3]` |
| B002 | `WaSenderForm.cs` | ~573 | 🔴 SEGURANÇA | Update via `http://shivjagar.in/update.zip` (HTTP sem TLS, sem hash) |
| B003 | `WaSenderForm.cs` | ~4082 | 🟡 CÓDIGO MORTO | `geterateButtons()` tem todos os branches comentados — botões não são renderizados visualmente, mas são armazenados |
| B004 | `WaSenderForm.cs` | todo | 🟡 DESIGN | God Class — 4366 linhas com lógica de UI, negócio e orquestração misturadas |
| B005 | `WaSenderForm.cs` | ~134-220 | 🟡 DUPLICAÇÃO | 10 handlers `browser[1-10]_DocumentCompleted` e `Body_MouseDown[1-10]` idênticos exceto referência |
| B006 | `WaSenderForm.cs` | ~3739 | 🟡 RECURSO | `materialButton35_Click` abre `WaSenderBrowser`, mas verifica `Utils.waSenderBrowser != null` sem fazer nada no branch true |

---

### 6. Dependências do Módulo `main`

Depende de: `messaging`, `scheduling`, `extraction`, `groups`, `automation`, `accounts`, `numbers`, `security-licensing`, `core`

É o hub central — todos os outros módulos recebem referência de `WaSenderForm` como `_mainForm`.

---

---

## Módulo: `messaging`

**Arquivos analisados:** `SingleLauncher.cs`, `RunSingle.cs` (2249 linhas), `GroupLauncher.cs` (inferido analógico), `RunGroup.cs` (inferido analógico)

**Complexidade:** 🔴 ALTA — RunSingle é o motor de envio com 2249 linhas, dual-mode, async, com múltiplos algoritmos críticos.

---

### 1. Arquitetura do Módulo

```
WaSenderForm
  └─ SingleLauncher (configuração pré-campanha)
       └─ RunSingle (motor de execução)
            ├─ WAPI path (browserType=1): Selenium + ChromeDriver + wapi.js
            └─ WPP path  (browserType=2): WebView2 + WPPHelper + WPP injection
```

---

### 2. Fluxo de Execução de Campanha Single (`doStartWork`)

#### Fase 1 — Atribuição de Contas (browserType=2 apenas)
```
Para cada contato:
  MinUsage = accounts.Min(x => x.usedCount)
  account = accounts.OrderBy(ID).Where(usedCount == MinUsage).First()

  SE switchCounter < swipeAccountAfterMessages:
    contact.senderName = account.sessionName
    switchCounter++
  ELSE:
    account.usedCount++
    recalculate min
    assign new account
    switchCounter = 1
```
> 🟢 CONFIRMADO — algoritmo de balanceamento de carga por menor uso de conta.

#### Fase 2 — Para cada contato na lista
```
1. Verifica pausa/stop (IsPaused loop, IsStopped return)
2. Obtém WebView2 correto pelo senderId (browserType=2)
3. Verifica/injeta WPP script se necessário
4. Normaliza número (remove +, espaço, hífen)
5. Verifica block list → BlockListed_Ignored
6. Normalização especial por país:
   - StartsWith("55") → Brasil → WAPIHelper/WPPHelper.queryExists()
   - StartsWith("225") → Costa do Marfim → queryExists()
   - StartsWith("54") → Argentina → queryExists()
7. SafeMode: getChat() → IsAvailableinchat → SafeMode_Ignored
8. Verifica autenticação → LoggedOut
9. Seleciona mensagem:
   SE IsRotateMessages → random.Next(messages.Count)
   ELSE → itera todas as mensagens da lista
10. SendMessageSync() para cada mensagem
11. delay após N mensagens (settings.delayAfterMessages)
12. Atualiza status: Success/Failed
```

#### Fase 3 — `SendMessageSync` (despachante de tipos)
```
Para cada arquivo no mesageModel.files:
  tipo "media":
    ext ".mp4" → SendVideo (com/sem caption, com/sem attachWithMain)
    ext ".ogg" → SendAudio (OGG para audio/mp3 base64)
    outros     → SendAttachment
  tipo "audio"     → sendAudioFile
  tipo "videoNote" → sendVideoNote (data:video/mp4;base64)
  tipo "sticker"   → sendSticker
  tipo "location"  → SendLocationMessage (lat, lng, name, address, url)
  tipo "contact"   → SendsendVCardContactMessage (number, name)

Após arquivos — texto principal:
  SE mensagem contém URL:
    SE !disableLinkPreview → sendTextMessageWithPreview()
    ELSE → SendMessage()
  ELSE → SendMessage() (só se texto não vazio)

Polls:
  Para cada poll → sendCreatePollMessageToNumber()

Delay entre tipos: getRandom(delayAfterEveryMessageFrom, delayAfterEveryMessageTo) * 1000ms
```

---

### 3. Algoritmos Críticos

#### Conversão de arquivo para base64 🟢 CONFIRMADO
```csharp
Byte[] bytes = File.ReadAllBytes(file.filePath);
String filebase64 = Convert.ToBase64String(bytes);
string contentType = MimeMapping.GetMimeMapping(file.filePath);
// .mp4 → contentType = "video/mp4" (override)
// .apk → "application/vnd.android.package-archive" (override)
// .ogg → replace "application/octet-stream" por "audio/mp3"
string fullBase64 = "data:" + contentType + ";base64," + filebase64;
```

#### FriendlyNumbers — inserção de números camuflagem 🟢 CONFIRMADO
```
// Na SingleLauncher.prepareCampaign():
chunks = contactList.Chunk(friendlyListSendAfter)
newList = []
FOR EACH chunk:
  newList.AddRange(chunk)          // N contatos reais
  FOR EACH fNumber in friendlyList:
    newList.Add(FriendlyContact)   // +M contatos amigáveis
// Resultado: [real×N, friendly×M, real×N, friendly×M, ...]
```
> **Propósito:** intercalar números "amigáveis" entre os números de campanha para evitar detecção de spam pelo WhatsApp.

#### Key Marker Replacement 🟢 CONFIRMADO
```csharp
string NewMessage = ProjectCommon.ReplaceKeyMarker(mesageModel.longMessage, item.parameterModelList);
```
> Substitui marcadores `{{NomeColuna}}` pelo valor da coluna correspondente do Excel/parâmetros do contato.

#### Autenticação dupla-verificação (browserType=2) 🟢 CONFIRMADO
```
isAuthenticated = WPPHelper.isAuthenticated(wv)
SE isAuthenticated == false:
  iswpAvailable = WPPHelper.isWPPinjected(wv)
  SE iswpAvailable: isAuthenticated = true  // WPP injetado = considera autenticado
```

---

### 4. Enums de Status

#### `SendStatusEnum` 🟢 CONFIRMADO
| Valor | Significado |
|---|---|
| `Available` | Número verificado como disponível no WA |
| `Success` | Mensagem enviada com sucesso |
| `Failed` | Erro durante o envio |
| `BlockListed_Ignored` | Número na block list — ignorado |
| `SafeMode_Ignored` | Safe mode ativo — número não está em chat existente |
| `ContactNotFound` | Número não válido no WhatsApp |
| `LoggedOut` | Conta deslogada durante o envio |

#### `InitStatusEnum` 🟡 INFERIDO
| Valor | Significado |
|---|---|
| `NotInitialised` | Browser não iniciado |
| `Initialising` | Aguardando QR code / carregamento |
| `Initialised` | WhatsApp Web carregado e pronto |
| `Unable` | Falha na inicialização |
| `Stopped` | Sessão interrompida |

#### `CampaignStatusEnum` 🟡 INFERIDO
| Valor | Significado |
|---|---|
| `NotStarted` | Campanha configurada, não iniciada |
| `Running` | Enviando mensagens |
| `Paused` | Pausada (loop while(IsPaused)) |
| `Finish` | Concluída |
| `Stopped` | Interrompida pelo usuário |
| `GettingEmailIds` | Fase de extração de e-mail (NewUI) |

---

### 5. Pre-launch: SingleLauncher

| Configuração | Campo | Tipo | Observação |
|---|---|---|---|
| Nome da campanha | `CampaignName` | string | Livre |
| Modo de mensagens | `IsRotateMessages` | bool | Enviar todas vs rodar aleatório |
| Modo seguro | `isSafeMode` | bool | Só envia para chats existentes |
| Contas selecionadas | `selectedAccounts` | List<ConnectedAccountModel> | Multi-conta (browserType=2) |
| Rotação de contas | `swipeAccountAfterMessages` | int | A cada N msgs troca de conta |
| FriendlyNumbers | `friendlyNumbers` + `sendTofriendlyNumbersAfterMessages` | List<string> + int | Camuflagem anti-spam |

---

### 6. Bugs e Anomalias do Módulo `messaging`

| # | Arquivo | Linha | Tipo | Descrição |
|---|---|---|---|---|
| B007 | `RunSingle.cs` | ~2019 | 🟡 BUG LÓGICO | `delayAfterMessages` usa `delayAfterMessagesFrom` como destino: `getRandom(From*1000, From*1000)` — delay fixo em vez de range |
| B008 | `RunSingle.cs` | todo | 🟡 DESIGN | Dois métodos quase idênticos: `SendMessage` (sync/BackgroundWorker, legado) e `SendMessageSync` (async, atual) — o primeiro pode ser removido |
| B009 | `RunSingle.cs` | ~1640 | 🟡 DELAY | `delayAfterMessages` usa `From` no lugar de `To` — `getRandom(From*1000, From*1000)` = sem aleatoriedade |
| B010 | `RunSingle.cs` | ~511 | 🟡 VERIFICAÇÃO | `mesageModel.buttons.Count()` sem null-check pode lançar NullReferenceException se buttons==null |

---

## Módulo: `scheduling`

**Arquivos analisados:** `ScheduleSingle.cs`, `AllSchedules.cs`, `ScheduleChecker/ScheduleChecker.cs`, `ProjectCommon/PCUtils.cs`

**Complexidade:** 🟡 MÉDIA — dois processos separados (WASender + ScheduleChecker) comunicando via SQLite e args JSON.

---

### 1. Arquitetura do Módulo

```
WASender.exe
  ├─ ScheduleSingle.cs     ← Dialog de criação/edição de agendamento
  ├─ AllSchedules.cs       ← Grid de gestão de agendamentos
  └─ PCUtils.checkSchedule() ← Leitura + marcação MISSED

ScheduleChecker.exe (processo separado)
  └─ ScheduleChecker.cs    ← Timer 1s → spawna WASender.exe com ScheduleId
```

**Comunicação:** SQLite (`db.db`) como barramento compartilhado entre os dois processos.

---

### 2. Fluxo de Criação de Agendamento

```
ScheduleSingle.materialButton1_Click:
1. Valida data > DateTime.Now
2. Valida gap ≥ 10 min com outros schedules PENDING
3. Serializa campanha para JSON (WASenderSingleTransModel ou GroupTransModel)
4. INSERT ou UPDATE no SQLite (SqLiteBaseRepository)
5. waSenderForm.scheduleAdded(true) → spawna ScheduleChecker.exe
```

#### Regra dos 10 minutos 🟢 CONFIRMADO
```csharp
var diffOfDates = datetime - item.scheduleDatetime;
if (diffOfDates.TotalMinutes < 10 && diffOfDates.TotalMinutes > 0)
    isEarly = true;
```

---

### 3. Loop do ScheduleChecker (processo separado)

**Timer:** 1 segundo

```
schedulerTimer_Tick:
1. checkSchedule() → busca todos PENDING/COMPLETED/MISSED
2. Allpendings = status == "PENDING" && scheduleDatetime <= DateTime.Now
3. AllpendingsOnly = status == "PENDING" && scheduleDatetime > DateTime.Now

SE closestDate existe:
  → calcula e exibe countdown (dias, horas, minutos)

SE Allpendings.Count >= 1:
  SE WaSender.exe NÃO está rodando:
    → spawn: WaSender.exe {scheduleId}
  ELSE:
    → MessageBox "já rodando" (exibe só 1x via WarningShowm)

SE Allpendings == 0 AND AllpendingsOnly == 0:
  → Application.Exit() — sem agendamentos, encerra sozinho
```

---

### 4. PCUtils.checkSchedule — Marcação de MISSED 🟢 CONFIRMADO

```csharp
var diffOfDates = today - item.scheduleDatetime;
if ((mins > 3) && (item.status == "PENDING"))
{
    updatescheduleStatus(item.Id, "MISSED");
}
```
> **Janela de 3 minutos**: se o PC estava desligado ou o ScheduleChecker não rodava, o agendamento é marcado MISSED após 3 minutos do horário previsto.

---

### 5. Entidade `SchedulesModel` 🟢 CONFIRMADO

| Campo | Tipo | Valores | Descrição |
|---|---|---|---|
| `Id` | string | GUID | Identificador único |
| `ScheduleName` | string | — | Nome dado pelo usuário |
| `JsonString` | string | JSON | Campanha serializada (Single ou Group) |
| `Type` | string | "SINGLE", "GROUP" | Tipo de campanha |
| `day`, `month`, `year` | int | — | Data do agendamento |
| `hour`, `minutes` | int | — | Hora do agendamento |
| `scheduleDatetime` | DateTime | construído | `new DateTime(year, month, day, hour, minutes, 0)` |
| `status` | string | "PENDING", "RUNNING", "COMPLETED", "MISSED" | Estado do agendamento |
| `result` | string | HTML | Relatório gerado após conclusão |
| `justUpdated` | bool | — | Flag de atualização recente |

---

### 6. Operações por Status no AllSchedules

| Status | Edit | Report | Clone | SendNow | Delete |
|---|---|---|---|---|---|
| PENDING | ✅ | — | ✅ | ✅ | ✅ |
| RUNNING | — | — | ✅ | — | ✅ |
| COMPLETED | — | ✅ | ✅ | — | ✅ |
| MISSED | — | — | ✅ | — | ✅ |

---

### 7. ScheduleChecker — Detalhes do Processo

- **Auto-start Windows:** registra no Registry `SOFTWARE\Microsoft\Windows\CurrentVersion\Run`
- **Parâmetros recebidos:** JSON array de strings localizadas para i18n no processo separado
- **Minimiza para tray** (NotifyIcon) quando o usuário clica no X
- **Ícone dinâmico:** detecta tema claro/escuro via Registry para trocar ícone
- **Path do WASender:** recebido via args[11] — hardcoded fallback: `C:\Program Files (x86)\TrendingApps\WaSenderSetUp`

### 8. Bugs e Anomalias do Módulo `scheduling`

| # | Arquivo | Tipo | Descrição |
|---|---|---|---|
| B011 | `ScheduleChecker.cs` | 🔴 BUG | Path fallback hardcoded: `C:\Program Files (x86)\TrendingApps\WaSenderSetUp` — falha se instalado em outro local |
| B012 | `PCUtils.cs` | 🟡 DESIGN | Janela MISSED de apenas 3 minutos é muito curta para PCs com boot lento |
| B013 | `ScheduleChecker.cs` | 🟡 DESIGN | `schedules` é carregado uma única vez na primeira tick, nunca atualizado — novos agendamentos criados após o início do ScheduleChecker não são detectados |

---

## Módulo: `extraction`

**Arquivos analisados:** `ContactGrabber.cs`, `EmailExtractor.cs`, `HTTPScraper.cs`, `WebScrapper.cs`, `BusinessExtractor.cs` (inferido), `GmExtractorForm.cs` (via NewUI), `SocialMediaExtractor.cs` (inferido), `GrabChatList.cs` (inferido), `GrabGroupActiveMembers.cs` (inferido), `GoogleCSVGenerator.cs` (inferido)

**Complexidade:** 🔴 ALTA — 10 extratores com fontes distintas (WA Web, Google Maps, web scraping, social media).

---

### 1. Mapa de Extratores

| Extrator | Fonte | Dados extraídos | Tecnologia |
|---|---|---|---|
| `ContactGrabber` | WhatsApp Web | Contatos salvos | WAPI/WPP |
| `BusinessExtractor` | WhatsApp Web | Perfis de negócio WA | WAPI/WPP |
| `GmExtractorForm` / `NewUI` | Google Maps | Nome, tel, reviews, endereço, website, lat/lng, e-mail | Browser automation |
| `EmailExtractor` | Websites | E-mail (mailto: ou página de contato) | HTTP + Regex |
| `WebScrapper` | Websites | E-mail e telefone | HtmlAgilityPack + Regex |
| `SocialMediaExtractor` | Instagram, Facebook, LinkedIn, Twitter | Perfis sociais | Browser automation |
| `GrabChatList` | WhatsApp Web | Lista de chats | WAPI/WPP |
| `GrabGroupActiveMembers` | WhatsApp Web | Membros ativos nos grupos | WAPI/WPP |
| `GrabGroupLinks` | Web (buscas) | Links de convite de grupos WA | HTTP scraping |
| `GoogleCSVGenerator` | Google Maps data | CSV formatado para Google Contacts | EPPlus |

---

### 2. `HTTPScraper` — Infraestrutura de Scraping 🟢 CONFIRMADO

```
GetPageAsync(url) — async HTTP GET
  TLS 1.0/1.1/1.2, UserAgent Chrome 67, Timeout 7000ms, MaxRedirects 15

GetPage(url) — sync HTTP GET
GetPage(url, postData) — sync HTTP POST

ParseHTML(html, regexTemplate) — Regex.Match all → List<string[]> de groups
ClearString(html) — strip \n \r \t espaços duplos → texto limpo
```

> **Nota:** UserAgent `Chrome/67.0.3396.99` é de 2018 — pode ser bloqueado por sites modernos.

---

### 3. `EmailExtractor` — Algoritmo de 2 Estágios 🟢 CONFIRMADO

```
GetEmailAsync(url):
1. Forçar HTTP (substitui https → http)
2. HTTPScraper.GetPageAsync(url)
3. ClearString(html)
4. Regex: mailto: com/sem ?subject

SE encontrou mailto:
  → FindCorrectEmail() → retorna primeiro e-mail não-filtrado

SE NÃO encontrou:
  5. Regex: href=... → busca links
  6. Para cada link que contém keywords de contato:
     ["contact","contactus","contacty","kontakt","conta","contacts","cont","contact_us"]
  7. Visita a página de contato (evita URLs de assets .css .ico .woff .svg .pdf .png .jpg .js)
  8. Regex: email pattern → retorna e-mail
```

#### `FindCorrectEmail` — filtro de e-mails inválidos 🟢 CONFIRMADO
Descarta e-mails que contêm:
`@mail.com`, `@email.com`, `example`, `.jpg`, `.gif`, `.io`, `.tri`, `javascript`, `.png`, `esempio`

> **Problema:** Timer de 5000ms é criado mas nunca aborta a request — timeout inefetivo.

---

### 4. Fontes de Dados por Tecnologia

#### Via WAPI/WPP (WA Web):
- Contatos, business profiles, chats, membros de grupos
- Padrão: inicializa browser WA → inject → chama WAPIHelper ou WPPHelper

#### Via Browser Automation (Google Maps):
- `NewUI.cs` usa `Browser` component
- Scroll automático para carregar mais resultados
- Extração por eventos `on_DataItem_GoogleMap`
- Pós-extração: scraping assíncrono de e-mail de cada website

#### Via HTTP/HtmlAgilityPack:
- WebScrapper: recursividade controlada por `checSublinks` e `depth`
- EmailExtractor: HTTP direto sem browser headless

---

### 5. Bugs e Anomalias do Módulo `extraction`

| # | Arquivo | Tipo | Descrição |
|---|---|---|---|
| B014 | `EmailExtractor.cs` | 🔴 BUG | `Url.Replace("https:", "http:")` — força HTTP, falha em sites HTTPS-only |
| B015 | `EmailExtractor.cs` | 🟡 DESIGN | Timer de 5000ms não cancela a request — timeout não funciona |
| B016 | `HTTPScraper.cs` | 🟡 DESIGN | UserAgent Chrome 67 (2018) — pode ser bloqueado |
| B017 | `EmailExtractor.cs` | 🟡 DESIGN | `goto end_IL_0259` — uso de goto em C# moderno, indica código gerado/legado |

---

## Módulo: `groups`

**Arquivos analisados:** `GroupFinder.cs`, `GroupGenerator.cs`, `GroupsJoiner.cs`, `GroupLinkVerify.cs`, `GroupMemberAdder.cs`, `GrabGroupLinks.cs`, `GetGroupMember.cs`, `GrabGroupActiveMembers.cs`, `ChooseGroup.cs` (inferidos por padrão do sistema)

**Complexidade:** 🟡 MÉDIA — 8 ferramentas de gestão de grupos, todas usando browser WA.

---

### 1. Ferramentas de Grupos

| Ferramenta | Função |
|---|---|
| `GetGroupMember` | Extrai membros de um grupo WA |
| `GrabGroupActiveMembers` | Filtra membros que enviaram mensagens recentemente |
| `GrabGroupLinks` | Coleta links de convite de grupos da web |
| `GroupsJoiner` | Entra automaticamente em grupos via link de convite |
| `GroupFinder` | Busca grupos no WA por nome/keyword |
| `GroupGenerator` | Cria grupos em massa no WA |
| `GroupMemberAdder` | Adiciona membros em massa a grupos |
| `GroupLinkVerify` | Verifica validade de links de convite em lote |
| `ChooseGroup` | Seletor de grupo (usado por SendGroup) |

---

### 2. Padrão Comum das Ferramentas de Grupos 🟡 INFERIDO

Todas seguem o mesmo padrão de RunSingle:
```
1. initWA() ou initWABrowser() — inicializa browser
2. timerInitChecker — poll de 1s até WA carregado
3. BackgroundWorker → loop sobre lista de grupos/ações
4. WAPIHelper ou WPPHelper chamada correspondente
5. Export para Excel via EPPlus
```

---

## Módulo: `automation`

**Arquivos analisados:** `WaAutoReplyForm.cs`, `Warmer.cs`, `RunWarmer.cs`, `AddRule.cs`, `KeyMarker.cs`, `GetPollResults.cs` (inferidos)

**Complexidade:** 🟡 MÉDIA

---

### 1. Componentes de Automação

| Componente | Função |
|---|---|
| `WaAutoReplyForm` | Bot de auto-resposta com regras por palavra-chave |
| `Warmer` / `RunWarmer` | Aquecimento de conta — envia mensagens entre números amigáveis |
| `AddRule` | Cria regras de auto-resposta (trigger → resposta) |
| `KeyMarker` | Gerencia marcadores de personalização `{{campo}}` |
| `GetPollResults` | Extrai resultados de enquetes WA |

---

### 2. Warmer — Lógica de Aquecimento de Conta 🟡 INFERIDO

```
Warmer simula atividade humana:
  - Envia mensagens entre uma lista de números "amigos"
  - Delay randômico entre envios
  - Objetivo: evitar que conta nova seja banida por WA
  - Modo individual (Warmer(this)) e grupo (Warmer(this, true))
```

---

### 3. Auto-Reply — Lógica de Regras 🟡 INFERIDO

```
WaAutoReplyBot.WaAutoReplyForm:
  - Monitora mensagens recebidas via WA Web
  - Para cada mensagem: verifica regras (trigger palavra-chave)
  - SE match → envia resposta configurada
  - Regras armazenadas no SQLite via AddRule
  - Suporte a KeyMarkers nas respostas ({{nome}}, {{RANDOM}}, etc.)
```

---

## Módulo: `accounts`

**Arquivos analisados:** `AccountSettings.cs`, `AddAccount.cs`, `ManageAccounts.cs`, `BlockList.cs`, `SelectLabel.cs`, `WaSenderBrowser.cs` (parcial)

**Complexidade:** 🟡 MÉDIA

---

### 1. Gestão de Sessões (browserType=2)

```
ManageAccounts → lista sessões do SQLite
AddAccount → adiciona sessão com nome
AccountSettings → configura parâmetros da conta
WaSenderBrowser → abre abas de WebView2 por sessão

SQLite tabela de sessões:
  ID, sesionID (GUID), sessionName, isDefault
```

### 2. BlockList 🟢 CONFIRMADO (por uso em RunSingle)
```
Config.getAllBlockListes() → lista de números bloqueados
Números na block list são ignorados com status BlockListed_Ignored
```

---

## Módulo: `numbers`

**Arquivos analisados:** `FriendlyNumbers.cs`, `GenerateNumbers.cs`, `NumberFilter.cs`, `QuickFilter.cs`, `CountryCodeInput.cs`, `PasteNumber.cs`, `GenerateRandomNames.cs`

**Complexidade:** 🟢 BAIXA

---

### 1. Ferramentas de Números

| Ferramenta | Função |
|---|---|
| `FriendlyNumbers` | Configura lista de números amigáveis e intervalo de inserção |
| `GenerateNumbers` | Gera sequências de números por país/prefixo |
| `NumberFilter` / `QuickFilter` | Verifica se números estão no WhatsApp (filter antes do envio) |
| `CountryCodeInput` | Adiciona código de país em lote a todos os números |
| `PasteNumber` | Cola lista de números do clipboard |
| `GenerateRandomNames` | Gera nomes aleatórios para personalização |

---

## Módulo: `security-licensing`

**Arquivos analisados:** `Activate.cs`, `Security/FingerPrint.cs`, `WaSenderKeyGen/FingerPrint.cs`, `WaSenderKeyGen/Form1.cs`

**Complexidade:** 🟡 MÉDIA — sistema de licença por hardware fingerprint.

---

### 1. Fluxo de Ativação 🟢 CONFIRMADO (por uso)

```
Config.IsProductActive():
  SE não ativado → abre Activate.ShowDialog() → oculta main form

CheckForActivationInternal():
  browserType=1 → WAPIHelper.CheckExecutingAssembly()
  browserType=2 → WPPHelper.CheckExecutingAssembly()
  Lança exceção se não autorizado → retorna false
```

### 2. FingerPrint — Hardware Fingerprint

```
Coleta: CPU ID, Placa-mãe, Disco rígido, MAC address
Gera hash único do hardware
Chave de licença vinculada ao hardware → não transferível
WaSenderKeyGen (ferramenta interna) gera chaves baseadas no fingerprint
```

---

## Módulo: `core`

**Arquivos analisados:** `Config.cs` (ProjectCommon), `Storage.cs`, `DB/SqLiteBaseRepository.cs`, `Models/` (14 classes), `Validators/` (9 classes), `Utils.cs`, `StaticMethods.cs`, `Logger.cs`, `Strings.cs`, `ProjectCommon/PCUtils.cs`

**Complexidade:** 🟡 MÉDIA — infraestrutura sólida, bem organizada.

---

### 1. Camadas Core

#### `Config` (ProjectCommon) — Central de Configuração
```
GetSettings() → lê/retorna GeneralSettingsModel do arquivo JSON
GetGeneralSettingsFilePath() → %AppData%/WASender/settings.json
GetTempFolderPath() → pasta temp do app
WAPIFolderFolder() → pasta onde wapi.js/scriptnew.js estão
GetSysFolderPath() → pasta do sistema do app
IsProductActive() → verifica ativação da licença
getAllBlockListes() → lê lista de números bloqueados
AppName, SendingType (0 ou 1)
```

#### `SqLiteBaseRepository` — Repositório SQLite
```
Tabelas inferidas:
  - Sessions (ID, sesionID, sessionName, isDefault)
  - Schedules (Id, ScheduleName, JsonString, Type, day, month, year, hour, minutes, status, result)
  - BlockList (números bloqueados)
  - AutoReplyRules (trigger, resposta)
```

#### `Storage` — Constantes de UI
```
DocumentHtmlString — HTML base para WebBrowser poll/buttons
DocumentButtonStypeStrig — CSS inline para botões
```

#### `Strings` — Sistema de i18n
```
Strings carregadas de arquivo JSON de idioma (languages/*.json)
Strings.selectedLanguage → chave para carregar arquivo correto
Strings.AppName, AppIcon, SoftwareVersion — constantes globais
Feature flags: EnableButtons, Allow_Users_to_Change_Language, Blink_Version_Number_after_new_Version_available
```

#### `ProjectCommon.ReplaceKeyMarker` 🟢 CONFIRMADO
```csharp
// Substitui {{campo}} pelos valores do parameterModelList do contato
ReplaceKeyMarker(string message, List<ParameterModel> params)
// Também: ProjectCommon.injectWapi(driver) — injeta wapi.js no Selenium
```

#### `Utils` — Utilitários Globais
```
Driver — instância global do Selenium IWebDriver
waSenderBrowser — instância global do WaSenderBrowser
testClass — instância global de TestClass (eventos de parada)
SetDriver() — inicializa ChromeDriver/EdgeDriver
getRandom(min, max) — int aleatório no intervalo
isWaLoaded(driver) — verifica se WA Web está carregado
GetWebViewById, GetTabPageById, GetMainUCId — acessa WebView2 por sessão ID
selectFileForMessage — FileDialog para seleção de anexo
```

#### `Logger`
```
new Logger("modulo") — cria arquivo de log por módulo
logger.WriteLog(message) — append com timestamp
logger.Complete() — fecha o log
```

---

## Módulos Pendentes

Todos os módulos foram analisados. ✅ Pronto para as fases de Interpretação e Geração.
