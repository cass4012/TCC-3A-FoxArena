const express = require("express");
const router = express.Router();

const { obterResumoDashboard } = require("../controllers/dashboardControlador.js");

// GET /api/dashboard/resumo
router.get("/dashboard/resumo", obterResumoDashboard);

module.exports = router;