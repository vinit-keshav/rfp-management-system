package com.rfp.backend.entity;

import jakarta.persistence.*;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Entity
@Table(name = "rfps", uniqueConstraints = {
    @UniqueConstraint(name = "uk_rfp_number", columnNames = {"number"})
})
public class Rfp {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @Column(nullable = false)
  private Integer number;

  private String title;

  @Column(columnDefinition = "TEXT")
  private String description;

  @OneToMany(mappedBy = "rfp", cascade = CascadeType.ALL, orphanRemoval = true)
  private List<RfpItem> items = new ArrayList<>();

  private BigDecimal budget;
  private String currency;
  private String deliveryTime;
  private String paymentTerms;
  private String warranty;

  @ManyToMany
  @JoinTable(
      name = "rfp_invited_vendors",
      joinColumns = @JoinColumn(name = "rfp_id"),
      inverseJoinColumns = @JoinColumn(name = "vendor_id")
  )
  private Set<Vendor> invitedVendors = new HashSet<>();

  public Rfp() {}

  public Long getId() { return id; }
  public Integer getNumber() { return number; }
  public String getTitle() { return title; }
  public String getDescription() { return description; }
  public List<RfpItem> getItems() { return items; }
  public BigDecimal getBudget() { return budget; }
  public String getCurrency() { return currency; }
  public String getDeliveryTime() { return deliveryTime; }
  public String getPaymentTerms() { return paymentTerms; }
  public String getWarranty() { return warranty; }
  public Set<Vendor> getInvitedVendors() { return invitedVendors; }

  public void setNumber(Integer number) { this.number = number; }
  public void setTitle(String title) { this.title = title; }
  public void setDescription(String description) { this.description = description; }
  public void setBudget(BigDecimal budget) { this.budget = budget; }
  public void setCurrency(String currency) { this.currency = currency; }
  public void setDeliveryTime(String deliveryTime) { this.deliveryTime = deliveryTime; }
  public void setPaymentTerms(String paymentTerms) { this.paymentTerms = paymentTerms; }
  public void setWarranty(String warranty) { this.warranty = warranty; }

  public void addItem(RfpItem item) {
    item.setRfp(this);
    items.add(item);
  }

  public void addInvitedVendor(Vendor vendor) {
    invitedVendors.add(vendor);
  }
}
