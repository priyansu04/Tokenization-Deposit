import React, { useEffect, useState, useCallback, useRef } from "react";
import TransactionDetails from "./TransactionDetails";

const API = "http://localhost:8082/api";

const BLOCKCHAIN_STEPS = [
  { key: "INITIATED",                      desc: "Transfer request received and transaction record created." },
  { key: "MONEY_MOVED_TO_RESERVE",         desc: "Sender's funds debited from client account and held in bank reserve." },
  { key: "MINTED",                         desc: "FX conversion applied at reserve. Token minted on Canton blockchain for the converted amount in receiver currency." },
  { key: "MONEY_MOVED_TO_SETTLEMENT",      desc: "Post-FX funds moved from sender reserve to settlement account in receiver currency." },
  { key: "TOKEN_TRANSFERRED",              desc: "Token transferred on-chain from sender bank to receiver bank." },
  { key: "MONEY_RECEIVED_IN_B_SETTLEMENT", desc: "Receiver bank's settlement account credited with the converted amount." },
  { key: "MONEY_MOVED_TO_B_RESERVE",       desc: "Funds moved from receiver settlement account to receiver reserve." },
  { key: "BURNED",                         desc: "Token burned on the Canton blockchain confirming settlement is complete." },
  { key: "CLIENT_CREDITED",                desc: "Funds released from receiver reserve and credited to beneficiary's account." },
  { key: "COMPLETED",                      desc: "Settlement complete. Funds available in beneficiary's account." },
];

function BlockchainTracker({ steps }) {
  return (
    <div className="bc-tracker">
      <div className="bc-tracker-title">🔗 Blockchain Settlement</div>
      <div className="bc-steps">
        {BLOCKCHAIN_STEPS.map(({ key, desc }, idx) => (
          <div key={key} className={`bc-step ${steps[idx]}`}>
            <span className="bc-step-icon">
              {steps[idx] === "done" ? "✅" : steps[idx] === "active" ? "⏳" : "○"}
            </span>
            <div className="bc-step-content">
              <span className="bc-step-label">{key.replace(/_/g, " ")}</span>
              <span className="bc-step-desc">{desc}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function BankPortal({ bank, account: initialAccount, onLogout }) {
  const [account, setAccount] = useState(initialAccount);
  const [allAccounts, setAllAccounts] = useState([]);
  const [accountsById, setAccountsById] = useState({});
  const [activePage, setActivePage] = useState("transfer");
  const [txList, setTxList] = useState([]);
  const [expandedUetr, setExpandedUetr] = useState(null);
  const [expandedTab, setExpandedTab] = useState({});
  const [showBalance, setShowBalance] = useState(false);

  const [payee, setPayee] = useState("");
  const [amount, setAmount] = useState("");
  const [transferLoading, setTransferLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [trackUetr, setTrackUetr] = useState(null);
  const [trackingDone, setTrackingDone] = useState(false);
  const [trackerSteps, setTrackerSteps] = useState(BLOCKCHAIN_STEPS.map(() => "pending"));

  // Single ref for all mutable tracker state — never triggers re-renders
  const tr = useRef({ maxIdx: -1, done: false, id: null });

  const resetForm = useCallback(() => {
    clearInterval(tr.current.id);
    tr.current = { maxIdx: -1, done: false, id: null };
    setPayee("");
    setAmount("");
    setResult(null);
    setTrackUetr(null);
    setTrackingDone(false);
    setTrackerSteps(BLOCKCHAIN_STEPS.map(() => "pending"));
  }, []);

  const fetchAccount = useCallback(() => {
    fetch(`${API}/account/${initialAccount.accountId}`)
      .then((r) => r.json())
      .then((d) => { if (d.accountId) setAccount(d); })
      .catch(() => {});
  }, [initialAccount.accountId]);

  const fetchTxList = useCallback(() => {
    fetch(`${API}/account/${initialAccount.accountId}/transactions`)
      .then((r) => r.json())
      .then((d) => { if (Array.isArray(d)) setTxList(d); })
      .catch(() => {});
  }, [initialAccount.accountId]);

  useEffect(() => {
    fetch(`${API}/accounts`)
      .then((r) => r.json())
      .then((d) => {
        setAllAccounts(d);
        setAccountsById(Object.fromEntries(d.map((a) => [a.accountId, a])));
      });
  }, []);

  useEffect(() => {
    if (activePage === "transactions") { fetchTxList(); resetForm(); }
    if (activePage === "transfer") fetchAccount();
  }, [activePage]); // eslint-disable-line

  useEffect(() => {
    const id = setInterval(fetchTxList, 3000);
    return () => clearInterval(id);
  }, [fetchTxList]);

  const handleTransfer = async (e) => {
    e.preventDefault();
    setTransferLoading(true);
    setResult(null);
    setTrackingDone(false);

    // Stop any existing tracker interval
    clearInterval(tr.current.id);
    tr.current = { maxIdx: -1, done: false, id: null };
    setTrackUetr(null);
    setTrackerSteps(BLOCKCHAIN_STEPS.map(() => "pending"));

    try {
      const res = await fetch(`${API}/transfer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ payer_account: account.accountId, payee_account: payee, amount: parseFloat(amount) }),
      });
      const data = await res.json();
      if (res.ok && data.uetr) {
        setResult({ success: true, data });
        if (data.cross_border) {
          const uetr = data.uetr;
          setTrackUetr(uetr);
          // Start polling — single interval, all state in ref
          tr.current.id = setInterval(() => {
            fetch(`${API}/transaction/${uetr}`)
              .then((r) => r.json())
              .then((d) => {
                if (tr.current.done) return;
                const isCompleted = d.status === "COMPLETED";
                const idx = isCompleted
                  ? BLOCKCHAIN_STEPS.length - 1
                  : BLOCKCHAIN_STEPS.findIndex((x) => x.key === d.status);
                if (idx > -1 && idx > tr.current.maxIdx) {
                  tr.current.maxIdx = idx;
                  setTrackerSteps(BLOCKCHAIN_STEPS.map((_, i) => {
                    if (isCompleted || i < idx) return "done";
                    if (i === idx) return "active";
                    return "pending";
                  }));
                }
                if (isCompleted) {
                  tr.current.done = true;
                  clearInterval(tr.current.id);
                  setTrackingDone(true);
                  setAmount("");
                  fetchAccount();
                  fetchTxList();
                }
              })
              .catch(() => {});
          }, 1500);
        } else {
          setTrackingDone(true);
          setAmount("");
        }
      } else {
        setResult({ success: false, data });
      }
    } catch {
      setResult({ success: false, data: { error: "Network error" } });
    } finally {
      setTransferLoading(false);
    }
  };

  const payeeObj = allAccounts.find((a) => a.accountId === payee);
  const isCrossBorder = payeeObj && account.country !== payeeObj.country;
  const payeeOptions = allAccounts.filter(
    (a) => a.accountId !== account.accountId && !a.accountId.endsWith("-RSV") && !a.accountId.endsWith("-STL")
  );

  return (
    <div className="portal">
      <div className="portal-header" style={{ background: bank.color }}>
        <div className="portal-user">
          <div className="portal-avatar">{account.holder[0]}</div>
          <div>
            <div className="portal-title">{account.holder}</div>
            <div className="portal-meta">{bank.name} · {account.accountId} · {bank.country}</div>
          </div>
        </div>
        <nav className="portal-nav">
          <button className={`portal-nav-btn ${activePage === "transfer" ? "active" : ""}`} onClick={() => setActivePage("transfer")}>
            💸 Transfer
          </button>
          <button className={`portal-nav-btn ${activePage === "transactions" ? "active" : ""}`} onClick={() => setActivePage("transactions")}>
            📋 Transactions
          </button>
        </nav>
        <button className="logout-btn" onClick={fetchTxList}>🔄</button>
        <button className="logout-btn" onClick={onLogout}>Logout</button>
      </div>

      <div className="portal-body">
        <div className="card account-summary" style={{ borderLeft: `4px solid ${bank.color}` }}>
          <div className="summary-row">
            <div><div className="summary-label">Account Holder</div><div className="summary-value">{account.holder}</div></div>
            <div><div className="summary-label">Account ID</div><div className="summary-value">{account.accountId}</div></div>
            <div><div className="summary-label">Bank</div><div className="summary-value">{bank.flag} {bank.name}</div></div>
            <div>
              <div className="summary-label">Available Balance</div>
              <div className="summary-balance" style={{ color: bank.color }}>
                {showBalance ? `${account.currency} ${account.balance.toLocaleString()}` : "••••••"}
                <button className="balance-toggle" onClick={() => setShowBalance((v) => !v)}>{showBalance ? "🙈" : "👁️"}</button>
              </div>
            </div>
          </div>
        </div>

        {activePage === "transfer" && (
          <div className="portal-columns">
            <div className="card">
              <h2 style={{ color: bank.color }}>Send Money</h2>
              <form onSubmit={handleTransfer}>
                <div className="form-group">
                  <label>From</label>
                  <div className="locked-account">
                    <span className="locked-name">{account.holder}</span>
                    <span className="locked-meta">{account.accountId} · {bank.name} · {account.currency}</span>
                  </div>
                </div>
                <div className="form-group">
                  <label>To (Beneficiary)</label>
                  <select value={payee} onChange={(e) => setPayee(e.target.value)} required>
                    <option value="">Select beneficiary</option>
                    {payeeOptions.map((acc) => (
                      <option key={acc.accountId} value={acc.accountId}>
                        {acc.holder} — {acc.bankName}, {acc.country} ({acc.currency})
                      </option>
                    ))}
                  </select>
                </div>
                {isCrossBorder && (
                  <div className="cross-border-notice">
                    🌍 International Transfer: {account.country} ({account.currency}) → {payeeObj.country} ({payeeObj.currency})
                    {(account.country === "UAE" && payeeObj.country === "Singapore") || (account.country === "Singapore" && payeeObj.country === "UAE")
                      ? " · 🔗 Blockchain Settlement via Canton" : ""}
                  </div>
                )}
                <div className="form-group">
                  <label>Amount ({account.currency})</label>
                  <input type="number" min="1" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Enter amount" required />
                </div>
                <button className="btn" type="submit" style={{ background: bank.color }} disabled={transferLoading}>
                  {transferLoading ? "Processing..." : isCrossBorder ? "🌍 Send International" : "Send Money"}
                </button>
              </form>

              {result && !result.success && (
                <div className="result error"><div>❌ {result.data.error}</div></div>
              )}

              {result && result.success && trackingDone && (
                <div className="result success">
                  <div className="result-row"><span>Status</span><span>✅ {result.data.message}</span></div>
                  {result.data.uetr && <div className="result-row"><span>UETR</span><code style={{ fontSize: "0.78rem" }}>{result.data.uetr}</code></div>}
                  {result.data.cross_border && result.data.exchange_rate && (
                    <div className="result-row">
                      <span>Exchange Rate</span>
                      <span>1 {result.data.exchange_rate.from} = {result.data.exchange_rate.rate.toFixed(6)} {result.data.exchange_rate.to}</span>
                    </div>
                  )}
                  <div className="result-row"><span>Amount Debited</span><span>{result.data.amount_debited.currency} {result.data.amount_debited.value.toLocaleString()}</span></div>
                  <div className="result-row"><span>Amount Credited</span><span>{result.data.amount_credited.currency} {result.data.amount_credited.value.toFixed(4)}</span></div>
                  <div className="result-row"><span>Your New Balance</span><span>{result.data.payer.currency} {result.data.payer.new_balance.toLocaleString()}</span></div>
                </div>
              )}
            </div>

            {trackUetr && (
              <div className="card bc-tracker-card">
                <BlockchainTracker steps={trackerSteps} />
              </div>
            )}
          </div>
        )}

        {activePage === "transactions" && (
          <div className="card" style={{ overflowX: "auto" }}>
            {txList.length === 0 ? (
              <div className="td-empty">No transactions yet. Make a transfer first.</div>
            ) : (
              <table className="td-table" style={{ width: "100%" }}>
                <thead>
                  <tr><th></th><th>Time</th><th>To / From</th><th>Debited</th><th>Credited</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {txList.map((tx) => {
                    const isOpen = expandedUetr === tx.uetr;
                    const tab = expandedTab[tx.uetr] || "ledger";
                    const isPayer = tx.payerAccountId === account.accountId;
                    const counterpartyAcc = accountsById[isPayer ? tx.payeeAccountId : tx.payerAccountId];
                    const counterpartyName = counterpartyAcc?.holder || (isPayer ? tx.payeeAccountId : tx.payerAccountId);
                    const counterpartyBank = isPayer ? tx.payeeBank : tx.payerBank;
                    return (
                      <React.Fragment key={tx.uetr}>
                        <tr style={{ cursor: "pointer", background: isOpen ? "#f0f4ff" : undefined }} onClick={() => setExpandedUetr(isOpen ? null : tx.uetr)}>
                          <td style={{ width: 28, textAlign: "center", fontSize: "0.8rem" }}>{isOpen ? "▲" : "▼"}</td>
                          <td className="td-time">{tx.createdAt ? new Date(tx.createdAt).toLocaleString([], { month: "short", day: "2-digit", hour: "2-digit", minute: "2-digit" }) : ""}</td>
                          <td style={{ fontSize: "0.82rem" }}>
                            {isPayer
                              ? <span>→ {counterpartyName} <span style={{ color: "#888" }}>({counterpartyBank})</span></span>
                              : <span>← {counterpartyName} <span style={{ color: "#888" }}>({counterpartyBank})</span></span>}
                          </td>
                          <td style={{ fontSize: "0.82rem", fontWeight: 600 }}>{tx.debitedCurrency} {tx.debitedAmount.toLocaleString()}</td>
                          <td style={{ fontSize: "0.82rem", fontWeight: 600 }}>{tx.creditedCurrency} {tx.creditedAmount.toFixed(4)}</td>
                          <td><span className={`td-badge td-badge-${tx.status.toLowerCase()}`}>{tx.status}</span></td>
                        </tr>
                        {isOpen && (
                          <tr>
                            <td colSpan={6} style={{ padding: 0, background: "#f8faff" }}>
                              <div style={{ padding: "12px 16px" }}>
                                <div className="td-tabs" style={{ marginTop: 0 }}>
                                  {["ledger", "tokens"].map((t) => (
                                    <button key={t} className={`td-tab ${tab === t ? "active" : ""}`}
                                      onClick={(e) => { e.stopPropagation(); setExpandedTab((prev) => ({ ...prev, [tx.uetr]: t })); }}>
                                      {t === "ledger" ? "📒 Bank Ledger" : "🔗 Token Ledger"}
                                    </button>
                                  ))}
                                </div>
                                <div className="td-body" style={{ padding: "12px 0 0" }}>
                                  <TransactionDetails uetr={tx.uetr} activeTab={tab} />
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
