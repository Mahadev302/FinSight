import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { EmptyState } from './DashboardPage.jsx';
export default function PlaceholderPage() { const { pathname } = useLocation(); const title = pathname.slice(1).replace(/^./, (c) => c.toUpperCase()); return <><div className="page-heading"><div><div className="eyebrow">FINANCIAL TOOLS</div><h1>{title}</h1><p>This workspace will be populated from your verified transaction data.</p></div></div><section className="panel"><EmptyState title={`Your ${title.toLowerCase()} are ready when you are`} description="Upload a statement first. FinSight will never invent financial observations." action={<Link to="/upload" className="primary-button">Upload statement</Link>} /></section></>; }
