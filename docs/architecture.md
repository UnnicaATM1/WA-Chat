# Visão Arquitetural — WA Cha (WA Sender)
> Gerado pelo Reversa Architect · 2026-06-02

---

## Resumo Executivo

O **WA Sender** (renomeado para **WA Chat**) é uma aplicação desktop Windows que automatiza o WhatsApp Web para envio em massa de mensagens, extração de dados e gerenciamento de grupos. O sistema opera exclusivamente como cliente local — sem backend próprio, sem cloud, sem autenticação de usuários.

| Atributo | Valor |
|---|---|
| **Tipo** | Windows Desktop Application (WinForms) |
| **Plataforma** | .NET Framework 4.6.1 / Windows |
| **Processos** | 2 executáveis: `WASender.exe` + `ScheduleChecker.exe` |
| **Banco** | SQLite local (`db.db`) |
| **Automação WA** | Dual-mode: WAPI (Selenium) + WPP (WebView2) |
| **Idiomas** | 27 suportados via JSON |
| **Versão analisada** | 3.7 (changelog até 3.6.0) |

---

## Princípios Arquiteturais

1. **Local-first**: nenhum dado sai do PC do usuário (exceto via browser WA e update server)
2. **Dual-mode browser**: WAPI para uso com Chrome externo; WPP para multi-conta com browser embutido
3. **Event-driven UI**: dashboard HTML no WebBrowser11 despacha eventos para formulários WinForms
4. **Serialização JSON total**: campanhas, agendamentos e configurações são JSON strings no SQLite
5. **White-label ready**: `Config.AppName` e feature flags em `Strings.cs` permitem rebranding sem recompilar

---

## Stack Tecnológica

| Camada | Tecnologia |
|---|---|
| UI | WinForms + MaterialSkin 2.3.1 (Material Design) |
| Dashboard | WebBrowser (IE Mode) + HTML/Bootstrap/JS |
| Automação WA (modo 1) | Selenium WebDriver 4.0 + ChromeDriver |
| Automação WA (modo 2) | Microsoft WebView2 1.0.1823.32 |
| Banco de Dados | SQLite + Entity Framework 6.4.4 |
| HTTP Scraping | System.Net.HttpWebRequest + HtmlAgilityPack 1.11.46 |
| Excel/Relatórios | EPPlus 6.0.5 |
| Validação | FluentValidation |
| JSON | Newtonsoft.Json 4.5+ |
| Segurança | Eazfuscator.NET (obfuscação) + hardware fingerprint |
| Logging | Logger customizado por módulo (arquivo texto) |

---

## Visão de Containers

```
┌──────────────────────────────────────────────────────────────┐
│ PC do Usuário                                                  │
│                                                                │
│  ┌─────────────────────────┐  ┌──────────────────────────┐   │
│  │      WASender.exe        │  │   ScheduleChecker.exe    │   │
│  │  (UI Principal + Engine) │  │  (Background Scheduler)  │   │
│  │                          │  │                          │   │
│  │  ┌──────────────────┐   │  │  Timer 1s               │   │
│  │  │ Dashboard HTML   │   │  │  ↓                       │   │
│  │  │ (WebBrowser11)   │   │  │  Read SQLite             │   │
│  │  └──────────────────┘   │  │  ↓                       │   │
│  │  ┌──────────────────┐   │  │  Spawn WASender.exe      │   │
│  │  │ Campaign Engine  │   │  │  com ScheduleId          │   │
│  │  │ RunSingle/Group  │   │  └──────────────────────────┘   │
│  │  └──────────────────┘   │              ↓ compartilha      │
│  │           ↓             │  ┌──────────────────────────┐   │
│  └─────────────────────────┘  │    db.db (SQLite)         │   │
│            ↓ tipo 1           │  Sessions, Schedules,     │   │
│  ┌──────────────────────┐     │  BlockList, AutoReply     │   │
│  │  Chrome/Edge (ext.)  │     └──────────────────────────┘   │
│  │  + ChromeDriver      │                                      │
│  │  + wapi.js inject    │                                      │
│  └──────────────────────┘                                      │
│            ↓ tipo 2                                            │
│  ┌──────────────────────┐                                      │
│  │  WebView2 (embed.)   │                                      │
│  │  + WPP inject        │                                      │
│  │  Multi-conta (tabs)  │                                      │
│  └──────────────────────┘                                      │
└──────────────────────────────────────────────────────────────┘
           ↓ HTTPS/WS
    web.whatsapp.com
```

---

## Módulos e Responsabilidades

| Módulo | Arquivos chave | Responsabilidade |
|---|---|---|
| `main` | WaSenderForm.cs (4366L) | Orquestração central, navegação, dashboard |
| `messaging` | RunSingle, RunGroup, SingleLauncher | Motor de envio, multi-conta, anti-ban |
| `scheduling` | ScheduleSingle, AllSchedules, PCUtils | Agendamento futuro de campanhas |
| `extraction` | 10 extratores | Coleta de dados de WA, Maps, web |
| `groups` | 8 ferramentas | Gestão de grupos WA |
| `automation` | WaAutoReplyForm, Warmer | Auto-reply bot, aquecimento de contas |
| `accounts` | ManageAccounts, WaSenderBrowser | Sessões multi-conta WebView2 |
| `numbers` | FriendlyNumbers, NumberFilter | Gestão e validação de números |
| `security` | Activate, FingerPrint | Licenciamento hardware-bound |
| `core` | Config, Storage, Utils, Logger | Infraestrutura compartilhada |

---

## Dívidas Técnicas

### Críticas 🔴

| # | Local | Problema |
|---|---|---|
| DT-001 | `WaSenderForm.cs` (4366L) | **God Class** — UI, negócio e orquestração misturados. Dificulta qualquer mudança. |
| DT-002 | `RunSingle.cs:~2019` | **Bug de delay**: `getRandom(From*1000, From*1000)` usa `From` no lugar de `To` — delay fixo |
| DT-003 | `WaSenderForm.cs:~3553` | **Bug de índice**: `messages[2].polls` verificado ao preencher `messages[3]` |
| DT-004 | `WaSenderForm.cs:~573` | **HTTP sem TLS**: update baixado de `http://shivjagar.in/update.zip` sem verificação de integridade |
| DT-005 | `ScheduleChecker.cs:~79` | **Path hardcoded**: `C:\Program Files (x86)\TrendingApps\WaSenderSetUp` como fallback |

### Médias 🟡

| # | Local | Problema |
|---|---|---|
| DT-006 | `RunSingle.cs` | Dois métodos de envio paralelos (`SendMessage` sync legado + `SendMessageSync` async) — código morto |
| DT-007 | `WaSenderForm.cs:134-220` | 10 handlers idênticos `browser[1-10]_DocumentCompleted` — deveria ser loop |
| DT-008 | Todo código | **0% de cobertura de testes** — nenhum teste unitário ou integrado |
| DT-009 | `EmailExtractor.cs:54` | Força HTTP: `Url.Replace("https:", "http:")` — quebra sites HTTPS-only |
| DT-010 | `HTTPScraper.cs:63` | UserAgent `Chrome/67.0.3396.99` (2018) — potencial bloqueio por sites modernos |
| DT-011 | `ScheduleChecker.cs` | Lista de schedules carregada uma vez — novos agendamentos não detectados sem restart |
| DT-012 | `WaSenderForm.cs` | Código morto de botões (~200 linhas) mantido comentado desde v3.6 |
| DT-013 | Todo código | Empty catch blocks massivos — erros silenciados sem logging |
| DT-014 | `EmailExtractor.cs` | `goto end_IL_0259` — indica código gerado/decompilado, não escrito à mão |

---

## Integrações Externas

| Sistema | Protocolo | Direção | Finalidade |
|---|---|---|---|
| **WhatsApp Web** | HTTPS/WSS (via browser) | Bidirecional | Envio/recebimento de mensagens |
| **Google Maps** | HTTPS (via browser) | Entrada | Extração de dados de negócios |
| **Websites** | HTTP/HTTPS | Entrada | Extração de e-mail/telefone |
| **GitHub CDN** | HTTPS | Entrada | Verificação de versão (`productv.txt`, `internalupdateversion.txt`) |
| **shivjagar.in** | ⚠️ HTTP | Entrada | Download de atualização interna (`update.zip`) |
| **Chrome/Edge browser** | IPC (ChromeDriver) | Bidirecional | Automação WAPI |
| **Windows Registry** | Win32 | Saída | Auto-start do ScheduleChecker |
| **Sistema de arquivos** | Win32 | Bidirecional | db.db, logs, configs, templates |
