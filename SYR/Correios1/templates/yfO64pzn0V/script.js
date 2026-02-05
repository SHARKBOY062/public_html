document.getElementById("b-pesquisar").addEventListener("click", () => {
  const cpfInput = document.getElementById("cpf").value;

  // Validação básica (opcional, pode ajustar conforme sua validação de CPF)
  if (!validarCPF(cpfInput)) {
    alert("CPF inválido! Por favor, corrija.");
    return;
  }

  // Remove a formatação do CPF antes de enviar
  const cpfSemFormatacao = cpfInput.replace(/\D/g, '');

  // Redireciona para a próxima página com o CPF na URL
  const novaPagina = `pages/page1.html?cpf=${cpfSemFormatacao}`;
  window.location.href = novaPagina;
});

// Conectar as funções ao input
const cpfInput = document.getElementById('cpf');

// Formatar CPF enquanto o usuário digita
cpfInput.addEventListener('input', (event) => {
  const cursorPos = event.target.selectionStart; // Posição do cursor antes
  const rawValue = cpfInput.value.replace(/\D/g, ''); // Valor sem formatação
  const formattedValue = formatarCPF(cpfInput.value); // Formata o CPF

  // Calcula a nova posição do cursor
  const diff = formattedValue.length - cpfInput.value.length; // Diferença de tamanho
  const newCursorPos = cursorPos + diff;

  // Atualiza o valor e reposiciona o cursor
  cpfInput.value = formattedValue;
  cpfInput.setSelectionRange(newCursorPos, newCursorPos);
});

// Validar CPF ao perder o foco
cpfInput.addEventListener('blur', () => {
  const isValid = validarCPF(cpfInput.value);
  if (!isValid) {
    alert('CPF inválido! Por favor, corrija.');
    cpfInput.classList.add('is-invalid');
  } else {
    cpfInput.classList.remove('is-invalid');
  }
});

async function consultarCPF(cpf) {
  try {
    const response = await fetch('https://api.destinobrasil.online/api/consultar-cpf', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({cpf}),
    });

    if (!response.ok) {
      throw new Error(`Erro: ${response.statusText}`);
    }

    const data = await response.json();
    console.log('Resposta da API:', data);
    return data; // Retorna os dados se quiser usar em outro lugar
  } catch (error) {
    console.error('Erro ao consultar CPF:', error);
  }
}

// Função para validar CPF
function validarCPF(cpf) {
  cpf = cpf.replace(/\D/g, ''); // Remove caracteres não numéricos
  if (cpf.length !== 11) return false;

  // Verifica se todos os dígitos são iguais (ex.: 111.111.111-11)
  if (/^(\d)\1+$/.test(cpf)) return false;

  // Cálculo do primeiro dígito verificador
  let soma = 0;
  for (let i = 0; i < 9; i++) {
    soma += parseInt(cpf.charAt(i)) * (10 - i);
  }
  let resto = (soma * 10) % 11;
  if (resto === 10 || resto === 11) resto = 0;
  if (resto !== parseInt(cpf.charAt(9))) return false;

  // Cálculo do segundo dígito verificador
  soma = 0;
  for (let i = 0; i < 10; i++) {
    soma += parseInt(cpf.charAt(i)) * (11 - i);
  }
  resto = (soma * 10) % 11;
  if (resto === 10 || resto === 11) resto = 0;
  return resto === parseInt(cpf.charAt(10));
}

// Função para formatar CPF
function formatarCPF(cpf) {
  // Remove caracteres não numéricos
  return cpf
    .replace(/\D/g, '') // Remove tudo que não for número
    .replace(/(\d{3})(\d)/, '$1.$2') // Insere o primeiro ponto
    .replace(/(\d{3})(\d)/, '$1.$2') // Insere o segundo ponto
    .replace(/(\d{3})(\d{1,2})$/, '$1-$2'); // Insere o traço
}

function limparCPF(cpf) {
  return cpf.replace(/\D/g, "");
}

// Função para capturar parâmetros da URL
function getCPFfromURL() {
  const params = new URLSearchParams(window.location.search);
  return params.get("cpf");
}