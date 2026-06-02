# Dicionário de Dados — WA Cha
> Gerado pelo Reversa Archaeologist · 2026-06-02 | Módulo: main (parcial — será expandido)

---

## Modelos de Transação (WaSenderForm → Sender)

### `WASenderSingleTransModel`
| Campo | Tipo | Obrigatório | Padrão | Observação |
|---|---|---|---|---|
| `contactList` | `List<ContactModel>` | Sim | — | Mínimo 1 contato |
| `messages` | `List<MesageModel>` | Sim | — | Array fixo de 5 (nulls permitidos) |
| `settings` | `SingleSettingModel` | Sim | — | Configurações de delay |
| `friendlyNumbers` | `List<string>` | Não | null | Feature FriendlyNumbers |
| `sendTofriendlyNumbersAfterMessages` | `int` | Não | 0 | Intervalo para envio amigável |
| `buttonHolderModelList` | `List<ButtonHolderModel>` | Não | null | Botões interativos (feature flag) |
| `validationFailures` | `IList<ValidationFailure>` | — | — | Gerado pelo validator |

### `WASenderGroupTransModel`
| Campo | Tipo | Obrigatório | Padrão | Observação |
|---|---|---|---|---|
| `groupList` | `List<GroupModel>` | Sim | — | Mínimo 1 grupo |
| `messages` | `List<MesageModel>` | Sim | — | Array fixo de 5 |
| `settings` | `SingleSettingModel` | Sim | — | Configurações de delay |
| `validationFailures` | `IList<ValidationFailure>` | — | — | Gerado pelo validator |

### `MesageModel`
| Campo | Tipo | Obrigatório | Padrão | Observação |
|---|---|---|---|---|
| `longMessage` | `string` | Não | "" | Corpo do texto da mensagem |
| `files` | `List<FilesModel>` | Não | null | Anexos (mídia, contato, localização, áudio, sticker, videoNote) |
| `polls` | `List<PollModel>` | Não | null | Enquetes WA |
| `buttons` | `List<ButtonHolderModel>` | Não | null | Botões interativos (feature flag) |
| `validationFailures` | `IList<ValidationFailure>` | — | — | Gerado pelo validator |

### `FilesModel`
| Campo | Tipo | Obrigatório | Padrão | Observação |
|---|---|---|---|---|
| `Id` | `string` (GUID) | Sim | Guid.NewGuid() | Identificador único |
| `type` | `string` | Sim | "media" | Valores: `media`, `location`, `contact`, `audio`, `sticker`, `videoNote` |
| `filePath` | `string` | Condicional | — | Para tipo `media`, `audio`, `sticker`, `videoNote` |
| `fileName` | `string` | Não | — | Nome de exibição |
| `Caption` | `string` | Não | "" | Legenda do arquivo |
| `attachWithMainMessage` | `bool` | Não | false | Anexar junto com mensagem principal |
| `locationMessageModel` | `LocationMessageModel` | Condicional | — | Para tipo `location` |
| `contactMessageModel` | `ContactMessageModel` | Condicional | — | Para tipo `contact` |

### `ContactModel`
| Campo | Tipo | Obrigatório | Padrão | Observação |
|---|---|---|---|---|
| `number` | `string` | Sim | — | Número WhatsApp (sem +, sem espaço) |
| `name` | `string` | Não | "" | Nome do contato |
| `parameterModelList` | `List<ParameterModel>` | Não | null | Parâmetros extras das colunas do Excel |
| `sendStatusModel` | `SendStatusModel` | Sim | `isDone=false` | Status de envio |
| `validationFailures` | `IList<ValidationFailure>` | — | — | Gerado pelo validator |

### `GroupModel`
| Campo | Tipo | Obrigatório | Padrão | Observação |
|---|---|---|---|---|
| `Name` | `string` | Sim | — | Nome do grupo WhatsApp |
| `GroupId` | `string` | Sim | — | ID interno do grupo |
| `CanSend` | `bool?` | Não | null | Permissão de envio (null = não verificado) |
| `sendStatusModel` | `SendStatusModel` | Sim | `isDone=false` | Status de envio |
| `validationFailures` | `IList<ValidationFailure>` | — | — | Gerado pelo validator |

### `SingleSettingModel`
| Campo | Tipo | Obrigatório | Padrão | Observação |
|---|---|---|---|---|
| `delayAfterMessages` | `int` | Sim | — | Delay após N mensagens (segundos) |
| `delayAfterMessagesFrom` | `int` | Sim | — | Min delay após N mensagens |
| `delayAfterMessagesTo` | `int` | Sim | — | Max delay após N mensagens |
| `delayAfterEveryMessageFrom` | `int` | Sim | — | Min delay entre cada mensagem |
| `delayAfterEveryMessageTo` | `int` | Sim | — | Max delay entre cada mensagem |
| `validationFailures` | `IList<ValidationFailure>` | — | — | Gerado pelo validator |

### `GeneralSettingsModel`
| Campo | Tipo | Obrigatório | Padrão | Observação |
|---|---|---|---|---|
| `selectedLanguage` | `string` | Não | `Strings.selectedLanguage` | Nome do arquivo JSON de idioma |
| `internalUpdateVersion` | `int` | Não | 0 | Versão atual da atualização interna |
| `browserType` | `int` | Não | — | 1=WebView2, 2=Selenium |
| `scollDelay` | `int` | Não | 4 | Delay de scroll no Google Maps (segundos) |

---

## Modelos de Dados Geográficos

### `_DataItem_GoogleMap` (Google Maps extractor)
| Campo | Tipo | Fonte |
|---|---|---|
| `Business_name` | `string` | Google Maps |
| `Phone` | `string` | Google Maps |
| `Review` | `string` | Google Maps |
| `Rating` | `string` | Google Maps |
| `Category` | `string` | Google Maps |
| `Address` | `string` | Google Maps |
| `Website_url` | `string` | Google Maps |
| `Email` | `string` | Scraping do website (assíncrono pós-extração) |
| `Lat` | `string` | Google Maps |
| `Long` | `string` | Google Maps |
| `State` | `string` | Google Maps |
| `City` | `string` | Google Maps |

---

## Tipos Auxiliares

### `PollModel`
| Campo | Tipo | Observação |
|---|---|---|
| `id` | `string` | GUID de identificação para edição |
| `PollName` | `string` | Nome/pergunta da enquete |
| `editMode` | `bool` | Flag de modo edição |

### `ParameterModel`
| Campo | Tipo | Observação |
|---|---|---|
| `ParameterName` | `string` | Nome da coluna extra do Excel |
| `ParameterValue` | `string` | Valor da célula |

### `SendStatusModel`
| Campo | Tipo | Observação |
|---|---|---|
| `isDone` | `bool` | Indica se o envio foi concluído |

### `LocationMessageModel`
| Campo | Tipo |
|---|---|
| `name` | `string` |
| `lat` | `string` |
| `lng` | `string` |

### `ContactMessageModel`
| Campo | Tipo |
|---|---|
| `name` | `string` |
| `number` | `string` |

---

> **Nota:** Este dicionário será expandido com os demais módulos à medida que o Archaeologist avança.
