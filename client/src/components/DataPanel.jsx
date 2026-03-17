import React, { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-toastify';
import { getPurchases, getProducts, addUser, addProduct, addRating, deleteRating } from '../api';

function StarPicker({ value, onChange }) {
  const [hover, setHover] = useState(0);
  return (
    <div className="stars">
      {[1, 2, 3, 4, 5].map(s => (
        <span
          key={s}
          className={`star ${s <= (hover || value) ? 'filled' : ''}`}
          onMouseEnter={() => setHover(s)}
          onMouseLeave={() => setHover(0)}
          onClick={() => onChange(s)}
        >★</span>
      ))}
    </div>
  );
}

export default function DataPanel() {
  const [data, setData] = useState({ users: [], ratings: [] });
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userName, setUserName] = useState('');
  const [userErr, setUserErr] = useState('');
  const [prodName, setProdName] = useState('');
  const [prodCat, setProdCat] = useState('');
  const [prodPrice, setProdPrice] = useState('');
  const [prodErr, setProdErr] = useState('');
  const [selUser, setSelUser] = useState('');
  const [selProd, setSelProd] = useState('');
  const [rating, setRating] = useState(0);
  const [ratingErr, setRatingErr] = useState('');

  const load = useCallback(async () => {
    try {
      const [d, p] = await Promise.all([getPurchases(), getProducts()]);
      setData(d.data);
      setProducts(p.data);
    } catch {
      toast.error('Помилка завантаження даних');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleAddUser = async (e) => {
    e.preventDefault();
    setUserErr('');
    if (!userName.trim()) { setUserErr("Введіть ім'я"); return; }
    if (userName.trim().length < 2) { setUserErr("Мінімум 2 символи"); return; }
    try {
      await addUser(userName.trim());
      toast.success('Користувача додано!');
      setUserName('');
      load();
    } catch (err) {
      const msg = err.response?.data?.error || 'Помилка';
      setUserErr(msg);
      toast.error(msg);
    }
  };

  const handleAddProduct = async (e) => {
    e.preventDefault();
    setProdErr('');
    if (!prodName.trim()) { setProdErr('Введіть назву товару'); return; }
    if (!prodCat.trim()) { setProdErr('Введіть категорію'); return; }
    if (!prodPrice || isNaN(Number(prodPrice)) || Number(prodPrice) <= 0) {
      setProdErr('Введіть коректну ціну'); return;
    }
    try {
      await addProduct({ name: prodName, category: prodCat, price: prodPrice });
      toast.success('Товар додано!');
      setProdName(''); setProdCat(''); setProdPrice('');
      load();
    } catch (err) {
      const msg = err.response?.data?.error || 'Помилка';
      setProdErr(msg);
      toast.error(msg);
    }
  };

  const handleAddRating = async (e) => {
    e.preventDefault();
    setRatingErr('');
    if (!selUser) { setRatingErr('Оберіть користувача'); return; }
    if (!selProd) { setRatingErr('Оберіть товар'); return; }
    if (rating === 0) { setRatingErr('Поставте оцінку (1–5 зірок)'); return; }
    try {
      await addRating({ userId: selUser, productId: selProd, rating });
      toast.success('Оцінку збережено!');
      setRating(0);
      load();
    } catch (err) {
      const msg = err.response?.data?.error || 'Помилка';
      setRatingErr(msg);
      toast.error(msg);
    }
  };

  const handleDeleteRating = async (userId, productId) => {
    try {
      await deleteRating({ userId, productId });
      toast.success('Оцінку видалено');
      load();
    } catch {
      toast.error('Помилка видалення');
    }
  };

  const getUserName = (id) => data.users.find(u => u.id === id)?.name || id;
  const getProductName = (id) => products.find(p => p.id === id)?.name || id;

  if (loading) return <div className="loading">Завантаження...</div>;

  return (
    <div>
      <div className="card">
        <h2>Додати користувача</h2>
        <form onSubmit={handleAddUser}>
          <div className="form-row">
            <div className="form-group">
              <label>Ім'я</label>
              <input
                value={userName}
                onChange={e => { setUserName(e.target.value); setUserErr(''); }}
                placeholder="Наприклад: Олена Бойко"
                className={userErr ? 'error-input' : ''}
                maxLength={80}
              />
              {userErr && <span className="error-msg">{userErr}</span>}
            </div>
            <button type="submit" className="btn btn-primary">Додати</button>
          </div>
        </form>
        {data.users.length > 0 && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
            {data.users.map(u => (
              <span key={u.id} className="badge badge-blue">{u.name}</span>
            ))}
          </div>
        )}
      </div>

      <div className="card">
        <h2>Додати товар</h2>
        <form onSubmit={handleAddProduct}>
          <div className="form-row">
            <div className="form-group">
              <label>Назва</label>
              <input value={prodName} onChange={e => { setProdName(e.target.value); setProdErr(''); }}
                placeholder="Назва товару" className={prodErr ? 'error-input' : ''} maxLength={120} />
            </div>
            <div className="form-group">
              <label>Категорія</label>
              <input value={prodCat} onChange={e => { setProdCat(e.target.value); setProdErr(''); }}
                placeholder="Електроніка" className={prodErr ? 'error-input' : ''} maxLength={60} />
            </div>
            <div className="form-group" style={{ maxWidth: 130 }}>
              <label>Ціна (грн)</label>
              <input value={prodPrice} onChange={e => { setProdPrice(e.target.value); setProdErr(''); }}
                placeholder="1999" type="number" min="1" className={prodErr ? 'error-input' : ''} />
            </div>
            <button type="submit" className="btn btn-primary">Додати</button>
          </div>
          {prodErr && <span className="error-msg">{prodErr}</span>}
        </form>
      </div>

      <div className="card">
        <h2>Додати оцінку покупки</h2>
        <form onSubmit={handleAddRating}>
          <div className="form-row">
            <div className="form-group">
              <label>Користувач</label>
              <select value={selUser} onChange={e => { setSelUser(e.target.value); setRatingErr(''); }}
                className={ratingErr && !selUser ? 'error-input' : ''}>
                <option value="">— Оберіть —</option>
                {data.users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Товар</label>
              <select value={selProd} onChange={e => { setSelProd(e.target.value); setRatingErr(''); }}
                className={ratingErr && !selProd ? 'error-input' : ''}>
                <option value="">— Оберіть —</option>
                {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div className="form-group" style={{ maxWidth: 180 }}>
              <label>Оцінка</label>
              <StarPicker value={rating} onChange={setRating} />
            </div>
            <button type="submit" className="btn btn-primary">Зберегти</button>
          </div>
          {ratingErr && <span className="error-msg">{ratingErr}</span>}
        </form>
      </div>

      <div className="card">
        <h2>Всі оцінки ({data.ratings.length})</h2>
        {data.ratings.length === 0 ? (
          <div className="empty">Ще немає жодної оцінки. Додайте першу!</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Користувач</th>
                  <th>Товар</th>
                  <th>Оцінка</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {data.ratings.map((r, i) => (
                  <tr key={i}>
                    <td>{getUserName(r.userId)}</td>
                    <td>{getProductName(r.productId)}</td>
                    <td>{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</td>
                    <td>
                      <button className="btn btn-danger"
                        onClick={() => handleDeleteRating(r.userId, r.productId)}>
                        Видалити
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
