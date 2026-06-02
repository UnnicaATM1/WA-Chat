# ERD Completo — WA Cha
> Gerado pelo Reversa Architect · 2026-06-02
> 🟡 Schema inferido do uso do código — DDL não encontrado

```mermaid
erDiagram
    Session {
        integer ID PK
        string sesionID "GUID único da sessão"
        string sessionName "Nome de exibição"
        boolean isDefault "Conta principal"
        string proxySettings "Configurações de proxy (v3.6+)"
    }

    Schedule {
        string Id PK "GUID"
        string ScheduleName
        string JsonString "JSON serializado da campanha completa"
        string Type "SINGLE | GROUP"
        integer day
        integer month
        integer year
        integer hour
        integer minutes
        string status "PENDING | RUNNING | COMPLETED | MISSED"
        string result "HTML do relatório de resultado"
    }

    BlockListEntry {
        integer Id PK
        string number "Número WA normalizado (sem +, sem espaço)"
    }

    AutoReplyRule {
        integer Id PK
        string trigger "Palavra-chave que dispara a resposta"
        string response "Mensagem de resposta"
        string sessionId FK "Sessão à qual a regra pertence"
    }

    KeyMarker {
        integer Id PK
        string markerKey "Nome do marcador ex: nome"
        string markerValue "Valor padrão"
    }

    Session ||--o{ AutoReplyRule : "tem regras"
    Session ||--o{ Schedule : "pode ter schedules (inferido)"
```

---

## Entidades Fora do SQLite (JSON files)

### `GeneralSettings.json` — `%AppData%\WASender\settings.json`
| Campo | Tipo | Descrição |
|---|---|---|
| `selectedLanguage` | string | Arquivo de idioma selecionado |
| `internalUpdateVersion` | int | Número da última atualização interna aplicada |
| `browserType` | int | 1=WAPI/Selenium, 2=WPP/WebView2 |
| `scollDelay` | int | Delay de scroll no Google Maps (default: 4s) |
| `filterNumbersBeforeSendingMessage` | bool | Ativa NumberFilter antes do envio |
| `disableLinkPreview` | bool | Desativa preview de links nas mensagens |
| `gmapUI` | string | "NewUI" ou "OldClassic" para GmExtractor |

### Campaign JSON (no campo `JsonString` do Schedule)
A campanha completa é serializada como `WASenderSingleTransModel` ou `WASenderGroupTransModel` — inclui contatos, mensagens, anexos, polls, configurações de delay e contas selecionadas.

---

## Observações sobre o Schema

| Observação | Confiança |
|---|---|
| Schema não tem DDL explícito — Entity Framework Code First cria as tabelas | 🟢 CONFIRMADO |
| `AutoReplyRule` tem FK para Session — inferido pelo escopo da funcionalidade | 🟡 INFERIDO |
| `KeyMarker` pode estar no SQLite ou em arquivo JSON | 🔴 LACUNA |
| `BlockListEntry` é acessada por `Config.getAllBlockListes()` — retorna `List<string>` | 🟢 CONFIRMADO |
| Não há tabela de usuários — app single-user | 🟢 CONFIRMADO |
