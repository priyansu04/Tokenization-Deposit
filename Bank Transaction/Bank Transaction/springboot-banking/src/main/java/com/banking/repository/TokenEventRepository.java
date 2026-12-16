package com.banking.repository;

import com.banking.model.TokenEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface TokenEventRepository extends JpaRepository<TokenEvent, Long> {
    List<TokenEvent> findByUetrOrderByTimestampAsc(String uetr);
}
