package com.banking.repository;

import com.banking.model.SettlementStep;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface SettlementStepRepository extends JpaRepository<SettlementStep, Long> {
    List<SettlementStep> findByUetrOrderByTimestampAsc(String uetr);
}
