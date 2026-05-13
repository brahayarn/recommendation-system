const express = require('express');
const router = express.Router();
const fs = require('fs-extra');
const path = require('path');
const config = require('../config.json');
const logger = require('../services/logger');
const { validateRating, validateUser, validateProduct, validateImportData } = require('../services/validator');

const dataPath = path.resolve(__dirname, '..', config.dataPath);
const productsPath = path.resolve(__dirname, '..', config.productsPath);

// POST /api/data/users — додати нового користувача (додано у версії 1.2.0)
router.post('/users', (req, res) => {
  try {
    const data = fs.readJsonSync(dataPath);
    const newUser = req.body;

    const validation = validateUser(newUser, data.users);
    if (!validation.valid) {
      logger.warn(`Валідація користувача не пройдена: ${validation.error}`);
      return res.status(400).json({ error: validation.error });
    }

    data.users.push(newUser);
    fs.writeJsonSync(dataPath, data, { spaces: 2 });
    logger.info(`Додано нового користувача: ${newUser.name} (${newUser.id})`);
    res.json({ success: true, user: newUser });
  } catch (err) {
    logger.error(`Помилка додавання користувача: ${err.message}`);
    res.status(500).json({ error: 'Помилка додавання користувача' });
  }
});

// POST /api/data/products — додати новий товар (додано у версії 1.2.0)
router.post('/products', (req, res) => {
  try {
    const products = fs.readJsonSync(productsPath);
    const newProduct = req.body;

    const validation = validateProduct(newProduct, products);
    if (!validation.valid) {
      logger.warn(`Валідація товару не пройдена: ${validation.error}`);
      return res.status(400).json({ error: validation.error });
    }

    products.push(newProduct);
    fs.writeJsonSync(productsPath, products, { spaces: 2 });
    logger.info(`Додано новий товар: ${newProduct.name} (${newProduct.id})`);
    res.json({ success: true, product: newProduct });
  } catch (err) {
    logger.error(`Помилка додавання товару: ${err.message}`);
    res.status(500).json({ error: 'Помилка додавання товару' });
  }
});

// POST /api/data/ratings — додати нову оцінку з валідацією (додано у версії 1.2.0)
router.post('/ratings', (req, res) => {
  try {
    const data = fs.readJsonSync(dataPath);
    const products = fs.readJsonSync(productsPath);
    const newRating = req.body;

    const validation = validateRating(newRating, data.users, products);
    if (!validation.valid) {
      logger.warn(`Валідація оцінки не пройдена: ${validation.error}`);
      return res.status(400).json({ error: validation.error });
    }

    // Перевірка на дублікат (один користувач може оцінити товар тільки раз)
    const existingRating = data.ratings.find(
      r => r.userId === newRating.userId && r.productId === newRating.productId
    );
    if (existingRating) {
      logger.warn(`Користувач ${newRating.userId} вже оцінив товар ${newRating.productId}`);
      return res.status(400).json({ 
        error: 'Користувач вже оцінив цей товар. Оновіть існуючу оцінку.' 
      });
    }

    data.ratings.push(newRating);
    fs.writeJsonSync(dataPath, data, { spaces: 2 });
    logger.info(`Додано нову оцінку: ${newRating.userId} → ${newRating.productId} = ${newRating.rating}`);
    res.json({ success: true, rating: newRating });
  } catch (err) {
    logger.error(`Помилка додавання оцінки: ${err.message}`);
    res.status(500).json({ error: 'Помилка додавання оцінки' });
  }
});

// POST /api/data/import — пакетний імпорт даних з валідацією (додано у версії 1.2.0)
router.post('/import', (req, res) => {
  try {
    const importData = req.body;
    const products = fs.readJsonSync(productsPath);

    // Валідація імпортованих даних
    const validation = validateImportData(importData, products);
    if (!validation.valid) {
      logger.warn(`Валідація імпортованих даних не пройдена: ${validation.errors.join('; ')}`);
      return res.status(400).json({ 
        error: 'Помилки валідації імпортованих даних', 
        details: validation.errors 
      });
    }

    // Зчитуємо поточні дані
    const currentData = fs.readJsonSync(dataPath);

    // Додаємо нових користувачів (якщо є)
    let addedUsers = 0;
    if (importData.users && Array.isArray(importData.users)) {
      for (const user of importData.users) {
        const exists = currentData.users.find(u => u.id === user.id);
        if (!exists) {
          currentData.users.push(user);
          addedUsers++;
        }
      }
    }

    // Додаємо нові оцінки (якщо є)
    let addedRatings = 0;
    if (importData.ratings && Array.isArray(importData.ratings)) {
      for (const rating of importData.ratings) {
        const exists = currentData.ratings.find(
          r => r.userId === rating.userId && r.productId === rating.productId
        );
        if (!exists) {
          currentData.ratings.push(rating);
          addedRatings++;
        }
      }
    }

    // Зберігаємо оновлені дані
    fs.writeJsonSync(dataPath, currentData, { spaces: 2 });
    
    logger.info(`Імпорт завершено: додано ${addedUsers} користувачів, ${addedRatings} оцінок`);
    res.json({ 
      success: true, 
      imported: { users: addedUsers, ratings: addedRatings } 
    });
  } catch (err) {
    logger.error(`Помилка імпорту даних: ${err.message}`);
    res.status(500).json({ error: 'Помилка імпорту даних' });
  }
});

// GET /api/data/export — експорт всіх даних (додано у версії 1.2.0)
router.get('/export', (req, res) => {
  try {
    const data = fs.readJsonSync(dataPath);
    const products = fs.readJsonSync(productsPath);
    
    logger.info('Експорт даних: користувачі, оцінки, товари');
    res.json({ 
      users: data.users, 
      ratings: data.ratings, 
      products 
    });
  } catch (err) {
    logger.error(`Помилка експорту даних: ${err.message}`);
    res.status(500).json({ error: 'Помилка експорту даних' });
  }
});

module.exports = router;
