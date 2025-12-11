package com.rfp.backend.dto;

import jakarta.validation.constraints.NotEmpty;
import java.util.List;

public class SendRfpRequest {
  @NotEmpty public List<Long> vendorIds;
}
