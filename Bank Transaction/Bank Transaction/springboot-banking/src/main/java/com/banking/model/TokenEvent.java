package com.banking.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "token_events")
public class TokenEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String uetr;
    private String eventType;    // MINT / TRANSFER / BURN
    private String contractId;
    private String owner;
    private String counterparty;
    private double amount;
    private Instant timestamp;

    @PrePersist
    public void prePersist() { this.timestamp = Instant.now(); }

    public TokenEvent() {}

    public TokenEvent(String uetr, String eventType, String contractId,
                      String owner, String counterparty, double amount) {
        this.uetr        = uetr;
        this.eventType   = eventType;
        this.contractId  = contractId;
        this.owner       = owner;
        this.counterparty = counterparty;
        this.amount      = amount;
    }

    public Long getId()             { return id; }
    public String getUetr()         { return uetr; }
    public String getEventType()    { return eventType; }
    public String getContractId()   { return contractId; }
    public String getOwner()        { return owner; }
    public String getCounterparty() { return counterparty; }
    public double getAmount()       { return amount; }
    public Instant getTimestamp()   { return timestamp; }
}
