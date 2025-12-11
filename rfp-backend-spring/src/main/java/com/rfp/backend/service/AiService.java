package com.rfp.backend.service;

import com.rfp.backend.entity.Proposal;
import com.rfp.backend.entity.Rfp;

import java.util.List;

public interface AiService {
  ParsedRfp parseRfp(String description);
  ParsedProposal parseProposal(String emailText);
  String recommend(Rfp rfp, List<Proposal> proposals);

  class ParsedRfp {
    public List<Item> items;
    public String currency;
    public String deliveryTime;
    public String paymentTerms;
    public String warranty;
    public String title;
    public String budget;

    public static class Item {
      public String name;
      public Integer quantity;
      public String specs;
    }
  }

  class ParsedProposal {
    public String price;
    public String currency;
    public String deliveryTime;
    public String paymentTerms;
    public String warranty;
  }
}
