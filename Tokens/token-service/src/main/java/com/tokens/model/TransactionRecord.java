package com.tokens.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "transactions")
public class TransactionRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String type;
    private String contractId;
    private String issuer;
    private String owner;
    private String newOwner;
    private String amount;
    private String status;
    private String uetr;
    private String payerAccountId;
    private String payeeAccountId;
    private String bankTxId;
    private String senderBank;
    private String receiverBank;
    private Instant createdAt;

    @PrePersist
    public void prePersist() { this.createdAt = Instant.now(); }

    public TransactionRecord() {}

    public TransactionRecord(String type, String contractId, String issuer, String owner, String newOwner,
                              String amount, String status, String uetr, String payerAccountId, String payeeAccountId,
                              String bankTxId, String senderBank, String receiverBank) {
        this.type           = type;
        this.contractId     = contractId;
        this.issuer         = issuer;
        this.owner          = owner;
        this.newOwner       = newOwner;
        this.amount         = amount;
        this.status         = status;
        this.uetr           = uetr;
        this.payerAccountId = payerAccountId;
        this.payeeAccountId = payeeAccountId;
        this.bankTxId       = bankTxId;
        this.senderBank     = senderBank;
        this.receiverBank   = receiverBank;
    }

    public Long getId()             { return id; }
    public String getType()         { return type; }
    public String getContractId()   { return contractId; }
    public String getIssuer()       { return issuer; }
    public String getOwner()        { return owner; }
    public String getNewOwner()     { return newOwner; }
    public String getAmount()       { return amount; }
    public String getStatus()       { return status; }
    public String getUetr()         { return uetr; }
    public String getPayerAccountId() { return payerAccountId; }
    public String getPayeeAccountId() { return payeeAccountId; }
    public String getBankTxId()     { return bankTxId; }
    public String getSenderBank()   { return senderBank; }
    public String getReceiverBank() { return receiverBank; }
    public Instant getCreatedAt()   { return createdAt; }
}
