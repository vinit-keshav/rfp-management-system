package com.rfp.backend.service.impl;

import com.rfp.backend.entity.Proposal;
import com.rfp.backend.entity.Rfp;
import com.rfp.backend.service.AiService;
import com.rfp.backend.util.TextUtil;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;

@Service
@ConditionalOnProperty(name="app.ai.provider", havingValue="heuristic", matchIfMissing=true)

public class HeuristicAiService implements AiService {

  @Override
  public ParsedRfp parseRfp(String description) {
    ParsedRfp r = new ParsedRfp();
    r.items = new ArrayList<>();

    String d = description == null ? "" : description;

    // budget like $50,000 or 50000
    Matcher bm = Pattern.compile("(\\$\\s?[0-9][0-9,]*(?:\\.[0-9]+)?)").matcher(d);
    if (bm.find()) {
      r.budget = bm.group(1);
      r.currency = "USD";
    }

    // simple item pattern: "20 laptops", "15 monitors"
    Matcher im = Pattern.compile("(\\d+)\\s+([a-zA-Z][a-zA-Z0-9\\- ]{1,30})", Pattern.CASE_INSENSITIVE).matcher(d);
    int added = 0;
    while (im.find() && added < 10) {
      int qty = Integer.parseInt(im.group(1));
      String name = im.group(2).trim();

      // avoid capturing nonsense words
      if (name.length() < 3) continue;
      if (name.toLowerCase().contains("days")) continue;
      if (name.toLowerCase().contains("year")) continue;

      ParsedRfp.Item item = new ParsedRfp.Item();
      item.quantity = qty;
      item.name = name;
      item.specs = ""; // could be improved
      r.items.add(item);
      added++;
    }

    // delivery
    Matcher dm = Pattern.compile("(within\\s+\\d+\\s+days)|(\\d+\\s+days)", Pattern.CASE_INSENSITIVE).matcher(d);
    if (dm.find()) r.deliveryTime = dm.group(0);

    // payment terms
    Matcher pm = Pattern.compile("(net\\s*\\d+)", Pattern.CASE_INSENSITIVE).matcher(d);
    if (pm.find()) r.paymentTerms = pm.group(1);

    // warranty
    Matcher wm = Pattern.compile("(\\d+\\s*(year|years|month|months)\\s+warranty)", Pattern.CASE_INSENSITIVE).matcher(d);
    if (wm.find()) r.warranty = wm.group(1);

    // title
    if (!r.items.isEmpty()) {
      r.title = r.items.get(0).name;
    } else {
      r.title = d.length() > 50 ? d.substring(0, 50) + "..." : d;
    }

    return r;
  }

  @Override
  public ParsedProposal parseProposal(String emailText) {
    ParsedProposal p = new ParsedProposal();
    String t = emailText == null ? "" : emailText;

    // price: $45000
    Matcher m = Pattern.compile("\\$\\s*([0-9][0-9,]*(?:\\.[0-9]+)?)").matcher(t);
    if (m.find()) {
      p.price = m.group(1);
      p.currency = "USD";
    }

    Matcher dm = Pattern.compile("(\\d+\\s+days)|(within\\s+\\d+\\s+days)", Pattern.CASE_INSENSITIVE).matcher(t);
    if (dm.find()) p.deliveryTime = dm.group(0);

    Matcher pm = Pattern.compile("(net\\s*\\d+)", Pattern.CASE_INSENSITIVE).matcher(t);
    if (pm.find()) p.paymentTerms = pm.group(1);

    Matcher wm = Pattern.compile("(\\d+\\s*(year|years|month|months)\\s+warranty)", Pattern.CASE_INSENSITIVE).matcher(t);
    if (wm.find()) p.warranty = wm.group(1);

    return p;
  }

  @Override
  public String recommend(Rfp rfp, List<Proposal> proposals) {
    // Simple logic: prefer proposals with a price; choose lowest.
    // If no price, choose first and explain.
    Proposal best = null;
    for (Proposal p : proposals) {
      if (p.getPrice() == null) continue;
      if (best == null) best = p;
      else if (p.getPrice().compareTo(best.getPrice()) < 0) best = p;
    }
    if (best == null) best = proposals.get(0);

    String vendor = best.getVendor().getName();
    String price = best.getPrice() == null ? "not specified" : "$" + best.getPrice();
    return "Recommended vendor: " + vendor + ". Reason: best (lowest) quoted price among proposals that provided pricing. Selected quote: " + price +
        ". Delivery: " + (best.getDeliveryTime() == null ? "N/A" : best.getDeliveryTime()) +
        ", Payment: " + (best.getPaymentTerms() == null ? "N/A" : best.getPaymentTerms()) +
        ", Warranty: " + (best.getWarranty() == null ? "N/A" : best.getWarranty()) + ".";
  }

  private BigDecimal toMoney(String s) {
    String n = TextUtil.onlyDigitsDot(s);
    if (n.isBlank()) return null;
    return new BigDecimal(n);
  }
}
