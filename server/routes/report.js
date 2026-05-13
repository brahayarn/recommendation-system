const express = require('express');
const router = express.Router();
const fs = require('fs-extra');
const path = require('path');
const config = require('../config.json');
const logger = require('../services/logger');
const { buildReportData, formatReportText } = require('../services/report');

const dataPath = path.resolve(__dirname, '..', config.dataPath);
const productsPath = path.resolve(__dirname, '..', config.productsPath);

function loadReport() {
  const data = fs.readJsonSync(dataPath);
  const products = fs.readJsonSync(productsPath);
  return buildReportData(data, products, config);
}

// GET /api/report — текстовий звіт (.txt)
router.get('/', (req, res) => {
  try {
    const report = loadReport();
    const text = formatReportText(report);
    logger.info('Сформовано текстовий звіт роботи програми (.txt)');
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="report.txt"');
    res.send(text);
  } catch (err) {
    logger.error(`Помилка формування звіту: ${err.message}`);
    res.status(500).json({ error: 'Помилка формування звіту' });
  }
});

// GET /api/report/json — структурований звіт (.json) — додано у версії 1.1.0
router.get('/json', (req, res) => {
  try {
    const report = loadReport();
    logger.info('Сформовано звіт роботи програми у форматі JSON (.json)');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="report.json"');
    res.send(JSON.stringify(report, null, 2));
  } catch (err) {
    logger.error(`Помилка формування JSON-звіту: ${err.message}`);
    res.status(500).json({ error: 'Помилка формування JSON-звіту' });
  }
});

module.exports = router;
