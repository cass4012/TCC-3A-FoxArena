const Pagamento = require("../models/Pagamentos.js");

async function criarPagamento(req, res) {
  try {
    const { valor, forma_pagamento, status, id_agendamento } = req.body;

    const pagamento = await Pagamento.create({
      valor,
      forma_pagamento,
      status,
      id_agendamento,
    });

    res.status(201).json(pagamento);
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: erro.message });
  }
}

async function consultarPagamentos(req, res) {
  try {
    const dados = await Pagamento.findAll({ order: [["id_pagamento", "DESC"]] });
    res.status(200).json(dados);
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: erro.message });
  }
}

async function consultarPagamentoPorId(req, res) {
  try {
    const pagamento = await Pagamento.findByPk(req.params.id);

    if (!pagamento) {
      return res.status(404).json({ erro: "Pagamento não encontrado" });
    }

    res.status(200).json(pagamento);
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: erro.message });
  }
}

async function consultarPagamentoPorAgendamento(req, res) {
  try {
    const dados = await Pagamento.findAll({
      where: { id_agendamento: req.params.id_agendamento },
    });

    // Lista (vazia se não houver pagamento); a tela trata os dois casos
    res.status(200).json(dados);
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: erro.message });
  }
}

async function editarPagamento(req, res) {
  try {
    const pagamento = await Pagamento.findByPk(req.params.id);

    if (!pagamento) {
      return res.status(404).json({ erro: "Pagamento não encontrado" });
    }

    const { valor, forma_pagamento, status } = req.body;

    await pagamento.update({ valor, forma_pagamento, status });
    res.status(200).json(pagamento);
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: erro.message });
  }
}

async function excluirPagamento(req, res) {
  try {
    const pagamento = await Pagamento.findByPk(req.params.id);

    if (!pagamento) {
      return res.status(404).json({ erro: "Pagamento não encontrado" });
    }

    await pagamento.destroy();
    res.status(200).json({ mensagem: "Pagamento deletado com sucesso" });
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ erro: erro.message });
  }
}

module.exports = {
  criarPagamento,
  consultarPagamentos,
  consultarPagamentoPorId,
  consultarPagamentoPorAgendamento,
  editarPagamento,
  excluirPagamento,
};