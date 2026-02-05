<?php
header("Content-Type: application/json");
header("Access-Control-Allow-Origin: *");

// Verificar se foi passado o ID da transação
if (!isset($_GET['transaction_id'])) {
    http_response_code(400);
    echo json_encode(['error' => 'Transaction ID required']);
    exit;
}

$transactionId = trim($_GET['transaction_id']);
$statusFile = __DIR__ . '/transaction_status.json';

// Função para gerar hash de segurança
function generateSecurityHash($id, $status, $timestamp, $cpf = '')
{
    $data = "$id:$status:$timestamp:$cpf";
    return hash('sha256', $data);
}

// Verificar se o arquivo existe
if (!file_exists($statusFile)) {
    $response = [
        'id' => $transactionId,
        'status' => 'pending',
        'message' => 'Aguardando pagamento',
        'updated_at' => date('Y-m-d H:i:s')
    ];

    // Adicionar hash
    $response['hash'] = generateSecurityHash(
        $response['id'],
        $response['status'],
        $response['updated_at']
    );

    echo json_encode($response);
    exit;
}

// Ler dados do arquivo
$statusData = json_decode(file_get_contents($statusFile), true) ?? [];

// Verificar se existe status para esta transação
if (!isset($statusData[$transactionId])) {
    $response = [
        'id' => $transactionId,
        'status' => 'pending',
        'message' => 'Aguardando pagamento',
        'updated_at' => date('Y-m-d H:i:s')
    ];

    // Adicionar hash
    $response['hash'] = generateSecurityHash(
        $response['id'],
        $response['status'],
        $response['updated_at']
    );

    echo json_encode($response);
    exit;
}

// Pegar dados da transação
$transaction = $statusData[$transactionId];

// Adicionar hash de segurança
$transaction['hash'] = generateSecurityHash(
    $transaction['id'],
    $transaction['status'],
    $transaction['updated_at'] ?? date('Y-m-d H:i:s')
);

// Retornar status da transação
echo json_encode($transaction);
exit;
