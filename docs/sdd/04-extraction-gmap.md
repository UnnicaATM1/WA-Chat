# Extrator Google Maps
> SDD gerado pelo Reversa Writer · 2026-06-02
> Componentes: `GmExtractorForm.cs` + `NewUI.cs` (UserControl) + `Browser.cs`

## Visão Geral
Ferramenta de extração de dados de negócios locais do Google Maps. Suporta múltiplas queries sequenciais, extrai até 12 campos por estabelecimento (nome, telefone, avaliações, endereço, website, coordenadas) e opcionalmente faz scraping assíncrono de e-mail nos websites de cada resultado. Exporta para Excel e JSON.

## Responsabilidades

- Receber lista de queries de busca (ex: "restaurantes em São Paulo") 🟢
- Abrir browser interno navegando para Google Maps 🟢
- Executar scroll automático para carregar mais resultados 🟢
- Extrair dados de cada estabelecimento via eventos do browser 🟢
- Executar múltiplas queries sequencialmente 🟢
- Scraping assíncrono de e-mail nos websites após extração principal 🟡
- Exportar para Excel (.xlsx) e JSON 🟢
- Importar números extraídos direto para o Contact Sender 🟢
- Suportar dois modos de UI: NewUI (padrão) e OldClassic 🟢

## Interface

### Entrada
- Lista de `GMapGlobal` (cada item tem `searchQuery`: string de busca no Google Maps)
- `generalSettingsModel.scollDelay` — delay de scroll (default: 4s)
- `generalSettingsModel.gmapUI` — `"NewUI"` ou `"OldClassic"`

### `_DataItem_GoogleMap` (dado extraído por estabelecimento)
| Campo | Tipo | Fonte |
|---|---|---|
| `Business_name` | `string` | Google Maps |
| `Phone` | `string` | Google Maps |
| `Review` | `string` | Google Maps |
| `Rating` | `string` | Google Maps |
| `Category` | `string` | Google Maps |
| `Address` | `string` | Google Maps |
| `Website_url` | `string` | Google Maps |
| `Email` | `string` | Scraping assíncrono do website |
| `Lat` | `string` | Google Maps |
| `Long` | `string` | Google Maps |
| `State` | `string` | Google Maps |
| `City` | `string` | Google Maps |

### Saída
- DataGridView com todos os dados em tempo real
- Export: `GMapData.xlsx` / `GMapData_Numbers.xlsx` / `GMapData.json`
- Números importados direto para Contact Sender via `gmExtractorForm.importNumbers()`

## Regras de Negócio

- Extração processa queries sequencialmente via `totalCounter` — uma query por vez 🟢
- Ao concluir todas as queries, verifica `materialCheckbox1.Checked` (Grab Email IDs) 🟢
- Se "Grab Email IDs" ativo e não foi parado manualmente: `startcheckingEMailIds()` 🟢
- `startcheckingEMailIds()` visita cada website e extrai e-mail via `EmailExtractor.GetEmailAsync()` 🟢
- Stop manual (`isManuallyStopped=true`) cancela extração de e-mails mesmo que concluída a extração de Maps 🟢
- Exportação de números filtra apenas registros com `Phone != ""` 🟢
- `NewUI` modo: browser interno WebView2 — 10x mais rápido, sem social media (Instagram, Facebook, LinkedIn) 🟢
- `OldClassic` modo: browser Selenium — suporta social media mas mais lento 🟢

## Fluxo Principal (NewUI)

1. Usuário configura queries em `InputDialog`
2. `InputReturnList(queries)` → `inputs = queries`
3. `registerBrowser()` → abre `Browser` em `google.com/maps`
4. Browser dispara `b_browserWAPI_InjectedEvent` → `DoneInit()` → status: Initialised
5. Usuário clica "Start Grabbing"
6. `b.start(inputs[0].searchQuery)` → scroll automático com delay
7. A cada estabelecimento: `b_on_DataItem_GoogleMap` → `addtoRow(data)` → incrementa grid
8. `doCounerIncremet()`:
   - `totalCounter++`
   - Se mais queries: `b.start(next query)`
   - Senão: fecha browser
     - Se "Grab Emails" ativo: `startcheckingEMailIds()` → `ChangeCampStatus(GettingEmailIds)`
     - Senão: `ChangeCampStatus(Finish)`

## Fluxos Alternativos

- **Stop manual**: `isManuallyStopped=true` → fecha browser → cancela e-mail scraping → `CampaignStatus.Stopped`
- **Export Numbers Only**: exporta Excel só com coluna de telefone (registros com Phone preenchido)
- **Import para Contact Sender**: chama `gmExtractorForm.importNumbers()` → preenche grid do Contact Sender
- **OldClassic (GMapExtractor)**: versão Selenium com social media, imagens

## Dependências

- `Browser.cs` — componente de browser com scroll automation 🟢
- `EmailExtractor.GetEmailAsync()` — scraping de e-mail nos websites 🟢
- `EPPlus` — exportação Excel 🟢
- `GmExtractorForm.importNumbers()` — callback para Contact Sender 🟢
- `AutomationCommon.ChangeCampStatus()` — status display 🟢

## Requisitos Não Funcionais

| Tipo | Requisito | Evidência | Confiança |
|---|---|---|---|
| Performance | Delay de scroll configurável (default 4s) | `scollDelay` | 🟢 |
| Performance | E-mail scraping assíncrono (não bloqueia grid) | `async startcheckingEMailIds()` | 🟢 |
| Confiabilidade | Stop manual cancela extração de e-mail em andamento | `isGebaEamilIEnd = true` | 🟢 |

## Critérios de Aceitação

```gherkin
Dado que o usuário inseriu 2 queries: "padarias em SP" e "padarias em RJ"
Quando o usuário clica "Start Grabbing" com browser inicializado
Então o sistema executa a 1ª query, extrai estabelecimentos
  E automaticamente avança para a 2ª query ao concluir
  E exibe contador em tempo real

Dado que "Grab Email IDs" está marcado
  E a extração de Maps concluiu com 50 estabelecimentos com website
Quando a fase de e-mails inicia
Então o sistema visita cada website e preenche a coluna Email
  E o status muda para "Getting Email IDs"

Dado que o usuário clica "Stop" durante a extração de e-mails
Quando `isManuallyStopped=true`
Então a extração de e-mails para imediatamente
  E dados já coletados são mantidos
```

## Prioridade (MoSCoW)

| Requisito | MoSCoW | Justificativa |
|---|---|---|
| Extração multi-query Google Maps | Must | Core da ferramenta |
| Export Excel | Must | Único output utilizável |
| Stop manual | Must | Controle de fluxo essencial |
| Grab Email IDs pós-extração | Should | Muito usado mas opcional |
| Import para Contact Sender | Should | Conveniência de fluxo |
| Export JSON | Could | Pouco usado na prática |
| OldClassic (social media) | Could | Degradado — social media não funciona bem |

## Rastreabilidade de Código

| Arquivo | Classe / Função | Cobertura |
|---|---|---|
| `CodeHere/WASender/NewUI.cs` | `NewUI.doCounerIncremet()` | 🟢 |
| `CodeHere/WASender/NewUI.cs` | `NewUI.startcheckingEMailIds()` | 🟢 |
| `CodeHere/WASender/NewUI.cs` | `NewUI.addtoRow()` | 🟢 |
| `CodeHere/WASender/EmailExtractor.cs` | `EmailExtractor.GetEmailAsync()` | 🟢 |
| `CodeHere/WASender/GmExtractorForm.cs` | `GmExtractorForm` | 🟡 |
