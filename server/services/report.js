// Модуль формування звіту роботи системи (доданий у версії 1.1.0).
// Відокремлює побудову даних звіту від маршруту: дозволяє генерувати звіт
// у двох форматах — текстовому (.txt) та структурованому JSON (.json) — а також
// покривати логіку звіту unit-тестами без участі файлової системи й Express.

const { buildMatrix, getSimilarityMatrix, recommend, calcPrecisionAt } = require('./cf');

/**
 * Будує структуроване подання звіту (придатне для серіалізації у JSON).
 * @param {{users: Array, ratings: Array}} data — користувачі та оцінки
 * @param {Array} products — товари
 * @param {{appName: string, version: string, kNeighbors: number, topN: number}} config
 * @param {Date} [now] — момент формування (за замовчуванням — поточний час)
 */
function buildReportData(data, products, config, now = new Date()) {
  const users = data.users || [];
  const ratings = data.ratings || [];
  const matrix = buildMatrix(users, ratings);
  const simMatrix = getSimilarityMatrix(matrix);

  const usersStats = users.map(u => ({
    id: u.id,
    name: u.name,
    ratingsCount: ratings.filter(r => r.userId === u.id).length,
  }));

  const recommendations = users.map(u => ({
    userId: u.id,
    name: u.name,
    items: recommend(u.id, matrix, simMatrix, products, config.topN, config.kNeighbors),
  }));

  const maxK = Math.min(5, users.length - 1);
  const precision = [];
  for (let k = 1; k <= maxK; k++) {
    precision.push({ k, value: calcPrecisionAt(matrix, simMatrix, products, k, config.topN) });
  }

  return {
    meta: {
      appName: config.appName,
      version: config.version,
      generatedAt: now.toISOString(),
    },
    summary: {
      usersCount: users.length,
      productsCount: products.length,
      ratingsCount: ratings.length,
      modelParams: { kNeighbors: config.kNeighbors, topN: config.topN },
    },
    users: usersStats,
    recommendations,
    precision,
  };
}

/**
 * Перетворює структуру звіту у читабельний текст (.txt).
 * @param {ReturnType<typeof buildReportData>} report
 * @param {string} [locale] — локаль для дати у заголовку
 */
function formatReportText(report, locale = 'uk-UA') {
  const line = '====================================================\n';
  let out = line;
  out += `  ${report.meta.appName} v${report.meta.version}\n`;
  out += `  Звіт роботи системи\n`;
  out += `  Сформовано: ${new Date(report.meta.generatedAt).toLocaleString(locale)}\n`;
  out += line + '\n';

  out += `--- ЗАГАЛЬНА СТАТИСТИКА ---\n`;
  out += `Кількість користувачів : ${report.summary.usersCount}\n`;
  out += `Кількість товарів      : ${report.summary.productsCount}\n`;
  out += `Кількість оцінок       : ${report.summary.ratingsCount}\n`;
  out += `Параметри моделі       : K=${report.summary.modelParams.kNeighbors}, TopN=${report.summary.modelParams.topN}\n\n`;

  out += `--- КОРИСТУВАЧІ ---\n`;
  for (const u of report.users) {
    out += `  ${u.name} (${u.id}): ${u.ratingsCount} оцінок\n`;
  }
  out += '\n';

  out += `--- РЕКОМЕНДАЦІЇ ДЛЯ ВСІХ КОРИСТУВАЧІВ ---\n`;
  for (const r of report.recommendations) {
    out += `\n  ${r.name}:\n`;
    if (r.items.length === 0) {
      out += `    Недостатньо даних для рекомендацій\n`;
    } else {
      r.items.forEach((it, i) => {
        out += `    ${i + 1}. ${it.name} (${it.category}) — ${it.price} грн, прогноз: ${it.predictedRating}/5\n`;
      });
    }
  }
  out += '\n';

  out += `--- ТОЧНІСТЬ МОДЕЛІ (Precision@K) ---\n`;
  for (const p of report.precision) {
    out += `  Precision@${p.k} = ${p.value}\n`;
  }
  out += `\n${line}`;
  return out;
}

module.exports = { buildReportData, formatReportText };
