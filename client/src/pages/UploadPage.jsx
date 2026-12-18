import React, { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api.js';
import { EmptyState } from './DashboardPage.jsx';

export default function UploadPage() {
  const input = useRef(); const navigate = useNavigate(); const [file, setFile] = useState(null); const [rows, setRows] = useState([]); const [drag, setDrag] = useState(false); const [busy, setBusy] = useState(false); const [message, setMessage] = useState(''); const [error, setError] = useState('');
  const choose = (selected) => {
    if (!selected) return;
    setRows([]);
    setMessage('');
    setError('');
    const isPdf = /\.pdf$/i.test(selected.name);
    const isCsv = /\.csv$/i.test(selected.name);
    const isBinary = selected.type === 'application/octet-stream' || !selected.type;
    if ((isPdf && (selected.type === 'application/pdf' || isBinary)) || (isCsv && (selected.type === 'text/csv' || isBinary))) {
      setFile(selected);
    } else {
      setFile(null);
      setError('Choose a PDF or CSV file.');
    }
  };
  async function processStatement() { setBusy(true); setError(''); setMessage(''); try { const form = new FormData(); form.append('statement', file); const { data } = await api.post('/statements/upload', form); setRows(data.rows); setMessage(`${data.validCount} valid transactions extracted. Review before saving.`); } catch (err) { setError(err.response?.data?.message ?? 'Statement processing failed'); } finally { setBusy(false); } }
  async function saveTransactions() {
    const validRows = rows.filter((row) => row.valid);
    if (!validRows.length) {
      setError('There are no valid transactions to save.');
      return;
    }

    setBusy(true);
    setError('');
    try {
      const { data } = await api.post('/transactions/bulk', { rows: validRows });
      const duplicateNote = data.skippedDuplicates
        ? ` ${data.skippedDuplicates} duplicate${data.skippedDuplicates === 1 ? '' : 's'} skipped.`
        : '';
      setMessage(`${data.count} transactions saved.${duplicateNote}`);
      setRows([]);
      setFile(null);
      setTimeout(() => navigate('/transactions'), 500);
    } catch (err) {
      setError(err.response?.data?.message ?? 'Could not save transactions');
    } finally {
      setBusy(false);
    }
  }
  return <><div className="page-heading"><div><div className="eyebrow">IMPORT DATA</div><h1>Upload a statement</h1><p>Start with a PDF or CSV bank statement and review every record before saving.</p></div></div><section className={`upload-zone ${drag ? 'dragging' : ''}`} onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); choose(e.dataTransfer.files[0]); }}><div className="upload-icon">↥</div><h2>{file ? file.name : 'Drop your statement here'}</h2><p>{file ? `${(file.size / 1024 / 1024).toFixed(2)} MB · ready for processing` : 'PDF or CSV · maximum 5 MB'}</p><div className="upload-actions"><button className="secondary-button" onClick={() => input.current.click()}>{file ? 'Choose another file' : 'Browse files'}</button>{file && <button className="primary-button" disabled={busy} onClick={processStatement}>{busy ? 'Processing…' : 'Process statement'}</button>}</div><input ref={input} hidden type="file" accept=".pdf,.csv,application/pdf,text/csv" onChange={(e) => choose(e.target.files[0])} /></section>{error && <div className="error-banner upload-message">{error}</div>}{message && <div className="success-banner upload-message">{message}</div>}{rows.length > 0 && <section className="panel review-panel"><div className="panel-heading"><div><h3>Review extracted transactions</h3><p>Invalid rows are highlighted and will not be saved.</p></div><button className="primary-button" disabled={busy || !rows.some((row) => row.valid)} onClick={saveTransactions}>{busy ? 'Saving…' : 'Save valid transactions'}</button></div><div className="review-table"><div className="review-head"><span>Date</span><span>Description</span><span>Debit</span><span>Credit</span><span>Status</span></div>{rows.map((row, index) => <div className={`review-row ${row.valid ? '' : 'invalid'}`} key={`${row.description}-${index}`}><span>{new Date(row.transactionDate).toLocaleDateString()}</span><span>{row.description || '—'}</span><span>{row.debit ? `₹${row.debit.toFixed(2)}` : '—'}</span><span>{row.credit ? `₹${row.credit.toFixed(2)}` : '—'}</span><span>{row.valid ? 'Valid' : row.errors.join(', ')}</span></div>)}</div></section>}{!file && <div className="info-grid"><div className="info-card"><span className="info-number">01</span><div><strong>Upload</strong><p>Choose a supported PDF or CSV statement.</p></div></div><div className="info-card"><span className="info-number">02</span><div><strong>Review</strong><p>Check extracted records and suggested categories.</p></div></div><div className="info-card"><span className="info-number">03</span><div><strong>Understand</strong><p>Explore your spending patterns and trends.</p></div></div></div>}{!file && <div className="supported-note"><EmptyState title="Supported format" description="CSV columns should include date, description, debit, credit, and balance. PDF support starts with text-based statements." action={<Link to="/transactions" className="text-link">See transactions →</Link>} /></div>}</>;
}
