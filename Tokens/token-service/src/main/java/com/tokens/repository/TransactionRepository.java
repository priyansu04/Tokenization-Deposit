package com.tokens.repository;

import com.tokens.model.TransactionRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface TransactionRepository extends JpaRepository<TransactionRecord, Long> {

    Optional<TransactionRecord> findTopByOrderByCreatedAtAsc();

    List<TransactionRecord> findByOwnerOrNewOwnerOrderByCreatedAtDesc(String owner, String newOwner);

    @Query("SELECT t FROM TransactionRecord t WHERE t.owner LIKE %:party% OR t.newOwner LIKE %:party% OR t.issuer LIKE %:party% ORDER BY t.createdAt DESC")
    List<TransactionRecord> findByPartyContaining(@Param("party") String party);
}
