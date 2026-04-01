const express = require('express');
const router = express.Router();
const fs = require('fs-extra');
const path = require('path');
const config = require('../config.json');
const logger = require('../services/logger');
const { buildMatrix, getSimilarityMatrix, recommend, calcPrecisionAt } = require('../services/cf');

const dataPath = path.resolve(__dirname, '..', config.dataPath);
const productsPath = path.resolve(__dirname, '..', config.productsPath);

// ВАЖЛИВО: специфічні маршрути мають бути визначені ДО параметричного /:userId,
// інакше Express перехоплює їх як userId і вони ніколи не спрацьовують.

router.get('/matrix/similarity', (req, res) => {
  try {
    const data = fs.readJsonSync(dataPath);
    const products = fs.readJsonSync(productsPath);
    const matrix = buildMatrix(data.users, data.ratings);
    const simMatrix = getSimilarityMatrix(matrix);
    const rounded = {};
    for (const [u, sims] of Object.entries(simMatrix)) {
      rounded[u] = {};
      for (const [v, val] of Object.entries(sims)) {
        rounded[u][v] = Math.round(val * 100) / 100;
      }
    }

    logger.info('Отримано матрицю схожості');
    res.json({ users: data.users, matrix: rounded });
  } catch (err) {
    logger.error(`Помилка обчислення матриці: ${err.message}`);
    res.status(500).json({ error: 'Помилка обчислення матриці схожості' });
  }
});

router.get('/stats/precision', (req, res) => {
  try {
    const data = fs.readJsonSync(dataPath);
    const products = fs.readJsonSync(productsPath);
    const matrix = buildMatrix(data.users, data.ratings);
    const simMatrix = getSimilarityMatrix(matrix);

    const results = [];
    for (let k = 1; k <= Math.min(5, data.users.length - 1); k++) {
      const precision = calcPrecisionAt(matrix, simMatrix, products, k, config.topN);
      results.push({ k, precision });
    }

    logger.info('Розраховано точність моделі');
    res.json(results);
  } catch (err) {
    logger.error(`Помилка розрахунку точності: ${err.message}`);
    res.status(500).json({ error: 'Помилка розрахунку точності' });
  }
});

router.get('/:userId', (req, res) => {
  try {
    const { userId } = req.params;
    const topN = Math.max(1, parseInt(req.query.topN) || config.topN);
    const k = Math.max(1, parseInt(req.query.k) || config.kNeighbors);

    const data = fs.readJsonSync(dataPath);
    const products = fs.readJsonSync(productsPath);

    const userExists = data.users.find(u => u.id === userId);
    if (!userExists) {
      return res.status(404).json({ error: 'Користувача не знайдено' });
    }

    const maxK = data.users.length - 1;
    if (maxK < 1) {
      return res.status(400).json({ error: 'Недостатньо користувачів для рекомендацій (потрібно мінімум 2)' });
    }
    const effectiveK = Math.min(k, maxK);

    const matrix = buildMatrix(data.users, data.ratings);
    const simMatrix = getSimilarityMatrix(matrix);
    const recs = recommend(userId, matrix, simMatrix, products, topN, effectiveK);

    logger.info(`Рекомендації для ${userExists.name}: знайдено ${recs.length} товарів (k=${effectiveK}, topN=${topN})`);

    res.json({
      user: userExists,
      recommendations: recs,
      params: { topN, k: effectiveK }
    });
  } catch (err) {
    logger.error(`Помилка генерації рекомендацій: ${err.message}`);
    res.status(500).json({ error: 'Помилка генерації рекомендацій' });
  }
});

module.exports = router;
