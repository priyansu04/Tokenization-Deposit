import { useState, useEffect, useRef, useCallback } from 'react';
import { fetchAllTransactions, fetchTransactions, fetchActiveContracts } from '../api';
import { useParties } from '../hooks/useParties';

const shortId = (id) => id ? id.split('::')[0] : '—';
const shortTxId = (id) => id ? `${id.slice(0, 8)}…` : '—';
const TYPE_STYLE = { MINT: 'badge-mint', BURN: 'badge-burn', TRANSFER: 'badge-transfer' };

export default function Transactions() {
  const { parties, loading: partiesLoading } = useParties();
  const [party, setParty] = useState('');
  const [txs, setTxs] = useState([]);
  const [contracts, setContracts] = useState([]);
  const [loading, setLoading] = useState(true);

  const partyRef = useRef(party);
  useEffect(() => { partyRef.current = party; }, [party]);

  const fetchData = useCallback(() => {
    const selected = partyRef.current;
    Promise.all([
      selected ? fetchTransactions(selected).catch(() => []) : fetchAllTransactions().catch(() => []),
      fetchActiveContracts().catch(() => [])
    ]).then(([txData, cData]) => {
      setTxs(Array.isArray(txData) ? [...txData].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)) : []);
      setContracts(Array.isArray(cData) ? cData : []);
    }).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 3000);
    return () => clearInterval(interval);
  }, [fetchData, party]);

  const handlePartyChange = (e) => {
    setParty(e.target.value);
  };

  return (
    <div>
      {/* Active Contracts */}
      <div className="card" style={{ marginBottom: '24px' }}>
        <div className="card-header">
          <div className="card-icon mint">📄</div>
          <div><h2>Active Contracts</h2><p>Live token contracts on the ledger</p></div>
        </div>
        <div className="divider" />
        {loading && <p className="loading-text">⏳ Loading…</p>}
        {!loading && contracts.length === 0 && (
          <p className="loading-text">No active contracts found.</p>
        )}
        {!loading && contracts.length > 0 && (
          <div className="tx-table-wrap">
            <table className="tx-table">
              <thead>
                <tr>
                  <th>Contract ID</th>
                  <th>Status</th>
                  <th>Owner</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {contracts.map((c, i) => (
                  <tr key={i}>
                    <td title={c.contractId}><code>{shortTxId(c.contractId)}</code></td>
                    <td><span className="badge badge-status-active">{c.status}</span></td>
                    <td>{shortId(c.owner)}</td>
                    <td>{c.amount != null ? Number(c.amount).toFixed(10) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Transaction History */}
      <div className="card">
      <div className="card-header">
        <div className="card-icon transfer">📋</div>
        <div><h2>Transaction History</h2><p>All mint, burn and transfer events</p></div>
      </div>
      <div className="divider" />

      <div className="tx-filter">
        <select value={party} onChange={handlePartyChange} disabled={partiesLoading}>
          <option value="">— All Parties —</option>
          {parties.map(p => (
            <option key={p.party} value={p.party}>
              {p.displayName || p.party.split('::')[0]}
            </option>
          ))}
        </select>
      </div>

      {loading && <p className="loading-text">⏳ Loading transactions…</p>}

      {!loading && txs.length === 0 && (
        <p className="loading-text">No transactions found. Mint a token to get started.</p>
      )}

      {!loading && txs.length > 0 && (
        <div className="tx-table-wrap">
          <table className="tx-table">
            <thead>
              <tr>
                <th>Contract ID</th>
                <th>Type</th>
                <th>Status</th>
                <th>Amount</th>
                <th>Issuer</th>
                <th>Owner</th>
                <th>New Owner</th>
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              {txs.map((tx, i) => (
                <tr key={tx.id} className={Math.floor(i / 3) % 2 === 0 ? 'row-group-a' : 'row-group-b'}>
                  <td title={tx.contractId}><code>{shortTxId(tx.contractId)}</code></td>
                  <td><span className={`badge ${TYPE_STYLE[tx.type] || 'badge-transfer'}`}>{tx.type}</span></td>
                  <td><span className={`badge badge-status-${(tx.status || '').toLowerCase()}`}>{tx.status || '—'}</span></td>
                  <td>{tx.amount || '—'}</td>
                  <td>{shortId(tx.issuer)}</td>
                  <td>{shortId(tx.owner)}</td>
                  <td>{shortId(tx.newOwner)}</td>
                  <td>{tx.createdAt ? new Date(tx.createdAt).toLocaleString() : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
    </div>
  );
}
