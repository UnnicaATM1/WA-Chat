# Inventário — WA Cha
> Gerado pelo Reversa Scout · 2026-06-02

## Visão Geral

| Campo | Valor |
|---|---|
| **Nome do projeto** | WA Cha (WASender v3.7) |
| **Tipo de aplicação** | Windows Desktop (WinForms) |
| **Linguagem principal** | C# (.NET Framework 4.6.1) |
| **Versão mais recente documentada** | 3.6.0 (ChangeLog disponível) |
| **IDE/Toolchain** | Visual Studio 2013/2017 (solution format v12.00) |
| **Obfuscação** | Eazfuscator.NET (aplicado somente em Release) |
| **Banco de dados** | SQLite (db.db) via Entity Framework 6 |
| **Idiomas suportados** | 27 idiomas (veja seção de Internacionalização) |

---

## Estrutura de Diretórios

```
WA Cha/
├── AppHere/
│   ├── Portable/               ← Distribuição portátil do app compilado
│   │   ├── WASender.exe        ← Executável principal
│   │   ├── ScheduleChecker.exe ← Serviço de agendamento (processo separado)
│   │   ├── db.db               ← Banco de dados SQLite local
│   │   ├── wapi.js             ← JS injetado no WhatsApp Web (WAPI)
│   │   ├── scriptnew.js        ← JS auxiliar de automação WA Web
│   │   ├── chromedriver.exe    ← Driver Selenium (Chrome)
│   │   ├── msedgedriver.exe    ← Driver Selenium (Edge)
│   │   ├── languages/          ← 27 arquivos JSON de tradução
│   │   ├── templets/           ← Templates CSV/XLS para envio em massa
│   │   ├── Reports/            ← Relatórios gerados em runtime
│   │   ├── HelpDocs/           ← Documentação HTML embutida
│   │   ├── temp/               ← Arquivos temporários de runtime
│   │   └── runtimes/           ← Binários WebView2 (win-x86/x64/arm64)
│   └── SetUp/                  ← Instalador compilado
│
├── CodeHere/                   ← Código-fonte completo
│   ├── WASender.sln            ← Solution Visual Studio (5 projetos)
│   ├── WASender/               ← Projeto principal (110+ arquivos .cs)
│   │   ├── Model/              ← Data models (14 classes)
│   │   ├── Validators/         ← FluentValidation validators (9 classes)
│   │   ├── DB/                 ← SQLite repository base
│   │   ├── Alerts/             ← UI de alertas
│   │   ├── Security/           ← Fingerprint/licença
│   │   └── CustomInputs/       ← Inputs customizados
│   ├── ProjectCommon/          ← Biblioteca compartilhada (3 classes)
│   ├── ScheduleChecker/        ← Serviço de verificação de agendamentos
│   ├── WaSenderKeyGen/         ← Gerador de chaves de licença (interno)
│   ├── WaSenderSetUp/          ← Projeto de instalador (.vdproj)
│   ├── dlls/                   ← DLLs externas referenciadas localmente
│   ├── packages/               ← Pacotes NuGet restaurados
│   └── icons/                  ← Ícones da UI
│
├── ChangeLogs/                 ← 36 arquivos de changelog (v1.4.0 → v3.6.0)
├── Documentation/              ← Documentação HTML para desenvolvedores
└── KeyGen/                     ← Utilitário de geração de licenças
```

---

## Projetos na Solution

| Projeto | Tipo | Função |
|---|---|---|
| `WASender` | WinExe (.NET 4.6.1) | Aplicação principal — UI e lógica de negócio |
| `ProjectCommon` | Library | Código compartilhado (Config, Utils, DB base) |
| `ScheduleChecker` | WinExe | Processo background para verificar agendamentos |
| `WaSenderKeyGen` | WinExe | Ferramenta interna de geração de licenças |
| `WaSenderSetUp` | Installer (.vdproj) | Instalador do Windows |

---

## Contagem de Arquivos (CodeHere, excl. packages/bin/obj)

| Extensão | Quantidade | Descrição |
|---|---|---|
| `.cs` | 197 | Código-fonte C# (incl. auto-gerados pelo Designer) |
| `.png` | 291 | Imagens de recursos |
| `.resx` | 70 | Resources (strings, imagens embutidas) |
| `.dll` | 19 | DLLs de dependências locais |
| `.ico` | 18 | Ícones |
| `.csproj` | 4 | Arquivos de projeto |
| `.config` | 4 | Configurações de app |

---

## Pontos de Entrada

| Arquivo | Tipo | Descrição |
|---|---|---|
| `WASender/Program.cs` | `app_entry` | Entry point principal — inicializa WinForms |
| `ScheduleChecker/Program.cs` | `background_service_entry` | Entry point do serviço de agendamento |
| `WaSenderKeyGen/Program.cs` | `tool_entry` | Entry point do gerador de licenças |
| `AppHere/Portable/WASender.exe.config` | `config` | Configuração de runtime (.NET, EF, SQLite) |
| `AppHere/Portable/db.db` | `database` | Banco SQLite local |
| `AppHere/Portable/wapi.js` | `js_injection` | Script JS injetado no WhatsApp Web |
| `AppHere/Portable/scriptnew.js` | `js_injection` | Script JS auxiliar de automação |

---

## Módulos Identificados (10)

| Módulo | Arquivos principais | Responsabilidade |
|---|---|---|
| `main` | WaSenderForm, NewUI, OldClassic, MainUC, Program, MyMaterialForm | Janela principal, navegação entre abas, inicialização |
| `messaging` | RunSingle, RunGroup, SingleLauncher, GroupLauncher, AddMessage, AddCaption, AddPoll, AddButton, AddLocation | Envio de mensagens (individual e em grupo) |
| `scheduling` | AllSchedules, ScheduleSingle, AutomationCommon + ScheduleChecker | Agendamento de disparos |
| `extraction` | ContactGrabber, BusinessExtractor, EmailExtractor, GMapExtractor, SocialMediaExtractor, WebScraper, HTTPScraper | Extração de dados de diversas fontes |
| `groups` | GroupFinder, GroupGenerator, GroupsJoiner, GroupLinkVerify, GroupMemberAdder, GrabGroupLinks | Gestão de grupos do WhatsApp |
| `automation` | WaAutoReplyForm, Warmer, RunWarmer, AddRule, KeyMarker, GetPollResults | Auto-resposta e aquecimento de contas |
| `accounts` | AccountSettings, AddAccount, ManageAccounts, BlockList, SelectLabel | Gerenciamento de contas WA |
| `numbers` | FriendlyNumbers, GenerateNumbers, NumberFilter, QuickFilter, CountryCodeInput, PasteNumber | Ferramentas de gestão de números |
| `security-licensing` | Activate, Security/FingerPrint, WaSenderKeyGen | Licenciamento e proteção por hardware |
| `core` | Config, Storage, DB, Models, Validators, Utils, Logger, LinqHelpers, Strings, ProjectCommon | Infraestrutura compartilhada |

---

## Internacionalização

27 idiomas suportados via JSON em `AppHere/Portable/languages/`:

Arabic, Azerbaijani, Bengali, Chinese, Chinese_new, Dutch, English, Farsi, French, German, Greek, Gujarati, Hebrew, Hindi, Indonesian, Italian, Japanese, Laos, Malay, Portuguese, Russian, Spanish, Tamil, Telugu, Turkish, Ukrainian, Urdu

---

## Templates de Dados

| Arquivo | Formato | Uso |
|---|---|---|
| `SingleSenderTemplate.xlsx/.csv` | Excel/CSV | Template para envio individual em massa |
| `GroupSenderTemplate.xlsx` | Excel | Template para envio em grupos |
| `MemberListTemplate.xlsx` | Excel | Lista de membros para grupos |
| `ChatListTemplate.xlsx` | Excel | Lista de chats |

---

## CI/CD e Infraestrutura

- Sem pipeline CI/CD detectado
- Sem Docker/container
- Distribuição via instalador Windows (.vdproj) e versão portátil
- Obfuscação Eazfuscator.NET integrada ao MSBuild (Release only)

---

## Banco de Dados

- **Tipo**: SQLite (`db.db` — arquivo local na pasta do executável)
- **ORM**: Entity Framework 6.4.4 com provider `System.Data.SQLite.EF6`
- **Arquivo base**: `ProjectCommon/SqLiteBaseRepository.cs` + `WASender/DB/SqLiteBaseRepository.cs`
- Sem migrations DDL detectadas — schema gerenciado via EF Code First ou scripts internos

---

## Cobertura de Testes

- **Nenhum framework de teste detectado**
- Arquivo `TestClass.cs` presente em `WASender/` — provavelmente classe de testes manuais/debugging
- Cobertura estimada: 0% automatizado
