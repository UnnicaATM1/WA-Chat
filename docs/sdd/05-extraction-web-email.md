# Extrator Web — E-mail e Telefone
> SDD gerado pelo Reversa Writer · 2026-06-02
> Componentes: `WebScrapper.cs` + `EmailExtractor.cs` + `HTTPScraper.cs`

## Visão Geral
Conjunto de ferramentas para extração de e-mails e telefones de websites. `EmailExtractor` implementa busca em 2 estágios (página principal → página de contato). `HTTPScraper` provê infraestrutura HTTP. `WebScrapper` orquestra scraping recursivo com HtmlAgilityPack.

## Responsabilidades

- Aceitar lista de URLs para scraping 🟢
- Fazer requisições HTTP/HTTPS com timeout configurado 🟢
- Parsear HTML via Regex para extrair e-mails (padrão mailto: e geral) 🟢
- Buscar página de contato quando e-mail não encontrado na página principal 🟢
- Filtrar e-mails inválidos/fictícios 🟢
- Exportar resultados para Excel 🟢

## Interface

### `EmailExtractor.GetEmailAsync(string url) → Task<string>`
| Parâmetro | Tipo | Descrição |
|---|---|---|
| `url` | `string` | URL do website a analisar |
| **Retorno** | `string` | E-mail encontrado ou `""` |

### `HTTPScraper.GetPageAsync(string url) → Task<string>`
| Parâmetro | Tipo | Descrição |
|---|---|---|
| `url` | `string` | URL para GET |
| **Retorno** | `string` | HTML da página ou mensagem de exceção |

### `HTTPScraper.ParseHTML(string html, string regexTemplate) → List<string[]>`
Aplica regex ao HTML e retorna lista de arrays de grupos.

### `HTTPScraper.ClearString(string source) → string`
Remove `\n`, `\r`, `\t` e espaços duplos do HTML.

## Regras de Negócio

- ⚠️ Forçar HTTP: `url.Replace("https:", "http:")` — perde HTTPS 🟢 (**bug**)
- Timeout configurado como 7000ms via `httpWebRequest.Timeout` 🟢
- Timeout de 5000ms no Timer do EmailExtractor — **não funciona**: timer define flag mas não aborta request 🟢 (**bug**)
- UserAgent: `Mozilla/5.0 Chrome/67.0.3396.99` (2018) — pode ser bloqueado 🟢
- `MaximumAutomaticRedirections = 15` 🟢
- `DefaultConnectionLimit = 7000` 🟢
- Keywords de página de contato: `contact`, `contactus`, `contacty`, `kontakt`, `conta`, `contacts`, `cont`, `contact_us` 🟢
- E-mails filtrados por `FindCorrectEmail()` (blacklist): `@mail.com`, `@email.com`, `example`, `.jpg`, `.gif`, `.io`, `.tri`, `javascript`, `.png`, `esempio` 🟢
- Assets ignorados ao navegar para sub-páginas: `.css`, `.ico`, `.woff`, `.svg`, `.pdf`, `.png`, `.jpg`, `.js` 🟢
- URLs já visitadas tracked em `visitedUrls` (static) — **deve ser resetada a cada nova extração (por job)** no WA Chat. Static global é memory leak implícito. Cada job de extração deve ter sua própria instância. 🟢 [Confirmado pelo usuário]

## Fluxo — EmailExtractor.GetEmailAsync

```
1. url.Replace("https:", "http:")   ← ⚠️ perde TLS
2. HTTPScraper.GetPageAsync(url)
3. HTTPScraper.ClearString(html)
4. Regex Estágio 1: busca mailto: com/sem ?subject
   SE achou → FindCorrectEmail() → retorna

5. Regex Estágio 2: busca todos href=...
   PARA CADA href que contém keyword de contato:
     - Normaliza URL (absoluta ou relativa)
     - Filtra assets (.css, .ico, etc.)
     - Verifica `visitedUrls` (não visitar duplicadas)
     - HTTPScraper.GetPageAsync(contactPageUrl)
     - Regex: email pattern geral
     - SE achou → FindCorrectEmail() → retorna
     - goto end_IL_0259 (sai do loop)

6. Retorna "" se não encontrou
```

## Fluxos Alternativos

- **URL nula ou vazia**: retorna `""` imediatamente
- **Exceção HTTP**: `GetPageAsync` captura exception e retorna `exception.Message` como string (não propaga)
- **POST**: `HTTPScraper.GetPage(url, postData)` para formulários

## Dependências

- `System.Net.HttpWebRequest` — cliente HTTP 🟢
- `System.Text.RegularExpressions.Regex` — parsing 🟢
- `HtmlAgilityPack` — parsing HTML estruturado (no WebScrapper) 🟢

## Requisitos Não Funcionais

| Tipo | Requisito | Evidência | Confiança |
|---|---|---|---|
| Performance | Timeout 7s por request | `httpWebRequest.Timeout = 7000` | 🟢 |
| Segurança | ⚠️ Sem TLS — força HTTP | `Url.Replace("https:", "http:")` | 🟢 (bug) |
| Confiabilidade | Exceções HTTP retornam string de erro silenciosamente | `catch return exception.Message` | 🟢 |

## Critérios de Aceitação

```gherkin
Dado uma URL "http://empresa.com.br" com mailto:contato@empresa.com na página inicial
Quando GetEmailAsync() é chamado
Então retorna "contato@empresa.com"

Dado uma URL sem e-mail na página inicial mas com link "/contato"
Quando GetEmailAsync() é chamado
Então visita "http://empresa.com.br/contato"
  E extrai e-mail encontrado nessa página

Dado e-mail "test@example.com" encontrado na página
Quando FindCorrectEmail() filtra
Então retorna "" (exemplo → blacklistado)

Dado URL HTTPS "https://site.com"
Quando GetEmailAsync() é chamado
Então força HTTP: acessa "http://site.com"
```

## Prioridade (MoSCoW)

| Requisito | MoSCoW | Justificativa |
|---|---|---|
| GET HTTP e parsing de e-mail | Must | Core do extrator |
| Busca em página de contato (2º estágio) | Must | Maioria dos sites não tem mailto na home |
| Filtro de e-mails inválidos | Must | Sem filtro, dados são lixo |
| Export Excel | Should | Principal saída do WebScrapper |
| Suporte a HTTPS | Should | ⚠️ BUG — precisa ser corrigido no WA Chat |
| Timeout funcional | Should | ⚠️ BUG — timer não aborta request |

## Rastreabilidade de Código

| Arquivo | Classe / Função | Cobertura |
|---|---|---|
| `CodeHere/WASender/EmailExtractor.cs` | `EmailExtractor.GetEmailAsync()` | 🟢 |
| `CodeHere/WASender/EmailExtractor.cs` | `EmailExtractor.FindCorrectEmail()` | 🟢 |
| `CodeHere/WASender/HTTPScraper.cs` | `HTTPScraper.GetPageAsync()` | 🟢 |
| `CodeHere/WASender/HTTPScraper.cs` | `HTTPScraper.ParseHTML()` | 🟢 |
| `CodeHere/WASender/HTTPScraper.cs` | `HTTPScraper.ClearString()` | 🟢 |
| `CodeHere/WASender/WebScrapper.cs` | `WebScrapper` | 🟡 |
