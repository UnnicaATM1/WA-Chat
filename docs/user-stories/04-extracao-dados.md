# User Story — Extração de Dados
> WA Chat · 2026-06-02

## Épico
Coletar leads (números, e-mails, dados de negócios) de diversas fontes para uso em campanhas.

---

## US-12: Extrair negócios do Google Maps

**Como** operador de marketing
**Quero** buscar negócios por categoria e cidade no Google Maps e exportar seus dados de contato
**Para que** eu construa listas de leads qualificados

### Critérios de Aceitação

```gherkin
Dado que o operador inseriu 3 queries: "farmácias SP", "farmácias RJ", "farmácias BH"
Quando clicar "Start Grabbing"
Então o sistema executa cada query sequencialmente no Google Maps
  E exibe em tempo real: Nome, Telefone, Categoria, Endereço, Website, Lat/Lng
  E ao concluir, o contador total é exibido

Dado opção "Grab Email IDs" marcada
Quando extração de Maps concluir
Então sistema visita cada website e extrai e-mail automaticamente
  E preenche a coluna Email no grid

Dado extração concluída com 200 registros
Quando operador clica "Export Excel"
Então arquivo .xlsx é baixado com todos os 12 campos por registro

Dado que operador clica "Import Numbers"
Quando confirma
Então os números extraídos vão direto para o grid do Contact Sender
```

---

## US-13: Extrair e-mails de lista de websites

**Como** operador
**Quero** extrair e-mails de uma lista de websites automaticamente
**Para que** eu não precise visitar cada site manualmente

### Critérios de Aceitação

```gherkin
Dado lista de 20 URLs inserida no WebScrapper
Quando operador inicia extração
Então o sistema visita cada site
  E busca e-mail na página principal e na página de contato
  E exibe resultados em tempo real

Dado website "https://empresa.com.br/contato" com e-mail na página de contato
Quando EmailExtractor processa "empresa.com.br"
Então o e-mail é encontrado na página de contato (2º estágio)

Dado e-mail fictício "test@example.com" encontrado
Quando FindCorrectEmail filtra
Então o e-mail é descartado e o campo fica vazio
```

---

## US-14: Filtrar números WA válidos antes do envio

**Como** operador que importou uma lista bruta de números
**Quero** verificar quais números têm WhatsApp ativo antes de enviar
**Para que** eu não desperdice mensagens em números sem WA

### Critérios de Aceitação

```gherkin
Dado lista de 500 números importada
  E configuração "Filtrar números antes de enviar" ativada
Quando operador inicia campanha
Então o sistema verifica cada número antes do envio
  E números sem WA recebem status "ContactNotFound" sem tentar enviar
  E o relatório final separa: enviados, não encontrados, bloqueados

Dado número "+55 11 99999-9999" com formato incorreto
Quando passa pela normalização
Então o + e o espaço são removidos: "5511999999999"
  E o envio usa o número normalizado
```
