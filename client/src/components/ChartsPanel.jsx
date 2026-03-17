import React, { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import {
  Chart as ChartJS,
  CategoryScale, LinearScale, BarElement, LineElement,
  PointElement, Title, Tooltip, Legend
} from 'chart.js';
import { Bar, Line } from 'react-chartjs-2';
import { getSimilarityMatrix, getPrecisionStats } from '../api';

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, Title, Tooltip, Legend);

export default function ChartsPanel() {
  const [simData, setSimData] = useState(null);
  const [precData, setPrecData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getSimilarityMatrix(), getPrecisionStats()])
      .then(([sim, prec]) => {
        setSimData(sim.data);
        setPrecData(prec.data);
      })
      .catch(() => toast.error('Помилка завантаження даних для графіків'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading">Обчислення графіків...</div>;

  const simChartData = () => {
    if (!simData) return null;
    const { users, matrix } = simData;
    const labels = [];
    const values = [];

    for (let i = 0; i < users.length; i++) {
      for (let j = i + 1; j < users.length; j++) {
        const u1 = users[i];
        const u2 = users[j];
        labels.push(`${u1.name} ↔ ${u2.name}`);
        values.push(matrix[u1.id]?.[u2.id] ?? 0);
      }
    }
    return {
      labels,
      datasets: [{
        label: 'Cosine similarity',
        data: values,
        backgroundColor: values.map(v =>
          v >= 0.7 ? 'rgba(72, 187, 120, 0.7)' :
          v >= 0.4 ? 'rgba(246, 173, 85, 0.7)' :
                     'rgba(252, 129, 129, 0.7)'
        ),
        borderRadius: 6,
      }]
    };
  };

  const precChartData = () => {
    if (!precData) return null;
    return {
      labels: precData.map(d => `K=${d.k}`),
      datasets: [{
        label: 'Precision@K',
        data: precData.map(d => d.precision),
        borderColor: '#667eea',
        backgroundColor: 'rgba(102,126,234,0.12)',
        pointBackgroundColor: '#764ba2',
        pointRadius: 6,
        tension: 0.4,
        fill: true,
      }]
    };
  };

  const simCD = simChartData();
  const precCD = precChartData();

  return (
    <div>
      {simData && (
        <div className="card">
          <h2>Матриця схожості користувачів (Cosine Similarity)</h2>
          <div className="matrix-wrap">
            <table className="matrix-table">
              <thead>
                <tr>
                  <th>Користувач</th>
                  {simData.users.map(u => <th key={u.id}>{u.name}</th>)}
                </tr>
              </thead>
              <tbody>
                {simData.users.map(u1 => (
                  <tr key={u1.id}>
                    <td><b>{u1.name}</b></td>
                    {simData.users.map(u2 => {
                      const val = simData.matrix[u1.id]?.[u2.id] ?? 0;
                      const cls = u1.id === u2.id ? 'sim-high' : val >= 0.7 ? 'sim-high' : val >= 0.4 ? 'sim-mid' : 'sim-low';
                      return <td key={u2.id} className={cls}>{val.toFixed(2)}</td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ marginTop: 8, fontSize: '0.8rem', color: '#718096' }}>
            <span style={{ color: '#276749' }}>■</span> ≥ 0.7 — висока схожість &nbsp;
            <span style={{ color: '#744210' }}>■</span> 0.4–0.7 — середня &nbsp;
            <span style={{ color: '#9b2c2c' }}>■</span> &lt; 0.4 — низька
          </div>
        </div>
      )}

      {simCD && simCD.labels.length > 0 && (
        <div className="card">
          <h2>Схожість між парами користувачів</h2>
          <Bar
            data={simCD}
            options={{
              responsive: true,
              scales: { y: { min: 0, max: 1, title: { display: true, text: 'Схожість' } } },
              plugins: { legend: { display: false }, title: { display: false } }
            }}
          />
        </div>
      )}

      {precCD && precCD.labels.length > 1 && (
        <div className="card">
          <h2>Точність моделі Precision@K</h2>
          <Line
            data={precCD}
            options={{
              responsive: true,
              scales: {
                y: { min: 0, max: 1, title: { display: true, text: 'Precision' } },
                x: { title: { display: true, text: 'Кількість сусідів K' } }
              },
              plugins: {
                legend: { display: false },
                tooltip: { callbacks: { label: ctx => `Precision: ${ctx.parsed.y}` } }
              }
            }}
          />
          <div style={{ marginTop: 10, fontSize: '0.82rem', color: '#718096' }}>
             Precision@K — частка випадків, коли правильний товар потрапляє до топ-N рекомендацій при K сусідах.
          </div>
        </div>
      )}

      {(!simCD || simCD.labels.length === 0) && (
        <div className="card">
          <div className="empty">
            Недостатньо даних для побудови графіків.<br />
            Додайте щонайменше 2 користувачів та їхні оцінки.
          </div>
        </div>
      )}
    </div>
  );
}
