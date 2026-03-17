import React, { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { getPurchases, getRecommendations } from '../api';

export default function RecommendPanel() {
  const [users, setUsers] = useState([]);
  const [selUser, setSelUser] = useState('');
  const [topN, setTopN] = useState(5);
  const [k, setK] = useState(3);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [fetchErr, setFetchErr] = useState('');

  useEffect(() => {
    getPurchases()
      .then(r => setUsers(r.data.users))
      .catch(() => toast.error('Помилка завантаження користувачів'));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFetchErr('');
    if (!selUser) { setFetchErr('Оберіть користувача'); return; }
    if (topN < 1 || topN > 20) { setFetchErr('TopN має бути від 1 до 20'); return; }
    if (k < 1 || k > 10) { setFetchErr('K має бути від 1 до 10'); return; }
    setLoading(true);
    setResult(null);
    try {
      const r = await getRecommendations(selUser, topN, k);
      setResult(r.data);
      if (r.data.recommendations.length === 0) {
        toast.info('Недостатньо даних для рекомендацій. Додайте більше оцінок.');
      }
    } catch (err) {
      const msg = err.response?.data?.error || 'Помилка отримання рекомендацій';
      setFetchErr(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="card">
        <h2>Отримати рекомендації</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label>Користувач</label>
              <select value={selUser} onChange={e => { setSelUser(e.target.value); setFetchErr(''); }}
                className={fetchErr && !selUser ? 'error-input' : ''}>
                <option value="">— Оберіть користувача —</option>
                {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
              </select>
            </div>
            <div className="form-group" style={{ maxWidth: 120 }}>
              <label>Top-N товарів</label>
              <input type="number" min={1} max={20} value={topN}
                onChange={e => setTopN(Number(e.target.value))} />
            </div>
            <div className="form-group" style={{ maxWidth: 120 }}>
              <label>K сусідів</label>
              <input type="number" min={1} max={10} value={k}
                onChange={e => setK(Number(e.target.value))} />
            </div>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Обчислення...' : 'Знайти'}
            </button>
          </div>
          {fetchErr && <span className="error-msg">{fetchErr}</span>}
        </form>

        <div style={{ marginTop: 10, fontSize: '0.82rem', color: '#718096' }}>
          <b>K</b> — кількість найбільш схожих користувачів для порівняння.
          <b> Top-N</b> — кількість рекомендованих товарів.
        </div>
      </div>

      {result && (
        <div className="card">
          <h2>Рекомендації для: {result.user.name}</h2>
          {result.recommendations.length === 0 ? (
            <div className="empty">
              Немає рекомендацій. Можливо, цей користувач вже оцінив усі доступні товари,
              або немає схожих користувачів. Спробуйте додати більше оцінок.
            </div>
          ) : (
            <div className="rec-list">
              {result.recommendations.map((rec, i) => (
                <div key={rec.productId} className="rec-card">
                  <div className="rec-rank">#{i + 1} рекомендація</div>
                  <div className="rec-name">{rec.name}</div>
                  <div className="rec-cat">{rec.category}</div>
                  <div className="rec-price">{rec.price.toLocaleString('uk-UA')} грн</div>
                  <div className="rec-score">
                    Прогноз оцінки: {'★'.repeat(Math.round(rec.predictedRating))}
                    {'☆'.repeat(5 - Math.round(rec.predictedRating))} ({rec.predictedRating}/5)
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
