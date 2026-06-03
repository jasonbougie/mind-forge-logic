import type { Offer, CandidateBuyer } from "./types";

export function buildDraftEmail(offer: Offer, candidate: CandidateBuyer): { subject: string; body: string } {
  const { buyer, miles, freightPerLb, marginPerLb, finalPricePerLb } = candidate;
  const totalPrice = finalPricePerLb * offer.weightLbs;
  const weight = offer.weightLbs.toLocaleString();
  const dest = buyer.quote_to_city || buyer.account_city || "your dock";

  const subject = `${offer.productGroup} | ${offer.quality} | ${weight} lbs delivered ${dest}`;

  const body = [
    `Hi ${buyer.account_name.replace(/^\d+-/, "")} team,`,
    "",
    `I have ${weight} lbs of ${offer.productGroup} (${offer.quality}) available, delivered to ${dest}.`,
    "",
    `  Price:        $${finalPricePerLb.toFixed(4)} / lb delivered`,
    `  Total:        $${totalPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
    `  Freight est.: ~${miles} mi (${freightPerLb > 0 ? `$${freightPerLb.toFixed(4)}/lb` : "included"})`,
    `  Margin:       $${marginPerLb.toFixed(4)} / lb`,
    "",
    "Let me know if you can use it and I'll lock the load.",
    "",
    "Thanks,",
    "Brighton Group",
  ].join("\n");

  return { subject, body };
}
