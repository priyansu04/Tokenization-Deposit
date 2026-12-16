import React, { useEffect, useState, useCallback } from "react";

const API = "http://localhost:8082/api";

const BLOCKCHAIN_STEPS = [
  "INITIATED",
  "MONEY_MOVED_TO_RESERVE",
  "MINTED",
  "MONEY_MOVED_TO_SETTLEMENT",
  "TOKEN_TRANSFERRED",
  "MONEY_RECEIVED_IN_B_SETTLEMENT",
  "MONEY_MOVED_TO_B_RESERVE",
  "BURNED",
  "CLIENT_CREDITED",
  "COMPLETED",
];

function StatusTracker({ uetr }) {
  const [tx, setTx] = useState(null);

  const poll = useCallback(() => {
    fetch(`${API}/transaction/${uetr}`)
      .then((r) => r.json())
      .then(setTx)
      .catch(() => {});
  }, [uetr]);

  useEffect(() => {
    poll();
    const id = setInterval(poll, 2000);
    return () => clearInterval(id);
  }, [poll]);

  if (!tx) return <div className="loading">Loading tracker...</div>;

  const currentIdx = BLOCKCHAIN_STEPS.indexOf(tx.status);

  return (
    <div className="bc-tracker">
      <div className="bc-tracker-title">🔗 Blockchain Settlement</div>
      <div className="bc-tracker-uetr">
        <span className="tracker-label">UETR</span>
        <code className="tracker-code">{tx.uetr}</code>
      </div>
      <div className="bc-steps">
        {BLOCKCHAIN_STEPS.map((step, idx) => {
          const done = idx < currentIdx || tx.status === "COMPLETED";
          const active = idx === currentIdx && tx.status !== "COMPLETED";
          return (
            <div key={step} className={`bc-step ${done ? "done" : active ? "active" : "pending"}`}>
              <span className="bc-step-icon">{done ? "✅" : active ? "⏳" : "○"}</span>
              <span className="bc-step-label">{step.replace(/_/g, " ")}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function Transfer() {
  const [accounts, setAccounts] = useState([]);
  const [payerAccount, setPayerAccount] = useState("");
  const [payeeAccount, setPayeeAccount] = useState("");
  const [amount, setAmount] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [trackUetr, setTrackUetr] = useState(null);

  useEffect(() => {
    fetch(`${API}/accounts`)
      .then((res) => res.json())
      .then(setAccounts);
  }, []);

  const handleTransfer = async (e) => {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    setTrackUetr(null);
    try {
      const res = await fetch(`${API}/transfer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ payer_account: payerAccount, payee_account: payeeAccount, amount: parseFloat(amount) }),
      });
      const data = await res.json();
      setResult({ success: res.ok, data });
      if (res.ok && data.uetr) setTrackUetr(data.uetr);
    } catch {
      setResult({ success: false, data: { error: "Network error" } });
    } finally {
      setLoading(false);
    }
  };

  const getLabel = (acc) =>
    `${acc.holder} (${acc.accountId} — ${acc.bankName}, ${acc.country} · ${acc.currency})`;

  const selectedPayer = accounts.find((a) => a.accountId === payerAccount);
  const selectedPayee = accounts.find((a) => a.accountId === payeeAccount);
  const isCrossBorder = selectedPayer && selectedPayee && selectedPayer.country !== selectedPayee.country;

  return (
    <div className="card">
      <h2>Transfer Money</h2>
      <form onSubmit={handleTransfer}>
        <div className="form-group">
          <label>Payer Account</label>
          <select value={payerAccount} onChange={(e) => setPayerAccount(e.target.value)} required>
            <option value="">Select payer</option>
            {accounts.map((acc) => (
              <option key={acc.accountId} value={acc.accountId}>{getLabel(acc)}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label>Payee Account</label>
          <select value={payeeAccount} onChange={(e) => setPayeeAccount(e.target.value)} required>
            <option value="">Select payee</option>
            {accounts.filter((acc) => acc.accountId !== payerAccount).map((acc) => (
              <option key={acc.accountId} value={acc.accountId}>{getLabel(acc)}</option>
            ))}
          </select>
        </div>

        {isCrossBorder && (
          <div className="cross-border-notice">
            🌍 International Transfer: {selectedPayer.country} ({selectedPayer.currency}) → {selectedPayee.country} ({selectedPayee.currency})
          </div>
        )}

        <div className="form-group">
          <label>Amount {selectedPayer ? `(${selectedPayer.currency})` : ""}</label>
          <input type="number" min="1" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Enter amount" required />
        </div>

        <button className="btn" type="submit" disabled={loading}>
          {loading ? "Processing..." : isCrossBorder ? "🌍 International Transfer" : "Transfer"}
        </button>
      </form>

      {result && (
        <div className={`result ${result.success ? "success" : "error"}`}>
          {result.success ? (
            <>
              <div className="result-row"><span>Status</span><span>✅ {result.data.message}</span></div>
              {result.data.uetr && (
                <div className="result-row"><span>UETR</span><code style={{ fontSize: "0.8rem" }}>{result.data.uetr}</code></div>
              )}
              {result.data.cross_border && result.data.exchange_rate && (
                <div className="result-row">
                  <span>Exchange Rate</span>
                  <span>1 {result.data.exchange_rate.from} = {result.data.exchange_rate.rate.toFixed(6)} {result.data.exchange_rate.to}</span>
                </div>
              )}
              <div className="result-row">
                <span>Amount Debited</span>
                <span>{result.data.amount_debited.currency} {result.data.amount_debited.value.toLocaleString()}</span>
              </div>
              <div className="result-row">
                <span>Amount Credited</span>
                <span>{result.data.amount_credited.currency} {result.data.amount_credited.value.toFixed(4)}</span>
              </div>
              <div className="result-row">
                <span>Payer ({result.data.payer.account} · {result.data.payer.country})</span>
                <span>New Balance: {result.data.payer.currency} {result.data.payer.new_balance.toLocaleString()}</span>
              </div>
              <div className="result-row">
                <span>Payee ({result.data.payee.account} · {result.data.payee.country})</span>
                <span>New Balance: {result.data.payee.currency} {result.data.payee.new_balance.toFixed(4)}</span>
              </div>
            </>
          ) : (
            <div>❌ {result.data.error}</div>
          )}
        </div>
      )}

      {trackUetr && <StatusTracker uetr={trackUetr} />}
    </div>
  );
}
