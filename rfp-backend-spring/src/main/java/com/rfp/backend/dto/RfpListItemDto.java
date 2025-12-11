package com.rfp.backend.dto;

public class RfpListItemDto {
  public Long id;
  public Integer number;
  public String title;

  public RfpListItemDto(Long id, Integer number, String title) {
    this.id = id; this.number = number; this.title = title;
  }
}
