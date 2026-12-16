package com.banking.model;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "accounts")
public class Account {

    @Id
    private String accountId;
    private String holder;
    private double balance;
    private String bankId;
    private String bankName;
    private String country;
    private String currency;

    public Account() {}

    public Account(String accountId, String holder, double balance, String bankId, String bankName, String country, String currency) {
        this.accountId = accountId;
        this.holder = holder;
        this.balance = balance;
        this.bankId = bankId;
        this.bankName = bankName;
        this.country = country;
        this.currency = currency;
    }

    public String getAccountId() { return accountId; }
    public String getHolder() { return holder; }
    public double getBalance() { return balance; }
    public void setBalance(double balance) { this.balance = balance; }
    public String getBankId() { return bankId; }
    public String getBankName() { return bankName; }
    public String getCountry() { return country; }
    public String getCurrency() { return currency; }
}
