# Validação e Gestão de Números
> SDD gerado pelo Reversa Writer · 2026-06-02
> Componentes: `NumberFilter.cs` + `QuickFilter.cs` + `FriendlyNumbers.cs` + `GenerateNumbers.cs` + `CountryCodeInput.cs` + `PasteNumber.cs`

## Visão Geral
Conjunto de ferramentas para preparar e validar listas de números WhatsApp antes do envio. Inclui validação de existência no WA, geração de números por faixa/prefixo, adição de código de país em lote e inserção de números de camuflagem anti-spam (FriendlyNumbers).

## Responsabilidades

- Verificar quais números da lista possuem WhatsApp ativo (NumberFilter/QuickFilter) 🟢
- Inserir FriendlyNumbers na lista de contatos com frequência configurável 🟢
- Adicionar código de país em lote a todos os números do grid 🟢
- Colar números do clipboard para o grid (PasteNumber) 🟢
- Gerar sequências de números por faixa numérica/prefixo (GenerateNumbers) 🟢
- Normalizar números: remove `+`, espaços, hífens, `/`, `\`, `(`, `)`, `，` 🟢

## Interface

### `NumberFilter` / `QuickFilter`
**Entrada:** Lista de contatos (`WASenderSingleTransModel.contactList`)
**Saída:** Lista atualizada com `sendStatusModel.sendStatusEnum = Available` para válidos, `ContactNotFound` para inválidos

### `FriendlyNumbers`
**Entrada:** (via `SingleLauncher`)
- `friendlyList`: `List<string>` — números amigáveis
- `friendlyListSendAfter`: `int` — inserir amigáveis após cada N contatos reais

**Saída:** `contactList` reestruturada com friendly numbers intercalados

### `CountryCodeInput`
**Entrada:** Código de país (ex: `+55`)
**Saída:** `WaSenderForm.CountryCOdeAdded(code)` → prefixa código em todos os números do grid

### `PasteNumber`
**Entrada:** Texto colado (números separados por linha/vírgula)
**Saída:** `WaSenderForm.ReturnPasteNumber(numbers)` → adiciona ao grid

### `GenerateNumbers`
**Entrada:** Faixa de início/fim, DDD, prefixo
**Saída:** Lista de números gerados

## Regras de Negócio

- Normalização universal (AutomationCommon.GetNumbers): remove `+`, espaço, `-`, `/`, `\`, `(`, `)`, `，` 🟢
- FriendlyNumbers intercalados por chunk: `contactList.Chunk(N)` + `friendlyList` após cada chunk 🟢
- FriendlyNumbers marcados com `isFriendly=true` → aparecem como "FriendlyNumber" no relatório 🟢
- QuickFilter: verifica WA via WAPI/WPP antes do início da campanha — diferente do filtro do RunSingle (que filtra em tempo real) 🟡
- Contato com `@uid` sufixo: pula validação — trata como UID interno de comunidade WA 🟢
- Se `generalSettingsModel.filterNumbersBeforeSendingMessage=false` ou `isSkippedNumberCHecking=true`: todos considerados válidos sem verificação 🟢

## Fluxo — FriendlyNumbers (prepareCampaign)

```
chunks = contactList.Chunk(friendlyListSendAfter)
newList = []
PARA CADA chunk:
  newList.AddRange(chunk)           // N contatos reais
  PARA CADA fNumber em friendlyList:
    newList.Add(ContactModel{
      number: fNumber,
      isFriendly: true,
      sendStatusModel: {isDone: false}
    })
contactList = newList
```

**Resultado:** `[Real×N, Friendly×M, Real×N, Friendly×M, ...]`

## Fluxo — CountryCodeInput

```
PARA CADA linha no gridTargets:
  SE célula[0] não vazia:
    célula[0].Value = code + célula[0].Value
```

## Dependências

- `WASenderForm.ReturnPasteNumber()` — callback de PasteNumber 🟢
- `WASenderForm.CountryCOdeAdded()` — callback de CountryCodeInput 🟢
- `SingleLauncher.receiveFriendlyListData()` — configura friendly numbers 🟢
- `WAPIHelper/WPPHelper` — verificação de existência WA (no filter) 🟡

## Critérios de Aceitação

```gherkin
Dado lista de 10 contatos e FriendlyNumbers configurado para a cada 3 contatos
  E lista de 2 números amigáveis: [9999, 8888]
Quando prepareCampaign() processa
Então a lista final tem: [c1,c2,c3, 9999,8888, c4,c5,c6, 9999,8888, c7,c8,c9,c10, 9999,8888]

Dado número "+55 11 99999-9999" no grid
Quando CountryCodeInput adiciona código "+55"
Então o número se torna "+55+55 11 99999-9999"
  — (nota: lógica não previne duplicação de código)

Dado que o usuário cola "11999999999\n22888888888" em PasteNumber
Quando confirma
Então os 2 números são adicionados ao grid do Contact Sender
```

## Prioridade (MoSCoW)

| Requisito | MoSCoW | Justificativa |
|---|---|---|
| Normalização de número | Must | Sem isso, envio quebra |
| FriendlyNumbers intercalados | Should | Anti-ban importante |
| PasteNumber | Should | Facilita entrada de dados |
| CountryCodeInput | Should | Necessário para campanhas internacionais |
| NumberFilter (pré-validação) | Could | Opcional — RunSingle valida em tempo real |
| GenerateNumbers | Could | Feature específica para prospecção |

## Rastreabilidade de Código

| Arquivo | Classe | Cobertura |
|---|---|---|
| `CodeHere/WASender/FriendlyNumbers.cs` | `FriendlyNumbers` | 🟡 |
| `CodeHere/WASender/SingleLauncher.cs` | `prepareCampaign()` FriendlyNumbers section | 🟢 |
| `CodeHere/WASender/NumberFilter.cs` | `NumberFilter` | 🟡 |
| `CodeHere/WASender/QuickFilter.cs` | `QuickFilter` | 🟡 |
| `CodeHere/WASender/CountryCodeInput.cs` | `CountryCodeInput` | 🟡 |
| `CodeHere/WASender/PasteNumber.cs` | `PasteNumber` | 🟡 |
| `CodeHere/WASender/AutomationCommon.cs` | `GetNumbers()` | 🟢 |
