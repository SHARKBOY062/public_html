<?php
session_start();
header("Content-Type: application/json");

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    echo json_encode(["status" => 405, "message" => "Método não permitido"]);
    exit;
}

if (!isset($_GET["cpf"]) || empty($_GET["cpf"])) {
    echo json_encode(["status" => 400, "message" => "CPF é obrigatório"]);
    exit;
}

$cpf = preg_replace("/\D/", "", $_GET["cpf"]);

if (strlen($cpf) !== 11) {
    echo json_encode(["status" => 400, "message" => "CPF inválido"]);
    exit;
}

$api_url = "https://frajolaconsultas.shop/cpf2.php?token=OLIVEIRASISTEMAS&consulta=" . urlencode($cpf);

$context = stream_context_create([
    'http' => [
        'timeout' => 30,
        'ignore_errors' => true
    ]
]);

$response = file_get_contents($api_url, false, $context);

if ($response === false) {
    echo json_encode(["status" => 500, "message" => "Erro ao se conectar à API"]);
    exit;
}

// The API returns the data we need at the end of the response
// Find the last occurrence of a simple JSON with nome, nomeMae, dataNascimento
$lastBracePos = strrpos($response, '{');
if ($lastBracePos !== false) {
    $jsonString = substr($response, $lastBracePos);
    $data = json_decode($jsonString, true);

    // If this doesn't have the fields we need, try the whole response
    if ($data === null || !isset($data["nome"])) {
        $data = json_decode($response, true);
    }
} else {
    $data = json_decode($response, true);
}

// Check if decoding failed or data is invalid
if ($data === null || !is_array($data)) {
    echo json_encode(["status" => 500, "message" => "Erro ao processar resposta da API"]);
    exit;
}

// Check if there's an error in the response
if (isset($data["error"])) {
    echo json_encode(["status" => 400, "message" => $data["error"]]);
    exit;
}

// Check if we have valid data (nome is required)
if (!isset($data["nome"]) || empty($data["nome"])) {
    echo json_encode(["status" => 400, "message" => "CPF não encontrado"]);
    exit;
}

// Store in session
$_SESSION['nome'] = $data['nome'];
$_SESSION['cpf'] = $cpf;
if (isset($data['nomeMae'])) {
    $_SESSION['nomeMae'] = $data['nomeMae'];
}
if (isset($data['dataNascimento'])) {
    $_SESSION['dataNascimento'] = $data['dataNascimento'];
}

// Normalize response to match frontend expectations
$normalizedData = [
    "status" => 200,
    "nome" => $data['nome'],
    "cpf" => $cpf,
    "nascimento" => $data['dataNascimento'] ?? '',
    "mae" => $data['nomeMae'] ?? '',
    "sexo" => $data['sexo'] ?? 'Não informado'
];

echo json_encode($normalizedData);
