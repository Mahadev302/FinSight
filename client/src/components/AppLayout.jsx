import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const links = [
  ['▦', 'Dashboard', '/dashboard'], ['↥', 'Upload statement', '/upload'], ['☷', 'Transactions', '/transactions'],
  ['◔', 'Analytics', '/analytics'], ['▤', 'Reports', '/reports'], ['⚙', 'Settings', '/settings'],
];

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  return <div className="app-shell">
    <aside className="sidebar">
      <NavLink className="brand" to="/dashboard"><span className="brand-mark">F</span><span>FinSight</span></NavLink>
      <div className="sidebar-label">Workspace</div>
      <nav>{links.map(([icon, label, path]) => <NavLink key={path} className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'} to={path}><span>{icon}</span>{label}</NavLink>)}</nav>
      <div className="sidebar-bottom"><div className="user-chip"><span className="avatar">{user?.name?.[0]?.toUpperCase() ?? 'U'}</span><div><strong>{user?.name ?? 'User'}</strong><small>{user?.email ?? ''}</small></div></div><button className="logout" onClick={() => { logout(); navigate('/'); }}>Log out</button></div>
    </aside>
    <section className="app-content"><header className="topbar"><div><span className="topbar-kicker">PERSONAL FINANCE</span><h2>Good to see you, {user?.name?.split(' ')[0] ?? 'there'}</h2></div><div className="topbar-actions"><span className="status-dot" /> Data is private and secure</div></header><main className="page-content"><Outlet /></main></section>
  </div>;
}
