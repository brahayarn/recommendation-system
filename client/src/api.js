import axios from 'axios';

const API = axios.create({ baseURL: 'http://localhost:5001/api' });

export const getPurchases = () => API.get('/purchases');
export const getProducts = () => API.get('/purchases/products');
export const getConfig = () => API.get('/config');

export const addUser = (name) => API.post('/purchases/user', { name });
export const addProduct = (data) => API.post('/purchases/product', data);
export const addRating = (data) => API.post('/purchases/rating', data);
export const deleteRating = (data) => API.delete('/purchases/rating', { data });

export const getRecommendations = (userId, topN, k) =>
  API.get(`/recommend/${userId}`, { params: { topN, k } });
export const getSimilarityMatrix = () => API.get('/recommend/matrix/similarity');
export const getPrecisionStats = () => API.get('/recommend/stats/precision');

export const downloadReport = () =>
  API.get('/report', { responseType: 'blob' });
