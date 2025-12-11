package com.rfp.backend.dto;

import java.math.BigDecimal;
import java.util.List;

public class RfpDetailDto {
  public Long id;
  public Integer number;
  public String title;
  public String description;
  public BigDecimal budget;
  public String currency;
  public String deliveryTime;
  public String paymentTerms;
  public String warranty;
  public List<Item> items;
  public List<VendorDto> invitedVendors;

  public static class Item {
    public String name;
    public Integer quantity;
    public String specs;
    public Item(String name, Integer quantity, String specs) {
      this.name = name; this.quantity = quantity; this.specs = specs;
    }
  }
}
