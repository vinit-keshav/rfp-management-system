package com.rfp.backend.repo;

import com.rfp.backend.entity.Proposal;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ProposalRepository extends JpaRepository<Proposal, Long> {
  List<Proposal> findByRfpId(Long rfpId);
  Optional<Proposal> findByRfpIdAndVendorId(Long rfpId, Long vendorId);
}
