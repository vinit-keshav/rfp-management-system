package com.rfp.backend.service;

import com.rfp.backend.entity.Rfp;
import com.rfp.backend.entity.RfpItem;
import com.rfp.backend.entity.Vendor;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.List;

@Service
public class EmailService {
  private final JavaMailSender mailSender;

  public EmailService(JavaMailSender mailSender) {
    this.mailSender = mailSender;
  }

  public void sendRfp(Rfp rfp, List<Vendor> vendors, String fromEmail) {
    for (Vendor v : vendors) {
      SimpleMailMessage msg = new SimpleMailMessage();
      msg.setFrom(fromEmail);
      msg.setTo(v.getEmail());
      msg.setSubject("RFP " + rfp.getNumber() + ": " + (rfp.getTitle() == null ? "New Request for Proposal" : rfp.getTitle()));
      msg.setText(buildBody(rfp, v.getName()));
      mailSender.send(msg);
    }
  }

  private String buildBody(Rfp rfp, String vendorName) {
    StringBuilder sb = new StringBuilder();
    sb.append("Hello ").append(vendorName).append(",\n\n");
    sb.append("We have a new procurement request (RFP #").append(rfp.getNumber()).append(") and invite you to submit a proposal.\n");
    sb.append("Details:\n");

    if (rfp.getItems() != null && !rfp.getItems().isEmpty()) {
      for (RfpItem item : rfp.getItems()) {
        sb.append("- ").append(item.getQuantity() == null ? 0 : item.getQuantity()).append(" x ").append(item.getName());
        if (item.getSpecs() != null && !item.getSpecs().isBlank()) sb.append(" (").append(item.getSpecs()).append(")");
        sb.append("\n");
      }
    }

    BigDecimal budget = rfp.getBudget();
    if (budget != null) {
      String cur = rfp.getCurrency() == null ? "USD" : rfp.getCurrency();
      sb.append("Budget: ").append(cur.equalsIgnoreCase("USD") ? "$" + budget : budget + " " + cur).append("\n");
    }

    if (rfp.getDeliveryTime() != null) sb.append("Required Delivery: ").append(rfp.getDeliveryTime()).append("\n");
    if (rfp.getPaymentTerms() != null) sb.append("Payment Terms: ").append(rfp.getPaymentTerms()).append("\n");
    if (rfp.getWarranty() != null) sb.append("Warranty requirement: ").append(rfp.getWarranty()).append("\n");

    sb.append("\nPlease reply to this email with your quote (pricing, delivery time, payment terms, warranty, etc.).\n");
    sb.append("Thank you.\n\nBest regards,\nProcurement Manager\n");
    return sb.toString();
  }
}
