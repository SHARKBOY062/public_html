<?php
ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Auth-Key, X-Secret-Key");
header("Content-Type: application/json");

// Preflight (OPTIONS)
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

/**
 * ========= CONFIG (USE ENV) =========
 * Defina no servidor (.env / painel):
 *  - BSXNEX_AUTH_KEY
 *  - BSXNEX_SECRET_KEY
 *  - BSXNEX_API_URL
 */
define('BSXNEX_API_URL', getenv('BSXNEX_API_URL') ?: 'https://bsxnex.live/api');
define('BSXNEX_AUTH_KEY', getenv('BSXNEX_AUTH_KEY') ?: '4e4934510ae86c59433b6b2e2a9de6f1');
define('BSXNEX_SECRET_KEY', getenv('BSXNEX_SECRET_KEY') ?: '16fbf3ab45911818388751331a1d54c05f3ec10d9cb88a7c20a03712c45bced7');

// ====== INPUT ======
$rawInput = file_get_contents("php://input");
$contentType = $_SERVER["CONTENT_TYPE"] ?? $_SERVER["HTTP_CONTENT_TYPE"] ?? '';
$_DATA = [];

if (stripos($contentType, 'application/json') !== false) {
    $_DATA = json_decode($rawInput, true) ?: [];
} elseif ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $_DATA = $_POST ?: [];
}

// ====== HELPERS ======
function sanitizeInput($data) {
    return htmlspecialchars(strip_tags(trim((string)$data)));
}

function onlyDigits($v) {
    return preg_replace('/\D+/', '', (string)$v);
}

function log_debug($filename, $data) {
    file_put_contents(
        __DIR__ . "/$filename",
        is_array($data) ? json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE) : (string)$data
    );
}

function makeBsxnexRequest($endpoint, $method = 'GET', $data = null) {
    $url = rtrim(BSXNEX_API_URL, '/') . $endpoint;

    $headers = [
        'Content-Type: application/json',
        'X-Auth-Key: ' . BSXNEX_AUTH_KEY,
        'X-Secret-Key: ' . BSXNEX_SECRET_KEY,
    ];

    $curl = curl_init();
    curl_setopt_array($curl, [
        CURLOPT_URL => $url,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER => $headers,
        CURLOPT_SSL_VERIFYPEER => true,
        CURLOPT_TIMEOUT => 30,
        CURLOPT_CUSTOMREQUEST => $method,
    ]);

    if ($data !== null) {
        curl_setopt($curl, CURLOPT_POSTFIELDS, json_encode($data, JSON_UNESCAPED_UNICODE));
    }

    $response = curl_exec($curl);
    $http_code = curl_getinfo($curl, CURLINFO_HTTP_CODE);
    $curl_error = curl_error($curl);
    curl_close($curl);

    return [
        'response' => $response,
        'http_code' => $http_code,
        'error' => $curl_error
    ];
}

// Log entrada (ajuda no debug)
log_debug('metodo.log', [
    'method' => $_SERVER['REQUEST_METHOD'],
    'content_type' => $contentType,
    'raw_input' => $rawInput,
    'parsed' => $_DATA
]);

// ====== SANITY CHECK CHAVES ======
if (!BSXNEX_AUTH_KEY || !BSXNEX_SECRET_KEY) {
    // Você pode comentar isso se preferir “deixar passar”, mas é melhor bloquear.
    // (evita ficar criando transações sem autenticação e achar que "a API tá fora")
    // Só não bloqueia OPTIONS.
    // Se quiser, remova este if.
    // ----
    // Importante: NÃO exponha as chaves no JSON de erro.
    // ----
    // (Se estiver em produção, talvez retornar 500)
    // ----
    // Aqui vamos retornar 500.
    http_response_code(500);
    echo json_encode(['error' => 'Credenciais da API não configuradas no servidor.']);
    exit;
}

// ======================================================
// GET: consultar status (você não enviou o endpoint de consulta)
// ======================================================
// Convenção: ?transaction_id=12  OU  ?external_id=PEDIDO-123
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $transactionId = isset($_GET['transaction_id']) ? (int)$_GET['transaction_id'] : 0;
    $externalId = isset($_GET['external_id']) ? sanitizeInput($_GET['external_id']) : '';

    /**
     * ⚠️ Você NÃO informou qual endpoint consulta status.
     * Vou tentar dois padrões comuns:
     *  1) GET /transaction/{id}
     *  2) GET /transaction/pix/{id}
     *
     * Se nenhum funcionar (404/400), devolvo "pendente" e você usa webhook.
     */
    if ($transactionId > 0) {
        $try1 = makeBsxnexRequest('/transaction/' . $transactionId, 'GET');
        $json1 = json_decode($try1['response'], true);

        if (!$try1['error'] && in_array($try1['http_code'], [200, 201]) && is_array($json1)) {
            echo json_encode($json1);
            exit;
        }

        $try2 = makeBsxnexRequest('/transaction/pix/' . $transactionId, 'GET');
        $json2 = json_decode($try2['response'], true);

        if (!$try2['error'] && in_array($try2['http_code'], [200, 201]) && is_array($json2)) {
            echo json_encode($json2);
            exit;
        }

        echo json_encode([
            'transaction_id' => $transactionId,
            'status' => 'pendente',
            'warning' => 'Endpoint de consulta não confirmado. Informe o endpoint correto para status.'
        ]);
        exit;
    }

    if ($externalId) {
        // Sem endpoint informado, retorno pendente.
        echo json_encode([
            'external_id' => $externalId,
            'status' => 'pendente',
            'warning' => 'Sem endpoint de consulta por external_id. Use webhook ou informe endpoint.'
        ]);
        exit;
    }

    echo json_encode(['error' => 'Informe transaction_id ou external_id.']);
    exit;
}

// ======================================================
// POST: criar nova transação PIX
// ======================================================
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $nome = sanitizeInput($_DATA['nome'] ?? $_DATA['name'] ?? '');
    $cpf = onlyDigits($_DATA['cpf'] ?? $_DATA['document'] ?? '');
    $telefone = onlyDigits($_DATA['telefone'] ?? $_DATA['phone'] ?? '');
    $amountRaw = $_DATA['amount'] ?? null;

    // external_id (opcional mas recomendado)
    $externalId = sanitizeInput($_DATA['external_id'] ?? ($_DATA['pedido_id'] ?? ''));

    // Validações
    if (!$nome || !$telefone || !$cpf || $amountRaw === null) {
        http_response_code(400);
        echo json_encode(['error' => 'Campos obrigatórios inválidos: name/nome, phone/telefone, document/cpf, amount.']);
        exit;
    }

    if (strlen($cpf) !== 11) {
        http_response_code(400);
        echo json_encode(['error' => 'CPF inválido (precisa ter 11 dígitos).']);
        exit;
    }

    if (strlen($telefone) < 10 || strlen($telefone) > 11) {
        http_response_code(400);
        echo json_encode(['error' => 'Telefone inválido (10 ou 11 dígitos).']);
        exit;
    }

    // Amount: sua API espera 49.90 (float), então vamos normalizar.
    // Aceita "49.90" ou 49.9 ou "49,90"
    if (is_string($amountRaw)) {
        $amountRaw = str_replace(',', '.', $amountRaw);
    }
    $amount = (float)$amountRaw;

    if ($amount <= 0) {
        http_response_code(400);
        echo json_encode(['error' => 'Amount inválido.']);
        exit;
    }

    $payload = [
        "amount" => (float) number_format($amount, 2, '.', ''), // garante 2 casas
        "name" => $nome,
        "document" => $cpf,
        "phone" => $telefone,
    ];

    if ($externalId) {
        $payload["external_id"] = $externalId;
    }

    $result = makeBsxnexRequest('/transaction/pix', 'POST', $payload);
    $responseData = json_decode($result['response'], true);

    log_debug("log_bsx.json", [
        'enviado' => $payload,
        'resposta' => $responseData,
        'http_code' => $result['http_code'],
        'curl_error' => $result['error']
    ]);

    if ($result['error'] || !in_array($result['http_code'], [200, 201]) || !is_array($responseData)) {
        http_response_code(502);
        echo json_encode([
            'error' => 'Erro ao criar transação PIX.',
            'http_code' => $result['http_code'],
            'detalhes' => $responseData ?: $result['response']
        ]);
        exit;
    }

    // Esperado pela sua API:
    // {
    //   "success": true,
    //   "transaction_id": 12,
    //   "external_id": "...",
    //   "status": "pendente",
    //   "amount": "49.90",
    //   "fee": "0.00",
    //   "txid": "...",
    //   "qr_code_text": "000201..."
    // }

    if (!isset($responseData['success']) || $responseData['success'] !== true) {
        http_response_code(400);
        echo json_encode([
            'error' => 'API retornou success=false.',
            'detalhes' => $responseData
        ]);
        exit;
    }

    // Formatar no formato “compatível” com seu frontend antigo também
    $formatted = [
        'id' => $responseData['transaction_id'] ?? null,
        'transaction_id' => $responseData['transaction_id'] ?? null,
        'external_id' => $responseData['external_id'] ?? $externalId,
        'status' => $responseData['status'] ?? 'pendente',
        'amount' => $responseData['amount'] ?? (string)number_format($amount, 2, '.', ''),
        'fee' => $responseData['fee'] ?? "0.00",
        'txid' => $responseData['txid'] ?? null,

        // Compat com o que você usava antes:
        'pixCode' => $responseData['qr_code_text'] ?? null,
        'pixQrCode' => $responseData['qr_code_text'] ?? null,

        'qr_code_text' => $responseData['qr_code_text'] ?? null,
        'created_at' => date('Y-m-d H:i:s'),
    ];

    echo json_encode($formatted);
    exit;
}

http_response_code(405);
echo json_encode(['error' => 'Método inválido. Use POST para criar e GET para consultar.']);
exit;
