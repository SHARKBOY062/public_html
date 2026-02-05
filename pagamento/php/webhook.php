<?php
ini_set('display_errors', 0);
error_reporting(0);

header("Content-Type: application/json");

// Pluggou API Credentials
define('PLUGGOU_PUBLIC_KEY', 'PAINEL_Public_ILWTGO1LR8A7QNMRN9RDXYQZ5LDUAAJY');
define('PLUGGOU_SECRET_KEY', 'PAINEL_Private_HSQWWOAIKFPPSG252HIJZAH12KGVKMYHQML33RFCR2KZZM2XL7NFD66IF9LXPBRL');

// Receber dados do webhook
$rawInput = file_get_contents("php://input");
$webhookData = json_decode($rawInput, true);

// Log do webhook recebido
function log_webhook($data)
{
    $logFile = __DIR__ . '/webhooks.log';
    $timestamp = date('Y-m-d H:i:s');
    $logEntry = "[$timestamp] " . json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE) . "\n\n";
    file_put_contents($logFile, $logEntry, FILE_APPEND);
}

log_webhook($webhookData);

// Validar estrutura do webhook
if (!isset($webhookData['event_type']) || !isset($webhookData['data'])) {
    http_response_code(400);
    echo json_encode(['error' => 'Invalid webhook structure']);
    exit;
}

$eventType = $webhookData['event_type'];
$data = $webhookData['data'];

// Processar webhook de transação
if ($eventType === 'transaction') {
    $transactionId = $data['id'] ?? null;
    $status = $data['status'] ?? null;
    $amount = $data['amount'] ?? 0;
    $liquidAmount = $data['liquid_amount'] ?? 0;
    $updatedAt = date('Y-m-d H:i:s');

    // Salvar status da transação em arquivo JSON
    $statusFile = __DIR__ . '/transaction_status.json';
    $statusData = [];

    if (file_exists($statusFile)) {
        $statusData = json_decode(file_get_contents($statusFile), true) ?? [];
    }

    $statusData[$transactionId] = [
        'id' => $transactionId,
        'status' => $status,
        'amount' => $amount,
        'liquid_amount' => $liquidAmount,
        'paid_at' => $data['paid_at'] ?? null,
        'updated_at' => $updatedAt
    ];

    file_put_contents($statusFile, json_encode($statusData, JSON_PRETTY_PRINT));

    // Retornar 200 para confirmar recebimento
    http_response_code(200);
    echo json_encode(['success' => true, 'message' => 'Webhook processed']);
    exit;
}

// Processar webhook de saque
if ($eventType === 'withdrawal') {
    $withdrawalId = $data['id'] ?? null;
    $status = $data['status'] ?? null;

    log_webhook([
        'type' => 'withdrawal',
        'id' => $withdrawalId,
        'status' => $status
    ]);

    http_response_code(200);
    echo json_encode(['success' => true, 'message' => 'Withdrawal webhook processed']);
    exit;
}

// Evento desconhecido
http_response_code(200);
echo json_encode(['success' => true, 'message' => 'Unknown event type']);
exit;
