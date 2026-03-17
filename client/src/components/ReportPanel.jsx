import React, { useState } from 'react';
import { toast } from 'react-toastify';
import { downloadReport } from '../api';

export default function ReportPanel() {
  const [reportText, setReportText] = useState('');
  const [loading, setLoading] = useState(false);

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const res = await downloadReport();
      const text = await res.data.text();
      setReportText(text);
      toast.success('Звіт сформовано!');
    } catch {
      toast.error('Помилка формування звіту');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (!reportText) return;
    const blob = new Blob([reportText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `report_${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.info('Файл завантажено');
  };

  return (
    <div>
      <div className="card">
        <h2>Звіт роботи системи</h2>
        <p style={{ marginBottom: 16, color: '#718096', fontSize: '0.9rem' }}>
          Звіт містить загальну статистику, рекомендації для всіх користувачів та точність моделі.
        </p>
        <div style={{ display: 'flex', gap: 12 }}>
          <button className="btn btn-primary" onClick={handleGenerate} disabled={loading}>
            {loading ? 'Формування...' : 'Сформувати звіт'}
          </button>
          {reportText && (
            <button className="btn btn-success" onClick={handleDownload}>
              Завантажити .txt
            </button>
          )}
        </div>
      </div>

      {reportText && (
        <div className="card">
          <h2>Попередній перегляд</h2>
          <div className="report-box">{reportText}</div>
        </div>
      )}
    </div>
  );
}
