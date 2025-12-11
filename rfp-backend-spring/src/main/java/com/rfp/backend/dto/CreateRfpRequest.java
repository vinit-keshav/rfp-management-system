package com.rfp.backend.dto;

import jakarta.validation.constraints.NotBlank;

public class CreateRfpRequest {
  @NotBlank public String description;
}
