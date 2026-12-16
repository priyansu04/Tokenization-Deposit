import { useState } from 'react';
import { mintToken } from '../api';
import { useParties } from '../hooks/useParties';

const label = (p) => p.displayName || p.party.split('::')[0];

export default function Mint({ onSuccess }) {
  const { parties, loading: partiesLoading } = useParties();
  const [form, setForm] = useState({ issuer: '', owner: '', amount: '' });
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const amt = Number(form.amount);
    if (!form.amount || isNaN(amt) || amt <= 0) {
      setError('Amount must be a number greater than 0.');
      return;
    }
    setResult(null); setError(null); setLoading(true);
    try {
      setResult(await mintToken(form));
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
        <div className="card-icon mint">🪙</div>
        <div>
          <h2>Mint Token</h2>
          <p>Create a new token on the ledger</p>
        </div>
      </div>
      <div className="divider" />

      <form onSubmit={handleSubmit}>
        <div className="field">
          <label>Issuer</label>
          <select value={form.issuer} onChange={set('issuer')} required disabled={partiesLoading}>
            <option value="">— Select issuer —</option>
            {parties.map(p => <option key={p.party} value={p.party}>{label(p)}</option>)}
          </select>
        </div>
        <div className="field">
          <label>Owner</label>
          <select value={form.owner} onChange={set('owner')} required disabled={partiesLoading}>
            <option value="">— Select owner —</option>
            {parties.map(p => <option key={p.party} value={p.party}>{label(p)}</option>)}
          </select>
        </div>
        <div className="field">
          <label>Amount</label>
          <input placeholder="e.g. 100" value={form.amount} onChange={set('amount')} required />
        </div>
        <button className="btn mint" type="submit" disabled={loading || partiesLoading}>
          {loading ? <><span className="spinner" /> Minting…</> : '🪙 Mint Token'}
        </button>
      </form>

      {result && (
        <div className="banner success">
          <div className="banner-title">✅ Token minted successfully</div>
          <div className="contract-id-box">
            <div className="contract-id-label">Contract ID — use this for Transfer or Burn</div>
            <div className="contract-id-row">
              <code className="contract-id">{result.contractId}</code>
              <button className="copy-btn" onClick={copy}>{copied ? '✅ Copied' : '📋 Copy'}</button>
            </div>
          </div>
          <div className="result-details">
            <span><b>Issuer:</b> {result.issuer?.split('::')[0]}</span>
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
