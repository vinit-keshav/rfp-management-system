package com.rfp.backend.controller;

import com.rfp.backend.dto.*;
import com.rfp.backend.dto.RfpDetailDto;
import com.rfp.backend.dto.CreateRfpRequest;
import com.rfp.backend.entity.Proposal;
import com.rfp.backend.entity.Rfp;
import com.rfp.backend.entity.RfpItem;
import com.rfp.backend.entity.Vendor;
import com.rfp.backend.repo.ProposalRepository;
import com.rfp.backend.repo.RfpRepository;
import com.rfp.backend.repo.VendorRepository;
import com.rfp.backend.service.AiService;
import com.rfp.backend.service.EmailService;
import com.rfp.backend.service.ImapService;
import com.rfp.backend.service.RfpNumberService;
import com.rfp.backend.util.TextUtil;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.*;

@RestController
@RequestMapping("/api/rfps")
public class RfpController {

  private final RfpRepository rfpRepository;
  private final VendorRepository vendorRepository;
  private final ProposalRepository proposalRepository;
  private final AiService aiService;
  private final RfpNumberService rfpNumberService;
  private final EmailService emailService;
  private final ImapService imapService;

  @Value("${spring.mail.username:}")
  private String fromEmail;

  public RfpController(
      RfpRepository rfpRepository,
      VendorRepository vendorRepository,
      ProposalRepository proposalRepository,
      AiService aiService,
      RfpNumberService rfpNumberService,
      EmailService emailService,
      ImapService imapService
  ) {
    this.rfpRepository = rfpRepository;
    this.vendorRepository = vendorRepository;
    this.proposalRepository = proposalRepository;
    this.aiService = aiService;
    this.rfpNumberService = rfpNumberService;
    this.emailService = emailService;
    this.imapService = imapService;
  }

  @GetMapping
  public List<RfpListItemDto> list() {
    return rfpRepository.findAll().stream()
        .sorted((a,b) -> Long.compare(b.getId(), a.getId()))
        .map(r -> new RfpListItemDto(r.getId(), r.getNumber(), r.getTitle()))
        .toList();
  }

  @GetMapping("/{id}")
  public RfpDetailDto get(@PathVariable Long id) {
    Rfp rfp = rfpRepository.findById(id).orElseThrow(() -> new NoSuchElementException("RFP not found"));

    RfpDetailDto dto = new RfpDetailDto();
    dto.id = rfp.getId();
    dto.number = rfp.getNumber();
    dto.title = rfp.getTitle();
    dto.description = rfp.getDescription();
    dto.budget = rfp.getBudget();
    dto.currency = rfp.getCurrency();
    dto.deliveryTime = rfp.getDeliveryTime();
    dto.paymentTerms = rfp.getPaymentTerms();
    dto.warranty = rfp.getWarranty();

    dto.items = rfp.getItems().stream()
        .map(i -> new RfpDetailDto.Item(i.getName(), i.getQuantity(), i.getSpecs()))
        .toList();

    dto.invitedVendors = rfp.getInvitedVendors().stream()
        .map(v -> new VendorDto(v.getId(), v.getName(), v.getEmail()))
        .toList();

    return dto;
  }

  // @PostMapping
  // public Rfp create(@Valid @RequestBody CreateRfpRequest req) {
  //   AiService.ParsedRfp parsed = aiService.parseRfp(req.description);

  //   Rfp rfp = new Rfp();
  //   rfp.setNumber(rfpNumberService.nextNumber());
  //   rfp.setDescription(req.description);
  //   rfp.setTitle(parsed.title);

  //   if (parsed.items != null) {
  //     for (AiService.ParsedRfp.Item it : parsed.items) {
  //       RfpItem item = new RfpItem(it.name, it.quantity == null ? 0 : it.quantity, it.specs == null ? "" : it.specs);
  //       rfp.addItem(item);
  //     }
  //   }

  //   if (parsed.budget != null && !parsed.budget.isBlank()) {
  //     String n = TextUtil.onlyDigitsDot(parsed.budget);
  //     if (!n.isBlank()) rfp.setBudget(new BigDecimal(n));
  //   }
  //   if (parsed.currency != null) rfp.setCurrency(parsed.currency);
  //   if (rfp.getCurrency() == null && req.description.contains("$")) rfp.setCurrency("USD");

  //   rfp.setDeliveryTime(parsed.deliveryTime);
  //   rfp.setPaymentTerms(parsed.paymentTerms);
  //   rfp.setWarranty(parsed.warranty);

  //   return rfpRepository.save(rfp);
  // }


@PostMapping
public RfpDetailDto create(@Valid @RequestBody CreateRfpRequest req) {
  AiService.ParsedRfp parsed = aiService.parseRfp(req.description);

  Rfp rfp = new Rfp();
  rfp.setNumber(rfpNumberService.nextNumber());
  rfp.setDescription(req.description);
  rfp.setTitle(parsed.title);

  // Items from AI
  if (parsed.items != null) {
    for (AiService.ParsedRfp.Item it : parsed.items) {
      RfpItem item = new RfpItem(
          it.name,
          it.quantity == null ? 0 : it.quantity,
          it.specs == null ? "" : it.specs
      );
      rfp.addItem(item);
    }
  }

  // Budget & currency
  if (parsed.budget != null && !parsed.budget.isBlank()) {
    String n = TextUtil.onlyDigitsDot(parsed.budget);
    if (!n.isBlank()) {
      rfp.setBudget(new BigDecimal(n));
    }
  }
  if (parsed.currency != null) {
    rfp.setCurrency(parsed.currency);
  }
  // fallback: if description has $, assume USD
  if (rfp.getCurrency() == null && req.description.contains("$")) {
    rfp.setCurrency("USD");
  }

  // Other fields
  rfp.setDeliveryTime(parsed.deliveryTime);
  rfp.setPaymentTerms(parsed.paymentTerms);
  rfp.setWarranty(parsed.warranty);

  // Save and return DTO using existing get(id) method
  Rfp saved = rfpRepository.save(rfp);
  return get(saved.getId());
}


  @PostMapping("/{id}/send")
  public RfpDetailDto send(@PathVariable Long id, @Valid @RequestBody SendRfpRequest req) {
    Rfp rfp = rfpRepository.findById(id).orElseThrow(() -> new NoSuchElementException("RFP not found"));

    List<Vendor> vendors = vendorRepository.findAllById(req.vendorIds);
    if (vendors.isEmpty()) throw new IllegalArgumentException("No valid vendors found");

    // filter already invited
    Set<Long> invitedIds = new HashSet<>();
    for (Vendor v : rfp.getInvitedVendors()) invitedIds.add(v.getId());

    List<Vendor> toSend = vendors.stream().filter(v -> !invitedIds.contains(v.getId())).toList();
    if (toSend.isEmpty()) throw new IllegalArgumentException("Selected vendors have already been invited");

    emailService.sendRfp(rfp, toSend, fromEmail);

    for (Vendor v : toSend) rfp.addInvitedVendor(v);
    rfpRepository.save(rfp);

    return get(id);
  }

  @GetMapping("/{id}/proposals")
  public List<ProposalListItemDto> proposals(@PathVariable Long id) {
    List<Proposal> proposals = proposalRepository.findByRfpId(id);
    return proposals.stream().map(p -> new ProposalListItemDto(
        p.getId(),
        new VendorDto(p.getVendor().getId(), p.getVendor().getName(), p.getVendor().getEmail()),
        p.getPrice(),
        p.getCurrency(),
        p.getDeliveryTime(),
        p.getPaymentTerms(),
        p.getWarranty()
    )).toList();
  }

  @GetMapping("/{id}/check")
  public List<ProposalListItemDto> check(@PathVariable Long id) throws Exception {
    Rfp rfp = rfpRepository.findById(id).orElseThrow(() -> new NoSuchElementException("RFP not found"));

    List<ImapService.ParsedEmail> emails = imapService.fetchUnreadRepliesForRfp(rfp.getNumber());

    for (ImapService.ParsedEmail e : emails) {
      if (e.text() == null || e.text().isBlank()) continue;

      Vendor vendor = vendorRepository.findByEmail(e.from()).orElse(null);
      if (vendor == null) continue;

      if (proposalRepository.findByRfpIdAndVendorId(id, vendor.getId()).isPresent()) {
        continue;
      }

      AiService.ParsedProposal parsed = aiService.parseProposal(e.text());

      Proposal proposal = new Proposal();
      proposal.setRfp(rfp);
      proposal.setVendor(vendor);

      if (parsed.price != null) {
        String n = TextUtil.onlyDigitsDot(parsed.price);
        if (!n.isBlank()) proposal.setPrice(new BigDecimal(n));
      }
      proposal.setCurrency(parsed.currency != null ? parsed.currency : (rfp.getCurrency() == null ? "USD" : rfp.getCurrency()));
      proposal.setDeliveryTime(parsed.deliveryTime);
      proposal.setPaymentTerms(parsed.paymentTerms);
      proposal.setWarranty(parsed.warranty);
      proposal.setRawText(e.text());

      proposalRepository.save(proposal);
    }

    return proposals(id);
  }

  @GetMapping("/{id}/recommendation")
  public RecommendationResponse recommendation(@PathVariable Long id) {
    Rfp rfp = rfpRepository.findById(id).orElseThrow(() -> new NoSuchElementException("RFP not found"));
    List<Proposal> proposals = proposalRepository.findByRfpId(id);
    if (proposals.isEmpty()) throw new IllegalArgumentException("No proposals to compare");

    String rec = aiService.recommend(rfp, proposals);
    return new RecommendationResponse(rec);
  }
}
