import React, { useEffect, useState } from "react";

const API = "http://localhost:8082/api";

export default function Accounts() {
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetch(`${API}/accounts`)
      .then((res) => res.json())
      .then((data) => { setAccounts(data); setLoading(false); })
      .catch(() => { setError("Failed to load accounts"); setLoading(false); });
  }, []);

  if (loading) return <div className="loading">Loading accounts...</div>;
  if (error) return <div className="result error">{error}</div>;

  const banks = accounts.reduce((acc, account) => {
    const bank = account.bankName;
    if (!acc[bank]) acc[bank] = [];
    acc[bank].push(account);
    return acc;
  }, {});

  const countryColors = { "UAE": "#00732F", "Singapore": "#EF3340" };
  const fallbackColors = ["#1a73e8", "#f4b400", "#ea4335"];

  return (
    <div>
      <h2 style={{ marginBottom: "20px", color: "#333", fontSize: "1.2rem" }}>All Banks</h2>
      {Object.entries(banks).map(([bankName, accs], idx) => {
        const { country, currency } = accs[0];
        const color = countryColors[country] || fallbackColors[idx % fallbackColors.length];
        return (
          <div className="bank-card" key={bankName} style={{ borderTop: `4px solid ${color}` }}>
            <div className="bank-card-header">
              <div>
                <div className="bank-card-name" style={{ color }}>{bankName}</div>
                <div className="bank-card-meta">{country} · {currency}</div>
              </div>
              <div className="bank-card-badge" style={{ background: color }}>
                {accs.length} Account{accs.length > 1 ? "s" : ""}
              </div>
            </div>
            <div className="account-grid">
              {accs.map((acc) => (
                <div className="account-card" key={acc.accountId} style={{ background: `${color}18`, borderLeft: `3px solid ${color}` }}>
                  <div className="holder">{acc.holder}</div>
                  <div className="account-id">{acc.accountId}</div>
                  <div className="balance" style={{ color }}>{currency} {acc.balance.toLocaleString()}</div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
