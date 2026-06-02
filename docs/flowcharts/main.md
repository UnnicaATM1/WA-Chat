# Flowchart — Módulo `main`
> Gerado pelo Reversa Archaeologist · 2026-06-02

---

## 1. Fluxo de Inicialização do Aplicativo

```mermaid
flowchart TD
    A([Program.Main]) --> B[Application.Run - WaSenderForm - args]
    B --> C[Form1_Load]
    C --> D[KillChromeDriverProcess]
    D --> E[init - idioma, cores, dropdown]
    E --> F[setTooltips]
    F --> G{IsProductActive?}
    G -->|Não| H[Activate.ShowDialog\nHide main form]
    H --> I[Retorna após ativação]
    G -->|Sim| I
    I --> J[LoadDocument - Dashboard.html]
    J --> K{ScheduleId presente?}
    K -->|Sim| L[runSchedule\nRunSingle ou RunGroup]
    K -->|Não| M[checkForPendingSchedules]
    M --> N{Há pendentes?}
    N -->|Sim| O[scheduleAdded - spawna ScheduleChecker.exe]
    N -->|Não| P[Fim do load]
    O --> P
    L --> P
    P --> Q[checkForInternalUpdate - async]
    P --> R[Blink - async, se configurado]
```

---

## 2. Fluxo de Envio Individual (Contact Sender)

```mermaid
flowchart TD
    A([btnStart_Click]) --> B[ValidateControls]
    B --> C[Coleta contacts do gridTargets]
    C --> D[Normaliza números\nRemove +, espaços]
    D --> E[Valida cada contact\nContactModelValidator]
    E --> F[Coleta settings - delays]
    F --> G[Valida SingleSettingModel]
    G --> H[CheckAndSendtoMessageModel\n×5 mensagens]
    H --> I[Valida cada MesageModel]
    I --> J[Valida WASenderSingleTransModel]
    J --> K{showValidationErrorIfAny}
    K -->|Erro| L[MessageBox.Show - erros]
    K -->|OK| M[SingleLauncher.ShowDialog]
    M --> N([Envio executado\nno módulo messaging])
```

---

## 3. Fluxo do Dashboard HTML (Tools)

```mermaid
flowchart TD
    A([browser11_DocumentCompleted]) --> B[setPrimaryColor - CSS dinâmico]
    B --> C[setLanguages - InvokeScript changeLabel]
    C --> D[setEnableDesableTools - feature flags]
    D --> E[Aguarda click do usuário]
    E --> F[Body_MouseDown11]
    F --> G{data-id do elemento}
    G --> H1[GrabGroupMembers → GetGroupMember]
    G --> H2[WhatsAppAutoreplyBot → WaAutoReplyForm]
    G --> H3[ContactListGrabber → ContactGrabber]
    G --> H4[GoogleMagDataExtractor → GmExtractorForm]
    G --> H5[WhatsAppNumberFilter → NumberFilter]
    G --> H6[WhatsAppWarmer → Warmer]
    G --> H7[Scheduler → AllSchedules]
    G --> H8[... 13 outras ferramentas ...]
    H1 & H2 & H3 & H4 & H5 & H6 & H7 & H8 --> I[this.Hide\nform.Show]
```

---

## 4. Fluxo de Auto-Update Interno

```mermaid
flowchart TD
    A([checkForInternalUpdate - async]) --> B[await Task.Delay 1000ms]
    B --> C[GET github.com internalupdateversion.txt]
    C --> D{remoteVersion > localVersion?}
    D -->|Não| E([Fim - sem ação])
    D -->|Sim| F[ShowPGBar - Atualizando...]
    F --> G[⚠️ GET http://shivjagar.in/update.zip\nHTTP sem TLS!]
    G --> H[Extrai ZIP para WAPIFolderFolder]
    H --> I[Verifica zip-slip path traversal]
    I --> J[Atualiza internalUpdateVersion no JSON]
    J --> K[Salva GeneralSettings.json]
    K --> L[hidePGBar]
    L --> M([Fim])
```

---

## 5. Fluxo de Extração Google Maps (NewUI)

```mermaid
flowchart TD
    A([btnInitWA_Click]) --> B[InputDialog.ShowDialog\nRecebe lista de queries]
    B --> C[registerBrowser\nAbre Browser - google.com/maps]
    C --> D[DoneInit → InitStatusEnum.Initialised]
    D --> E([Usuário clica Start Grabbing])
    E --> F[dataGridView1.Rows.Clear]
    F --> G[b.start - inputs 0 .searchQuery]
    G --> H{on_DataItem_GoogleMap}
    H --> I[addtoRow - adiciona ao grid]
    I --> J{doCounerIncremet}
    J --> K{totalCounter < inputs.Count?}
    K -->|Sim| L[b.start - próxima query]
    L --> H
    K -->|Não| M[Fecha Browser]
    M --> N{materialCheckbox1 Checked\ne não parado manualmente?}
    N -->|Sim| O[startcheckingEMailIds - async\nVisita cada website\nExtrai email]
    N -->|Não| P[ChangeCampStatus - Finish]
    O --> P
```
