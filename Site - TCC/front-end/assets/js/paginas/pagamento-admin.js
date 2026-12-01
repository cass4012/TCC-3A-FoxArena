const API = 'http://localhost:3000/api';

// Elementos do HTML
const filtroStatus = document.querySelector('#filtro-status');
const filtroForma = document.querySelector('#filtro-forma');
const filtroData = document.querySelector('#filtro-data');
const tabelaPagamentos = document.querySelector('#tabela-pagamentos');
const listaPagamentos = document.querySelector('#lista-pagamentos');
const mensagemPagamentos = document.querySelector('#mensagem-pagamentos');

const totalPago = document.querySelector('#total-pago');
const totalPendente = document.querySelector('#total-pendente');
const totalEstornado = document.querySelector('#total-estornado');

// Elementos do modal
const modalEdicao = document.querySelector('#modal-edicao');
const btnFecharModal = document.querySelector('#btn-fechar-modal');
const btnCancelar = document.querySelector('#btn-cancelar');
const btnSalvar = document.querySelector('#btn-salvar');
const formEdicao = document.querySelector('#form-edicao');
const inputIdPagamento = document.querySelector('#id-pagamento');
const selectForma = document.querySelector('#forma-pagamento');
const selectStatus = document.querySelector('#status-pagamento');
const mensagemModal = document.querySelector('#mensagem-modal');

// Dados carregados
let pagamentos = [];
let agendamentosPorId = new Map();
let pagamentosFiltrados = [];

const CLASSE_STATUS = {
  PAGO: 'status-pago',
  PENDENTE: 'status-pendente',
  CANCELADO: 'status-cancelado',
  ESTORNADO: 'status-estornado',
};

const TEXTO_STATUS = {
  PAGO: 'Pago',
  PENDENTE: 'Pendente',
  CANCELADO: 'Cancelado',
  ESTORNADO: 'Estornado',
};

const TEXTO_FORMA = {
  PIX: 'PIX',
  CARTAO: 'Cartão',
};

// ==========================================
// FUNÇÕES AUXILIARES
// ==========================================

function formatarMoeda(valor) {
  return Number(valor ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function pegarDataAgendamento(agendamento) {
  return String(agendamento?.data ?? '').slice(0, 10);
}

function formatarData(agendamento) {
  const data = pegarDataAgendamento(agendamento);

  return data ? data.split('-').reverse().join('/') : '-';
}

function mostrarMensagem(texto, tipo) {
  mensagemPagamentos.textContent = texto;
  mensagemPagamentos.classList.remove('erro', 'sucesso');

  if (tipo) {
    mensagemPagamentos.classList.add(tipo);
  }
}

function criarCelula(conteudo) {
  const celula = document.createElement('td');
  celula.textContent = conteudo;

  return celula;
}

// ==========================================
// ACESSO E INICIALIZAÇÃO
// ==========================================

function usuarioEhAdmin() {
  const usuarioSalvo = localStorage.getItem('usuario');

  if (!usuarioSalvo) {
    return false;
  }

  return JSON.parse(usuarioSalvo).tipo === 'ADMIN';
}

async function iniciarPagina() {
  if (!usuarioEhAdmin()) {
    window.location.href = 'login.html';
    return;
  }

  await carregarDados();
}

// ==========================================
// CARREGAR DADOS
// ==========================================

async function carregarDados() {
  mostrarMensagem('Carregando pagamentos...');

  try {
    const [respostaPagamentos, respostaAgendamentos] = await Promise.all([
      fetch(`${API}/pagamentos`),
      fetch(`${API}/agendamentos`),
    ]);

    if (!respostaPagamentos.ok || !respostaAgendamentos.ok) {
      throw new Error('Erro ao carregar os dados.');
    }

    pagamentos = await respostaPagamentos.json();

    const agendamentos = await respostaAgendamentos.json();

    // Mapa para achar o agendamento de cada pagamento
    agendamentosPorId = new Map(
      agendamentos.map((agendamento) => [Number(agendamento.id_agendamento), agendamento]),
    );

    // Mais recentes primeiro
    pagamentos.sort((a, b) => b.id_pagamento - a.id_pagamento);

    renderizarPagamentos();
  } catch (erro) {
    console.error('Erro ao carregar pagamentos:', erro);

    pagamentos = [];
    tabelaPagamentos.hidden = true;
    mostrarMensagem('Não foi possível carregar os pagamentos.', 'erro');
  }
}

// ==========================================
// RENDERIZAR
// ==========================================

function atualizarResumo(lista) {
  const somar = (status) =>
    lista
      .filter((pagamento) => pagamento.status === status)
      .reduce((total, pagamento) => total + Number(pagamento.valor ?? 0), 0);

  totalPago.textContent = formatarMoeda(somar('PAGO'));
  totalPendente.textContent = formatarMoeda(somar('PENDENTE'));
  totalEstornado.textContent = formatarMoeda(somar('ESTORNADO'));
}

function renderizarPagamentos() {
  const statusSelecionado = filtroStatus.value;
  const formaSelecionada = filtroForma.value;
  const dataSelecionada = filtroData.value;

  pagamentosFiltrados = pagamentos.filter((pagamento) => {
    const agendamento = agendamentosPorId.get(Number(pagamento.id_agendamento));

    const correspondeStatus = !statusSelecionado || pagamento.status === statusSelecionado;
    const correspondeForma = !formaSelecionada || pagamento.forma_pagamento === formaSelecionada;
    const correspondeData =
      !dataSelecionada || pegarDataAgendamento(agendamento) === dataSelecionada;

    return correspondeStatus && correspondeForma && correspondeData;
  });

  atualizarResumo(pagamentosFiltrados);

  listaPagamentos.innerHTML = '';

  if (pagamentosFiltrados.length === 0) {
    tabelaPagamentos.hidden = true;

    mostrarMensagem(
      pagamentos.length === 0
        ? 'Nenhum pagamento cadastrado.'
        : 'Nenhum pagamento encontrado para os filtros selecionados.',
    );

    return;
  }

  pagamentosFiltrados.forEach((pagamento) => {
    listaPagamentos.appendChild(criarLinhaPagamento(pagamento));
  });

  tabelaPagamentos.hidden = false;
  mostrarMensagem(`${pagamentosFiltrados.length} pagamento(s) encontrado(s).`);
}

function criarLinhaPagamento(pagamento) {
  const agendamento = agendamentosPorId.get(Number(pagamento.id_agendamento));
  const status = pagamento.status ?? '';

  const linha = document.createElement('tr');

  linha.appendChild(criarCelula(pagamento.id_pagamento));
  linha.appendChild(criarCelula(formatarData(agendamento)));
  linha.appendChild(criarCelula(agendamento?.usuario?.nome ?? '-'));
  linha.appendChild(criarCelula(agendamento?.servico?.nome ?? '-'));
  linha.appendChild(criarCelula(formatarMoeda(pagamento.valor)));
  linha.appendChild(criarCelula(TEXTO_FORMA[pagamento.forma_pagamento] ?? '-'));

  // Status
  const celulaStatus = document.createElement('td');
  const etiqueta = document.createElement('span');

  etiqueta.classList.add('status');

  if (CLASSE_STATUS[status]) {
    etiqueta.classList.add(CLASSE_STATUS[status]);
  }

  etiqueta.textContent = TEXTO_STATUS[status] ?? (status || '-');

  celulaStatus.appendChild(etiqueta);
  linha.appendChild(celulaStatus);

  // Ação
  const celulaAcao = document.createElement('td');
  const botaoEditar = document.createElement('button');

  botaoEditar.type = 'button';
  botaoEditar.className = 'btn-editar';
  botaoEditar.textContent = 'Editar';
  botaoEditar.dataset.id = pagamento.id_pagamento;

  celulaAcao.appendChild(botaoEditar);
  linha.appendChild(celulaAcao);

  return linha;
}

// ==========================================
// MODAL
// ==========================================

function abrirModal(pagamento) {
  const agendamento = agendamentosPorId.get(Number(pagamento.id_agendamento));

  document.querySelector('#modal-agendamento').textContent = `#${pagamento.id_agendamento}`;
  document.querySelector('#modal-cliente').textContent = agendamento?.usuario?.nome ?? '-';
  document.querySelector('#modal-servico').textContent = agendamento?.servico?.nome ?? '-';
  document.querySelector('#modal-data').textContent = formatarData(agendamento);
  document.querySelector('#modal-valor').textContent = formatarMoeda(pagamento.valor);

  inputIdPagamento.value = pagamento.id_pagamento;
  selectForma.value = pagamento.forma_pagamento ?? 'PIX';
  selectStatus.value = pagamento.status;

  mensagemModal.textContent = '';
  mensagemModal.classList.remove('erro');

  modalEdicao.hidden = false;
  selectStatus.focus();
}

function fecharModal() {
  modalEdicao.hidden = true;
  formEdicao.reset();
}

// ==========================================
// EVENTOS
// ==========================================

filtroStatus.addEventListener('change', renderizarPagamentos);
filtroForma.addEventListener('change', renderizarPagamentos);
filtroData.addEventListener('change', renderizarPagamentos);

listaPagamentos.addEventListener('click', (evento) => {
  const botao = evento.target.closest('.btn-editar');

  if (!botao) {
    return;
  }

  const pagamento = pagamentos.find((item) => String(item.id_pagamento) === botao.dataset.id);

  if (pagamento) {
    abrirModal(pagamento);
  }
});

btnFecharModal.addEventListener('click', fecharModal);
btnCancelar.addEventListener('click', fecharModal);

modalEdicao.addEventListener('click', (evento) => {
  if (evento.target === modalEdicao) {
    fecharModal();
  }
});

document.addEventListener('keydown', (evento) => {
  if (evento.key === 'Escape' && !modalEdicao.hidden) {
    fecharModal();
  }
});

// Salvar alteração
formEdicao.addEventListener('submit', async (evento) => {
  evento.preventDefault();

  const id = inputIdPagamento.value;
  const pagamento = pagamentos.find((item) => String(item.id_pagamento) === id);

  if (!pagamento) {
    return;
  }

  const novaForma = selectForma.value;
  const novoStatus = selectStatus.value;

  btnSalvar.disabled = true;
  btnSalvar.textContent = 'Salvando...';

  try {
    // Envia valor, forma e status (o controlador atualiza os três)
    const resposta = await fetch(`${API}/pagamentos/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        valor: pagamento.valor,
        forma_pagamento: novaForma,
        status: novoStatus,
      }),
    });

    if (!resposta.ok) {
      throw new Error('Erro ao atualizar pagamento.');
    }

    // Atualiza localmente e re-renderiza sem nova requisição
    pagamento.forma_pagamento = novaForma;
    pagamento.status = novoStatus;

    fecharModal();
    renderizarPagamentos();
    mostrarMensagem('Pagamento atualizado com sucesso!', 'sucesso');
  } catch (erro) {
    console.error('Erro ao atualizar pagamento:', erro);

    mensagemModal.textContent = 'Não foi possível salvar a alteração.';
    mensagemModal.classList.add('erro');
  } finally {
    btnSalvar.disabled = false;
    btnSalvar.textContent = 'Salvar';
  }
});

iniciarPagina();