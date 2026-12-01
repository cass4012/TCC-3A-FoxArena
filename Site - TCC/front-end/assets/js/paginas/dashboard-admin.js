const API = 'http://localhost:3000/api';

// Elementos do HTML
const mensagemDashboard = document.querySelector('#mensagem-dashboard');
const conteudoDashboard = document.querySelector('#conteudo-dashboard');

const mensagemProximos = document.querySelector('#mensagem-proximos');
const tabelaProximos = document.querySelector('#tabela-proximos');
const listaProximos = document.querySelector('#lista-proximos');

const mensagemRankingServicos = document.querySelector('#mensagem-ranking-servicos');
const tabelaRankingServicos = document.querySelector('#tabela-ranking-servicos');
const listaRankingServicos = document.querySelector('#lista-ranking-servicos');

const mensagemRankingProfissionais = document.querySelector('#mensagem-ranking-profissionais');
const tabelaRankingProfissionais = document.querySelector('#tabela-ranking-profissionais');
const listaRankingProfissionais = document.querySelector('#lista-ranking-profissionais');

// ==========================================
// FUNÇÕES AUXILIARES
// ==========================================

function formatarMoeda(valor) {
  return Number(valor ?? 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

function criarCelula(conteudo) {
  const celula = document.createElement('td');
  celula.textContent = conteudo;

  return celula;
}

// ==========================================
// CONTROLE DE ACESSO
// ==========================================

function usuarioTemAcesso() {
  const usuarioSalvo = localStorage.getItem('usuario');

  if (!usuarioSalvo) {
    return false;
  }

  const usuario = JSON.parse(usuarioSalvo);

  return usuario.tipo === 'ADMIN';
}

// ==========================================
// INICIALIZAÇÃO
// ==========================================

async function iniciarPagina() {
  if (!usuarioTemAcesso()) {
    mensagemDashboard.textContent = 'Você não tem permissão para acessar esta página.';
    mensagemDashboard.classList.add('erro');
    return;
  }

  await carregarDashboard();
}

// ==========================================
// CARREGAR DADOS DO DASHBOARD
// ==========================================

async function carregarDashboard() {
  try {
    const resposta = await fetch(`${API}/dashboard/resumo`);

    if (!resposta.ok) {
      throw new Error('Erro ao carregar dados do dashboard.');
    }

    const dados = await resposta.json();

    console.log(dados)

    renderizarProximosAgendamentos(dados.proximosAgendamentosHoje);
    renderizarFaturamento(dados.faturamento);
    renderizarAgendamentos(dados.agendamentos);
    renderizarClientesProfissionais(dados.clientes, dados.profissionais);
    renderizarGraficoStatus(dados.graficos.porStatus);
    renderizarGraficoDiaSemana(dados.graficos.porDiaSemana);
    renderizarRankingServicos(dados.rankingServicos);
    renderizarRankingProfissionais(dados.profissionais.ranking);

    mensagemDashboard.hidden = true;
    conteudoDashboard.hidden = false;
  } catch (erro) {
    console.error('Erro ao carregar dashboard:', erro);

    mensagemDashboard.textContent = 'Não foi possível carregar os dados do dashboard.';
    mensagemDashboard.classList.add('erro');
  }
}

// ==========================================
// PRÓXIMOS AGENDAMENTOS DE HOJE
// ==========================================

function renderizarProximosAgendamentos(agendamentos) {
  listaProximos.innerHTML = '';

  if (!agendamentos || agendamentos.length === 0) {
    mensagemProximos.hidden = false;
    tabelaProximos.hidden = true;
    return;
  }

  agendamentos.forEach((agendamento) => {
    const linha = document.createElement('tr');

    linha.appendChild(criarCelula(`${agendamento.hora_inicio} - ${agendamento.hora_fim}`));
    linha.appendChild(criarCelula(agendamento.cliente));
    linha.appendChild(criarCelula(agendamento.servico));
    linha.appendChild(criarCelula(agendamento.profissional));

    listaProximos.appendChild(linha);
  });

  mensagemProximos.hidden = true;
  tabelaProximos.hidden = false;
}

// ==========================================
// FATURAMENTO
// ==========================================

function renderizarFaturamento(faturamento) {
  document.querySelector('#faturamento-hoje').textContent = formatarMoeda(faturamento.hoje);
  document.querySelector('#faturamento-semana').textContent = formatarMoeda(faturamento.semana);
  document.querySelector('#faturamento-mes').textContent = formatarMoeda(faturamento.mes);
  document.querySelector('#faturamento-total').textContent = formatarMoeda(faturamento.total);
}

// ==========================================
// AGENDAMENTOS
// ==========================================

function renderizarAgendamentos(agendamentos) {
  document.querySelector('#agendamentos-total').textContent = agendamentos.total;
  document.querySelector('#agendamentos-hoje').textContent = agendamentos.hoje;
  document.querySelector('#agendamentos-semana').textContent = agendamentos.semana;
  document.querySelector('#agendamentos-mes').textContent = agendamentos.mes;
  document.querySelector('#agendamentos-cancelamento').textContent =
    `${agendamentos.taxaCancelamento}%`;
}

// ==========================================
// CLIENTES E PROFISSIONAIS
// ==========================================

function renderizarClientesProfissionais(clientes, profissionais) {
  document.querySelector('#clientes-total').textContent = clientes.total;
  document.querySelector('#profissionais-total').textContent = profissionais.total;
}

// ==========================================
// GRÁFICOS
// ==========================================

// Cores e fonte combinando com o tema escuro
Chart.defaults.color = '#cccccc';
Chart.defaults.font.family = "'Inter', sans-serif";

function renderizarGraficoStatus(porStatus) {
  const ctx = document.querySelector('#grafico-status');

  new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['Agendado', 'Concluído', 'Cancelado'],
      datasets: [
        {
          data: [porStatus.AGENDADO ?? 0, porStatus.CONCLUIDO ?? 0, porStatus.CANCELADO ?? 0],
          backgroundColor: ['#fc7703', '#4ade80', '#f87171'],
          borderColor: '#1a1a1a',
          borderWidth: 2,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
        },
      },
    },
  });
}

function renderizarGraficoDiaSemana(porDiaSemana) {
  const ctx = document.querySelector('#grafico-dia-semana');

  new Chart(ctx, {
    type: 'bar',
    data: {
      labels: Object.keys(porDiaSemana),
      datasets: [
        {
          label: 'Agendamentos',
          data: Object.values(porDiaSemana),
          backgroundColor: '#fc7703',
          borderRadius: 6,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: {
          beginAtZero: true,
          ticks: { precision: 0 },
          grid: { color: 'rgba(255, 255, 255, 0.08)' },
        },
        x: {
          grid: { display: false },
        },
      },
      plugins: {
        legend: {
          display: false,
        },
      },
    },
  });
}

// ==========================================
// RANKING DE SERVIÇOS
// ==========================================

function renderizarRankingServicos(servicos) {
  listaRankingServicos.innerHTML = '';

  if (!servicos || servicos.length === 0) {
    mensagemRankingServicos.hidden = false;
    tabelaRankingServicos.hidden = true;
    return;
  }

  servicos.forEach((servico) => {
    const linha = document.createElement('tr');

    linha.appendChild(criarCelula(servico.nome));
    linha.appendChild(criarCelula(servico.totalAgendamentos));
    linha.appendChild(criarCelula(formatarMoeda(servico.faturamento)));

    listaRankingServicos.appendChild(linha);
  });

  mensagemRankingServicos.hidden = true;
  tabelaRankingServicos.hidden = false;
}

// ==========================================
// RANKING DE PROFISSIONAIS
// ==========================================

function renderizarRankingProfissionais(profissionais) {
  listaRankingProfissionais.innerHTML = '';

  if (!profissionais || profissionais.length === 0) {
    mensagemRankingProfissionais.hidden = false;
    tabelaRankingProfissionais.hidden = true;
    return;
  }

  profissionais.forEach((profissional) => {
    const linha = document.createElement('tr');

    linha.appendChild(criarCelula(profissional.nome));
    linha.appendChild(criarCelula(profissional.totalAtendimentos));
    linha.appendChild(criarCelula(profissional.servicoMaisRealizado));

    listaRankingProfissionais.appendChild(linha);
  });

  mensagemRankingProfissionais.hidden = true;
  tabelaRankingProfissionais.hidden = false;
}

iniciarPagina();