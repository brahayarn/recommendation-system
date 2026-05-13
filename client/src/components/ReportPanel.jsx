import React, { useState } from 'react';
import { toast } from 'react-toastify';
import { downloadReport, downloadReportJson, downloadReportCsv } from '../api';

// Збереження Blob у файл із заданою назвою
function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function ReportPanel() {
  const [reportText, setReportText] = useState('');
  const [loading, setLoading] = useState(false);
  const [jsonLoading, setJsonLoading] = useState(false);
  const [csvLoading, setCsvLoading] = useState(false);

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

  const handleDownloadTxt = () => {
    if (!reportText) return;
    const blob = new Blob([reportText], { type: 'text/plain;charset=utf-8' });
    saveBlob(blob, `report_${new Date().toISOString().slice(0, 10)}.txt`);
    toast.info('Файл .txt завантажено');
  };

  // Експорт звіту у структурований JSON (додано у версії 1.1.0)
  const handleDownloadJson = async () => {
    setJsonLoading(true);
    try {
      const res = await downloadReportJson();
      saveBlob(res.data, `report_${new Date().toISOString().slice(0, 10)}.json`);
      toast.success('Звіт експортовано у JSON');
    } catch {
      toast.error('Помилка експорту звіту в JSON');
    } finally {
      setJsonLoading(false);
    }
  };

  // Експорт звіту у CSV для аналізу у Excel (додано у версії 1.2.0)
  const handleDownloadCsv = async () => {
    setCsvLoading(true);
    try {
      const res = await downloadReportCsv();
      saveBlob(res.data, `report_${new Date().toISOString().slice(0, 10)}.csv`);
      toast.success('Звіт експортовано у CSV');
    } catch {
      toast.error('Помилка експорту звіту в CSV');
    } finally {
      setCsvLoading(false);
    }
  };

  return (
    <div>
      <div className="card">
        <h2>Звіт роботи системи</h2>
        <p style={{ marginBottom: 16, color: '#718096', fontSize: '0.9rem' }}>
          Звіт містить загальну статистику, рекомендації для всіх користувачів та точність моделі.
          Доступний експорт у текстовому форматі (.txt), структурованому JSON (.json) та табульованому CSV (.csv для Excel).
        </p>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <button className="btn btn-primary" onClick={handleGenerate} disabled={loading}>
            {loading ? 'Формування...' : 'Сформувати звіт'}
          </button>
          {reportText && (
            <button className="btn btn-success" onClick={handleDownloadTxt}>
              Завантажити .txt
            </button>
          )}
          <button className="btn btn-success" onClick={handleDownloadJson} disabled={jsonLoading}>
            {jsonLoading ? 'Експорт...' : 'Експорт у .json'}
          </button>
          <button className="btn btn-success" onClick={handleDownloadCsv} disabled={csvLoading}>
            {csvLoading ? 'Експорт...' : 'Експорт у .csv'}
          </button>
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
