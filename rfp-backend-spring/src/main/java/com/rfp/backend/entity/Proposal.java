package com.rfp.backend.entity;

import jakarta.persistence.*;

import java.math.BigDecimal;

@Entity
@Table(name = "proposals", uniqueConstraints = {
    @UniqueConstraint(name = "uk_proposal_rfp_vendor", columnNames = {"rfp_id", "vendor_id"})
})
public class Proposal {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @ManyToOne(optional = false)
  @JoinColumn(name = "rfp_id")
  private Rfp rfp;

  @ManyToOne(optional = false)
  @JoinColumn(name = "vendor_id")
  private Vendor vendor;

  private BigDecimal price;
  private String currency;
  private String deliveryTime;
  private String paymentTerms;
  private String warranty;

  @Column(columnDefinition = "TEXT")
  private String rawText;

  public Proposal() {}

  public Long getId() { return id; }
  public Rfp getRfp() { return rfp; }
  public Vendor getVendor() { return vendor; }
  public BigDecimal getPrice() { return price; }
  public String getCurrency() { return currency; }
  public String getDeliveryTime() { return deliveryTime; }
  public String getPaymentTerms() { return paymentTerms; }
  public String getWarranty() { return warranty; }
  public String getRawText() { return rawText; }

  public void setRfp(Rfp rfp) { this.rfp = rfp; }
  public void setVendor(Vendor vendor) { this.vendor = vendor; }
  public void setPrice(BigDecimal price) { this.price = price; }
  public void setCurrency(String currency) { this.currency = currency; }
  public void setDeliveryTime(String deliveryTime) { this.deliveryTime = deliveryTime; }
  public void setPaymentTerms(String paymentTerms) { this.paymentTerms = paymentTerms; }
  public void setWarranty(String warranty) { this.warranty = warranty; }
  public void setRawText(String rawText) { this.rawText = rawText; }
}
