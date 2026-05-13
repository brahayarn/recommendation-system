const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs-extra');
const config = require('./config.json');
const logger = require('./services/logger');

const purchasesRouter = require('./routes/purchases');
const recommendRouter = require('./routes/recommend');
const reportRouter = require('./routes/report');
const dataRouter = require('./routes/data');

const app = express();

app.use(cors());
app.use(express.json());

fs.ensureDirSync(path.resolve(__dirname, './logs'));
fs.ensureDirSync(path.resolve(__dirname, './data'));

const dataPath = path.resolve(__dirname, './data/purchases.json');
const productsPath = path.resolve(__dirname, './data/products.json');
if (!fs.existsSync(dataPath)) {
  fs.writeJsonSync(dataPath, { users: [], ratings: [] }, { spaces: 2 });
  logger.info('Створено порожній файл purchases.json');
}
if (!fs.existsSync(productsPath)) {
  fs.writeJsonSync(productsPath, [], { spaces: 2 });
  logger.info('Створено порожній файл products.json');
}

app.use('/api/purchases', purchasesRouter);
app.use('/api/recommend', recommendRouter);
app.use('/api/report', reportRouter);
app.use('/api/data', dataRouter);

app.get('/api/config', (req, res) => {
  res.json({
    version: config.version,
    appName: config.appName,
    topN: config.topN,
    kNeighbors: config.kNeighbors,
    theme: config.theme,
    language: config.language
  });
});

app.use((req, res) => {
  logger.warn(`404: ${req.method} ${req.path}`);
  res.status(404).json({ error: 'Маршрут не знайдено' });
});

app.use((err, req, res, next) => {
  logger.error(`Необроблена помилка: ${err.message}`);
  res.status(500).json({ error: 'Внутрішня помилка сервера' });
});

app.listen(config.port, () => {
  logger.info(`${config.appName} v${config.version} запущено на порті ${config.port}`);
});
