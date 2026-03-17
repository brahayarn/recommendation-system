import React, { useState } from 'react';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import DataPanel from './components/DataPanel';
import RecommendPanel from './components/RecommendPanel';
import ChartsPanel from './components/ChartsPanel';
import ReportPanel from './components/ReportPanel';
import './App.css';

const TABS = [
  { id: 'data', label: 'Дані' },
  { id: 'recommend', label: 'Рекомендації' },
  { id: 'charts', label: 'Графіки' },
  { id: 'report', label: 'Звіт' },
];

export default function App() {
  const [tab, setTab] = useState('data');

  return (
    <div className="app">
      <header className="app-header">
        <h1>Система рекомендації товарів</h1>
        <p className="app-subtitle">Колаборативна фільтрація на основі оцінок користувачів</p>
      </header>

      <nav className="app-nav">
        {TABS.map(t => (
          <button
            key={t.id}
            className={`nav-btn ${tab === t.id ? 'active' : ''}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </nav>

      <main className="app-main">
        {tab === 'data' && <DataPanel />}
        {tab === 'recommend' && <RecommendPanel />}
        {tab === 'charts' && <ChartsPanel />}
        {tab === 'report' && <ReportPanel />}
      </main>

      <ToastContainer position="bottom-right" autoClose={3000} />
    </div>
  );
}
