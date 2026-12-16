import React, { useState } from "react";
import Login from "./components/Login";
import BankPortal from "./components/BankPortal";
import "./App.css";

const BANKS = [
  { id: "bank_c", name: "Emirates NBD", country: "UAE",       currency: "AED", color: "#00732F", flag: "🇦🇪" },
  { id: "bank_d", name: "DBS Bank",     country: "Singapore", currency: "SGD", color: "#EF3340", flag: "🇸🇬" },
];

function App() {
  const [selectedBank, setSelectedBank] = useState(null);
  const [loggedInAccount, setLoggedInAccount] = useState(null);

  if (selectedBank && loggedInAccount) {
    return (
      <BankPortal
        bank={selectedBank}
        account={loggedInAccount}
        onLogout={() => { setLoggedInAccount(null); setSelectedBank(null); }}
      />
    );
  }

  if (selectedBank) {
    return (
      <Login
        bank={selectedBank}
        onLogin={(account) => setLoggedInAccount(account)}
        onBack={() => setSelectedBank(null)}
      />
    );
  }

  return (
    <div className="app">
      <header className="header">
        <h1>🏦 Global Banking Portal</h1>
        <span className="header-sub">Select your bank to login</span>
      </header>
      <main>
        <div className="landing-grid">
          {BANKS.map((bank) => (
            <div key={bank.id} className="bank-tile" style={{ borderTop: `5px solid ${bank.color}` }}
              onClick={() => setSelectedBank(bank)}>
              <div className="bank-tile-flag">{bank.flag}</div>
              <div className="bank-tile-name" style={{ color: bank.color }}>{bank.name}</div>
              <div className="bank-tile-meta">{bank.country} · {bank.currency}</div>
              <button className="btn bank-tile-btn" style={{ background: bank.color }}>Login →</button>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

export default App;
