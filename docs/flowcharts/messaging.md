# Flowchart — Módulo `messaging`
> Gerado pelo Reversa Archaeologist · 2026-06-02

---

## 1. Fluxo Completo de Campanha Single

```mermaid
flowchart TD
    A([WaSenderForm\nValidateControls]) --> B[SingleLauncher.ShowDialog]
    B --> C[prepareCampaign\nFriendlyNumbers insertion\nAccount selection\nMode config]
    C --> D{Erros?}
    D -->|Sim| E[Dialog de erro]
    D -->|Não| F[RunSingle.Show]
    F --> G[btnInitWA_Click → initBaseWA]
    G --> H{browserType?}
    H -->|1 Selenium| I[initWA\nChromeDriver + WAPI]
    H -->|2 WebView2| J[initWABrowser\nWaSenderBrowser + WPP]
    I & J --> K[timerInitChecker\npoll 1s]
    K --> L{WA carregado?}
    L -->|Não| K
    L -->|Sim| M[ChangeInitStatus - Initialised]
    M --> N[startAutoRun ou aguarda Start]
    N --> O[doStartWork]
    O --> P[campaign_completed\nHTML report + DB update]
```

---

## 2. Algoritmo de Atribuição de Contas (Multi-Account)

```mermaid
flowchart TD
    A([Para cada contato]) --> B[MinUsage = accounts.Min - usedCount]
    B --> C[account = OrderBy-ID .Where - usedCount==MinUsage .First]
    C --> D{switchCounter < swipeAccountAfterMessages?}
    D -->|Sim| E[contact.senderId = account.ID\nswitchCounter++]
    D -->|Não| F[account.usedCount++\nrecalculate MinUsage\nget new account\nswitchCounter = 1]
    E & F --> G([Próximo contato])
```

---

## 3. Loop Principal de Envio por Contato

```mermaid
flowchart TD
    A([foreach contact]) --> B{IsPaused?}
    B -->|Sim| C[while IsPaused - await 1s]
    C --> B
    B -->|Não| D{IsStopped?}
    D -->|Sim| E([Return])
    D -->|Não| F[Normaliza número\nRemove + espaço hífen]
    F --> G{Na block list?}
    G -->|Sim| H[Status: BlockListed_Ignored]
    G -->|Não| I{queryExists?\nbr55 ci225 ar54}
    I --> J{SafeMode + isNumberValid?}
    J -->|Não| K[Status: ContactNotFound ou SafeMode_Ignored]
    J -->|Sim| L[getChat - verifica existência]
    L --> M{Autenticado?}
    M -->|Não| N[Status: LoggedOut]
    M -->|Sim| O{IsRotateMessages?}
    O -->|Sim| P[random.Next → 1 mensagem]
    O -->|Não| Q[itera todas as mensagens]
    P & Q --> R[SendMessageSync]
    R --> S[delay após N msgs\ngetRandom × 1000ms]
    S --> T[Status: Success ou Failed]
    H & K & N & T --> U([Próximo contato])
```

---

## 4. Despachante de Tipos de Mensagem (SendMessageSync)

```mermaid
flowchart TD
    A([Para cada file em mesageModel.files]) --> B{file.type?}
    B -->|media| C{ext?}
    C -->|.mp4| D{attachWithMainMessage?}
    D -->|true| E[SendVideo com texto principal]
    D -->|false| F[SendVideo só caption]
    C -->|.ogg| G[OGG → audio/mp3 base64\nSendAudio]
    C -->|outros| H[SendAttachment\nbase64 + MIME]
    B -->|audio| I[sendAudioFile]
    B -->|videoNote| J[sendVideoNote\nvideo/mp4]
    B -->|sticker| K[sendSticker]
    B -->|location| L[SendLocationMessage\nlat+lng+name+addr+url]
    B -->|contact| M[SendsendVCardContactMessage\nnumber+name]
    E & F & G & H & I & J & K & L & M --> N[delay delayAfterEveryMessage]
    N --> O([Após todos os arquivos])
    O --> P{Texto principal não vazio?}
    P -->|contém URL| Q{disableLinkPreview?}
    Q -->|false| R[sendTextMessageWithPreview]
    Q -->|true| S[SendMessage]
    P -->|sem URL| S
    S & R --> T{polls?}
    T -->|Sim| U[sendCreatePollMessageToNumber\npara cada poll]
    T -->|Não| V([Fim SendMessageSync])
    U --> V
```

---

## 5. FriendlyNumbers Insertion (prepareCampaign)

```mermaid
flowchart TD
    A([contactList original]) --> B[Chunk por friendlyListSendAfter]
    B --> C{Para cada chunk}
    C --> D[AddRange chunk - N contatos reais]
    D --> E{Para cada número amigável}
    E --> F[Add ContactModel com isFriendly=true]
    F --> G{Mais amigáveis?}
    G -->|Sim| E
    G -->|Não| H{Mais chunks?}
    H -->|Sim| C
    H -->|Não| I([contactList final:\nReal×N + Friendly×M + Real×N + Friendly×M...])
```
