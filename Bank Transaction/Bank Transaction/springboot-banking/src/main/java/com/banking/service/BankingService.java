package com.banking.service;

import com.banking.model.Account;
import com.banking.model.TransactionRecord;
import com.banking.repository.AccountRepository;
import com.banking.repository.LedgerEntryRepository;
import com.banking.repository.TokenEventRepository;
import com.banking.repository.TransactionRepository;
import com.banking.model.LedgerEntry;
import com.banking.model.TokenEvent;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class BankingService {

    private static final Map<String, Double> RATES_FROM_INR = Map.of(
        "INR", 1.0,
        "USD", 0.012,
        "GBP", 0.0095,
        "EUR", 0.011,
        "AED", 0.044,
        "SGD", 0.016
    );

    private final AccountRepository accountRepository;
    private final TransactionRepository transactionRepository;
    private final LedgerEntryRepository ledgerEntryRepository;
    private final TokenEventRepository tokenEventRepository;
    private final SettlementService settlementService;

    public BankingService(AccountRepository accountRepository, TransactionRepository transactionRepository,
                          LedgerEntryRepository ledgerEntryRepository, TokenEventRepository tokenEventRepository,
                          SettlementService settlementService) {
        this.accountRepository     = accountRepository;
        this.transactionRepository = transactionRepository;
        this.ledgerEntryRepository = ledgerEntryRepository;
        this.tokenEventRepository  = tokenEventRepository;
        this.settlementService     = settlementService;
    }

    public List<Account> getAllAccounts() { return accountRepository.findAll(); }

    public Account getAccountById(String accountId) {
        return accountRepository.findById(accountId).orElse(null);
    }

    public Map<String, Double> getExchangeRates() { return RATES_FROM_INR; }

    private double convert(double amount, String fromCurrency, String toCurrency) {
        if (fromCurrency.equals(toCurrency)) return amount;
        double inrAmount = amount / RATES_FROM_INR.get(fromCurrency);
        return inrAmount * RATES_FROM_INR.get(toCurrency);
    }

    public TransactionRecord getTransactionByUetr(String uetr) {
        return transactionRepository.findById(uetr).orElse(null);
    }

    public List<TransactionRecord> getTransactionsByAccountId(String accountId) {
        return transactionRepository.findByPayerAccountIdOrPayeeAccountIdOrderByCreatedAtDesc(accountId, accountId);
    }

    public List<TransactionRecord> getAllTransactions() {
        return transactionRepository.findAll();
    }

    public List<LedgerEntry> getLedgerEntries(String uetr) {
        return ledgerEntryRepository.findByUetrOrderByTimestampAsc(uetr);
    }

    public List<TokenEvent> getTokenEvents(String uetr) {
        return tokenEventRepository.findByUetrOrderByTimestampAsc(uetr);
    }

    private void saveLedger(String uetr, String bank, String accountType, String debitCredit, double amount, String currency, String description) {
        ledgerEntryRepository.save(new LedgerEntry(uetr, bank, accountType, debitCredit, amount, currency, description));
    }

    public Map<String, Object> transfer(String payerAccountId, String payeeAccountId, double amount) {
        Map<String, Object> response = new LinkedHashMap<>();
        Account payer = getAccountById(payerAccountId);
        Account payee = getAccountById(payeeAccountId);

        if (payer == null) { response.put("error", "Payer account not found: " + payerAccountId); return response; }
        if (payee == null) { response.put("error", "Payee account not found: " + payeeAccountId); return response; }
        if (amount <= 0)   { response.put("error", "Amount must be greater than zero"); return response; }
        if (payer.getBalance() < amount) { response.put("error", "Insufficient funds"); return response; }

        String uetr = UUID.randomUUID().toString();
        boolean isCrossBorder = !payer.getCountry().equals(payee.getCountry());
        double rate = RATES_FROM_INR.get(payee.getCurrency()) / RATES_FROM_INR.get(payer.getCurrency());
        double convertedAmount = convert(amount, payer.getCurrency(), payee.getCurrency());

        // INITIATED
        TransactionRecord tx = new TransactionRecord(
            uetr, payerAccountId, payeeAccountId,
            payer.getBankName(), payee.getBankName(),
            payer.getCountry(), payee.getCountry(),
            amount, payer.getCurrency(),
            convertedAmount, payee.getCurrency(),
            rate, "INITIATED"
        );
        transactionRepository.save(tx);

        // Debit payer client account
        saveLedger(uetr, payer.getBankName(), "CLIENT", "DEBIT", amount, payer.getCurrency(),
            "Transfer to " + payee.getHolder() + " (" + payeeAccountId + ")");
        // Move to payer reserve
        saveLedger(uetr, payer.getBankName(), "RESERVE", "CREDIT", amount, payer.getCurrency(),
            "Funds held in reserve for outgoing transfer");

        payer.setBalance(payer.getBalance() - amount);
        accountRepository.save(payer);

        if (isCrossBorder) {
            tx.setStatus("MONEY_MOVED_TO_RESERVE");
            transactionRepository.save(tx);

            boolean isTokenSettlement = isTokenCorridor(payer.getCountry(), payee.getCountry());
            settlementService.settle(tx, payer, payee, amount, convertedAmount, isTokenSettlement);
        } else {
            // Domestic: move from payer reserve directly to payee
            saveLedger(uetr, payer.getBankName(), "RESERVE", "DEBIT", amount, payer.getCurrency(),
                "Funds released from reserve");
            saveLedger(uetr, payee.getBankName(), "CLIENT", "CREDIT", amount, payee.getCurrency(),
                "Transfer received from " + payer.getHolder() + " (" + payerAccountId + ")");
            tx.setStatus("COMPLETED");
            transactionRepository.save(tx);
        }

        payee.setBalance(payee.getBalance() + convertedAmount);
        accountRepository.save(payee);

        response.put("uetr", uetr);
        response.put("message", isCrossBorder ? "International transfer initiated" : "Transfer successful");
        response.put("status", tx.getStatus());
        response.put("cross_border", isCrossBorder);
        response.put("payer", Map.of(
            "name", payer.getHolder(), "bank", payer.getBankName(),
            "account", payer.getAccountId(), "country", payer.getCountry(),
            "currency", payer.getCurrency(), "new_balance", payer.getBalance()
        ));
        response.put("payee", Map.of(
            "name", payee.getHolder(), "bank", payee.getBankName(),
            "account", payee.getAccountId(), "country", payee.getCountry(),
            "currency", payee.getCurrency(), "new_balance", payee.getBalance()
        ));
        response.put("amount_debited",  Map.of("value", amount,          "currency", payer.getCurrency()));
        response.put("amount_credited", Map.of("value", convertedAmount, "currency", payee.getCurrency()));
        if (isCrossBorder) {
            response.put("exchange_rate", Map.of(
                "from", payer.getCurrency(), "to", payee.getCurrency(), "rate", rate
            ));
        }
        return response;
    }

    private boolean isTokenCorridor(String fromCountry, String toCountry) {
        return (fromCountry.equals("UAE") && toCountry.equals("Singapore")) ||
               (fromCountry.equals("Singapore") && toCountry.equals("UAE"));
    }
}


 


