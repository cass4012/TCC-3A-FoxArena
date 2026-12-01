const {
    Agendamento,
    Servico,
    Usuario,
    Profissional,
  } = require("../models/associacoes.js");
  
  const DIAS_SEMANA = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
  
  // ==========================================
  // FUNÇÕES AUXILIARES DE DATA E VALOR
  // ==========================================
  
  // Formata AAAA-MM-DD usando o fuso local (toISOString usaria UTC)
  function formatarData(data) {
    return [
      data.getFullYear(),
      String(data.getMonth() + 1).padStart(2, "0"),
      String(data.getDate()).padStart(2, "0"),
    ].join("-");
  }
  
  function obterLimitesData() {
    const hoje = new Date();
  
    // Semana de segunda a domingo
    const diaSemana = hoje.getDay(); // 0 = domingo
    const diasDesdeSegunda = diaSemana === 0 ? 6 : diaSemana - 1;
  
    const inicioSemana = new Date(hoje);
    inicioSemana.setDate(hoje.getDate() - diasDesdeSegunda);
  
    const fimSemana = new Date(inicioSemana);
    fimSemana.setDate(inicioSemana.getDate() + 6);
  
    // Mês atual
    const inicioMes = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
    const fimMes = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0);
  
    return {
      dataHoje: formatarData(hoje),
      inicioSemana: formatarData(inicioSemana),
      fimSemana: formatarData(fimSemana),
      inicioMes: formatarData(inicioMes),
      fimMes: formatarData(fimMes),
    };
  }
  
  function pegarData(agendamento) {
    return String(agendamento.data ?? "").slice(0, 10);
  }
  
  function pegarHora(hora) {
    return String(hora ?? "").slice(0, 5);
  }
  
  function converterHoraParaMinutos(hora) {
    const partes = String(hora ?? "").split(":");
    return Number(partes[0]) * 60 + Number(partes[1]);
  }
  
  // Valor do agendamento = valor_hora x duração (em horas)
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
  
  function estaNoPeriodo(agendamento, inicio, fim) {
    const data = pegarData(agendamento);
    return data >= inicio && data <= fim;
  }
  
  function arredondar(valor) {
    return Number(valor.toFixed(2));
  }
  
  // ==========================================
  // BUSCA DE DADOS
  // ==========================================
  
  async function buscarTodosAgendamentos() {
    return Agendamento.findAll({
      attributes: [
        "id_agendamento",
        "data",
        "hora_inicio",
        "hora_fim",
        "status",
        "id_usuario",
        "id_profissional",
        "id_servico",
      ],
      include: [
        { model: Servico, as: "servico", attributes: ["id_servico", "nome", "valor_hora"] },
        { model: Usuario, as: "usuario", attributes: ["id_usuario", "nome"] },
        {
          model: Profissional,
          as: "profissional",
          attributes: ["id_profissional"],
          include: [{ model: Usuario, as: "usuario", attributes: ["id_usuario", "nome"] }],
        },
      ],
    });
  }
  
  async function obterTotalClientes() {
    return Usuario.count({ where: { tipo: "CLIENTE" } });
  }
  
  async function obterTotalProfissionaisAtivos() {
    return Profissional.count({ where: { status: "ATIVO" } });
  }
  
  // ==========================================
  // PRÓXIMOS AGENDAMENTOS DE HOJE
  // ==========================================
  
  function calcularProximosAgendamentosHoje(agendamentos, dataHoje) {
    return agendamentos
      .filter((agendamento) => pegarData(agendamento) === dataHoje && agendamento.status === "AGENDADO")
      .sort((a, b) => pegarHora(a.hora_inicio).localeCompare(pegarHora(b.hora_inicio)))
      .map((agendamento) => ({
        id_agendamento: agendamento.id_agendamento,
        hora_inicio: pegarHora(agendamento.hora_inicio),
        hora_fim: pegarHora(agendamento.hora_fim),
        cliente: agendamento.usuario?.nome ?? "-",
        servico: agendamento.servico?.nome ?? "-",
        profissional: agendamento.profissional?.usuario?.nome ?? "-",
        status: agendamento.status,
      }));
  }
  
  // ==========================================
  // FATURAMENTO (somente agendamentos concluídos)
  // ==========================================
  
  function calcularFaturamento(agendamentosConcluidos, limites) {
    const faturamento = { hoje: 0, semana: 0, mes: 0, total: 0 };
  
    agendamentosConcluidos.forEach((agendamento) => {
      const valor = calcularValor(agendamento);
      const data = pegarData(agendamento);
  
      faturamento.total += valor;
  
      if (estaNoPeriodo(agendamento, limites.inicioMes, limites.fimMes)) {
        faturamento.mes += valor;
      }
  
      if (estaNoPeriodo(agendamento, limites.inicioSemana, limites.fimSemana)) {
        faturamento.semana += valor;
      }
  
      if (data === limites.dataHoje) {
        faturamento.hoje += valor;
      }
    });
  
    return {
      hoje: arredondar(faturamento.hoje),
      semana: arredondar(faturamento.semana),
      mes: arredondar(faturamento.mes),
      total: arredondar(faturamento.total),
    };
  }
  
  // ==========================================
  // CONTAGEM DE AGENDAMENTOS
  // ==========================================
  
  function calcularContagemAgendamentos(agendamentos, limites) {
    const total = agendamentos.length;
  
    const hoje = agendamentos.filter((a) => pegarData(a) === limites.dataHoje).length;
  
    const semana = agendamentos.filter((a) =>
      estaNoPeriodo(a, limites.inicioSemana, limites.fimSemana),
    ).length;
  
    const mes = agendamentos.filter((a) =>
      estaNoPeriodo(a, limites.inicioMes, limites.fimMes),
    ).length;
  
    const totalCancelados = agendamentos.filter((a) => a.status === "CANCELADO").length;
  
    const taxaCancelamento = total > 0 ? Number(((totalCancelados / total) * 100).toFixed(1)) : 0;
  
    return { total, hoje, semana, mes, taxaCancelamento };
  }
  
  // ==========================================
  // RANKING DE PROFISSIONAIS
  // ==========================================
  
  function obterServicoMaisRealizado(mapaServicos) {
    let servicoMaisRealizado = "-";
    let maiorQuantidade = 0;
  
    mapaServicos.forEach((quantidade, nomeServico) => {
      if (quantidade > maiorQuantidade) {
        maiorQuantidade = quantidade;
        servicoMaisRealizado = nomeServico;
      }
    });
  
    return servicoMaisRealizado;
  }
  
  function calcularRankingProfissionais(agendamentosConcluidos) {
    const mapaProfissionais = new Map();
  
    agendamentosConcluidos.forEach((agendamento) => {
      const profissional = agendamento.profissional;
  
      if (!profissional) {
        return;
      }
  
      const idProfissional = profissional.id_profissional;
  
      if (!mapaProfissionais.has(idProfissional)) {
        mapaProfissionais.set(idProfissional, {
          id_profissional: idProfissional,
          nome: profissional.usuario?.nome ?? "-",
          totalAtendimentos: 0,
          servicos: new Map(),
        });
      }
  
      const dados = mapaProfissionais.get(idProfissional);
      dados.totalAtendimentos += 1;
  
      const nomeServico = agendamento.servico?.nome ?? "-";
      dados.servicos.set(nomeServico, (dados.servicos.get(nomeServico) ?? 0) + 1);
    });
  
    return Array.from(mapaProfissionais.values())
      .map((dados) => ({
        id_profissional: dados.id_profissional,
        nome: dados.nome,
        totalAtendimentos: dados.totalAtendimentos,
        servicoMaisRealizado: obterServicoMaisRealizado(dados.servicos),
      }))
      .sort((a, b) => b.totalAtendimentos - a.totalAtendimentos);
  }
  
  // ==========================================
  // GRÁFICOS
  // ==========================================
  
  function calcularGraficoPorStatus(agendamentos) {
    const grafico = {
      AGENDADO: 0,
      CANCELADO: 0,
      CONCLUIDO: 0,
    };
  
    agendamentos.forEach((agendamento) => {
      if (grafico[agendamento.status] !== undefined) {
        grafico[agendamento.status] += 1;
      }
    });
  
    return grafico;
  }
  
  function calcularGraficoPorDiaSemana(agendamentos) {
    const grafico = {
      Segunda: 0,
      Terça: 0,
      Quarta: 0,
      Quinta: 0,
      Sexta: 0,
      Sábado: 0,
      Domingo: 0,
    };
  
    agendamentos.forEach((agendamento) => {
      const data = pegarData(agendamento);
  
      if (!data) {
        return;
      }
  
      const diaSemana = DIAS_SEMANA[new Date(`${data}T00:00:00`).getDay()];
  
      if (grafico[diaSemana] !== undefined) {
        grafico[diaSemana] += 1;
      }
    });
  
    return grafico;
  }
  
  // ==========================================
  // RANKING DE SERVIÇOS
  // ==========================================
  
  function calcularRankingServicos(agendamentosConcluidos) {
    const mapaServicos = new Map();
  
    agendamentosConcluidos.forEach((agendamento) => {
      const servico = agendamento.servico;
  
      if (!servico) {
        return;
      }
  
      if (!mapaServicos.has(servico.id_servico)) {
        mapaServicos.set(servico.id_servico, {
          id_servico: servico.id_servico,
          nome: servico.nome,
          totalAgendamentos: 0,
          faturamento: 0,
        });
      }
  
      const dados = mapaServicos.get(servico.id_servico);
      dados.totalAgendamentos += 1;
      dados.faturamento += calcularValor(agendamento);
    });
  
    return Array.from(mapaServicos.values())
      .map((dados) => ({ ...dados, faturamento: arredondar(dados.faturamento) }))
      .sort((a, b) => b.totalAgendamentos - a.totalAgendamentos)
      .slice(0, 5);
  }
  
  // ==========================================
  // FUNÇÃO PRINCIPAL (orquestra as demais)
  // ==========================================
  
  async function obterResumoDashboard(req, res) {
    try {
      const limites = obterLimitesData();
  
      const agendamentos = await buscarTodosAgendamentos();
      const agendamentosConcluidos = agendamentos.filter(
        (agendamento) => agendamento.status === "CONCLUIDO",
      );
  
      const [totalClientes, totalProfissionais] = await Promise.all([
        obterTotalClientes(),
        obterTotalProfissionaisAtivos(),
      ]);
  
      res.status(200).json({
        proximosAgendamentosHoje: calcularProximosAgendamentosHoje(agendamentos, limites.dataHoje),
        faturamento: calcularFaturamento(agendamentosConcluidos, limites),
        agendamentos: calcularContagemAgendamentos(agendamentos, limites),
        clientes: {
          total: totalClientes,
        },
        profissionais: {
          total: totalProfissionais,
          ranking: calcularRankingProfissionais(agendamentosConcluidos),
        },
        graficos: {
          porStatus: calcularGraficoPorStatus(agendamentos),
          porDiaSemana: calcularGraficoPorDiaSemana(agendamentos),
        },
        rankingServicos: calcularRankingServicos(agendamentosConcluidos),
      });
    } catch (erro) {
      console.error(erro);
      res.status(500).json({ erro: erro.message });
    }
  }
  
  module.exports = {
    obterResumoDashboard,
  };