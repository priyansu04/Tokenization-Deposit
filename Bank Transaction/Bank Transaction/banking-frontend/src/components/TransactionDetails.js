import React, { useEffect, useState, useCallback } from "react";

const API = "http://localhost:8082/api";

function fmt(ts) {
  if (!ts) return "";
  return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

function BankLedger({ uetr }) {
  const [entries, setEntries] = useState([]);
  const poll = useCallback(() => {
    fetch(`${API}/transaction/${uetr}/ledger`).then((r) => r.json()).then(setEntries).catch(() => {});
  }, [uetr]);
  useEffect(() => { poll(); const id = setInterval(poll, 2000); return () => clearInterval(id); }, [poll]);

  if (!entries.length) return <div className="td-empty">No ledger entries yet...</div>;
  return (
    <table className="td-table">
      <thead><tr><th>Bank</th><th>Account</th><th>Dr/Cr</th><th>Amount</th><th>Description</th><th>Time</th></tr></thead>
      <tbody>
        {entries.map((e) => (
          <tr key={e.id}>
            <td>{e.bank}</td>
            <td><span className={`td-acct td-acct-${e.accountType.toLowerCase()}`}>{e.accountType}</span></td>
            <td><span className={`td-dc td-dc-${e.debitCredit.toLowerCase()}`}>{e.debitCredit}</span></td>
            <td>{e.amount.toLocaleString(undefined, { maximumFractionDigits: 4 })} {e.currency}</td>
            <td className="td-desc">{e.description}</td>
            <td className="td-time">{fmt(e.timestamp)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function TokenLedger({ uetr }) {
  const [events, setEvents] = useState([]);
  const poll = useCallback(() => {
    fetch(`${API}/transaction/${uetr}/token-events`).then((r) => r.json()).then(setEvents).catch(() => {});
  }, [uetr]);
  useEffect(() => { poll(); const id = setInterval(poll, 2000); return () => clearInterval(id); }, [poll]);

  if (!events.length) return <div className="td-empty">No token events yet...</div>;
  return (
    <table className="td-table">
      <thead><tr><th>Event</th><th>Owner</th><th>Counterparty</th><th>Amount</th><th>Contract ID</th><th>Time</th></tr></thead>
      <tbody>
        {events.map((e) => (
          <tr key={e.id}>
            <td><span className={`td-badge td-badge-${e.eventType.toLowerCase()}`}>{e.eventType}</span></td>
            <td className="td-party">{e.owner?.split("::")[0]}</td>
            <td className="td-party">{e.counterparty ? e.counterparty.split("::")[0] : "—"}</td>
            <td>{e.amount.toLocaleString(undefined, { maximumFractionDigits: 4 })}</td>
            <td><code className="td-contract">{e.contractId?.slice(0, 16)}…</code></td>
            <td className="td-time">{fmt(e.timestamp)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function TransactionDetails({ uetr, activeTab }) {
  return (
    <div>
      {activeTab === "ledger" && <BankLedger uetr={uetr} />}
      {activeTab === "tokens" && <TokenLedger uetr={uetr} />}
    </div>
  );
}
