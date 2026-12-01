const API = 'http://localhost:3000/api';

// Elementos do HTML
const filtroProfissional = document.querySelector('#filtro-profissional');
const filtroData = document.querySelector('#filtro-data');
const filtroStatus = document.querySelector('#filtro-status');
const tabelaAgendamentos = document.querySelector('#tabela-agendamentos');
const listaAgendamentos = document.querySelector('#lista-agendamentos');
const mensagemAgendamentos = document.querySelector('#mensagem-agendamentos');

// Elementos do modal
const modalEdicao = document.querySelector('#modal-edicao');
const btnFecharModal = document.querySelector('#btn-fechar-modal');
const btnCancelar = document.querySelector('#btn-cancelar');
const btnSalvar = document.querySelector('#btn-salvar');
const formEdicao = document.querySelector('#form-edicao');
const inputIdAgendamento = document.querySelector('#id-agendamento');
const selectStatusModal = document.querySelector('#status-agendamento');
const mensagemModal = document.querySelector('#mensagem-modal');

// Dados carregados da API
let agendamentos = [];
let agendamentosFiltrados = []; // última lista renderizada
let consultaAtual = 0; // evita que resposta antiga sobrescreva a nova

const CLASSE_STATUS = {
  AGENDADO: 'status-agendado',
  CANCELADO: 'status-cancelado',
  CONCLUIDO: 'status-concluido',
};

const TEXTO_STATUS = {
  AGENDADO: 'Agendado',
  CANCELADO: 'Cancelado',
  CONCLUIDO: 'Concluído',
};

// ==========================================
// FUNÇÕES AUXILIARES
// ==========================================

function converterHoraParaMinutos(hora) {
  const partes = String(hora ?? '').split(':');

  return Number(partes[0]) * 60 + Number(partes[1]);
}

// Valor = valor_hora x duração (hora_fim - hora_inicio)
function calcularValor(agendamento) {
  const valorHora = Number(agendamento.servico?.valor_hora ?? 0);
  const minutos =
    converterHoraParaMinutos(agendamento.hora_fim) -
    converterHoraParaMinutos(agendamento.hora_inicio);

  if (!valorHora || Number.isNaN(minutos) || minutos <= 0) {
    return 0;
  }

  return (valorHora * minutos) / 60;
}

function formatarMoeda(valor) {
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatarData(agendamento) {
  const data = String(agendamento.data ?? '').slice(0, 10);

  return data ? data.split('-').reverse().join('/') : '-';
}

function formatarHorario(agendamento) {
  const inicio = String(agendamento.hora_inicio ?? '').slice(0, 5);
  const fim = String(agendamento.hora_fim ?? '').slice(0, 5);

  return inicio && fim ? `${inicio} - ${fim}` : inicio || '-';
}

function mostrarMensagem(texto, tipo) {
  mensagemAgendamentos.textContent = texto;
  mensagemAgendamentos.classList.remove('erro', 'sucesso');

  if (tipo) {
    mensagemAgendamentos.classList.add(tipo);
  }
}

function criarCelula(conteudo) {
  const celula = document.createElement('td');
  celula.textContent = conteudo;

  return celula;
}

// ==========================================
// CONTROLE DE ACESSO E INICIALIZAÇÃO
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

  await carregarProfissionais();
  await carregarAgendamentos();
}

// ==========================================
// PROFISSIONAIS (filtro)
// ==========================================

async function carregarProfissionais() {
  try {
    const resposta = await fetch(`${API}/profissionais`);

    if (!resposta.ok) {
      throw new Error('Erro ao carregar profissionais.');
    }

    const profissionais = await resposta.json();

    profissionais.forEach((profissional) => {
      const opcao = document.createElement('option');

      opcao.value = profissional.id_profissional;
      opcao.textContent =
        profissional.usuario?.nome ?? `Profissional ${profissional.id_profissional}`;

      filtroProfissional.appendChild(opcao);
    });
  } catch (erro) {
    console.error('Erro ao carregar profissionais:', erro);
    // A tela continua funcionando com "Todos os profissionais"
  }
}

// ==========================================
// AGENDAMENTOS
// ==========================================

async function carregarAgendamentos() {
  const consulta = ++consultaAtual;
  const idProfissional = filtroProfissional.value;

  listaAgendamentos.innerHTML = '';
  tabelaAgendamentos.hidden = true;
  mostrarMensagem('Carregando agendamentos...');

  const url = idProfissional
    ? `${API}/agendamentos/profissional/${idProfissional}`
    : `${API}/agendamentos`;

  try {
    const resposta = await fetch(url);

    if (!resposta.ok) {
      throw new Error('Erro ao carregar agendamentos.');
    }

    const dados = await resposta.json();

    // Se o filtro já mudou, descarta esta resposta
    if (consulta !== consultaAtual) {
      return;
    }

    agendamentos = dados;
    renderizarAgendamentos();
  } catch (erro) {
    if (consulta !== consultaAtual) {
      return;
    }

    console.error('Erro ao carregar agendamentos:', erro);

    agendamentos = [];
    mostrarMensagem('Não foi possível carregar os agendamentos.', 'erro');
  }
}

// Aplica os filtros de data e status e renderiza a tabela
function renderizarAgendamentos() {
  const statusSelecionado = filtroStatus.value;
  const dataSelecionada = filtroData.value;

  agendamentosFiltrados = agendamentos.filter((agendamento) => {
    const correspondeStatus = !statusSelecionado || agendamento.status === statusSelecionado;

    const dataAgendamento = String(agendamento.data ?? '').slice(0, 10);
    const correspondeData = !dataSelecionada || dataAgendamento === dataSelecionada;

    return correspondeStatus && correspondeData;
  });

  listaAgendamentos.innerHTML = '';

  if (agendamentosFiltrados.length === 0) {
    tabelaAgendamentos.hidden = true;

    mostrarMensagem(
      agendamentos.length === 0
        ? 'Nenhum agendamento cadastrado.'
        : 'Nenhum agendamento encontrado para os filtros selecionados.',
    );

    return;
  }

  agendamentosFiltrados.forEach((agendamento) => {
    listaAgendamentos.appendChild(criarLinhaAgendamento(agendamento));
  });

  tabelaAgendamentos.hidden = false;
  mostrarMensagem(`${agendamentosFiltrados.length} agendamento(s) encontrado(s).`);
}

function criarLinhaAgendamento(agendamento) {
  const linha = document.createElement('tr');
  linha.dataset.id = agendamento.id_agendamento;

  const status = agendamento.status ?? '';

  linha.appendChild(criarCelula(formatarData(agendamento)));
  linha.appendChild(criarCelula(formatarHorario(agendamento)));
  linha.appendChild(criarCelula(agendamento.servico?.nome ?? '-'));
  linha.appendChild(criarCelula(agendamento.usuario?.nome ?? '-'));
  linha.appendChild(criarCelula(agendamento.profissional?.usuario?.nome ?? '-'));
  linha.appendChild(criarCelula(formatarMoeda(calcularValor(agendamento))));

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
  botaoEditar.dataset.id = agendamento.id_agendamento;

  celulaAcao.appendChild(botaoEditar);
  linha.appendChild(celulaAcao);

  return linha;
}

// ==========================================
// MODAL
// ==========================================

function abrirModal(agendamento) {
  document.querySelector('#modal-data').textContent = formatarData(agendamento);
  document.querySelector('#modal-horario').textContent = formatarHorario(agendamento);
  document.querySelector('#modal-servico').textContent = agendamento.servico?.nome ?? '-';
  document.querySelector('#modal-cliente').textContent = agendamento.usuario?.nome ?? '-';
  document.querySelector('#modal-profissional').textContent =
    agendamento.profissional?.usuario?.nome ?? '-';
  document.querySelector('#modal-valor').textContent = formatarMoeda(calcularValor(agendamento));

  inputIdAgendamento.value = agendamento.id_agendamento;
  selectStatusModal.value = agendamento.status;

  mensagemModal.textContent = '';
  mensagemModal.classList.remove('erro');

  modalEdicao.hidden = false;
  selectStatusModal.focus();
}

function fecharModal() {
  modalEdicao.hidden = true;
  formEdicao.reset();
}

// ==========================================
// EVENTOS
// ==========================================

filtroProfissional.addEventListener('change', () => {
  filtroData.value = '';
  filtroStatus.value = '';

  carregarAgendamentos();
});

filtroStatus.addEventListener('change', renderizarAgendamentos);
filtroData.addEventListener('change', renderizarAgendamentos);

// Clique em "Editar"
listaAgendamentos.addEventListener('click', (evento) => {
  const botao = evento.target.closest('.btn-editar');

  if (!botao) {
    return;
  }

  const agendamento = agendamentos.find((item) => String(item.id_agendamento) === botao.dataset.id);

  if (agendamento) {
    abrirModal(agendamento);
  }
});

btnFecharModal.addEventListener('click', fecharModal);
btnCancelar.addEventListener('click', fecharModal);

// Clicar fora da caixa ou apertar Esc também fecha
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

// Salvar alteração de status
formEdicao.addEventListener('submit', async (evento) => {
  evento.preventDefault();

  const id = inputIdAgendamento.value;
  const novoStatus = selectStatusModal.value;

  btnSalvar.disabled = true;
  btnSalvar.textContent = 'Salvando...';

  try {
    const resposta = await fetch(`${API}/agendamentos/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: novoStatus }),
    });

    if (!resposta.ok) {
      throw new Error('Erro ao atualizar agendamento.');
    }

    // Atualiza localmente e re-renderiza sem nova requisição
    const agendamento = agendamentos.find((item) => String(item.id_agendamento) === id);

    if (agendamento) {
      agendamento.status = novoStatus;
    }

    fecharModal();
    renderizarAgendamentos();
    mostrarMensagem('Agendamento atualizado com sucesso!', 'sucesso');
  } catch (erro) {
    console.error('Erro ao atualizar agendamento:', erro);

    mensagemModal.textContent = 'Não foi possível salvar a alteração.';
    mensagemModal.classList.add('erro');
  } finally {
    btnSalvar.disabled = false;
    btnSalvar.textContent = 'Salvar';
  }
});

iniciarPagina();