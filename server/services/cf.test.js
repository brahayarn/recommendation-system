const { buildMatrix, getSimilarityMatrix, recommend, calcPrecisionAt } = require('./cf');

test('buildMatrix: порожні дані повертають порожній об\'єкт', () => {
  const matrix = buildMatrix([], []);
  expect(matrix).toEqual({});
});

test('buildMatrix: ігнорує оцінки для відсутніх користувачів', () => {
  const users = [{ id: 'u1', name: 'Тест' }];
  const ratings = [
    { userId: 'u1', productId: 'p1', rating: 5 },
    { userId: 'u99', productId: 'p1', rating: 4 },
  ];
  const matrix = buildMatrix(users, ratings);
  expect(matrix).toEqual({ u1: { p1: 5 } });
});

test('buildMatrix: правильно будує матрицю для кількох користувачів', () => {
  const users = [{ id: 'u1' }, { id: 'u2' }];
  const ratings = [
    { userId: 'u1', productId: 'p1', rating: 5 },
    { userId: 'u1', productId: 'p2', rating: 3 },
    { userId: 'u2', productId: 'p1', rating: 4 },
  ];
  const matrix = buildMatrix(users, ratings);
  expect(matrix).toEqual({
    u1: { p1: 5, p2: 3 },
    u2: { p1: 4 },
  });
});

test('getSimilarityMatrix: схожість користувача з собою = 1', () => {
  const matrix = { u1: { p1: 5, p2: 3 } };
  const sim = getSimilarityMatrix(matrix);
  expect(sim.u1.u1).toBe(1);
});

test('getSimilarityMatrix: ідентичні вектори мають схожість 1', () => {
  const matrix = {
    u1: { p1: 4, p2: 3 },
    u2: { p1: 4, p2: 3 },
  };
  const sim = getSimilarityMatrix(matrix);
  expect(sim.u1.u2).toBeCloseTo(1, 5);
});

test('getSimilarityMatrix: порожні вектори мають схожість 0', () => {
  const matrix = { u1: {}, u2: { p1: 5 } };
  const sim = getSimilarityMatrix(matrix);
  expect(sim.u1.u2).toBe(0);
});

test('getSimilarityMatrix: матриця симетрична', () => {
  const matrix = {
    u1: { p1: 5, p2: 3 },
    u2: { p1: 4, p3: 2 },
  };
  const sim = getSimilarityMatrix(matrix);
  expect(sim.u1.u2).toBeCloseTo(sim.u2.u1, 10);
});

test('recommend: повертає порожній список якщо немає сусідів зі схожістю > 0', () => {
  const matrix = { u1: { p1: 5 }, u2: {} };
  const simMatrix = getSimilarityMatrix(matrix);
  const products = [{ id: 'p1', name: 'Товар 1', category: 'A', price: 100 }];
  const recs = recommend('u1', matrix, simMatrix, products, 5, 1);
  expect(recs).toEqual([]);
});

test('recommend: не рекомендує вже оцінені товари', () => {
  const matrix = {
    u1: { p1: 5 },
    u2: { p1: 4, p2: 5 },
  };
  const simMatrix = getSimilarityMatrix(matrix);
  const products = [
    { id: 'p1', name: 'Товар 1', category: 'A', price: 100 },
    { id: 'p2', name: 'Товар 2', category: 'B', price: 200 },
  ];
  const recs = recommend('u1', matrix, simMatrix, products, 5, 1);
  expect(recs.every(r => r.productId !== 'p1')).toBe(true);
  expect(recs.some(r => r.productId === 'p2')).toBe(true);
});

test('recommend: обмежує кількість результатів параметром topN', () => {
  const matrix = {
    u1: { p1: 5 },
    u2: { p2: 4, p3: 3, p4: 5, p5: 4 },
  };
  const simMatrix = getSimilarityMatrix(matrix);
  const products = [
    { id: 'p1', name: 'T1', category: 'A', price: 1 },
    { id: 'p2', name: 'T2', category: 'A', price: 1 },
    { id: 'p3', name: 'T3', category: 'A', price: 1 },
    { id: 'p4', name: 'T4', category: 'A', price: 1 },
    { id: 'p5', name: 'T5', category: 'A', price: 1 },
  ];
  const recs = recommend('u1', matrix, simMatrix, products, 2, 1);
  expect(recs.length).toBeLessThanOrEqual(2);
});

test('recommend: прогнозований рейтинг між 1 і 5', () => {
  const matrix = {
    u1: { p1: 5 },
    u2: { p1: 4, p2: 3 },
  };
  const simMatrix = getSimilarityMatrix(matrix);
  const products = [
    { id: 'p1', name: 'T1', category: 'A', price: 1 },
    { id: 'p2', name: 'T2', category: 'A', price: 1 },
  ];
  const recs = recommend('u1', matrix, simMatrix, products, 5, 1);
  for (const r of recs) {
    expect(r.predictedRating).toBeGreaterThanOrEqual(1);
    expect(r.predictedRating).toBeLessThanOrEqual(5);
  }
});

test('calcPrecisionAt: повертає 0 якщо немає користувачів з лайками', () => {
  const matrix = { u1: { p1: 2, p2: 1 } };
  const simMatrix = getSimilarityMatrix(matrix);
  const products = [{ id: 'p1' }, { id: 'p2' }];
  const p = calcPrecisionAt(matrix, simMatrix, products, 1, 5);
  expect(p).toBe(0);
});

test('calcPrecisionAt: повертає число від 0 до 1', () => {
  const matrix = {
    u1: { p1: 5, p2: 4 },
    u2: { p1: 4, p2: 5, p3: 3 },
    u3: { p2: 5, p3: 4 },
  };
  const simMatrix = getSimilarityMatrix(matrix);
  const products = [
    { id: 'p1', name: 'T1', category: 'A', price: 1 },
    { id: 'p2', name: 'T2', category: 'A', price: 1 },
    { id: 'p3', name: 'T3', category: 'A', price: 1 },
  ];
  const p = calcPrecisionAt(matrix, simMatrix, products, 2, 5);
  expect(p).toBeGreaterThanOrEqual(0);
  expect(p).toBeLessThanOrEqual(1);
});
