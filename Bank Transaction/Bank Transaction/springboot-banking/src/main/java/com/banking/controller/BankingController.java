package com.banking.controller;

import com.banking.model.Account;
import com.banking.model.LedgerEntry;
import com.banking.model.TokenEvent;
import com.banking.model.TransactionRecord;
import com.banking.service.BankingService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class BankingController {

    private final BankingService bankingService;

    public BankingController(BankingService bankingService) {
        this.bankingService = bankingService;
    }

    @GetMapping("/accounts")
    public List<Account> listAccounts() {
        return bankingService.getAllAccounts();
    }

    @GetMapping("/account/{accountId}")
    public ResponseEntity<?> getAccount(@PathVariable String accountId) {
        Account account = bankingService.getAccountById(accountId);
        if (account == null) {
            return ResponseEntity.status(404).body(Map.of("error", "Account not found: " + accountId));
        }
        return ResponseEntity.ok(account);
    }

    @GetMapping("/transaction/{uetr}")
    public ResponseEntity<?> getTransaction(@PathVariable String uetr) {
        TransactionRecord tx = bankingService.getTransactionByUetr(uetr);
        if (tx == null) {
            return ResponseEntity.status(404).body(Map.of("error", "Transaction not found: " + uetr));
        }
        return ResponseEntity.ok(tx);
    }
    
    @GetMapping("/account/{accountId}/transactions")
    public List<TransactionRecord> getAccountTransactions(@PathVariable String accountId) {
        return bankingService.getTransactionsByAccountId(accountId);
    }

    @GetMapping("/transactions")
    public List<TransactionRecord> getAllTransactions() {
        return bankingService.getAllTransactions();
    }

    @GetMapping("/transaction/{uetr}/ledger")
    public List<LedgerEntry> getLedger(@PathVariable String uetr) {
        return bankingService.getLedgerEntries(uetr);
    }

    @GetMapping("/transaction/{uetr}/token-events")
    public List<TokenEvent> getTokenEvents(@PathVariable String uetr) {
        return bankingService.getTokenEvents(uetr);
    }

    @PostMapping("/transfer")
    public ResponseEntity<Map<String, Object>> transfer(@RequestBody Map<String, Object> body) {
        String payerAccount = (String) body.get("payer_account");
        String payeeAccount = (String) body.get("payee_account");
        double amount = ((Number) body.get("amount")).doubleValue();

        Map<String, Object> result = bankingService.transfer(payerAccount, payeeAccount, amount);

        if (result.containsKey("error")) {
            return ResponseEntity.badRequest().body(result);
        }
        return ResponseEntity.ok(result);
    }
}











