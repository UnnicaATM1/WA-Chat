# ADR-001 — Dual-Mode Browser Engine (WAPI vs WPP)
> Retroativo — evidência: changelogs v2.0+, código RunSingle.cs

## Status
ATIVO — ambos os modos coexistem

## Contexto
O sistema precisa automatizar o WhatsApp Web para enviar mensagens, extrair dados e executar ações. Duas abordagens foram implementadas.

## Decisão
Manter dois motores de automação paralelos, selecionados via `generalSettingsModel.browserType`:
- **browserType=1**: WAPI — Selenium + ChromeDriver + injeção de `wapi.js`
- **browserType=2**: WPP — WebView2 embutido + WPPHelper + injeção de WPP script

## Motivação
- **WAPI (browserType=1)**: primeira implementação. Usa Chrome externo. Mais simples, mas exige ChromeDriver atualizado manualmente com cada update do Chrome. Single-conta apenas.
- **WPP (browserType=2)**: implementação mais nova. Browser embutido (sem dependência externa). Suporta **múltiplas contas simultâneas** em abas separadas. Melhor para campanhas grandes.

## Alternativas consideradas
- **Single engine**: migrar completamente para WPP. Rejeitado para manter compatibilidade com usuários que preferem Chrome externo.
- **Electron/Puppeteer**: não considerado (ecossistema .NET).

## Consequências
- ✅ Flexibilidade: usuário escolhe conforme necessidade
- ✅ Multi-conta disponível (WPP)
- ⚠️ Duplicação de código: toda lógica de envio tem dois branches `if(browserType==1)` / `else if(browserType==2)`
- ⚠️ ChromeDriver precisa ser atualizado manualmente com cada nova versão do Chrome
- ⚠️ Dois helpers fechados (WAPIHelper.dll + WPPHelper.dll) — dependência opaca
