import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { AuthPage } from './LoginPage.jsx';

export default function RegisterPage() {
  const [form, setForm] = useState({ name: '', email: '', password: '' }); const [error, setError] = useState(''); const { register } = useAuth(); const navigate = useNavigate();
  async function submit(event) { event.preventDefault(); setError(''); try { await register(form); navigate('/dashboard'); } catch (err) { setError(err.response?.data?.message ?? 'Unable to create account'); } }
  return <AuthPage title="Create your account" subtitle="Start with a clearer view of your finances."><form onSubmit={submit} className="auth-form"><label className="field"><span>Full name</span><input required minLength="2" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label><label className="field"><span>Email</span><input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label><label className="field"><span>Password</span><input required minLength="8" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></label>{error && <div className="error-banner">{error}</div>}<button className="primary-button" type="submit">Create account</button></form><p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p></AuthPage>;
}
