import type { Offer, CandidateBuyer } from "./types";

export function buildDraftEmail(offer: Offer, candidate: CandidateBuyer): { subject: string; html: string; text: string } {
  const { buyer, miles, freightPerLb, marginPerLb, finalPricePerLb } = candidate;
  const total = finalPricePerLb * offer.parsed.weightLbs;
  const weight = offer.parsed.weightLbs.toLocaleString();
  const dest = buyer.quote_to_city || buyer.account_city || "your dock";
  const buyerName = buyer.account_name.replace(/^\d+-/, "");
  const subject = `${offer.parsed.productGroup} | ${offer.parsed.quality} | ${weight} lbs delivered ${dest}`;

  const text = [
    `Hi ${buyerName} team,`,
    "",
    `I have ${weight} lbs of ${offer.parsed.productGroup} (${offer.parsed.quality}) available, delivered to ${dest}.`,
    "",
    `  Price:        $${finalPricePerLb.toFixed(4)} / lb delivered`,
    `  Total:        $${total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
    `  Freight est.: ~${miles} mi`,
    "",
    "Let me know if you can use it and I'll lock the load.",
    "",
    "Thanks,",
    "Brighton Group",
  ].join("\n");

  const html = `<p>Hi ${escapeHtml(buyerName)} team,</p>
<p>I have <strong>${escapeHtml(weight)} lbs</strong> of ${escapeHtml(offer.parsed.productGroup)} (${escapeHtml(offer.parsed.quality)}) available, delivered to ${escapeHtml(dest)}.</p>
<table cellpadding="4" style="border-collapse:collapse;">
  <tr><td>Price:</td><td><strong>$${finalPricePerLb.toFixed(4)} / lb delivered</strong></td></tr>
  <tr><td>Total:</td><td>$${total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td></tr>
  <tr><td>Freight est.:</td><td>~${miles} mi</td></tr>
</table>
<p>Let me know if you can use it and I'll lock the load.</p>
<p>Thanks,<br>Brighton Group</p>`;

  return { subject, html, text };
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
}
