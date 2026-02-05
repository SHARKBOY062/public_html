# Integração Pluggou - Configuração

## Credenciais

- **Public Key**: `PAINEL_Public_ILWTGO1LR8A7QNMRN9RDXYQZ5LDUAAJY`
- **Secret Key**: `PAINEL_Private_HSQWWOAIKFPPSG252HIJZAH12KGVKMYHQML33RFCR2KZZM2XL7NFD66IF9LXPBRL`

## Configuração do Webhook

Para receber notificações automáticas de pagamento, você precisa configurar a URL do webhook no painel da Pluggou:

### URL do Webhook

```
https://SEU_DOMINIO.com/receita/receita/pagamento/php/webhook.php
```

**Importante**: Substitua `SEU_DOMINIO.com` pelo seu domínio real.

### Como Configurar

1. Acesse o painel da Pluggou
2. Vá em Configurações → Webhooks
3. Adicione a URL acima
4. Salve as configurações

## Arquivos da Integração

- **api.php**: Cria transações PIX e consulta saldo
- **webhook.php**: Recebe notificações da Pluggou sobre mudanças de status
- **check_status.php**: Endpoint para o frontend verificar status da transação
- **transaction_status.json**: Armazena os status das transações (criado automaticamente)
- **webhooks.log**: Log de todos os webhooks recebidos (criado automaticamente)
- **log_pluggou.json**: Log das requisições feitas para a API Pluggou

## Fluxo de Pagamento

1. Frontend chama `api.php` (POST) para criar transação
2. API Pluggou retorna QR Code PIX
3. Cliente paga o PIX
4. Pluggou envia webhook para `webhook.php`
5. Webhook salva status em `transaction_status.json`
6. Frontend consulta `check_status.php` a cada 5 segundos
7. Quando status = "paid", redireciona para página de sucesso

## Testando a Integração

### 1. Criar Transação

```bash
curl -X POST http://localhost/receita/receita/pagamento/php/api.php \
  -H "Content-Type: application/json" \
  -d '{
    "nome": "João Silva",
    "cpf": "12345678900",
    "telefone": "11987654321",
    "email": "teste@email.com",
    "amount": 14283
  }'
```

### 2. Verificar Status

```bash
curl http://localhost/receita/receita/pagamento/php/check_status.php?transaction_id=ID_DA_TRANSACAO
```

## Logs e Debug

- Todos os webhooks são salvos em `webhooks.log`
- Requisições para Pluggou são salvas em `log_pluggou.json`
- Status das transações em `transaction_status.json`

## Segurança

⚠️ **IMPORTANTE**: 
- Nunca exponha suas chaves em repositórios públicos
- Em produção, mova as credenciais para variáveis de ambiente
- Valide sempre os dados recebidos dos webhooks
