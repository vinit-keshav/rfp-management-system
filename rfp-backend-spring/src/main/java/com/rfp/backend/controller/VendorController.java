package com.rfp.backend.controller;

import com.rfp.backend.dto.CreateVendorRequest;
import com.rfp.backend.entity.Vendor;
import com.rfp.backend.repo.VendorRepository;
import jakarta.validation.Valid;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/vendors")
public class VendorController {

  private final VendorRepository vendorRepository;

  public VendorController(VendorRepository vendorRepository) {
    this.vendorRepository = vendorRepository;
  }

  @GetMapping
  public List<Vendor> list() {
    return vendorRepository.findAll()
        .stream()
        .sorted((a,b) -> a.getName().compareToIgnoreCase(b.getName()))
        .toList();
  }

  @PostMapping
  public Vendor create(@Valid @RequestBody CreateVendorRequest req) {
    try {
      Vendor v = new Vendor(req.name, req.email);
      return vendorRepository.save(v);
    } catch (DataIntegrityViolationException e) {
      throw new IllegalArgumentException("A vendor with that email already exists");
    }
  }
}
