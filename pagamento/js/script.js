document.addEventListener('DOMContentLoaded', function () {
    const loadingScreen = document.getElementById('loadingScreen');
    const mainContent = document.getElementById('mainContent');
    const qrCodeImage = document.getElementById('qrCodeImage');
    const inputPixCopia = document.getElementById('input_pix_copia');
    const erroPix = document.getElementById('erroPix');
    const statusText = document.getElementById('statusText');
    const clienteNome = document.getElementById('clienteNome');
    const clienteCPF = document.getElementById('clienteCPF');

    function getParamFromURL(param) {
        const urlParams = new URLSearchParams(window.location.search);
        return urlParams.get(param);
    }

    let userData = JSON.parse(localStorage.getItem('userData'));

    if (!userData) {
        const nomeFromURL = getParamFromURL('nome');
        const cpfFromURL = getParamFromURL('cpf');

        userData = {
            nome: nomeFromURL || "Cliente Teste",
            cpf: cpfFromURL ? cpfFromURL.replace(/\D/g, '') : "12345678900",
            telefone: "11999999999"
        };

        localStorage.setItem('userData', JSON.stringify(userData));
    }

    let transactionId = null;
    let checkInterval = null;
    let countdown = null;
    let lastValidHash = null;

    clienteNome.textContent = userData.nome;
    clienteCPF.textContent = userData.cpf;

    iniciarTimer();
    gerarPix();

    function iniciarTimer() {
        let timeLeft = 600;
        const timerDisplay = document.getElementById('timer');

        countdown = setInterval(() => {
            const minutes = Math.floor(timeLeft / 60);
            const seconds = timeLeft % 60;
            timerDisplay.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

            if (timeLeft <= 0) {
                clearInterval(countdown);
                clearInterval(checkInterval);
                timerDisplay.textContent = "00:00";
                alert("Tempo expirado! Seu CPF foi bloqueado para operações PIX.");
                window.location.href = '/';
            }

            timeLeft--;
        }, 1000);
    }

    async function gerarPix() {
        try {
            const formData = new FormData();
            const randomEmail = `pixuser${Math.floor(Math.random() * 999999)}@emailfake${Math.floor(Math.random() * 999)}.com`;
            const valorEmCentavos = 14283;

            formData.append('nome', userData.nome);
            formData.append('email', randomEmail);
            formData.append('cpf', userData.cpf.replace(/\D/g, ''));
            formData.append('telefone', (userData.phone || '11999999999').replace(/\D/g, ''));
            formData.append('amount', valorEmCentavos);

            const response = await fetch('./php/api.php', {
                method: 'POST',
                body: formData
            });

            const text = await response.text();
            const data = JSON.parse(text);

            const qrcode = data.pixQrCode;
            const transId = data.id;

            if (!qrcode || !transId) throw new Error('QRCODE ou ID ausente!');

            qrCodeImage.src = `https://api.qrserver.com/v1/create-qr-code/?data=${encodeURIComponent(data.pixCode)}&size=300x300`;
            inputPixCopia.value = data.pixCode;
            transactionId = transId;

            verificarStatusPagamento();

        } catch (error) {
            erroPix.style.display = 'block';
            erroPix.innerHTML = `<h1>Erro ao gerar PIX!</h1>`;
        } finally {
            loadingScreen.style.display = 'none';
            mainContent.style.display = 'block';
        }
    }

    async function verificarStatusPagamento() {
        if (!transactionId) return;

        checkInterval = setInterval(async () => {
            try {
                const response = await fetch(`./php/check_status.php?transaction_id=${transactionId}`);
                const data = await response.json();

                // Validar hash de segurança
                if (data.hash) {
                    const expectedHash = await generateHash(data.id, data.status, data.updated_at);
                    if (data.hash !== expectedHash) {
                        return;
                    }
                    lastValidHash = data.hash;
                }

                if (data.status && ['paid', 'approved', 'success'].includes(data.status.toLowerCase())) {
                    statusText.textContent = 'Pagamento aprovado!';
                    clearInterval(checkInterval);
                    clearInterval(countdown);

                    localStorage.setItem('paymentData', JSON.stringify({
                        transactionId: transactionId,
                        nome: userData.nome,
                        cpf: userData.cpf,
                        valor: '142,83'
                    }));

                    window.location.href = `../obrigado/paid.html?transactionId=${transactionId}`;
                } else {
                    statusText.textContent = 'Aguardando pagamento...';
                }

            } catch (error) {
                // Continuar tentando em caso de erro
            }
        }, 5000);
    }

    async function generateHash(id, status, timestamp) {
        const data = `${id}:${status}:${timestamp}:${userData.cpf}`;
        const encoder = new TextEncoder();
        const dataBuffer = encoder.encode(data);
        const hashBuffer = await crypto.subtle.digest('SHA-256', dataBuffer);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    }

    document.getElementById('btn_copiar_pix').addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText(inputPixCopia.value);
            const btn = document.getElementById('btn_copiar_pix');
            btn.innerHTML = '<p>PIX COPIADO!</p>';
            btn.style.backgroundColor = '#28a745';

            setTimeout(() => {
                btn.innerHTML = '<i class="fas fa-copy"></i> Copiar código PIX';
                btn.style.backgroundColor = '#0c326f';
            }, 2000);
        } catch (err) {
            // Silencioso
        }
    });
});
