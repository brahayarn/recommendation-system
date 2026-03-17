const express = require('express');
const router = express.Router();
const fs = require('fs-extra');
const path = require('path');
const config = require('../config.json');
const logger = require('../services/logger');

const dataPath = path.resolve(__dirname, '..', config.dataPath);
const productsPath = path.resolve(__dirname, '..', config.productsPath);

function loadData() {
  return fs.readJsonSync(dataPath);
}
function saveData(data) {
  fs.writeJsonSync(dataPath, data, { spaces: 2 });
}

router.get('/', (req, res) => {
  try {
    const data = loadData();
    logger.info('Отримано список покупок');
    res.json(data);
  } catch (err) {
    logger.error(`Помилка читання даних: ${err.message}`);
    res.status(500).json({ error: 'Помилка читання даних' });
  }
});

router.get('/products', (req, res) => {
  try {
    const products = fs.readJsonSync(productsPath);
    res.json(products);
  } catch (err) {
    logger.error(`Помилка читання товарів: ${err.message}`);
    res.status(500).json({ error: 'Помилка читання товарів' });
  }
});

router.post('/user', (req, res) => {
  try {
    const { name } = req.body;
    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      return res.status(400).json({ error: "Ім'я користувача має містити мінімум 2 символи" });
    }
    const data = loadData();
    const exists = data.users.find(u => u.name.toLowerCase() === name.trim().toLowerCase());
    if (exists) {
      return res.status(400).json({ error: 'Користувач з таким іменем вже існує' });
    }
    const newUser = { id: `u${Date.now()}`, name: name.trim() };
    data.users.push(newUser);
    saveData(data);
    logger.info(`Додано користувача: ${newUser.name} (${newUser.id})`);
    res.json(newUser);
  } catch (err) {
    logger.error(`Помилка додавання користувача: ${err.message}`);
    res.status(500).json({ error: 'Внутрішня помилка сервера' });
  }
});

router.post('/product', (req, res) => {
  try {
    const { name, category, price } = req.body;
    if (!name || name.trim().length < 2) {
      return res.status(400).json({ error: 'Назва товару має містити мінімум 2 символи' });
    }
    if (!category || category.trim().length < 2) {
      return res.status(400).json({ error: 'Вкажіть категорію товару' });
    }
    const priceNum = Number(price);
    if (isNaN(priceNum) || priceNum <= 0) {
      return res.status(400).json({ error: 'Ціна має бути додатнім числом' });
    }
    const products = fs.readJsonSync(productsPath);
    const newProduct = {
      id: `p${Date.now()}`,
      name: name.trim(),
      category: category.trim(),
      price: priceNum
    };
    products.push(newProduct);
    fs.writeJsonSync(productsPath, products, { spaces: 2 });
    logger.info(`Додано товар: ${newProduct.name} (${newProduct.id}), ціна: ${newProduct.price}`);
    res.json(newProduct);
  } catch (err) {
    logger.error(`Помилка додавання товару: ${err.message}`);
    res.status(500).json({ error: 'Внутрішня помилка сервера' });
  }
});

router.post('/rating', (req, res) => {
  try {
    const { userId, productId, rating } = req.body;
    if (!userId || !productId) {
      return res.status(400).json({ error: 'Вкажіть користувача та товар' });
    }
    const ratingNum = Number(rating);
    if (isNaN(ratingNum) || ratingNum < 1 || ratingNum > 5) {
      return res.status(400).json({ error: 'Рейтинг має бути від 1 до 5' });
    }
    const data = loadData();
    const userExists = data.users.find(u => u.id === userId);
    if (!userExists) {
      return res.status(400).json({ error: 'Користувача не знайдено' });
    }
    const products = fs.readJsonSync(productsPath);
    const productExists = products.find(p => p.id === productId);
    if (!productExists) {
      return res.status(400).json({ error: 'Товар не знайдено' });
    }
    const existingIdx = data.ratings.findIndex(r => r.userId === userId && r.productId === productId);
    if (existingIdx !== -1) {
      data.ratings[existingIdx].rating = ratingNum;
      logger.info(`Оновлено рейтинг: ${userExists.name} → ${productExists.name} = ${ratingNum}`);
    } else {
      data.ratings.push({ userId, productId, rating: ratingNum });
      logger.info(`Додано рейтинг: ${userExists.name} → ${productExists.name} = ${ratingNum}`);
    }
    saveData(data);
    res.json({ success: true });
  } catch (err) {
    logger.error(`Помилка додавання рейтингу: ${err.message}`);
    res.status(500).json({ error: 'Внутрішня помилка сервера' });
  }
});

router.delete('/rating', (req, res) => {
  try {
    const { userId, productId } = req.body;
    const data = loadData();
    const before = data.ratings.length;
    data.ratings = data.ratings.filter(r => !(r.userId === userId && r.productId === productId));
    if (data.ratings.length === before) {
      return res.status(404).json({ error: 'Запис не знайдено' });
    }
    saveData(data);
    logger.info(`Видалено рейтинг: userId=${userId}, productId=${productId}`);
    res.json({ success: true });
  } catch (err) {
    logger.error(`Помилка видалення рейтингу: ${err.message}`);
    res.status(500).json({ error: 'Внутрішня помилка сервера' });
  }
});

module.exports = router;
