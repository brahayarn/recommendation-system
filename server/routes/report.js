const express = require('express');
const router = express.Router();
const fs = require('fs-extra');
const path = require('path');
const config = require('../config.json');
const logger = require('../services/logger');
const { buildMatrix, getSimilarityMatrix, recommend, calcPrecisionAt } = require('../services/cf');

const dataPath = path.resolve(__dirname, '..', config.dataPath);
const productsPath = path.resolve(__dirname, '..', config.productsPath);

router.get('/', (req, res) => {
  try {
    const data = fs.readJsonSync(dataPath);
    const products = fs.readJsonSync(productsPath);
    const matrix = buildMatrix(data.users, data.ratings);
    const simMatrix = getSimilarityMatrix(matrix);

    const now = new Date().toLocaleString('uk-UA');
    let report = `====================================================\n`;
    report += `  ${config.appName} v${config.version}\n`;
    report += `  Звіт роботи системи\n`;
    report += `  Сформовано: ${now}\n`;
    report += `====================================================\n\n`;

    report += `--- ЗАГАЛЬНА СТАТИСТИКА ---\n`;
    report += `Кількість користувачів : ${data.users.length}\n`;
    report += `Кількість товарів      : ${products.length}\n`;
    report += `Кількість оцінок       : ${data.ratings.length}\n`;
    report += `Параметри моделі       : K=${config.kNeighbors}, TopN=${config.topN}\n\n`;

    report += `--- КОРИСТУВАЧІ ---\n`;
    for (const user of data.users) {
      const userRatings = data.ratings.filter(r => r.userId === user.id);
      report += `  ${user.name} (${user.id}): ${userRatings.length} оцінок\n`;
    }
    report += '\n';

    report += `--- РЕКОМЕНДАЦІЇ ДЛЯ ВСІХ КОРИСТУВАЧІВ ---\n`;
    for (const user of data.users) {
      const recs = recommend(user.id, matrix, simMatrix, products, config.topN, config.kNeighbors);
      report += `\n  ${user.name}:\n`;
      if (recs.length === 0) {
        report += `    Недостатньо даних для рекомендацій\n`;
      } else {
        recs.forEach((r, i) => {
          report += `    ${i + 1}. ${r.name} (${r.category}) — ${r.price} грн, прогноз: ${r.predictedRating}/5\n`;
        });
      }
    }
    report += '\n';

    report += `--- ТОЧНІСТЬ МОДЕЛІ (Precision@K) ---\n`;
    for (let k = 1; k <= Math.min(5, data.users.length - 1); k++) {
      const p = calcPrecisionAt(matrix, simMatrix, products, k, config.topN);
      report += `  Precision@${k} = ${p}\n`;
    }

    report += `\n====================================================\n`;

    logger.info('Сформовано звіт роботи програми');

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="report.txt"');
    res.send(report);
  } catch (err) {
    logger.error(`Помилка формування звіту: ${err.message}`);
    res.status(500).json({ error: 'Помилка формування звіту' });
  }
});

module.exports = router;
