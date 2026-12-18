import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function LoginPage() {
  const [form, setForm] = useState({ email: '', password: '' }); const [error, setError] = useState('');
  const { login } = useAuth(); const navigate = useNavigate(); const location = useLocation();
  async function submit(event) { event.preventDefault(); setError(''); try { await login(form); navigate(location.state?.from?.pathname ?? '/dashboard', { replace: true }); } catch (err) { setError(err.response?.data?.message ?? 'Unable to sign in'); } }
  return <AuthPage title="Welcome back" subtitle="Sign in to understand your money better."><form onSubmit={submit} className="auth-form"><Field label="Email" type="email" value={form.email} onChange={(v) => setForm({ ...form, email: v })} /><Field label="Password" type="password" value={form.password} onChange={(v) => setForm({ ...form, password: v })} />{error && <div className="error-banner">{error}</div>}<button className="primary-button" type="submit">Sign in</button></form><p className="auth-switch">New to FinSight? <Link to="/register">Create an account</Link></p></AuthPage>;
}

function Field({ label, type, value, onChange }) { return <label className="field"><span>{label}</span><input required type={type} value={value} onChange={(e) => onChange(e.target.value)} /></label>; }
export function AuthPage({ title, subtitle, children }) { return <div className="auth-shell"><div className="auth-visual"><Link className="brand light" to="/"><span className="brand-mark">F</span><span>FinSight</span></Link><div><div className="eyebrow light-text">SMART BANK STATEMENT ANALYZER</div><h1>Make every rupee make sense.</h1><p>Turn statements into a clear view of your financial life.</p></div></div><div className="auth-panel"><div className="auth-card"><div className="eyebrow">YOUR FINANCIAL SPACE</div><h2>{title}</h2><p>{subtitle}</p>{children}</div></div></div>; }
