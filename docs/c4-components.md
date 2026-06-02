# C4 — Componentes (Nível 3)
> Gerado pelo Reversa Architect · 2026-06-02

---

## WASender.exe — Componentes Internos

```mermaid
C4Component
    title WASender.exe — Componentes

    Container_Boundary(wasender, "WASender.exe") {
        Component(dashboard, "Dashboard (HTML)", "WebBrowser + HTML/JS", "Interface principal — menu de ferramentas via data-id")
        Component(campaignui, "Campaign UI", "WinForms TabControl", "Abas Contact Sender / Group Sender com 5 message slots cada")
        Component(singleengine, "Single Campaign Engine", "RunSingle + SingleLauncher", "Motor de envio individual: multi-conta, anti-ban, tipos de mídia")
        Component(groupengine, "Group Campaign Engine", "RunGroup + GroupLauncher", "Motor de envio para grupos WA")
        Component(schedulerui, "Scheduler UI", "ScheduleSingle + AllSchedules", "CRUD de agendamentos com validação de 10min gap")
        Component(extractors, "Extraction Tools", "10 extratores", "WA contacts, GMap, WebScrapper, Email, Social Media...")
        Component(grouptools, "Group Tools", "8 formulários", "Joiner, Generator, MemberAdder, Finder, LinkVerify...")
        Component(automation, "Automation", "WaAutoReplyForm + Warmer", "Bot de auto-reply e aquecimento de conta")
        Component(accounts, "Account Manager", "ManageAccounts + WaSenderBrowser", "Gestão de sessões multi-conta SQLite + WebView2")
        Component(numbertools, "Number Tools", "NumberFilter + QuickFilter + FriendlyNumbers", "Validação, geração e camuflagem anti-spam")
        Component(security, "Security/License", "Activate + FingerPrint", "Hardware fingerprint + validação de licença")
        Component(core, "Core", "Config + Storage + Utils + Logger + Strings + DB", "Infraestrutura: settings JSON, i18n, SQLite, logging")
        Component(wapi, "WAPI Layer", "WAPIHelper.dll (externo)", "Abstração Selenium: Send, WAPI inject, queryExists...")
        Component(wpp, "WPP Layer", "WPPHelper.dll (externo)", "Abstração WebView2: Send, WPP inject, sync/async...")
    }

    ContainerDb(sqlite, "db.db", "SQLite")
    Container_Ext(chrome, "Chrome/Edge")
    Container_Ext(webview2, "WebView2")

    Rel(dashboard, singleengine, "Abre Contact Sender")
    Rel(dashboard, groupengine, "Abre Group Sender")
    Rel(dashboard, extractors, "Abre extratores via data-id dispatch")
    Rel(dashboard, grouptools, "Abre ferramentas de grupo")
    Rel(dashboard, automation, "Abre AutoReply e Warmer")
    Rel(dashboard, schedulerui, "Abre All Schedules")
    Rel(campaignui, singleengine, "btnStart → ValidateControls → SingleLauncher")
    Rel(campaignui, groupengine, "btnStartGroup → ValidateControlsGroup → GroupLauncher")
    Rel(singleengine, wapi, "browserType=1 calls", "WAPIHelper.SendMessage etc")
    Rel(singleengine, wpp, "browserType=2 calls", "WPPHelper.SendMessageSync etc")
    Rel(groupengine, wapi, "browserType=1 calls")
    Rel(groupengine, wpp, "browserType=2 calls")
    Rel(wapi, chrome, "Selenium IPC")
    Rel(wpp, webview2, "WebView2 .NET API")
    Rel(schedulerui, core, "SqLiteBaseRepository INSERT/UPDATE")
    Rel(security, core, "Config.IsProductActive()")
    Rel(core, sqlite, "Entity Framework 6")
    Rel(accounts, sqlite, "Lê/escreve sessões")
    Rel(numbertools, singleengine, "Retorna lista filtrada")
```

---

## Fluxo de Decisão do Motor de Envio

```
WASenderSingleTransModel
        ↓
SingleLauncher.prepareCampaign()
  ├─ FriendlyNumbers insertion
  ├─ Account selection
  └─ Mode (SafeMode/UnsafeMode, RotateMessages)
        ↓
RunSingle.doStartWork()
  ├─ Per-account assignment (load balance by usedCount)
  ├─ For each contact:
  │    ├─ BlockList check → skip
  │    ├─ Country normalization (55, 225, 54)
  │    ├─ @uid bypass
  │    ├─ SafeMode getChat check
  │    ├─ Authentication check
  │    └─ SendMessageSync(message, contact, webview2)
  │         ├─ Files: media/video/audio/sticker/videoNote/location/contact
  │         ├─ Text (with/without link preview)
  │         └─ Polls
  └─ campaign_completed() → HTML report
```
