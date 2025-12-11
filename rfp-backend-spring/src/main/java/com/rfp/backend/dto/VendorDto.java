package com.rfp.backend.dto;

public class VendorDto {
  public Long id;
  public String name;
  public String email;

  public VendorDto(Long id, String name, String email) {
    this.id = id; this.name = name; this.email = email;
  }
}
