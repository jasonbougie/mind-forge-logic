// Heuristic parser for forwarded offer emails. Intentionally permissive: the
// user reviews and edits every field before generating drafts.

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

const KEYWORD_TO_GROUP: Array<[RegExp, string]> = [
  [/boneless\s+skinless\s+breast|bsb|breast\s+meat/i, "Raw-Breasts"],
  [/whole\s+bird/i, "Raw-Whole Birds"],
  [/leg\s+quarter/i, "Raw-Leg Quarters"],
  [/drumstick/i, "Raw-Drumsticks"],
  [/\bwing/i, "Raw-Wings"],
  [/thigh/i, "Raw-Thighs"],
  [/tender/i, "Raw-Tenders"],
  [/fillet|filet/i, "Raw-Fillet"],
  [/nugget/i, "Fully Cooked-Nuggets"],
  [/popcorn/i, "Fully Cooked-Popcorn"],
  [/patties|patty/i, "Fully Cooked-Patties"],
  [/chunk/i, "Fully Cooked-Chunks"],
  [/strip/i, "Fully Cooked-Strips"],
  [/diced/i, "Fully Cooked-Diced"],
  [/ground/i, "Raw-Ground Meat"],
  [/trim/i, "Raw-Trim Meat"],
];

export function guessProductGroup(text: string): string {
  const direct = PRODUCT_GROUPS.find((g) => text.toLowerCase().includes(g.toLowerCase()));
  if (direct) return direct;

  const cooked = /fully\s*cooked/i.test(text);
  const rtc = /ready\s*to\s*cook|breaded/i.test(text);
  for (const [re, fallback] of KEYWORD_TO_GROUP) {
    if (re.test(text)) {
      if (cooked) return fallback.replace(/^Raw-|^Ready to Cook-/, "Fully Cooked-");
      if (rtc) return fallback.replace(/^Raw-|^Fully Cooked-/, "Ready to Cook-");
      return fallback;
    }
  }
  return "Raw-Breasts";
}

export function guessQuality(text: string): string {
  const direct = QUALITY_TIERS.find((q) => text.toLowerCase().includes(q.toLowerCase()));
  if (direct) return direct;
  if (/plant\s+grade/i.test(text)) return "Plant Grade";
  if (/retail\s+grade/i.test(text)) return "Retail Grade";
  if (/miscut|mis-cut/i.test(text)) return "Miscut";
  if (/grade\s*a|a\s*grade/i.test(text)) return "A Grade";
  if (/#?\s*1|number\s*one/i.test(text)) return "#1";
  return "#2";
}

function parsePrice(text: string): number {
  const m = text.match(/\$?\s*(\d+(?:\.\d+)?)\s*(?:\/|\bper\b)?\s*lb/i);
  return m ? parseFloat(m[1]) : 0;
}

function parseWeight(text: string): number {
  const m = text.match(/(\d{1,3}(?:,\d{3})+|\d{3,7})\s*(?:lbs?|pounds?|#)\b/i);
  if (m) return parseInt(m[1].replace(/,/g, ""), 10);
  const loads = text.match(/(\d+)\s*(?:loads?|trucks?)/i);
  if (loads) return parseInt(loads[1], 10) * 40000;
  return 40000;
}

export function parseOfferText(text: string) {
  return {
    productGroup: guessProductGroup(text),
    quality: guessQuality(text),
    weightLbs: parseWeight(text),
    supplierPricePerLb: parsePrice(text),
  };
}

export const ALL_PRODUCT_GROUPS = PRODUCT_GROUPS;
export const ALL_QUALITY_TIERS = QUALITY_TIERS;
