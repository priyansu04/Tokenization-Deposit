import { useState } from 'react';
import { transferToken, fetchTransactions } from '../api';
import { useParties } from '../hooks/useParties';

const label = (p) => p.displayName || p.party.split('::')[0];

export default function Transfer({ onSuccess }) {
  const { parties, loading: partiesLoading } = useParties();
  const [form, setForm] = useState({ contractId: '', owner: '', newOwner: '', amount: '' });
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [mintedAmount, setMintedAmount] = useState(null);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const handleOwnerChange = async (e) => {
    const owner = e.target.value;
    setForm(f => ({ ...f, owner }));
    setMintedAmount(null);
    if (!owner) return;
    try {
      const txs = await fetchTransactions(owner);
      const minted = txs
        .filter(tx => tx.type === 'MINT' && tx.owner === owner)
        .reduce((sum, tx) => sum + Number(tx.amount || 0), 0);
      setMintedAmount(minted);
    } catch {}
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const amt = Number(form.amount);
    if (!form.amount || isNaN(amt) || amt <= 0) {
      setError('Amount must be a number greater than 0.');
      return;
    }
    if (mintedAmount !== null && amt > mintedAmount) {
      setError(`Amount exceeds minted balance. Max transferable: ${mintedAmount}.`);
      return;
    }
    setResult(null); setError(null); setLoading(true);
    try {
      setResult(await transferToken(form));
      onSuccess?.();
    } catch {
      setError('Could not connect to the server. Make sure the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  const copy = () => {
    navigator.clipboard.writeText(result.contractId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="card">
      <div className="card-header">
        <div className="card-icon transfer">🔄</div>
        <div>
          <h2>Transfer Token</h2>
          <p>Move a token to a new owner</p>
        </div>
      </div>
      <div className="divider" />

      <form onSubmit={handleSubmit}>
        <div className="field">
          <label>Contract ID</label>
          <input placeholder="e.g. 00abc..." value={form.contractId} onChange={set('contractId')} required />
        </div>
        <div className="field">
          <label>Amount</label>
          <input placeholder="e.g. 100" value={form.amount} onChange={set('amount')} required />
        </div>
        <div className="field">
          <label>Current Owner</label>
          <select value={form.owner} onChange={handleOwnerChange} required disabled={partiesLoading}>
            <option value="">— Select owner —</option>
            {parties.map(p => <option key={p.party} value={p.party}>{label(p)}</option>)}
          </select>
        </div>
        <div className="field">
          <label>New Owner</label>
          <select value={form.newOwner} onChange={set('newOwner')} required disabled={partiesLoading}>
            <option value="">— Select new owner —</option>
            {parties.map(p => <option key={p.party} value={p.party}>{label(p)}</option>)}
          </select>
        </div>
        {mintedAmount !== null && (
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted, #888)', marginBottom: '0.5rem' }}>
            Minted balance for owner: <b>{mintedAmount}</b>
          </p>
        )}
        <button className="btn transfer" type="submit" disabled={loading || partiesLoading}>
          {loading ? <><span className="spinner" /> Transferring…</> : '🔄 Transfer Token'}
        </button>
      </form>

      {result && (
        <div className="banner success">
          <div className="banner-title">✅ Token transferred successfully</div>
          <div className="contract-id-box">
            <div className="contract-id-label">New Contract ID — use this for next Transfer or Burn</div>
            <div className="contract-id-row">
              <code className="contract-id">{result.contractId}</code>
              <button className="copy-btn" onClick={copy}>{copied ? '✅ Copied' : '📋 Copy'}</button>
            </div>
          </div>
          <div className="result-details">
            <span><b>Owner:</b> {result.owner?.split('::')[0]}</span>
            <span><b>Amount:</b> {result.amount}</span>
          </div>
        </div>
      )}
      {error && (
        <div className="banner error">
          <div className="banner-title">❌ Error</div>
          {error}
        </div>
      )}
    </div>
  );
}
