import { useState } from 'react';
import Mint from './components/Mint';
import Burn from './components/Burn';
import Transfer from './components/Transfer';
import Dashboard from './components/Dashboard';
import Transactions from './components/Transactions';
import './App.css';

const TABS = [
  { id: 'dashboard',   label: 'Dashboard',           icon: '📊' },
  { id: 'tokens',      label: 'Token Management',     icon: '🪙' },
  { id: 'transactions',label: 'Transactions',         icon: '📋' },
];

const TOKEN_TABS = [
  { id: 'Mint',     label: 'Mint',     icon: '🪙' },
  { id: 'Transfer', label: 'Transfer', icon: '🔄' },
  { id: 'Burn',     label: 'Burn',     icon: '🔥' },
];

export default function App() {
  const [tab, setTab] = useState('dashboard');
  const [tokenTab, setTokenTab] = useState('Mint');
  const [refreshKey, setRefreshKey] = useState(0);
  const triggerRefresh = () => setRefreshKey(k => k + 1);

  return (
    <div className="layout">
      <header className="app-header">TOKEN MANAGEMENT</header>
      <aside className="activity-bar">
        <div className="activity-logo">💎</div>
        <nav className="activity-nav">
          {TABS.map(t => (
            <button
              key={t.id}
              className={tab === t.id ? 'active' : ''}
              onClick={() => setTab(t.id)}
              title={t.label}
            >
              <span>{t.icon}</span>
              <span className="activity-tooltip">{t.label}</span>
            </button>
          ))}
        </nav>
      </aside>

      <main className="content">
        {tab === 'dashboard' && <Dashboard key={refreshKey} />}

        {tab === 'tokens' && (
          <div>
            <nav className="sub-nav">
              {TOKEN_TABS.map(t => (
                <button
                  key={t.id}
                  className={tokenTab === t.id ? 'active ' + t.id.toLowerCase() : ''}
                  onClick={() => setTokenTab(t.id)}
                >
                  {t.icon} {t.label}
                </button>
              ))}
            </nav>
            {tokenTab === 'Mint'     && <Mint     onSuccess={triggerRefresh} />}
            {tokenTab === 'Transfer' && <Transfer onSuccess={triggerRefresh} />}
            {tokenTab === 'Burn'     && <Burn     onSuccess={triggerRefresh} />}
          </div>
        )}

        {tab === 'transactions' && <Transactions />}
      </main>
    </div>
  );
}
