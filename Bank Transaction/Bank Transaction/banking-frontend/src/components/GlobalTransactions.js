import React, { useEffect, useState, useCallback } from "react";
import TransactionDetails from "./TransactionDetails";

const API = "http://localhost:8082/api";

function fmt(ts) {
  if (!ts) return "";
  return new Date(ts).toLocaleString([], { month: "short", day: "2-digit", hour: "2-digit", minute: "2-digit" });
}

const BANK_COLORS = { "Emirates NBD": "#00732F", "DBS Bank": "#EF3340" };

export default function GlobalTransactions() {
  const [txList, setTxList] = useState([]);
  const [expandedUetr, setExpandedUetr] = useState(null);
  const [expandedTab, setExpandedTab] = useState({});

  const poll = useCallback(() => {
    fetch(`${API}/transactions`)
      .then((r) => r.json())
      .then((data) => { if (Array.isArray(data)) setTxList(data); })
      .catch(() => {});
  }, []);

  useEffect(() => {
    poll();
    const id = setInterval(poll, 3000);
    return () => clearInterval(id);
  }, [poll]);

  return (
    <div className="card gt-card">
      <div className="gt-header">
        <span className="gt-title">🌐 All Transactions</span>
        <span className="gt-count">{txList.length} total</span>
      </div>

      {txList.length === 0 ? (
        <div className="td-empty">No transactions yet.</div>
      ) : (
        <table className="td-table">
          <thead>
            <tr>
              <th></th>
              <th>Time</th>
              <th>From</th>
              <th>To</th>
              <th>Debited</th>
              <th>Credited</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {txList.map((tx) => {
              const isOpen = expandedUetr === tx.uetr;
              const tab = expandedTab[tx.uetr] || "ledger";
              const payerColor = BANK_COLORS[tx.payerBank] || "#888";
              const payeeColor = BANK_COLORS[tx.payeeBank] || "#888";
              return (
                <React.Fragment key={tx.uetr}>
                  <tr
                    style={{ cursor: "pointer", background: isOpen ? "#f0f4ff" : undefined }}
                    onClick={() => setExpandedUetr(isOpen ? null : tx.uetr)}
                  >
                    <td style={{ width: 24, textAlign: "center", fontSize: "0.75rem" }}>{isOpen ? "▲" : "▼"}</td>
                    <td className="td-time">{fmt(tx.createdAt)}</td>
                    <td>
                      <span className="gt-bank-pill" style={{ background: `${payerColor}18`, color: payerColor }}>
                        {tx.payerBank}
                      </span>
                      <div className="gt-account">{tx.payerAccountId}</div>
                    </td>
                    <td>
                      <span className="gt-bank-pill" style={{ background: `${payeeColor}18`, color: payeeColor }}>
                        {tx.payeeBank}
                      </span>
                      <div className="gt-account">{tx.payeeAccountId}</div>
                    </td>
                    <td style={{ fontSize: "0.82rem", fontWeight: 600 }}>
                      {tx.debitedCurrency} {tx.debitedAmount.toLocaleString()}
                    </td>
                    <td style={{ fontSize: "0.82rem", fontWeight: 600 }}>
                      {tx.creditedCurrency} {tx.creditedAmount.toFixed(4)}
                    </td>
                    <td>
                      <span className={`td-badge td-badge-${tx.status.toLowerCase()}`}>{tx.status}</span>
                    </td>
                  </tr>
                  {isOpen && (
                    <tr>
                      <td colSpan={7} style={{ padding: 0, background: "#f8faff" }}>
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
  );
}
