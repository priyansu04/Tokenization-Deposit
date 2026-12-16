-- Emirates NBD (UAE / AED)
INSERT INTO accounts (account_id, holder, balance, bank_id, bank_name, country, currency) VALUES
('UAE_CLIENT',     'Client Account',     500000.0, 'bank_c', 'Emirates NBD', 'UAE', 'AED'),
('UAE_RESERVE',    'Reserve Account',         0.0, 'bank_c', 'Emirates NBD', 'UAE', 'AED'),
('UAE_SETTLEMENT', 'Settlement Account',      0.0, 'bank_c', 'Emirates NBD', 'UAE', 'AED');

-- DBS Bank (Singapore / SGD)
INSERT INTO accounts (account_id, holder, balance, bank_id, bank_name, country, currency) VALUES
('SG_CLIENT',     'Client Account',     200000.0, 'bank_d', 'DBS Bank', 'Singapore', 'SGD'),
('SG_RESERVE',    'Reserve Account',         0.0, 'bank_d', 'DBS Bank', 'Singapore', 'SGD'),
('SG_SETTLEMENT', 'Settlement Account',      0.0, 'bank_d', 'DBS Bank', 'Singapore', 'SGD');
