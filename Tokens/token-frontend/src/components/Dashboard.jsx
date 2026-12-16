import { useState, useEffect, useCallback } from 'react';
import { fetchParties, fetchBalance } from '../api';

const shortId = (p) => p.displayName || p.party.split('::')[0];

export default function Dashboard() {
  const [parties, setParties]   = useState([]);
  const [balances, setBalances] = useState({});
  const [loading, setLoading]   = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);

  const load = useCallback(async (isRefresh = false) => {
    isRefresh ? setRefreshing(true) : setLoading(true);
    try {
      const list = await fetchParties();
      const arr  = Array.isArray(list) ? list : [];
      setParties(arr);
      const results = await Promise.all(arr.map(p => fetchBalance(p.party).catch(() => null)));
      const map = {};
      arr.forEach((p, i) => { map[p.party] = results[i]; });
      setBalances(map);
      setLastUpdated(new Date());
    } catch {}
    isRefresh ? setRefreshing(false) : setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const handler = () => load(true);
    window.addEventListener('focus', handler);
    return () => window.removeEventListener('focus', handler);
  }, [load]);

  useEffect(() => {
    const id = setInterval(() => load(true), 10000);
    return () => clearInterval(id);
  }, [load]);

  return (
    <div className="db-wrap">

      <div className="db-header">
        <div>
          <h2 className="db-title">Token Ledger Overview</h2>
          <p className="db-sub">
            {lastUpdated
              ? `Last updated ${lastUpdated.toLocaleTimeString()}`
              : 'Fetching data from ledger…'}
          </p>
        </div>
        <button className="refresh-btn" onClick={() => load(true)} disabled={refreshing}>
          {refreshing
            ? <><span className="spinner-dark" /> Refreshing</>  
            : <>&#8635; Refresh</>}
        </button>
      </div>

      {/* Summary bar */}
      {!loading && parties.length > 0 && (
        <div className="db-summary-bar">
          <div className="db-summary-item">
            <span className="db-summary-label">Total Parties</span>
            <span className="db-summary-val">{parties.length}</span>
          </div>
          <div className="db-summary-divider" />
          <div className="db-summary-item">
            <span className="db-summary-label">Asset</span>
            <span className="db-summary-val">Token</span>
          </div>
          <div className="db-summary-divider" />
          <div className="db-summary-item">
            <span className="db-summary-label">Ledger</span>
            <span className="db-summary-val">Canton</span>
          </div>
        </div>
      )}

      {loading && (
        <div className="db-empty">Loading ledger data…</div>
      )}

      {!loading && parties.length === 0 && (
        <div className="db-empty">No parties found. Ensure the backend is running.</div>
      )}

      {/* Table */}
      {!loading && parties.length > 0 && (
        <div className="db-table-wrap">
          <table className="db-table">
            <thead>
              <tr>
                <th>Party</th>
                <th>Party ID</th>
                <th className="db-th-right">Token Balance</th>
              </tr>
            </thead>
            <tbody>
              {parties.map((p) => {
                const b       = balances[p.party];
                const name    = shortId(p);
                const balance = b?.balance != null ? Number(b.balance) : null;
                return (
                  <tr key={p.party}>
                    <td>
                      <div className="db-party-cell">
                        <div className="db-initial">{name[0].toUpperCase()}</div>
                        <span className="db-party-name">{name}</span>
                      </div>
                    </td>
                    <td>
                      <code className="db-party-id">{p.party.split('::')[0]}::{p.party.split('::')[1]?.slice(0, 8)}…</code>
                    </td>
                    <td className="db-td-right">
                      <span className="db-balance-val">
                        {balance != null ? balance.toLocaleString() : '—'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
