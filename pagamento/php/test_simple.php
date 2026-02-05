<?php
// Simular requisição POST
$_SERVER['REQUEST_METHOD'] = 'POST';
$_SERVER['CONTENT_TYPE'] = 'application/json';

// Simular dados
$testData = json_encode([
    'nome' => 'LUCIANA SILVA OLIVEIRA',
    'cpf' => '45975949300',
    'telefone' => '98988698861',
    'email' => 'teste@email.com',
    'amount' => 14283
]);

// Salvar em arquivo temporário para simular php://input
file_put_contents('php://stdin', $testData);

// Incluir a API
include 'api.php';
