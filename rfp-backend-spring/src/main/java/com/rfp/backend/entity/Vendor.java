package com.rfp.backend.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "vendors", uniqueConstraints = {
    @UniqueConstraint(name = "uk_vendor_email", columnNames = {"email"})
})
public class Vendor {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @Column(nullable = false)
  private String name;

  @Column(nullable = false, length = 320)
  private String email;

  public Vendor() {}

  public Vendor(String name, String email) {
    this.name = name;
    this.email = email == null ? null : email.toLowerCase();
  }

  public Long getId() { return id; }
  public String getName() { return name; }
  public String getEmail() { return email; }

  public void setName(String name) { this.name = name; }
  public void setEmail(String email) { this.email = email == null ? null : email.toLowerCase(); }
}
