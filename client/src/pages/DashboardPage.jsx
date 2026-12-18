import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api.js';

export default function DashboardPage() {
  const [summary, setSummary] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get('/analytics/summary'),
      api.get('/transactions', { params: { limit: 5 } }),
    ])
      .then(([summaryResponse, transactionResponse]) => {
        if (!active) return;
        setSummary(summaryResponse.data.summary);
        setTransactions(transactionResponse.data.items);
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message ?? 'Could not load dashboard data.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, []);

  const values = summary && [
    ['Total income', `₹${summary.totalIncome.toFixed(2)}`, 'All imported income', 'income'],
    ['Total expenses', `₹${summary.totalExpenses.toFixed(2)}`, 'All imported expenses', 'expense'],
    ['Net savings', `₹${summary.netSavings.toFixed(2)}`, `${summary.savingsRate.toFixed(1)}% savings rate`, 'savings'],
    ['Transactions', summary.totalTransactions, 'All imported activity', 'count'],
  ];

  return <><div className="page-heading"><div><div className="eyebrow">OVERVIEW</div><h1>Financial overview</h1><p>Keep your spending, saving, and goals in view.</p></div><Link className="primary-button" to="/upload">＋ Upload statement</Link></div>{loading ? <div className="empty-state">Loading dashboard data…</div> : error ? <div className="error-banner">{error}</div> : <><div className="metric-grid">{values.map(([label, value, note, kind]) => <div className="metric-card" key={label}><div className={`metric-icon ${kind}`}>{kind === 'count' ? '↗' : '₹'}</div><span>{label}</span><strong>{value}</strong><small>{note}</small></div>)}</div><div className="dashboard-grid"><section className="panel chart-panel"><div className="panel-heading"><div><h3>Income vs expenses</h3><p>Monthly financial movement</p></div><span className="muted-pill">{summary.monthly.length ? `${summary.monthly.length} months` : 'No data yet'}</span></div><div className="empty-chart"><div className="chart-line" /><strong>{summary.monthly.length ? 'Monthly trends are ready' : 'Your financial story starts here'}</strong><span>{summary.monthly.length ? 'Charts will be added to this view next.' : 'Upload a statement to see your trends.'}</span><Link to="/upload" className="text-link">Upload a statement →</Link></div></section><section className="panel"><div className="panel-heading"><div><h3>Recent transactions</h3><p>Latest activity from your statements</p></div><Link className="text-link" to="/transactions">View all</Link></div>{transactions.length ? <div className="transaction-list">{transactions.map((item) => <div className="transaction-row" key={item._id}><div><strong>{item.description}</strong><small>{new Date(item.transactionDate).toLocaleDateString()} · {item.category}</small></div><span className={item.transactionType}>{item.transactionType === 'credit' ? '+' : '-'}₹{(item.credit || item.debit).toFixed(2)}</span></div>)}</div> : <EmptyState title="No transactions yet" description="Imported transactions will appear here." />}</section></div></>}</>;
}

export function EmptyState({ title, description, action }) { return <div className="empty-state"><div className="empty-icon">◌</div><strong>{title}</strong><span>{description}</span>{action}</div>; }
