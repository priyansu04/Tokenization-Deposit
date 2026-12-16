package com.banking.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "transactions")
public class TransactionRecord {

    @Id
    private String uetr;

    private String payerAccountId;
    private String payeeAccountId;
    private String payerBank;
    private String payeeBank;
    private String payerCountry;
    private String payeeCountry;

    private double debitedAmount;
    private String debitedCurrency;
    private double creditedAmount;
    private String creditedCurrency;
    private double exchangeRate;

    private String status;
    private Instant createdAt;
    private Instant updatedAt;

    @PrePersist
    public void prePersist() { this.createdAt = this.updatedAt = Instant.now(); }

    @PreUpdate
    public void preUpdate() { this.updatedAt = Instant.now(); }

    public TransactionRecord() {}

    public TransactionRecord(String uetr, String payerAccountId, String payeeAccountId,
                              String payerBank, String payeeBank,
                              String payerCountry, String payeeCountry,
                              double debitedAmount, String debitedCurrency,
                              double creditedAmount, String creditedCurrency,
                              double exchangeRate, String status) {
        this.uetr            = uetr;
        this.payerAccountId  = payerAccountId;
        this.payeeAccountId  = payeeAccountId;
        this.payerBank       = payerBank;
        this.payeeBank       = payeeBank;
        this.payerCountry    = payerCountry;
        this.payeeCountry    = payeeCountry;
        this.debitedAmount   = debitedAmount;
        this.debitedCurrency = debitedCurrency;
        this.creditedAmount  = creditedAmount;
        this.creditedCurrency = creditedCurrency;
        this.exchangeRate    = exchangeRate;
        this.status          = status;
    }

    public String getUetr()             { return uetr; }
    public String getPayerAccountId()   { return payerAccountId; }
    public String getPayeeAccountId()   { return payeeAccountId; }
    public String getPayerBank()        { return payerBank; }
    public String getPayeeBank()        { return payeeBank; }
    public String getPayerCountry()     { return payerCountry; }
    public String getPayeeCountry()     { return payeeCountry; }
    public double getDebitedAmount()    { return debitedAmount; }
    public String getDebitedCurrency()  { return debitedCurrency; }
    public double getCreditedAmount()   { return creditedAmount; }
    public String getCreditedCurrency() { return creditedCurrency; }
    public double getExchangeRate()     { return exchangeRate; }
    public String getStatus()           { return status; }
    public Instant getCreatedAt()       { return createdAt; }
    public Instant getUpdatedAt()       { return updatedAt; }

    public void setStatus(String status) { this.status = status; }
}
