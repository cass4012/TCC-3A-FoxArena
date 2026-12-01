const API = 'http://localhost:3000/api';

// Elementos do HTML
const mensagemPagamento = document.querySelector('#mensagem-pagamento');
const conteudoPagamento = document.querySelector('#conteudo-pagamento');
const formPagamento = document.querySelector('#form-pagamento');
const btnPagar = document.querySelector('#btn-pagar');
const blocoConcluido = document.querySelector('#pagamento-concluido');
const textoForma = document.querySelector('#texto-forma');

// Usuário logado e id vindo da URL (?id_agendamento=...)
const usuarioSalvo = localStorage.getItem('usuario');
const usuario = usuarioSalvo ? JSON.parse(usuarioSalvo) : null;
const idAgendamento = new URLSearchParams(window.location.search).get('id_agendamento');

// Dados carregados
let agendamento = null;
let pagamento = null; // pagamento já existente (PENDENTE), se houver

const TEXTO_FORMA = {
  PIX: 'PIX',
  CARTAO: 'Cartão',
};

// ==========================================
// FUNÇÕES AUXILIARES
// ==========================================

function converterHoraParaMinutos(hora) {
  const partes = String(hora ?? '').split(':');

  return Number(partes[0]) * 60 + Number(partes[1]);
}

// Valor = valor_hora x duração (hora_fim - hora_inicio)
function calcularValor(item) {
  const valorHora = Number(item.servico?.valor_hora ?? 0);
  const minutos =
    converterHoraParaMinutos(item.hora_fim) - converterHoraParaMinutos(item.hora_inicio);

  if (!valorHora || Number.isNaN(minutos) || minutos <= 0) {
    return 0;
  }

  return Number(((valorHora * minutos) / 60).toFixed(2));
}

function formatarMoeda(valor) {
  return Number(valor ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function mostrarMensagem(texto, tipo) {
  mensagemPagamento.textContent = texto;
  mensagemPagamento.classList.remove('erro', 'sucesso');

  if (tipo) {
    mensagemPagamento.classList.add(tipo);
  }

  mensagemPagamento.hidden = !texto;
}

// ==========================================
// CARREGAR DADOS
// ==========================================

async function carregarAgendamento() {
  const resposta = await fetch(`${API}/agendamentos/${idAgendamento}`);

  if (!resposta.ok) {
    throw new Error('Agendamento não encontrado.');
  }

  return resposta.json();
}

// Retorna o pagamento do agendamento ou null se ainda não existe
async function carregarPagamento() {
  const resposta = await fetch(`${API}/pagamentos/agendamento/${idAgendamento}`);

  if (resposta.status === 404) {
    return null;
  }

  if (!resposta.ok) {
    throw new Error('Erro ao consultar o pagamento.');
  }

  const dados = await resposta.json();

  // A rota pode devolver um objeto ou uma lista
  if (!Array.isArray(dados)) {
    return dados && dados.id_pagamento ? dados : null;
  }

  // Ignora cancelados/estornados; prefere PAGO, depois PENDENTE
  const validos = dados.filter((item) => !['CANCELADO', 'ESTORNADO'].includes(item.status));

  return (
    validos.find((item) => item.status === 'PAGO') ??
    validos.find((item) => item.status === 'PENDENTE') ??
    null
  );
}

// ==========================================
// RENDERIZAR
// ==========================================

function renderizarResumo() {
  const data = String(agendamento.data ?? '').slice(0, 10);
  const inicio = String(agendamento.hora_inicio ?? '').slice(0, 5);
  const fim = String(agendamento.hora_fim ?? '').slice(0, 5);

  document.querySelector('#resumo-servico').textContent = agendamento.servico?.nome ?? '-';
  document.querySelector('#resumo-profissional').textContent =
    agendamento.profissional?.usuario?.nome ?? '-';
  document.querySelector('#resumo-data').textContent = data
    ? data.split('-').reverse().join('/')
    : '-';
  document.querySelector('#resumo-horario').textContent = inicio && fim ? `${inicio} - ${fim}` : '-';
  document.querySelector('#resumo-valor').textContent = formatarMoeda(calcularValor(agendamento));
}

function mostrarPagamentoConcluido(forma) {
  formPagamento.hidden = true;
  textoForma.textContent = `Forma de pagamento: ${TEXTO_FORMA[forma] ?? forma}`;
  blocoConcluido.hidden = false;
}

// ==========================================
// CONFIRMAR PAGAMENTO
// ==========================================

formPagamento.addEventListener('submit', async (evento) => {
  evento.preventDefault();

  const forma = formPagamento.querySelector('input[name="forma_pagamento"]:checked')?.value;

  if (!forma) {
    mostrarMensagem('Escolha uma forma de pagamento.', 'erro');
    return;
  }

  const valor = calcularValor(agendamento);

  btnPagar.disabled = true;
  btnPagar.textContent = 'Processando...';
  mostrarMensagem('');

  try {
    // Já existe um pagamento pendente: atualiza. Senão, cria um novo.
    const resposta = pagamento
      ? await fetch(`${API}/pagamentos/${pagamento.id_pagamento}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ valor, forma_pagamento: forma, status: 'PAGO' }),
        })
      : await fetch(`${API}/pagamentos`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            valor,
            forma_pagamento: forma,
            status: 'PAGO',
            id_agendamento: Number(idAgendamento),
          }),
        });

    if (!resposta.ok) {
      throw new Error('Não foi possível registrar o pagamento.');
    }

    mostrarPagamentoConcluido(forma);
  } catch (erro) {
    console.error('Erro ao pagar:', erro);

    mostrarMensagem(erro.message || 'Não foi possível registrar o pagamento.', 'erro');
    btnPagar.disabled = false;
    btnPagar.textContent = 'Confirmar pagamento';
  }
});

// ==========================================
// INICIALIZAR PÁGINA
// ==========================================

async function iniciarPagina() {
  if (!usuario) {
    window.location.href = 'login.html';
    return;
  }

  if (!idAgendamento) {
    mostrarMensagem('Agendamento não informado.', 'erro');
    return;
  }

  try {
    [agendamento, pagamento] = await Promise.all([carregarAgendamento(), carregarPagamento()]);

    // O agendamento precisa ser do usuário logado
    if (Number(agendamento.id_usuario) !== Number(usuario.id_usuario)) {
      mostrarMensagem('Este agendamento não pertence à sua conta.', 'erro');
      return;
    }

    renderizarResumo();
    conteudoPagamento.hidden = false;

    if (pagamento?.status === 'PAGO') {
      mostrarMensagem('');
      mostrarPagamentoConcluido(pagamento.forma_pagamento);
      return;
    }

    if (agendamento.status === 'CANCELADO') {
      formPagamento.hidden = true;
      mostrarMensagem('Este agendamento foi cancelado e não pode ser pago.', 'erro');
      return;
    }

    mostrarMensagem('Escolha a forma de pagamento para finalizar.');
  } catch (erro) {
    console.error('Erro ao carregar pagamento:', erro);
    mostrarMensagem('Não foi possível carregar os dados do pagamento.', 'erro');
  }
}

iniciarPagina();