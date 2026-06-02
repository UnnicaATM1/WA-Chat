# Permissões e Acesso — WA Cha
> Gerado pelo Reversa Detective · 2026-06-02

---

## Modelo de Acesso

O WA Sender é um **aplicativo desktop single-user** — não há sistema de autenticação de usuários, roles ou RBAC. O controle de acesso existe em dois planos:

---

## 1. Controle de Ativação (Licença)

| Nível | Condição | Acesso |
|---|---|---|
| **Não ativado** | `Config.IsProductActive() = false` | Apenas tela de ativação — todas as funcionalidades bloqueadas |
| **Ativado** | Chave válida para o hardware | Acesso completo ao app |
| **Verificação secundária** | `WAPIHelper/WPPHelper.CheckExecutingAssembly()` | Verificado novamente ao iniciar cada campanha |

> 🟢 CONFIRMADO — hardware fingerprint vincula a licença ao PC específico.

---

## 2. Controle de Ferramentas (Feature Flags por Rebrander)

Cada ferramenta pode ser habilitada/desabilitada individualmente em `Strings.cs`:

| Ferramenta | Flag | Padrão |
|---|---|---|
| Get Group Members | `Get_Group_Member` | `true` |
| Grab Group Links from Web | `Grab_WhatsApp_Group_Links_from_web` | `true` |
| Auto Responder Bot | `WhatsApp_Auto_Responder_Bot` | `true` |
| Contact List Grabber | `Contact_List_Grabber` | `true` |
| Google Map Data Extractor | `Google_Map_Data_Extractor` | `true` |
| Auto Group Joiner | `Auto_Group_Joiner` | `true` |
| WhatsApp Number Filter | `WhatsApp_Number_Filter` | `true` |
| Grab Active Group Members | `Grab_Active_Group_Members` | `true` |
| Grab Chat List | `Grab_Chat_List` | `true` |
| Bulk Add Group Members | `Bulk_Add_Group_Members` | `true` |
| Group Finder | `Group_Finder` | `true` |
| Bulk Group Generator | `Bulk_Group_Generator` | `true` |
| Google Contact CSV Generator | `Google_Contact_CSV_Generator` | `true` |
| Website Email/Mobile Extractor | `Website_Email_Mobile_Extractor` | `true` |
| WhatsApp Warmer | `WhatsApp_Warmer` | `true` |
| Poll Report | `Poll_Report` | `true` |
| Social Media Extractor | `Social_Media_Data_Extractor` | `true` |
| All Schedules | `All_Schedules` | `true` |
| Group Warmer | `Group_Warmer` | `true` |
| Bulk Group Links Verify | `Bulk_Group_Links_Verify` | `true` |
| Chat Buttons | `EnableButtons` | **`false`** (DEPRECATED) |

> 🟢 CONFIRMADO — flags são `readonly static` em `Strings.cs`. Rebranders alteram compilando com flags diferentes.

---

## 3. Controle de Idioma

| Flag | Padrão | Efeito |
|---|---|---|
| `Allow_Users_to_Change_Language` | `true` | Mostra/oculta dropdown de idioma na UI |

> Se `false`, o idioma é fixo — útil para rebranders que distribuem em um único idioma.

---

## Observação sobre RBAC

Este sistema **não tem RBAC**. O modelo de permissões é binário: ativado ou não. Para o WA Chat (produto futuro), recomenda-se avaliar se modelos de assinatura (Starter/Pro/Enterprise) ou perfis de usuário são necessários.
