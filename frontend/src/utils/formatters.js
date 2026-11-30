import { BACKEND_URL } from '../services/api';

/**
 * Returns local calendar date in YYYY-MM-DD format (matches MySQL CURDATE()).
 * Avoids UTC midnight shift from toISOString().
 */
export const getLocalTodayDate = () => new Date().toLocaleDateString('en-CA');

/**
 * Formats a date/timestamp value in Indian locale (e.g. "29 Nov 2026").
 */
export const formatDate = (value, options = { day: 'numeric', month: 'short', year: 'numeric' }) => {
  if (!value) return '—';
  try {
    const d = new Date(value);
    return isNaN(d.getTime()) ? '—' : d.toLocaleDateString('en-IN', options);
  } catch {
    return '—';
  }
};

/**
 * Formats a timestamp into 12-hour Indian locale time (e.g. "05:44 pm").
 */
export const formatTime = (value) => {
  if (!value) return '—';
  try {
    const d = new Date(value);
    return isNaN(d.getTime())
      ? '—'
      : d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '—';
  }
};

/**
 * Converts minutes into readable duration string (e.g. "2h 15m").
 */
export const formatDuration = (minutes = 0) => {
  const safe = Math.max(0, Number(minutes) || 0);
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  return `${h}h ${m}m`;
};

/**
 * Formats numbers in INR currency style (e.g. "₹5,00,000").
 */
export const formatCurrencyINR = (amount) => {
  if (amount === null || amount === undefined || amount === '') return '—';
  const num = parseFloat(amount);
  return isNaN(num) ? '—' : `₹${num.toLocaleString('en-IN')}`;
};

/**
 * Resolves uploaded file paths (/uploads/...) against dynamic BACKEND_URL.
 */
export const getDocumentUrl = (filePath) => {
  if (!filePath) return '#';
  if (filePath.startsWith('http')) return filePath;
  return `${BACKEND_URL}${filePath.startsWith('/') ? '' : '/'}${filePath}`;
};

/**
 * Exports rows to a properly escaped downloadable CSV file.
 * @param {string} filename Output filename ending with .csv
 * @param {string[]} headers Column header labels
 * @param {Array<Array<string|number>>} rows Table row values
 */
export const exportToCsv = (filename, headers, rows) => {
  const escapeCell = (cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`;
  const csvRows = [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))];
  const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
