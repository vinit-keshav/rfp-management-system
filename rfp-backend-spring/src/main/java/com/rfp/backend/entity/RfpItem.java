package com.rfp.backend.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "rfp_items")
public class RfpItem {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @ManyToOne(optional = false)
  @JoinColumn(name = "rfp_id")
  private Rfp rfp;

  private String name;
  private Integer quantity;
  private String specs;

  public RfpItem() {}

  public RfpItem(String name, Integer quantity, String specs) {
    this.name = name;
    this.quantity = quantity;
    this.specs = specs;
  }

  public Long getId() { return id; }
  public Rfp getRfp() { return rfp; }
  public String getName() { return name; }
  public Integer getQuantity() { return quantity; }
  public String getSpecs() { return specs; }

  public void setRfp(Rfp rfp) { this.rfp = rfp; }
  public void setName(String name) { this.name = name; }
  public void setQuantity(Integer quantity) { this.quantity = quantity; }
  public void setSpecs(String specs) { this.specs = specs; }
}
