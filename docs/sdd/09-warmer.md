# Aquecimento de Conta (Warmer)
> SDD gerado pelo Reversa Writer · 2026-06-02
> Componentes: `Warmer.cs` + `RunWarmer.cs`

## Visão Geral
Ferramenta de aquecimento de contas WhatsApp novas ou pouco usadas. Simula atividade humana enviando mensagens entre uma lista de números "amigos" com delays aleatórios, reduzindo o risco de banimento por spam do WhatsApp. Suporta modo individual (One-to-One) e grupo (One-to-Many/Group Warmer).

## Responsabilidades

- Enviar mensagens automáticas entre números amigáveis 🟡
- Aplicar delays aleatórios para simular comportamento humano 🟡
- Suportar modo individual e modo de grupo 🟢
- Usar dataset de textos de aquecimento (v3.3: substituído por não-ofensivo) 🟢
- Permitir seleção de método de warming: One-to-One ou One-to-Many 🟢
- Monitorar status de envio por contato 🟡

## Interface

### `Warmer`
- `new Warmer(WaSenderForm)` — modo individual
- `new Warmer(WaSenderForm, true)` — modo Group Warmer
- Acessível pelo dashboard: "WhatsApp Warmer" e "WhatsApp Group Warmer"

### `WarmerModel` (inferido por analogia)
| Campo | Tipo | Descrição |
|---|---|---|
| Contatos amigos | `List<string>` | Números que receberão mensagens |
| Textos | dataset | Textos pré-configurados para aquecimento |
| Delays | min/max | Intervalo aleatório entre envios |

## Regras de Negócio

- Dataset de textos substituído na v3.3 por conteúdo não-ofensivo 🟢
- **Dataset em JSON externo editável** (com fallback para JSON embutido default) — WA Chat deve implementar assim 🟢 [Confirmado pelo usuário]
- **Modo One-to-One: fluxo bidirecional real** — A envia para B, B responde automaticamente para A. Requer pelo menos 2 contas ativas. 🟢 [Confirmado pelo usuário]
- Modo One-to-Many: uma conta envia para múltiplas contas 🟢
- Group Warmer: contas conversam em um grupo comum (v3.6+) 🟢
- Segue o mesmo padrão de inicialização browser que RunSingle (WAPI/WPP) 🟡
- Delays aleatórios entre envios para simular humano 🟡

## Fluxo Principal

```
1. Warmer inicializa com modo (individual ou grupo)
2. Inicializa browser WA (initBaseWA)
3. Aguarda WA carregado
4. Loop de aquecimento:
   - Para cada par de contatos amigos
   - Envia mensagem do dataset
   - Delay aleatório
   - Continua até Stop manual
```

## Dependências

- `WAPIHelper/WPPHelper` — envio de mensagens 🟡
- `Utils.getRandom()` — delays aleatórios 🟡
- `RunWarmer.cs` — motor de execução 🟡

## Critérios de Aceitação

```gherkin
Dado que o usuário configurou Warmer com 3 números amigos
  E conta WA inicializada
Quando clicar "Start"
Então o sistema envia mensagens sequencialmente entre os números
  E aguarda delay aleatório entre cada envio
  E continua até Stop manual

Dado Group Warmer com 2 contas configuradas
Quando Start
Então as 2 contas trocam mensagens em um grupo comum
```

## Prioridade (MoSCoW)

| Requisito | MoSCoW | Justificativa |
|---|---|---|
| Envio entre contas amigos | Must | Core do warmer |
| Delays aleatórios | Must | Sem variação, bot é detectável |
| Stop manual | Must | Controle de fluxo |
| Dataset de textos não-ofensivos | Must | v3.3 corrigiu conteúdo |
| Group Warmer (v3.6) | Should | Feature importante mas separada |
| One-to-One vs One-to-Many | Could | Distinção útil mas não crítica |

## Rastreabilidade de Código

| Arquivo | Classe | Cobertura |
|---|---|---|
| `CodeHere/WASender/Warmer.cs` | `Warmer` | 🟡 |
| `CodeHere/WASender/RunWarmer.cs` | `RunWarmer` | 🟡 |
