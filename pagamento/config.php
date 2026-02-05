<?php
// Configurações do Gateway de Pagamento
define('URL_API_CHECKOUT', 'https://api.axionpay.com/v1/checkout'); // Substitua pela URL correta da API
define('TOKEN_GATEWAY', 'sk_SreqnuRv6bAE8AJ346f2OwQfn65wqZ8LxEjq4cyef0Gxmg05'); // Substitua pela sua chave de API

// Informações do Cliente (Exemplo, você pode mudar para dinâmico)
define('CLIENTE_NOME', 'Nome do Cliente');
define('CLIENTE_EMAIL', 'email@cliente.com');
define('CLIENTE_PHONE', '11999999999');
define('CLIENTE_DOCUMENTO', '12345678900');

// Valor da transação
define('GTW_VALOR_PIX', 100.00); // Defina dinamicamente no seu sistema, se necessário

// Função para verificar status do Pix (importada nos outros arquivos)
function verificar_status_pix($transactionId)
{
    $curl = curl_init();

    curl_setopt_array($curl, array(
        CURLOPT_URL => URL_API_CHECKOUT . "/$transactionId", // Endpoint da API para consultar status
        CURLOPT_HTTPHEADER => array(
            "accept: application/json",
            'Content-Type: application/json',
            'Authorization: Basic ' . TOKEN_GATEWAY
        ),
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CUSTOMREQUEST => 'GET',
    ));

    $response = curl_exec($curl);
    curl_close($curl);

    if ($response) {
        $data = json_decode($response, true);
        return $data['status'] ?? 'desconhecido';
    }

    return 'erro';
}
?>
