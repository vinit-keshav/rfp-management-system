package com.rfp.backend.dto;

import java.math.BigDecimal;

public class ProposalListItemDto {
  public Long id;
  public VendorDto vendor;
  public BigDecimal price;
  public String currency;
  public String deliveryTime;
  public String paymentTerms;
  public String warranty;

  public ProposalListItemDto(Long id, VendorDto vendor, BigDecimal price, String currency, String deliveryTime, String paymentTerms, String warranty) {
    this.id = id;
    this.vendor = vendor;
    this.price = price;
    this.currency = currency;
    this.deliveryTime = deliveryTime;
    this.paymentTerms = paymentTerms;
    this.warranty = warranty;
  }
}
