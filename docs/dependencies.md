# Dependências — WA Cha
> Gerado pelo Reversa Scout · 2026-06-02

## Runtime Target

- **Framework**: .NET Framework 4.6.1
- **Plataforma**: Windows (AnyCPU, com suporte x86/x64/arm64 via WebView2)

---

## Pacotes NuGet

| Pacote | Versão | Fonte | Uso |
|---|---|---|---|
| AeroWizard | 2.3.1 | NuGet | Componente de wizard para setup de contas |
| EntityFramework | 6.4.4 | NuGet | ORM para acesso ao banco SQLite |
| Microsoft.Web.WebView2 | 1.0.1823.32 | NuGet | Embedded browser (Chromium) para WhatsApp Web |
| System.Data.SQLite | 1.0.118.0 | NuGet | Provider SQLite para .NET |
| System.Data.SQLite.EF6 | 1.0.118.0 | NuGet | Integração EF6 com SQLite |
| System.Data.SQLite.Linq | 1.0.118.0 | NuGet | Suporte LINQ para SQLite |

---

## DLLs Locais (pasta `dlls/`)

| DLL | Versão detectada | Uso |
|---|---|---|
| `EPPlus.dll` | 6.0.5 | Geração de arquivos Excel (.xlsx) para relatórios |
| `FluentValidation.dll` | — | Validação de modelos (9 validators no projeto) |
| `HtmlAgilityPack.dll` | 1.11.46 | Parsing de HTML para extração web |
| `KeySecurity.dll` | 1.0.0 | Gerenciamento de licenças (chave de ativação) |
| `MaterialSkin.dll` | 2.3.1 | UI Material Design para WinForms |
| `Microsoft.IO.RecyclableMemoryStream.dll` | 1.4.1 | Pool de memória para streams (performance) |
| `Models.dll` | 1.0.0 | Modelos de domínio externos (custom) |
| `Newtonsoft.Json.dll` | 4.5+ | Serialização/deserialização JSON |
| `OfficeOpenXml.Extends.dll` | 1.0.6 | Extensões para manipulação de Excel |
| `RestSharp.dll` | — | Cliente HTTP REST para integrações externas |
| `TradeWright.TabControlExtra.dll` | — | Tab control customizado para UI |
| `WAPIHelper.dll` | 1.0.0 | Helper customizado para WhatsApp Web API (WAPI) |
| `WebDriver.dll` | 4.0.0 | Selenium WebDriver para automação de browser |
| `WPPHelper.dll` | 1.0.0 | Helper para WhatsApp Web Protocol (WPP) |

---

## Referências do Sistema .NET

| Assembly | Uso |
|---|---|
| `System.Windows.Forms` | UI WinForms |
| `System.Drawing` | Gráficos e imagens |
| `System.Data` | Acesso a dados |
| `System.Net.Http` | Requisições HTTP |
| `System.Web` | Helpers web |
| `System.IO.Compression` | Compressão de arquivos |
| `System.Management` | Informações de hardware (fingerprint) |
| `System.Security` | Criptografia e segurança |
| `Microsoft.VisualBasic` | Interop VB para funções utilitárias |
| `PresentationCore` | Componentes WPF (usado no WebView2) |

---

## Ferramentas de Runtime (Portable)

| Arquivo | Versão | Função |
|---|---|---|
| `chromedriver.exe` | — | Driver Selenium para Google Chrome |
| `msedgedriver.exe` | — | Driver Selenium para Microsoft Edge |
| `wapi.js` | — | Script WAPI injetado no WhatsApp Web |
| `scriptnew.js` | — | Script de automação WA Web (versão nova) |

---

## Dependências Internas (entre projetos)

```
WASender.exe
  ├── depende de → ProjectCommon.dll
  └── spawna processo → ScheduleChecker.exe

WaSenderKeyGen.exe
  └── standalone (sem dependências internas)

WaSenderSetUp
  └── instala → WASender.exe + ScheduleChecker.exe + todos os dlls
```

---

## Observações Críticas

1. 🟡 **INFERIDO** — `WAPIHelper.dll` e `WPPHelper.dll` são DLLs customizadas não-opensource. Toda a lógica de comunicação com WhatsApp Web passa por elas. Sem acesso ao código-fonte dessas DLLs, o comportamento exato é opaco.
2. 🟡 **INFERIDO** — `WebDriver.dll` (Selenium) + `chromedriver.exe`/`msedgedriver.exe` sugerem modo dual de automação: WebView2 (embedded) para interação principal e Selenium para funcionalidades que exigem browser externo.
3. 🔴 **LACUNA** — `HtmlAgilityPack.dll` tem path hardcoded para `C:\Users\ADMIN\Downloads\` no .csproj — indica referência de desenvolvimento local não normalizada. Pode quebrar em outros ambientes de build.
4. 🔴 **LACUNA** — `OfficeOpenXml.Extends.dll` tem path hardcoded para `C:\Users\Admin\Downloads\` — mesmo problema.
5. 🟢 **CONFIRMADO** — Eazfuscator.NET integrado ao MSBuild: Release builds são obfuscados automaticamente.
