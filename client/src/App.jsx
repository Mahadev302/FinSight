import React from 'react';
import { Link, Navigate, Route, Routes } from 'react-router-dom';
import AppLayout from './components/AppLayout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import UploadPage from './pages/UploadPage.jsx';
import TransactionsPage from './pages/TransactionsPage.jsx';
import PlaceholderPage from './pages/PlaceholderPage.jsx';
import { useAuth } from './context/AuthContext.jsx';

function Home() {
  const { user, loading } = useAuth();
  return (
    <main className="shell">
      <div className="eyebrow">SMART BANK STATEMENT ANALYZER</div>
      <h1>Clarity for every transaction.</h1>
      <p className="lede">
        FinSight will turn bank statements into clear, actionable financial insight.
      </p>
      <div className="home-actions"><Link className="button" to={user && !loading ? '/dashboard' : '/login'}>{user && !loading ? 'Open dashboard' : 'Sign in to FinSight'}</Link>{!user && <Link className="text-link" to="/register">Create an account</Link>}</div>
    </main>
  );
}

export default function App() {
  return <AuthProvider><Routes><Route path="/" element={<Home />} /><Route path="/login" element={<LoginPage />} /><Route path="/register" element={<RegisterPage />} /><Route element={<ProtectedRoute />}><Route element={<AppLayout />}><Route path="/dashboard" element={<DashboardPage />} /><Route path="/upload" element={<UploadPage />} /><Route path="/transactions" element={<TransactionsPage />} /><Route path="/analytics" element={<PlaceholderPage />} /><Route path="/reports" element={<PlaceholderPage />} /><Route path="/settings" element={<PlaceholderPage />} /></Route></Route><Route path="*" element={<Navigate to="/" replace />} /></Routes></AuthProvider>;
}
