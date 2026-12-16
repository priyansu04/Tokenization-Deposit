package com.banking.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "ledger_entries")
public class LedgerEntry {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String uetr;
    private String bank;
    private String accountType;   // CLIENT / RESERVE / SETTLEMENT
    private String debitCredit;   // DEBIT / CREDIT
    private double amount;
    private String currency;
    private String description;
    private Instant timestamp;

    @PrePersist
    public void prePersist() { this.timestamp = Instant.now(); }

    public LedgerEntry() {}

    public LedgerEntry(String uetr, String bank, String accountType,
                       String debitCredit, double amount, String currency, String description) {
        this.uetr        = uetr;
        this.bank        = bank;
        this.accountType = accountType;
        this.debitCredit = debitCredit;
        this.amount      = amount;
        this.currency    = currency;
        this.description = description;
    }

    public Long getId()            { return id; }
    public String getUetr()        { return uetr; }
    public String getBank()        { return bank; }
    public String getAccountType() { return accountType; }
    public String getDebitCredit() { return debitCredit; }
    public double getAmount()      { return amount; }
    public String getCurrency()    { return currency; }
    public String getDescription() { return description; }
    public Instant getTimestamp()  { return timestamp; }
}
