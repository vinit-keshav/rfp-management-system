const OpenAI = require("openai");

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Determine model (with fallback)
const OPENAI_MODEL = process.env.OPENAI_MODEL || "gpt-3.5-turbo";

// -------------------------
// Generic Chat Wrapper
// -------------------------
async function chat(messages, max_completion_tokens = 300) {
  const response = await openai.chat.completions.create({
    model: OPENAI_MODEL,
    messages,
    max_completion_tokens
    // NOTE: No temperature — gpt-5-nano only supports default
  });

  const content = response.choices[0]?.message?.content?.trim();
  console.log("\n===== AI RAW RESPONSE =====\n", content, "\n============================\n");

  if (!content) {
    throw new Error("OpenAI returned empty or invalid response.");
  }

  return content;
}

// -------------------------
// Parse RFP Description
// -------------------------
async function parseRfpDescription(description) {
  const prompt = `Extract structured data from the following procurement request.
Respond ONLY in valid JSON with keys:
items, budget, currency, delivery_time, payment_terms, warranty.

Request:
"""${description}"""`;

  const messages = [
    { role: "system", content: "You extract structured information. Output ONLY JSON — no extra text." },
    { role: "user", content: prompt }
  ];

  let content = await chat(messages);

  if (content.startsWith("```")) {
    content = content.replace(/^```(?:json)?/, "").replace(/```$/, "").trim();
  }

  if (!content || content === "") {
    throw new Error("OpenAI returned empty or invalid JSON.");
  }

  try {
    return JSON.parse(content);
  } catch (err) {
    console.error("Failed to parse JSON:", content);
    throw err;
  }
}

// -------------------------
// Parse Vendor Proposal
// -------------------------
async function parseVendorProposal(emailText) {
  const prompt = `
Extract proposal details from the following vendor email. Ignore any quoted original RFP text.
Email: """${emailText}"""

Output ONLY JSON with keys:
price, currency, delivery_time, payment_terms, warranty.
Use null for missing fields. No extra text or formatting.`;

  const messages = [
    { role: "system", content: "Extract proposal details. Output ONLY JSON with the specified keys." },
    { role: "user", content: prompt }
  ];

  let content = await chat(messages);

  if (content.startsWith("```")) {
    content = content.replace(/^```(?:json)?/, "").replace(/```$/, "").trim();
  }

  if (!content || content === "") {
    throw new Error("OpenAI returned empty or invalid JSON.");
  }

  try {
    return JSON.parse(content);
  } catch (err) {
    console.error("Failed to parse JSON:", content);
    throw err;
  }
}

// -------------------------
// Generate Recommendation
// -------------------------
async function generateRecommendation(rfp, proposals) {
  const items = rfp.items || [];
  let itemsDesc = items.map(it => {
    const spec = it.specs ? ` (${it.specs})` : "";
    return `${it.quantity} ${it.name}${spec}`;
  }).join(", ");

  if (!itemsDesc && rfp.description) {
    itemsDesc = rfp.description;
  }

  let deliveryReq = rfp.delivery_time || "";
  if (deliveryReq && !deliveryReq.toLowerCase().includes("within")) {
    deliveryReq = "within " + deliveryReq;
  }

  let budgetStr = "";
  if (rfp.budget) {
    budgetStr = rfp.currency && rfp.currency.toUpperCase() !== "USD"
      ? `${rfp.budget} ${rfp.currency}`
      : `$${rfp.budget}`;
  }

  let requirementLine = `Requirements: ${itemsDesc}`;
  if (budgetStr) requirementLine += `; Budget: ${budgetStr}`;
  if (deliveryReq) requirementLine += `; Delivery ${deliveryReq}`;
  if (rfp.payment_terms) requirementLine += `; Payment terms: ${rfp.payment_terms}`;
  if (rfp.warranty) requirementLine += `; Warranty: ${rfp.warranty}`;
  requirementLine += ".";

  let proposalsText = proposals.map(p => {
    const vendorName = p.vendor?.name || "Vendor";
    let priceStr = p.price != null
      ? (p.currency && p.currency.toUpperCase() !== "USD" ? `${p.price} ${p.currency}` : `$${p.price}`)
      : "not specified";

    return `${vendorName}: Price ${priceStr}; Delivery: ${p.delivery_time || "not specified"}; Payment: ${p.payment_terms || "not specified"}; Warranty: ${p.warranty || "not specified"}.`;
  }).join("\n");

  const finalPrompt = `${requirementLine}\n${proposalsText}\nWhich vendor should be selected and why?`;

  const messages = [
    { role: "system", content: "You are an expert procurement assistant." },
    { role: "user", content: finalPrompt }
  ];

  return await chat(messages, 200); // shorter response expected
}

module.exports = {
  parseRfpDescription,
  parseVendorProposal,
  generateRecommendation
};
