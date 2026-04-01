const { buildMatrix, getSimilarityMatrix, recommend } = require('../services/cf');

// --- buildMatrix ---

describe('buildMatrix', () => {
  test('будує порожню матрицю якщо немає оцінок', () => {
    const users = [{ id: 'u1' }, { id: 'u2' }];
    const ratings = [];
    const matrix = buildMatrix(users, ratings);
    expect(matrix).toEqual({ u1: {}, u2: {} });
  });

  test('коректно заповнює матрицю оцінками', () => {
    const users = [{ id: 'u1' }];
    const ratings = [{ userId: 'u1', productId: 'p1', rating: 5 }];
    const matrix = buildMatrix(users, ratings);
    expect(matrix['u1']['p1']).toBe(5);
  });

  test('ігнорує оцінки від невідомого користувача', () => {
    const users = [{ id: 'u1' }];
    const ratings = [{ userId: 'u99', productId: 'p1', rating: 4 }];
    const matrix = buildMatrix(users, ratings);
    expect(matrix['u1']).toEqual({});
    expect(matrix['u99']).toBeUndefined();
  });
});

// --- getSimilarityMatrix ---

describe('getSimilarityMatrix', () => {
  test('схожість користувача з самим собою дорівнює 1', () => {
    const matrix = { u1: { p1: 5, p2: 3 } };
    const sim = getSimilarityMatrix(matrix);
    expect(sim['u1']['u1']).toBe(1);
  });

  test('схожість двох однакових векторів дорівнює 1', () => {
    const matrix = {
      u1: { p1: 4, p2: 3 },
      u2: { p1: 4, p2: 3 },
    };
    const sim = getSimilarityMatrix(matrix);
    expect(sim['u1']['u2']).toBeCloseTo(1, 5);
  });

  test('схожість різних векторів менша за 1', () => {
    const matrix = {
      u1: { p1: 5, p2: 1 },
      u2: { p1: 1, p2: 5 },
    };
    const sim = getSimilarityMatrix(matrix);
    expect(sim['u1']['u2']).toBeLessThan(1);
  });

  test('схожість з нульовим вектором дорівнює 0', () => {
    const matrix = {
      u1: { p1: 5 },
      u2: {},
    };
    const sim = getSimilarityMatrix(matrix);
    expect(sim['u1']['u2']).toBe(0);
  });
});

// --- recommend ---

describe('recommend', () => {
  const users = [{ id: 'u1' }, { id: 'u2' }, { id: 'u3' }];
  const ratings = [
    { userId: 'u1', productId: 'p1', rating: 5 },
    { userId: 'u1', productId: 'p2', rating: 4 },
    { userId: 'u2', productId: 'p1', rating: 5 },
    { userId: 'u2', productId: 'p3', rating: 4 },
    { userId: 'u3', productId: 'p2', rating: 3 },
    { userId: 'u3', productId: 'p3', rating: 5 },
  ];
  const products = [
    { id: 'p1', name: 'Ноутбук', category: 'Електроніка', price: 20000 },
    { id: 'p2', name: 'Миша', category: 'Електроніка', price: 500 },
    { id: 'p3', name: 'Клавіатура', category: 'Електроніка', price: 800 },
  ];

  const matrix = buildMatrix(users, ratings);
  const simMatrix = getSimilarityMatrix(matrix);

  test('не рекомендує товари які вже оцінені', () => {
    const recs = recommend('u1', matrix, simMatrix, products, 5, 3);
    const recIds = recs.map(r => r.productId);
    expect(recIds).not.toContain('p1');
    expect(recIds).not.toContain('p2');
  });

  test('повертає порожній масив для неіснуючого користувача', () => {
    const recs = recommend('u99', matrix, simMatrix, products, 5, 3);
    expect(recs).toEqual([]);
  });

  test('кількість рекомендацій не перевищує topN', () => {
    const recs = recommend('u1', matrix, simMatrix, products, 1, 3);
    expect(recs.length).toBeLessThanOrEqual(1);
  });

  test('рекомендації відсортовані за predictedRating за спаданням', () => {
    const recs = recommend('u1', matrix, simMatrix, products, 5, 3);
    for (let i = 1; i < recs.length; i++) {
      expect(recs[i - 1].predictedRating).toBeGreaterThanOrEqual(recs[i].predictedRating);
    }
  });
});
