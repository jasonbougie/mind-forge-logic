import Anthropic from "@anthropic-ai/sdk";
import type { ParsedOffer } from "../offers/types";

const PRODUCT_GROUPS = [
  "Fully Cooked-Bacon", "Fully Cooked-Breasts", "Fully Cooked-Chunks", "Fully Cooked-Deli Meats",
  "Fully Cooked-Diced", "Fully Cooked-Diced/Strips", "Fully Cooked-Drums & Thigh Mix",
  "Fully Cooked-Drumsticks", "Fully Cooked-Fillet", "Fully Cooked-Ground Meat",
  "Fully Cooked-Hot Dogs", "Fully Cooked-Nuggets", "Fully Cooked-Parts", "Fully Cooked-Patties",
  "Fully Cooked-Popcorn", "Fully Cooked-Pulled/Shredded Meet", "Fully Cooked-Sausages",
  "Fully Cooked-Strips", "Fully Cooked-Tenders", "Fully Cooked-Wings",
  "Raw-Breasts", "Raw-Drumsticks", "Raw-Fillet", "Raw-Ground Meat", "Raw-Leg Meat",
  "Raw-Leg Quarters", "Raw-Offal", "Raw-Parts", "Raw-Strips", "Raw-Tenders",
  "Raw-Thighs", "Raw-Trim Meat", "Raw-Whole Birds", "Raw-Wings",
  "Ready to Cook-Bacon", "Ready to Cook-Breasts", "Ready to Cook-Chunks", "Ready to Cook-Fillet",
  "Ready to Cook-Ground Meat", "Ready to Cook-Nuggets", "Ready to Cook-Parts",
  "Ready to Cook-Patties", "Ready to Cook-Popcorn", "Ready to Cook-Tenders",
  "Ready to Cook-Thighs", "Ready to Cook-Wings",
];

const QUALITY_TIERS = ["#1", "#2", "Plant Grade", "Retail Grade", "A Grade", "Miscut"];

const SYSTEM = `You are extracting structured data from a forwarded supplier offer email for a chicken-products broker.
You must respond with ONLY a single JSON object, no prose. The schema is:
{
  "productGroup": one of [${PRODUCT_GROUPS.map((g) => `"${g}"`).join(", ")}],
  "quality": one of [${QUALITY_TIERS.map((q) => `"${q}"`).join(", ")}],
  "weightLbs": integer in pounds (parse "40,000 lbs", "1 load" = 40000, "3 trucks" = 120000),
  "supplierPricePerLb": number in dollars per pound (e.g. 1.85),
  "supplierCityHint": string city/state if you can identify the supplier's origin from the email signature or body, otherwise null,
  "rawSummary": one-sentence plain-English summary of the offer
}
Pick the closest matching category. Default weight is 40000 if unspecified. Default price is 0 if unstated.`;

let client: Anthropic | null = null;
function anthropic(): Anthropic {
  if (client) return client;
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error("ANTHROPIC_API_KEY is not set in .env.local");
  client = new Anthropic({ apiKey });
  return client;
}

export async function parseOfferEmail(opts: { subject: string | null; body: string }): Promise<ParsedOffer> {
  const userText = `Subject: ${opts.subject ?? "(none)"}\n\nBody:\n${opts.body.slice(0, 8000)}`;
  const result = await anthropic().messages.create({
    model: "claude-haiku-4-5",
    max_tokens: 400,
    system: SYSTEM,
    messages: [{ role: "user", content: userText }],
  });

  const block = result.content.find((b) => b.type === "text");
  const text = block && block.type === "text" ? block.text : "{}";
  const jsonStart = text.indexOf("{");
  const jsonEnd = text.lastIndexOf("}");
  const raw = jsonStart >= 0 && jsonEnd > jsonStart ? text.slice(jsonStart, jsonEnd + 1) : "{}";

  let parsed: Partial<ParsedOffer> = {};
  try {
    parsed = JSON.parse(raw);
  } catch {
    parsed = {};
  }

  return {
    productGroup: PRODUCT_GROUPS.includes(parsed.productGroup as string)
      ? (parsed.productGroup as string)
      : "Raw-Breasts",
    quality: QUALITY_TIERS.includes(parsed.quality as string) ? (parsed.quality as string) : "#2",
    weightLbs: typeof parsed.weightLbs === "number" && parsed.weightLbs > 0 ? Math.round(parsed.weightLbs) : 40000,
    supplierPricePerLb:
      typeof parsed.supplierPricePerLb === "number" && parsed.supplierPricePerLb >= 0 ? parsed.supplierPricePerLb : 0,
    supplierCityHint: typeof parsed.supplierCityHint === "string" ? parsed.supplierCityHint : null,
    rawSummary: typeof parsed.rawSummary === "string" ? parsed.rawSummary : "",
  };
}
