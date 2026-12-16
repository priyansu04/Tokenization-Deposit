package com.banking.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "settlement_steps")
public class SettlementStep {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String uetr;
    private String step;
    private String status;
    private double amount;
    private Instant timestamp;

    @PrePersist
    public void prePersist() { this.timestamp = Instant.now(); }

    public SettlementStep() {}

    public SettlementStep(String uetr, String step, String status, double amount) {
        this.uetr   = uetr;
        this.step   = step;
        this.status = status;
        this.amount = amount;
    }

    public Long getId()         { return id; }
    public String getUetr()     { return uetr; }
    public String getStep()     { return step; }
    public String getStatus()   { return status; }
    public double getAmount()   { return amount; }
    public Instant getTimestamp() { return timestamp; }
}
