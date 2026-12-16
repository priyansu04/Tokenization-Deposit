package com.banking.repository;

import com.banking.model.TransactionRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface TransactionRepository extends JpaRepository<TransactionRecord, String> {
    List<TransactionRecord> findByPayerAccountIdOrPayeeAccountIdOrderByCreatedAtDesc(String payerId, String payeeId);
}
