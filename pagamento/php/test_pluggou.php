<?php
// Teste rápido da API Pluggou

require_once 'api.php';

// Simular dados de teste
$_SERVER['REQUEST_METHOD'] = 'POST';
$_SERVER['CONTENT_TYPE'] = 'application/json';

$testData = [
    'nome' => 'LUCIANA SILVA OLIVEIRA',
    'cpf' => '45975949300',
    'telefone' => '98988698861',
    'email' => 'teste@email.com',
    'amount' => 14283
];

// Simular input
$GLOBALS['_DATA'] = $testData;

echo "🧪 Testando integração Pluggou...\n\n";
echo "📤 Dados enviados:\n";
print_r($testData);
echo "\n";
