package com.rfp.backend.repo;

import com.rfp.backend.entity.Rfp;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface RfpRepository extends JpaRepository<Rfp, Long> {
  @Query("select coalesce(max(r.number), 0) from Rfp r")
  Integer maxNumber();
}
