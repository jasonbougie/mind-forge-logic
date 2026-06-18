import type { Buyer, ParsedOffer, CandidateBuyer } from "./types";
import { getFreightQuote } from "./freight";

const DEFAULT_MARGIN_PER_LB = 0.05;

export function matchBuyers(parsed: ParsedOffer, buyers: Buyer[]): Buyer[] {
  return buyers.filter(
    (b) => b.product_groups.includes(parsed.productGroup) && b.quality_tiers.includes(parsed.quality),
  );
}

export async function rankCandidates(
  parsed: ParsedOffer,
  origin: string | null,
  buyers: Buyer[],
  marginOverrides: Record<number, number> = {},
): Promise<CandidateBuyer[]> {
  const matched = matchBuyers(parsed, buyers);
  const rows = await Promise.all(
    matched.map(async (buyer): Promise<CandidateBuyer> => {
      const dest = buyer.quote_to_city || buyer.account_city;
      const { miles, freightPerLb } = await getFreightQuote(origin, dest);
      const marginPerLb = marginOverrides[buyer.id] ?? DEFAULT_MARGIN_PER_LB;
      return {
        buyer,
        miles,
        freightPerLb,
        marginPerLb,
        finalPricePerLb: parsed.supplierPricePerLb + freightPerLb + marginPerLb,
      };
    }),
  );
  rows.sort((a, b) => a.freightPerLb - b.freightPerLb);
  return rows;
}
