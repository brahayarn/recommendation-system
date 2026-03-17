function buildMatrix(users, ratings) {
  const matrix = {};
  for (const user of users) {
    matrix[user.id] = {};
  }
  for (const r of ratings) {
    if (matrix[r.userId] !== undefined) {
      matrix[r.userId][r.productId] = r.rating;
    }
  }
  return matrix;
}

function cosineSimilarity(vecA, vecB) {
  const allItems = new Set([...Object.keys(vecA), ...Object.keys(vecB)]);
  let dot = 0, normA = 0, normB = 0;

  for (const item of allItems) {
    const a = vecA[item] || 0;
    const b = vecB[item] || 0;
    dot += a * b;
    normA += a * a;
    normB += b * b;
  }

  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

function getSimilarityMatrix(matrix) {
  const users = Object.keys(matrix);
  const sim = {};

  for (const u1 of users) {
    sim[u1] = {};
    for (const u2 of users) {
      if (u1 === u2) {
        sim[u1][u2] = 1;
      } else {
        sim[u1][u2] = cosineSimilarity(matrix[u1], matrix[u2]);
      }
    }
  }
  return sim;
}

function recommend(targetUserId, matrix, similarityMatrix, products, topN = 5, kNeighbors = 3) {
  const targetRatings = matrix[targetUserId] || {};
  const ratedItems = new Set(Object.keys(targetRatings));

  const similarities = similarityMatrix[targetUserId] || {};

  const neighbors = Object.entries(similarities)
    .filter(([uid]) => uid !== targetUserId)
    .sort((a, b) => b[1] - a[1])
    .slice(0, kNeighbors);

  const scores = {};
  const simSum = {};

  for (const [neighborId, simScore] of neighbors) {
    if (simScore <= 0) continue;
    const neighborRatings = matrix[neighborId] || {};

    for (const [productId, rating] of Object.entries(neighborRatings)) {
      if (ratedItems.has(productId)) continue;
      if (!scores[productId]) { scores[productId] = 0; simSum[productId] = 0; }
      scores[productId] += simScore * rating;
      simSum[productId] += simScore;
    }
  }

  const recommendations = Object.entries(scores)
    .map(([productId, score]) => {
      const product = products.find(p => p.id === productId);
      const predictedRating = simSum[productId] > 0 ? score / simSum[productId] : 0;
      return {
        productId,
        name: product ? product.name : productId,
        category: product ? product.category : '—',
        price: product ? product.price : 0,
        predictedRating: Math.round(predictedRating * 100) / 100
      };
    })
    .sort((a, b) => b.predictedRating - a.predictedRating)
    .slice(0, topN);

  return recommendations;
}

function calcPrecisionAt(matrix, similarityMatrix, products, k = 3, topN = 5) {
  const users = Object.keys(matrix);
  const precisions = [];

  for (const userId of users) {
    const userRatings = matrix[userId];
    const liked = new Set(
      Object.entries(userRatings)
        .filter(([, r]) => r >= 4)
        .map(([id]) => id)
    );
    if (liked.size === 0) continue;

    const testItem = [...liked][0];
    const tempMatrix = JSON.parse(JSON.stringify(matrix));
    delete tempMatrix[userId][testItem];

    const recs = recommend(userId, tempMatrix, getSimilarityMatrix(tempMatrix), products, topN, k);
    const hit = recs.some(r => r.productId === testItem) ? 1 : 0;
    precisions.push(hit);
  }

  if (precisions.length === 0) return 0;
  return Math.round((precisions.reduce((a, b) => a + b, 0) / precisions.length) * 100) / 100;
}

module.exports = { buildMatrix, getSimilarityMatrix, recommend, calcPrecisionAt };
