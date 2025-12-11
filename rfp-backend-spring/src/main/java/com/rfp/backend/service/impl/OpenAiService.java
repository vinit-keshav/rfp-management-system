package com.rfp.backend.service.impl;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.rfp.backend.entity.Proposal;
import com.rfp.backend.entity.Rfp;
import com.rfp.backend.entity.RfpItem;
import com.rfp.backend.service.AiService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.*;

@Service
@ConditionalOnProperty(name = "app.ai.provider", havingValue = "openai")
public class OpenAiService implements AiService {

  private final ObjectMapper mapper = new ObjectMapper();
  private final HttpClient http = HttpClient.newBuilder()
      .connectTimeout(Duration.ofSeconds(20))
      .build();

  @Value("${app.ai.openai.apiKey:}")
  private String apiKey;

  @Value("${app.ai.openai.model:gpt-3.5-turbo}")
  private String model;

  private static final String CHAT_COMPLETIONS_URL = "https://api.openai.com/v1/chat/completions";

  @Override
  public ParsedRfp parseRfp(String description) {
    requireKey();

    String prompt =
        "Extract structured data from the following procurement request.\n" +
        "Respond ONLY in valid JSON with keys:\n" +
        "items, budget, currency, delivery_time, payment_terms, warranty.\n\n" +
        "Request:\n" +
        "\"\"\"" + (description == null ? "" : description) + "\"\"\"";

    List<Map<String, Object>> messages = List.of(
        Map.of("role", "system", "content", "You extract structured information. Output ONLY JSON — no extra text."),
        Map.of("role", "user", "content", prompt)
    );

    String content = chat(messages, 500);
    String json = stripCodeFences(content);

    try {
      JsonNode node = mapper.readTree(json);

      ParsedRfp out = new ParsedRfp();
      out.items = new ArrayList<>();

      JsonNode items = node.path("items");
      if (items.isArray()) {
        for (JsonNode it : items) {
          ParsedRfp.Item item = new ParsedRfp.Item();
          item.name = textOrNull(it.get("name"));
          item.quantity = it.hasNonNull("quantity") ? it.get("quantity").asInt() : null;
          item.specs = textOrNull(it.get("specs"));
          out.items.add(item);
        }
      }

      out.budget = textOrNull(node.get("budget"));
      out.currency = textOrNull(node.get("currency"));
      out.deliveryTime = textOrNull(node.get("delivery_time"));
      out.paymentTerms = textOrNull(node.get("payment_terms"));
      out.warranty = textOrNull(node.get("warranty"));
      return out;

    } catch (Exception e) {
      throw new RuntimeException("Failed to parse JSON from OpenAI (parseRfp). Raw content: " + content, e);
    }
  }

  @Override
  public ParsedProposal parseProposal(String emailText) {
    requireKey();

    String prompt =
        "Extract proposal details from the following vendor email. Ignore any quoted original RFP text.\n" +
        "Email: \"\"\"" + (emailText == null ? "" : emailText) + "\"\"\"\n\n" +
        "Output ONLY JSON with keys:\n" +
        "price, currency, delivery_time, payment_terms, warranty.\n" +
        "Use null for missing fields. No extra text or formatting.";

    List<Map<String, Object>> messages = List.of(
        Map.of("role", "system", "content", "Extract proposal details. Output ONLY JSON with the specified keys."),
        Map.of("role", "user", "content", prompt)
    );

    String content = chat(messages, 400);
    String json = stripCodeFences(content);

    try {
      JsonNode node = mapper.readTree(json);

      ParsedProposal out = new ParsedProposal();
      out.price = textOrNull(node.get("price"));
      out.currency = textOrNull(node.get("currency"));
      out.deliveryTime = textOrNull(node.get("delivery_time"));
      out.paymentTerms = textOrNull(node.get("payment_terms"));
      out.warranty = textOrNull(node.get("warranty"));
      return out;

    } catch (Exception e) {
      throw new RuntimeException("Failed to parse JSON from OpenAI (parseProposal). Raw content: " + content, e);
    }
  }

  @Override
  public String recommend(Rfp rfp, List<Proposal> proposals) {
    requireKey();

    String itemsDesc = "";
    if (rfp.getItems() != null && !rfp.getItems().isEmpty()) {
      List<String> parts = new ArrayList<>();
      for (RfpItem it : rfp.getItems()) {
        String spec = (it.getSpecs() != null && !it.getSpecs().isBlank()) ? " (" + it.getSpecs() + ")" : "";
        parts.add((it.getQuantity() == null ? 0 : it.getQuantity()) + " " + (it.getName() == null ? "" : it.getName()) + spec);
      }
      itemsDesc = String.join(", ", parts);
    } else if (rfp.getDescription() != null) {
      itemsDesc = rfp.getDescription();
    }

    String requirementLine = "Requirements: " + itemsDesc;
    if (rfp.getBudget() != null) {
      String cur = (rfp.getCurrency() == null ? "USD" : rfp.getCurrency());
      requirementLine += "; Budget: " + (cur.equalsIgnoreCase("USD") ? "$" + rfp.getBudget() : rfp.getBudget() + " " + cur);
    }
    if (rfp.getDeliveryTime() != null) requirementLine += "; Delivery: " + rfp.getDeliveryTime();
    if (rfp.getPaymentTerms() != null) requirementLine += "; Payment terms: " + rfp.getPaymentTerms();
    if (rfp.getWarranty() != null) requirementLine += "; Warranty: " + rfp.getWarranty();
    requirementLine += ".";

    StringBuilder proposalsText = new StringBuilder();
    for (Proposal p : proposals) {
      String vendorName = (p.getVendor() != null && p.getVendor().getName() != null) ? p.getVendor().getName() : "Vendor";
      String priceStr = (p.getPrice() == null) ? "not specified" :
          ((p.getCurrency() == null || p.getCurrency().equalsIgnoreCase("USD")) ? "$" + p.getPrice() : p.getPrice() + " " + p.getCurrency());

      proposalsText.append(vendorName)
          .append(": Price ").append(priceStr)
          .append("; Delivery: ").append(p.getDeliveryTime() == null ? "not specified" : p.getDeliveryTime())
          .append("; Payment: ").append(p.getPaymentTerms() == null ? "not specified" : p.getPaymentTerms())
          .append("; Warranty: ").append(p.getWarranty() == null ? "not specified" : p.getWarranty())
          .append(".\n");
    }

    String finalPrompt = requirementLine + "\n" + proposalsText + "\nWhich vendor should be selected and why?";

    List<Map<String, Object>> messages = List.of(
        Map.of("role", "system", "content", "You are an expert procurement assistant."),
        Map.of("role", "user", "content", finalPrompt)
    );

    return chat(messages, 250);
  }

  // -------------------------
  // Chat Completions helper (Node-style)
  // -------------------------

  private String chat(List<Map<String, Object>> messages, int maxTokens) {
    try {
      Map<String, Object> body = new LinkedHashMap<>();
      body.put("model", model);
      body.put("messages", messages);
      body.put("max_tokens", maxTokens);
      body.put("temperature", 0);

      String payload = mapper.writeValueAsString(body);

      HttpRequest req = HttpRequest.newBuilder()
          .uri(URI.create(CHAT_COMPLETIONS_URL))
          .timeout(Duration.ofSeconds(60))
          .header("Authorization", "Bearer " + apiKey)
          .header("Content-Type", "application/json")
          .POST(HttpRequest.BodyPublishers.ofString(payload))
          .build();

      HttpResponse<String> res = http.send(req, HttpResponse.BodyHandlers.ofString());

      if (res.statusCode() < 200 || res.statusCode() >= 300) {
        throw new RuntimeException("OpenAI HTTP " + res.statusCode() + ": " + res.body());
      }

      JsonNode root = mapper.readTree(res.body());
      String content = root.path("choices").path(0).path("message").path("content").asText("").trim();
      if (content.isBlank()) throw new RuntimeException("Empty content from OpenAI.");
      return content;

    } catch (Exception e) {
      throw new RuntimeException("OpenAI call failed: " + e.getMessage(), e);
    }
  }

  private void requireKey() {
    if (apiKey == null || apiKey.isBlank()) {
      throw new RuntimeException("OPENAI_API_KEY is missing. Set it in .env and set AI_PROVIDER=openai.");
    }
  }

  private static String stripCodeFences(String s) {
    if (s == null) return "";
    String t = s.trim();
    if (t.startsWith("```")) {
      t = t.replaceFirst("^```(?:json)?", "").trim();
      if (t.endsWith("```")) t = t.substring(0, t.length() - 3).trim();
    }
    return t;
  }

  private static String textOrNull(JsonNode n) {
    if (n == null || n.isNull()) return null;
    String t = n.asText();
    return (t == null || t.isBlank()) ? null : t;
  }
}
