# C4 — Contexto (Nível 1)
> Gerado pelo Reversa Architect · 2026-06-02

```mermaid
C4Context
    title WA Chat — Diagrama de Contexto

    Person(user, "Operador", "Usuário do WA Chat no Windows")
    Person_Ext(recipient, "Destinatário", "Pessoa que recebe as mensagens no WhatsApp")

    System(wasender, "WA Chat", "Automação de WhatsApp Web: envio em massa, extração de dados, gestão de grupos, agendamentos")

    System_Ext(whatsapp, "WhatsApp Web", "web.whatsapp.com — interface web do WhatsApp")
    System_Ext(gmaps, "Google Maps", "maps.google.com — extração de dados de negócios locais")
    System_Ext(websites, "Websites", "Sites de negócios — extração de e-mail e telefone")
    System_Ext(github, "GitHub CDN", "Servidor de versão e updates internos")
    System_Ext(updateserver, "Update Server", "shivjagar.in — pacote de atualização interna (HTTP)")
    System_Ext(codecanyon, "CodeCanyon", "Marketplace de licença (via hardware fingerprint)")

    Rel(user, wasender, "Configura e inicia campanhas", "UI WinForms")
    Rel(wasender, whatsapp, "Envia mensagens e extrai dados", "HTTPS/WS via browser automation (WAPI/WPP)")
    Rel(whatsapp, recipient, "Entrega mensagens")
    Rel(wasender, gmaps, "Extrai dados de negócios locais", "HTTPS via browser automation")
    Rel(wasender, websites, "Extrai e-mail e telefone", "HTTP/HTTPS via WebRequest")
    Rel(wasender, github, "Verifica versão disponível", "HTTPS GET")
    Rel(wasender, updateserver, "Baixa atualização interna", "⚠️ HTTP GET (sem TLS)")
    Rel(wasender, codecanyon, "Valida licença por hardware", "Hardware fingerprint (offline)")
```

## Personas

| Persona | Descrição |
|---|---|
| **Operador** | Usuário que opera o WA Chat no seu Windows PC. Configura campanhas, seleciona alvos, inicia envios e monitora resultados. Pode ser o próprio dono da empresa ou um funcionário. |
| **Destinatário** | Pessoa que recebe a mensagem via WhatsApp. Não interage com o WA Chat diretamente. |
| **Rebrander** | Desenvolvedor/distribuidor que comprou o código-fonte no CodeCanyon e revende como produto white-label. Customiza nome, logo e features via Strings.cs/Config.cs. (Não aparece no runtime, apenas na distribuição.) |

## Sistemas Externos

| Sistema | Integração | Confiança |
|---|---|---|
| WhatsApp Web | Core do produto — sem ele, app não funciona | Alta criticidade |
| Google Maps | Opcional — usado pelo GmExtractor | Média criticidade |
| Websites externos | Opcional — scraping de e-mail | Baixa criticidade |
| GitHub CDN | Verificação de versão — falha silenciosa | Baixa criticidade |
| shivjagar.in | ⚠️ HTTP sem TLS — vetor de ataque potencial | **Risco de segurança** |
| CodeCanyon | Validação offline por fingerprint | Alta criticidade (ativação) |
