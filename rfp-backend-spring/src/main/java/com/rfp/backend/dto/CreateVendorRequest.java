package com.rfp.backend.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public class CreateVendorRequest {
  @NotBlank public String name;
  @NotBlank @Email public String email;
}
