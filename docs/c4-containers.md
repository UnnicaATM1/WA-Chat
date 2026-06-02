# C4 — Containers (Nível 2)
> Gerado pelo Reversa Architect · 2026-06-02

```mermaid
C4Container
    title WA Chat — Diagrama de Containers

    Person(user, "Operador", "Usuário do WA Chat")

    System_Boundary(pc, "PC do Usuário (Windows)") {
        Container(wasender, "WASender.exe", ".NET 4.6.1 / WinForms", "Aplicação principal: UI, motor de campanha, extratores, agendamento")
        Container(scheduler, "ScheduleChecker.exe", ".NET 4.6.1 / WinForms", "Processo background: monitora agendamentos e spawna WASender.exe")
        ContainerDb(sqlite, "db.db", "SQLite", "Sessões, agendamentos, block list, regras de auto-reply")
        Container(chrome, "Chrome/Edge (externo)", "Selenium WebDriver", "Browser WAPI — automação via chromedriver")
        Container(webview2, "WebView2 (embutido)", "Microsoft WebView2 1.0.1823", "Browser WPP — multi-conta em abas")
    }

    System_Ext(whatsapp, "WhatsApp Web", "web.whatsapp.com")
    System_Ext(gmaps, "Google Maps", "maps.google.com")
    System_Ext(websites, "Websites", "Scraping web")
    System_Ext(updateserver, "Servidores externos", "GitHub + shivjagar.in")

    Rel(user, wasender, "Opera via", "UI WinForms + MouseClick")
    Rel(wasender, sqlite, "Lê/Escreve", "Entity Framework 6 + SQLite")
    Rel(scheduler, sqlite, "Lê", "PCUtils.checkSchedule() a cada 1s")
    Rel(scheduler, wasender, "Spawna quando hora chega", "Process.Start WASender.exe scheduleId")

    Rel(wasender, chrome, "Controla (browserType=1)", "Selenium WebDriver IPC")
    Rel(wasender, webview2, "Controla (browserType=2)", "WebView2 .NET API")

    Rel(chrome, whatsapp, "Navega e injeta wapi.js", "HTTPS/WSS")
    Rel(webview2, whatsapp, "Navega e injeta WPP", "HTTPS/WSS")

    Rel(chrome, gmaps, "Navega e extrai dados", "HTTPS")
    Rel(webview2, gmaps, "Navega e extrai dados", "HTTPS")

    Rel(wasender, websites, "Scraping HTTP", "HttpWebRequest")
    Rel(wasender, updateserver, "Verifica versão e baixa updates", "HTTPS/HTTP")
```

## Detalhes dos Containers

### WASender.exe
- **Responsabilidade:** Ponto de entrada único do usuário. Contém toda a lógica de negócio.
- **Processos internos:** UI thread (STAThread) + BackgroundWorker para envio + async Tasks
- **Inicialização:** `Program.Main` → `WaSenderForm(args)` — args[0] = ScheduleId opcional
- **Tamanho:** ~197 arquivos .cs, 110 formulários

### ScheduleChecker.exe
- **Responsabilidade:** Daemon leve que mantém agendamentos funcionando sem o app aberto
- **Ciclo:** Timer de 1 segundo, lê SQLite, decide se spawna WASender
- **Auto-start:** Registra-se no Registry `HKCU\SOFTWARE\Microsoft\Windows\CurrentVersion\Run`
- **UI:** Minimiza para system tray (NotifyIcon), não pode ser fechado pelo X

### db.db (SQLite)
- **Localização:** Mesma pasta do executável (portátil)
- **Acesso:** Dois processos simultâneos (WASender + ScheduleChecker) — sem locking explícito
- **ORM:** Entity Framework 6 com provider SQLite

### Chrome/Edge (externo) — browserType=1
- **Driver:** chromedriver.exe ou msedgedriver.exe (incluído no pacote)
- **Injeção:** wapi.js + scriptnew.js via JavaScript injection
- **Limitação:** Single-conta; ChromeDriver precisa ser atualizado com cada versão do browser

### WebView2 (embutido) — browserType=2
- **Runtimes:** Incluídos no app (win-x86/x64/arm64)
- **Injeção:** WPPHelper injeta WPP script assincronamente
- **Vantagem:** Multi-conta (N abas = N sessões); browser embutido sem dependência externa
