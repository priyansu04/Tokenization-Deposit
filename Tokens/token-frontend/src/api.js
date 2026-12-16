const BASE = '/api/token';

export const fetchParties = () =>
  fetch(`${BASE}/parties`).then(r => r.json());

export const mintToken = (data) =>
  fetch(`${BASE}/mint`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }).then(r => r.json());

export const burnToken = (data) =>
  fetch(`${BASE}/burn`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }).then(r => r.json());

export const transferToken = (data) =>
  fetch(`${BASE}/transfer`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }).then(r => r.json());

export const fetchBalance = (party) =>
  fetch(`${BASE}/balance/${encodeURIComponent(party)}`).then(r => r.json());

export const fetchAllTransactions = () =>
  fetch(`${BASE}/transactions/all`).then(r => r.json());

export const fetchTransactions = (party) =>
  fetch(`${BASE}/transactions/${encodeURIComponent(party)}`).then(r => r.json());

export const fetchActiveContracts = () =>
  fetch(`${BASE}/contracts`).then(r => r.json());
