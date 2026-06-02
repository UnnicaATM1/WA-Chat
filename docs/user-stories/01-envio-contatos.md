# User Story — Envio em Massa para Contatos
> WA Chat · 2026-06-02

## Épico
Envio de mensagens WhatsApp em massa para listas de contatos individuais.

---

## US-01: Configurar e iniciar campanha de contatos

**Como** operador do WA Chat
**Quero** carregar uma lista de números, configurar até 5 mensagens com anexos e iniciar o envio
**Para que** eu alcance todos os meus clientes com uma comunicação personalizada

### Critérios de Aceitação

```gherkin
Dado que o operador importou 100 números de um arquivo Excel
  E configurou 2 mensagens (1 texto + 1 imagem)
  E configurou delay de 5 a 10 segundos entre mensagens
Quando clicar em "Iniciar Campanha"
Então o sistema envia as 2 mensagens para cada número em sequência
  E exibe progresso em tempo real (X/100 enviados)
  E o relatório final mostra status de cada envio

Dado que um número está na block list
Quando o sistema processar esse número
Então o envio é pulado com status "BlockListed_Ignored"
  E o loop continua normalmente

Dado que a conta WA deslogou durante o envio
Quando o sistema detectar conta deslogada
Então aquele contato recebe status "LoggedOut"
  E o loop continua para o próximo contato
```

---

## US-02: Personalizar mensagens com dados do Excel

**Como** operador
**Quero** usar colunas extras do Excel como parâmetros na mensagem (`{{nome}}`, `{{cidade}}`)
**Para que** cada destinatário receba uma mensagem personalizada

### Critérios de Aceitação

```gherkin
Dado arquivo Excel com colunas: Número, Nome, Cidade
  E mensagem configurada: "Olá {{Nome}}, temos uma oferta para {{Cidade}}!"
Quando o sistema processar o contato "Maria" de "São Paulo"
Então a mensagem enviada é "Olá Maria, temos uma oferta para São Paulo!"

Dado marcador `{{RANDOM}}` na mensagem
Quando enviado
Então o marcador é substituído por um número aleatório
```

---

## US-03: Pausar e retomar campanha

**Como** operador
**Quero** pausar uma campanha em andamento e retomá-la depois
**Para que** eu possa interromper sem perder o progresso

### Critérios de Aceitação

```gherkin
Dado campanha rodando com 50 de 100 contatos processados
Quando o operador clica "Pausar"
Então o envio para imediatamente
  E o status muda para "Pausado"
  E os 50 contatos já processados NÃO são reenviados

Quando o operador clica "Iniciar" com campanha pausada
Então o envio retoma a partir do contato 51
```

---

## US-04: Usar Safe Mode para não enviar a desconhecidos

**Como** operador preocupado com banimento da conta
**Quero** ativar "Safe Mode" que só envia para quem já esteve em contato comigo
**Para que** eu reduza o risco de minha conta ser marcada como spam

### Critérios de Aceitação

```gherkin
Dado Safe Mode ativado
  E número "+5511999999999" NÃO tem histórico de chat com a conta remetente
Quando o sistema processar esse número
Então o envio é pulado com status "SafeMode_Ignored"
  E o relatório indica que foi ignorado por Safe Mode
```

---

## US-05: Salvar e recarregar campanha (Ctrl+S / Ctrl+O)

**Como** operador
**Quero** salvar a configuração de uma campanha e recarregá-la depois
**Para que** eu reutilize configurações sem reconfigurar do zero

### Critérios de Aceitação

```gherkin
Dado campanha configurada com 3 mensagens e 50 contatos
Quando o operador pressiona Ctrl+S
Então um arquivo .json é salvo com toda a configuração

Dado arquivo .json de campanha salvo
Quando o operador pressiona Ctrl+O e seleciona o arquivo
Então a campanha é restaurada com contatos e mensagens preenchidos
```
