import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api.js';
import { EmptyState } from './DashboardPage.jsx';

export default function TransactionsPage() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [type, setType] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    const params = {
      ...(search.trim() && { search: search.trim() }),
      ...(category && { category }),
      ...(type && { type }),
    };

    api.get('/transactions', { params })
      .then(({ data }) => {
        if (!active) return;
        const nextItems = data.items ?? [];
        setItems(nextItems);
        setCategories((current) => [...new Set([...current, ...nextItems.map((item) => item.category).filter(Boolean)])]);
      })
      .catch((err) => {
        if (!active) return;
        setItems([]);
        setError(err.response?.data?.message ?? 'Could not load transactions.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [search, category, type]);

  return <><div className="page-heading"><div><div className="eyebrow">YOUR ACTIVITY</div><h1>Transactions</h1><p>Search and filter all imported activity.</p></div><Link className="primary-button" to="/upload">＋ Import statement</Link></div><section className="panel"><div className="toolbar"><input className="search-input" placeholder="Search descriptions…" maxLength={100} value={search} onChange={(event) => setSearch(event.target.value)} /><select value={category} onChange={(event) => setCategory(event.target.value)}><option value="">All categories</option>{categories.map((value) => <option key={value} value={value}>{value}</option>)}</select><select value={type} onChange={(event) => setType(event.target.value)}><option value="">All activity</option><option value="credit">Income</option><option value="debit">Expenses</option></select></div>{error && <div className="error-banner">{error}</div>}{loading ? <div className="empty-state">Loading transactions…</div> : items.length ? <div className="transaction-list">{items.map((item) => <div className="transaction-row" key={item._id}><div><strong>{item.description}</strong><small>{new Date(item.transactionDate).toLocaleDateString()} · {item.category}</small></div><span className={item.transactionType}>{item.transactionType === 'credit' ? '+' : '-'}₹{(item.credit || item.debit).toFixed(2)}</span></div>)}</div> : error ? null : <EmptyState title="No transactions to show" description="Upload a statement to begin managing your activity." action={<Link to="/upload" className="primary-button">Upload statement</Link>} />}</section></>;
}
