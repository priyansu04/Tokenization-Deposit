import { useState } from 'react';
import { burnToken } from '../api';
import { useParties } from '../hooks/useParties';

const label = (p) => p.displayName || p.party.split('::')[0];

export default function Burn({ onSuccess }) {
  const { parties, loading: partiesLoading } = useParties();
  const [form, setForm] = useState({ contractId: '', owner: '', amount: '' });
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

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
      setResult(await burnToken(form));
      onSuccess?.();
    } catch {
      setError('Could not connect to the server. Make sure the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card">
      <div className="card-header">
        <div className="card-icon burn">🔥</div>
        <div>
          <h2>Burn Token</h2>
          <p>Permanently destroy a token from the ledger</p>
        </div>
      </div>
      <div className="divider" />

      <form onSubmit={handleSubmit}>
        <div className="field">
          <label>Contract ID</label>
          <input placeholder="e.g. #1:0" value={form.contractId} onChange={set('contractId')} required />
        </div>
        <div className="field">
          <label>Amount</label>
          <input placeholder="e.g. 100" value={form.amount} onChange={set('amount')} required />
        </div>
        <div className="field">
          <label>Owner</label>
          <select value={form.owner} onChange={set('owner')} required disabled={partiesLoading}>
            <option value="">— Select owner —</option>
            {parties.map(p => <option key={p.party} value={p.party}>{label(p)}</option>)}
          </select>
        </div>
        <button className="btn burn" type="submit" disabled={loading || partiesLoading}>
          {loading ? <><span className="spinner" /> Burning…</> : '🔥 Burn Token'}
        </button>
      </form>

      {result && (
        <div className="banner success">
          <div className="banner-title">✅ Token burned successfully</div>
          <div className="contract-id-box" style={{background:'#fee2e2', border:'1px solid #fecaca'}}>
            <div className="contract-id-label" style={{color:'#b91c1c'}}>Burned Contract ID</div>
            <div className="contract-id-row">
              <code className="contract-id" style={{color:'#991b1b'}}>{result.burnedContractId}</code>
            </div>
          </div>
          {result.remainderContractId && (
            <div className="contract-id-box" style={{marginTop:'10px'}}>
              <div className="contract-id-label">Remainder Contract ID — use this for next Transfer or Burn</div>
              <div className="contract-id-row">
                <code className="contract-id">{result.remainderContractId}</code>
                <button className="copy-btn" onClick={() => navigator.clipboard.writeText(result.remainderContractId)}>📋 Copy</button>
              </div>
            </div>
          )}
          <div className="result-details">
            <span><b>Owner:</b> {result.owner?.split('::')[0]}</span>
            <span><b>Burned:</b> {result.burnedAmount}</span>
            {result.remainderAmount && <span><b>Remaining:</b> {result.remainderAmount}</span>}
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
