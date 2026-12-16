import React, { useEffect, useState } from "react";

const API = "http://localhost:8082/api";

// Simple PIN map — accountId: PIN
const PINS = {
  "AE-0412-9871": "1111",
  "SG-7731-4402": "2222",
};

export default function Login({ bank, onLogin, onBack }) {
  const [accounts, setAccounts] = useState([]);
  const [accountId, setAccountId] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API}/accounts`)
      .then((r) => r.json())
      .then((data) => setAccounts(data.filter((a) => a.bankId === bank.id && !a.accountId.endsWith("-RSV") && !a.accountId.endsWith("-STL"))));
  }, [bank.id]);

  const handleLogin = (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    setTimeout(() => {
      const account = accounts.find((a) => a.accountId === accountId);
      if (!account) { setError("Account not found."); setLoading(false); return; }
      if (PINS[accountId] !== pin) { setError("Incorrect PIN."); setLoading(false); return; }
      onLogin(account);
    }, 600);
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-bank-header" style={{ background: bank.color }}>
          <div className="login-flag">{bank.flag}</div>
          <div className="login-bank-name">{bank.name}</div>
          <div className="login-bank-meta">{bank.country} · {bank.currency}</div>
        </div>
        <div className="login-body">
          <h2 className="login-title">Customer Login</h2>
          <form onSubmit={handleLogin}>
            <div className="form-group">
              <label>Account</label>
              <select value={accountId} onChange={(e) => setAccountId(e.target.value)} required>
                <option value="">Select your account</option>
                {accounts.map((a) => (
                  <option key={a.accountId} value={a.accountId}>
                    {a.holder} — {a.accountId}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>PIN</label>
              <input
                type="password" maxLength={6} value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="Enter PIN" required
              />
            </div>
            {error && <div className="login-error">❌ {error}</div>}
            <button className="btn" style={{ background: bank.color }} type="submit" disabled={loading}>
              {loading ? "Verifying..." : "Login →"}
            </button>
          </form>
          <button className="login-back" onClick={onBack}>← Back to banks</button>
        </div>
      </div>
    </div>
  );
}
