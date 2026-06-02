# Motor de Browser (WAPI/WPP Abstraction Layer)
> SDD gerado pelo Reversa Writer · 2026-06-02
> Componentes: `WAPIHelper.dll` (externo) + `WPPHelper.dll` (externo) + `Browser.cs` + `WaSenderBrowser.cs` + `AutomationCommon.cs`

## Visão Geral
Camada de abstração entre a lógica de negócio do WA Chat e a API do WhatsApp Web. Dual-mode: **WAPI** usa Selenium com injeção de `wapi.js` no Chrome/Edge externo; **WPP** usa WebView2 embutido com injeção do WPP script. Toda ação de envio, extração e verificação passa por um desses dois helpers.

## Responsabilidades

- Inicializar browser (Selenium ou WebView2) com perfil WA 🟢
- Injetar script de automação (wapi.js ou WPP) na página WA Web 🟢
- Verificar se WA está carregado (`isWaLoaded` / `isWaInited`) 🟢
- Verificar autenticação da conta (`isAuthenticated`) 🟢
- Enviar mensagem de texto (simples, com link preview, com botões) 🟢
- Enviar mídia (vídeo, imagem, áudio, sticker, videoNote) 🟢
- Enviar localização (lat, lng, name, address, url) 🟢
- Enviar vCard de contato 🟢
- Enviar enquetes (polls) 🟢
- Navegar para chat de contato/grupo (`findChatLongSync`) 🟢
- Verificar existência de chat (`getChat`) 🟢
- Normalizar número por país (`queryExists`) 🟢
- Extrair dados de grupos e contatos 🟢

## Interface

### WAPI (browserType=1) — operações síncronas via Selenium IWebDriver

| Método | Parâmetros | Descrição |
|---|---|---|
| `SendMessage(driver, number, message)` | IWebDriver, string, string | Texto simples |
| `sendTextMessageWithPreview(driver, number, message, false)` | — | Texto com link preview |
| `SendVideo(driver, number, base64, caption, fileName, holder?)` | — | Vídeo/imagem/doc |
| `SendAudio(driver, number, base64, caption, holder?)` | — | Áudio OGG |
| `sendAudioFile(driver, number, base64)` | — | Arquivo de áudio |
| `sendVideoNote(driver, number, base64)` | — | Vídeo bolha |
| `sendStickerSync(driver, number, base64)` | — | Sticker |
| `SendLocationMessage(driver, number, lat, lng, name, addr, url)` | — | Localização |
| `SendsendVCardContactMessage(driver, number, phone, name)` | — | vCard |
| `sendCreatePollMessageToNumber(driver, number, poll)` | — | Enquete |
| `SendAttachment(driver, number, base64, fileName, caption)` | — | Documento |
| `IsWAPIInjected(driver)` → bool | — | Verifica se wapi.js foi injetado |
| `isAuthenticated(driver)` → bool | — | Conta logada? |
| `isWaLoaded(driver)` → bool | — | WA Web carregado? |
| `getChat(driver, number)` → bool | — | Chat existe? |
| `findChatLongSync(driver, number)` → Task<bool> | — | Navega para chat |
| `queryExists(driver, number)` → string | — | Normaliza número BR/CI/AR |
| `CheckExecutingAssembly()` | — | Valida licença |

### WPP (browserType=2) — operações assíncronas via WebView2

Métodos análogos aos WAPI com sufixo `Async` ou `Sync`:
`SendMessageSync`, `SendVideosync`, `SendAudioAsync`, `sendAudioFile`, `sendVideoNote`, `sendSticker`, `SendLocationMessage`, `SendsendVCardContactMessage`, `sendCreatePollMessageToNumberSync`, `SendAttachmentsync`, `sendTextMessageWithPreviewSync`, `isWaInited`, `isAuthenticated`, `isWPPinjected`, `isWPPinjectedAsync`, `InjectWapiSync`, `InjectWapi`, `getChatSync`, `findChatLongSync`, `queryExistsSync`, `CheckExecutingAssembly`

## Regras de Negócio

- Injeção WPP é verificada e reaplicada a cada iteração de contato 🟢
- WAPI: `IsWAPIInjected()` → se false, `ProjectCommon.injectWapi(driver)` 🟢
- WA carregado detectado via polling `timerInitChecker` (1s) 🟢
- `checkConnection()`: detecta alertas WA (`alert-phone`, `alert-computer`, "RETRY NOW") e clica 🟢
- `findChatLongSync` tentado 2x se retorna false (retry simples) 🟢
- ⚠️ WAPIHelper/WPPHelper são DLLs fechadas — lógica real de envio é opaca 🔴
- **Roadmap de stack (confirmado pelo usuário):** 🟡
  - Fase 1: WPP/WebView2 como padrão, WAPI/Selenium como legado
  - Fase 2: WABA (WhatsApp Business API Oficial) como tier premium
  - Fase 3: Deprecar WAPI/Selenium completamente

## Requisitos Não Funcionais

| Tipo | Requisito | Evidência | Confiança |
|---|---|---|---|
| Performance | Delay 500ms entre polls enviadas | `Thread.Sleep(500)` | 🟢 |
| Confiabilidade | Re-injeção automática de WPP entre envios | verificação por iteração | 🟢 |
| Disponibilidade | Retry automático de `findChat` (2 tentativas) | `RunSingle.cs:1513-1519` | 🟢 |
| Segurança | `CheckExecutingAssembly()` valida licença por hardware | `FingerPrint.cs` | 🟢 |

## Critérios de Aceitação

```gherkin
Dado browser inicializado com WA Web carregado
Quando WAPI/WPP envia mensagem para número válido
Então mensagem aparece no chat WA

Dado que WPP script foi descarregado durante envio
Quando `isWPPinjected()` retorna false
Então `InjectWapiSync()` é chamado automaticamente
  E envio continua após injeção
```

## Prioridade (MoSCoW)

| Requisito | MoSCoW | Justificativa |
|---|---|---|
| Envio de texto e mídia | Must | Core absoluto |
| Verificação de autenticação | Must | Sem isso, envio falha silenciosamente |
| Re-injeção automática WPP | Must | Confiabilidade do multi-conta |
| Normalização de número (queryExists) | Must | BR/CI/AR requerem |
| Polls e localização | Should | Features populares |
| vCard e videoNote | Could | Uso menos comum |
| Botões interativos | Won't | DEPRECATED |

## Rastreabilidade de Código

| Arquivo | Classe | Cobertura |
|---|---|---|
| `AppHere/Portable/WAPIHelper.dll` | `WAPIHelper` (externo) | 🔴 (fechado) |
| `AppHere/Portable/WPPHelper.dll` | `WPPHelper` (externo) | 🔴 (fechado) |
| `AppHere/Portable/wapi.js` | WAPI script | 🔴 (injetado) |
| `AppHere/Portable/scriptnew.js` | Automação WA | 🔴 (injetado) |
| `CodeHere/WASender/AutomationCommon.cs` | `checkConnection`, `isLoadingWeb` | 🟢 |
| `CodeHere/WASender/Browser.cs` | `Browser` (GMap) | 🟡 |
| `CodeHere/ProjectCommon/ProjectCommon.cs` | `injectWapi()` | 🟡 |
