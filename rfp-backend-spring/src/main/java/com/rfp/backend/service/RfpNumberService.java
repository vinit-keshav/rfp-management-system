package com.rfp.backend.service;

import com.rfp.backend.repo.RfpRepository;
import org.springframework.stereotype.Service;

@Service
public class RfpNumberService {
  private final RfpRepository rfpRepository;

  public RfpNumberService(RfpRepository rfpRepository) {
    this.rfpRepository = rfpRepository;
  }

  public synchronized int nextNumber() {
    Integer max = rfpRepository.maxNumber();
    return (max == null ? 0 : max) + 1;
  }
}
