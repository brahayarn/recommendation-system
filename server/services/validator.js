// Модуль валідації вхідних даних (доданий у версії 1.2.0).
// Забезпечує перевірку коректності оцінок, існування користувачів і товарів,
// а також валідацію імпортованих даних.

/**
 * Перевіряє коректність оцінки.
 * @param {{userId: string, productId: string, rating: number}} ratingObj
 * @param {Array} users — список користувачів
 * @param {Array} products — список товарів
 * @returns {{valid: boolean, error?: string}}
 */
function validateRating(ratingObj, users, products) {
  // Перевірка наявності обов'язкових полів
  if (!ratingObj.userId || typeof ratingObj.userId !== 'string') {
    return { valid: false, error: 'Поле userId є обов\'язковим та має бути рядком' };
  }
  if (!ratingObj.productId || typeof ratingObj.productId !== 'string') {
    return { valid: false, error: 'Поле productId є обов\'язковим та має бути рядком' };
  }
  if (typeof ratingObj.rating !== 'number') {
    return { valid: false, error: 'Поле rating є обов\'язковим та має бути числом' };
  }

  // Перевірка діапазону оцінки
  if (ratingObj.rating < 1 || ratingObj.rating > 5) {
    return { valid: false, error: 'Оцінка має бути в діапазоні від 1 до 5' };
  }

  // Перевірка цілого числа
  if (!Number.isInteger(ratingObj.rating)) {
    return { valid: false, error: 'Оцінка має бути цілим числом' };
  }

  // Перевірка існування користувача
  const userExists = users.find(u => u.id === ratingObj.userId);
  if (!userExists) {
    return { valid: false, error: `Користувача з ID "${ratingObj.userId}" не знайдено` };
  }

  // Перевірка існування товару
  const productExists = products.find(p => p.id === ratingObj.productId);
  if (!productExists) {
    return { valid: false, error: `Товар з ID "${ratingObj.productId}" не знайдено` };
  }

  return { valid: true };
}

/**
 * Перевіряє коректність даних користувача.
 * @param {{id: string, name: string}} userObj
 * @param {Array} existingUsers — існуючі користувачі (для перевірки унікальності ID)
 * @returns {{valid: boolean, error?: string}}
 */
function validateUser(userObj, existingUsers = []) {
  if (typeof userObj.id !== 'string') {
    return { valid: false, error: 'Поле id є обов\'язковим та має бути рядком' };
  }
  if (userObj.id.trim().length === 0) {
    return { valid: false, error: 'ID користувача не може бути порожнім' };
  }
  if (typeof userObj.name !== 'string') {
    return { valid: false, error: 'Поле name є обов\'язковим та має бути рядком' };
  }
  if (userObj.name.trim().length === 0) {
    return { valid: false, error: 'Ім\'я користувача не може бути порожнім' };
  }

  // Перевірка унікальності ID
  const duplicate = existingUsers.find(u => u.id === userObj.id);
  if (duplicate) {
    return { valid: false, error: `Користувач з ID "${userObj.id}" вже існує` };
  }

  return { valid: true };
}

/**
 * Перевіряє коректність даних товару.
 * @param {{id: string, name: string, category: string, price: number}} productObj
 * @param {Array} existingProducts — існуючі товари (для перевірки унікальності ID)
 * @returns {{valid: boolean, error?: string}}
 */
function validateProduct(productObj, existingProducts = []) {
  if (typeof productObj.id !== 'string') {
    return { valid: false, error: 'Поле id є обов\'язковим та має бути рядком' };
  }
  if (productObj.id.trim().length === 0) {
    return { valid: false, error: 'ID товару не може бути порожнім' };
  }
  if (typeof productObj.name !== 'string') {
    return { valid: false, error: 'Поле name є обов\'язковим та має бути рядком' };
  }
  if (productObj.name.trim().length === 0) {
    return { valid: false, error: 'Назва товару не може бути порожньою' };
  }
  if (typeof productObj.category !== 'string') {
    return { valid: false, error: 'Поле category є обов\'язковим та має бути рядком' };
  }
  if (productObj.category.trim().length === 0) {
    return { valid: false, error: 'Категорія товару не може бути порожньою' };
  }
  if (typeof productObj.price !== 'number' || productObj.price < 0) {
    return { valid: false, error: 'Поле price має бути невід\'ємним числом' };
  }

  // Перевірка унікальності ID
  const duplicate = existingProducts.find(p => p.id === productObj.id);
  if (duplicate) {
    return { valid: false, error: `Товар з ID "${productObj.id}" вже існує` };
  }

  return { valid: true };
}

/**
 * Валідує структуру імпортованих даних (користувачів та оцінок).
 * @param {{users?: Array, ratings?: Array}} data
 * @param {Array} products — список товарів
 * @returns {{valid: boolean, errors: Array<string>}}
 */
function validateImportData(data, products) {
  const errors = [];

  if (!data || typeof data !== 'object') {
    return { valid: false, errors: ['Некоректний формат даних'] };
  }

  // Перевірка users
  if (data.users) {
    if (!Array.isArray(data.users)) {
      errors.push('Поле users має бути масивом');
    } else {
      data.users.forEach((user, idx) => {
        const result = validateUser(user, data.users.slice(0, idx));
        if (!result.valid) {
          errors.push(`Користувач #${idx + 1}: ${result.error}`);
        }
      });
    }
  }

  // Перевірка ratings
  if (data.ratings) {
    if (!Array.isArray(data.ratings)) {
      errors.push('Поле ratings має бути масивом');
    } else {
      const users = data.users || [];
      data.ratings.forEach((rating, idx) => {
        const result = validateRating(rating, users, products);
        if (!result.valid) {
          errors.push(`Оцінка #${idx + 1}: ${result.error}`);
        }
      });
    }
  }

  return { valid: errors.length === 0, errors };
}

module.exports = {
  validateRating,
  validateUser,
  validateProduct,
  validateImportData,
};
