import { NextResponse } from "next/server";
import { createDraft } from "@/lib/graph/createDraft";
import { getOffer, setOfferStatus } from "@/lib/db";
import { buyers, suppliers } from "@/lib/data/buyers";
import { rankCandidates } from "@/lib/offers/matching";
import { buildDraftEmail } from "@/lib/offers/draftEmail";

type Body = {
  offerId: string;
  buyerId: number;
  marginPerLb: number;
  toEmail?: string | null;
};

export async function POST(req: Request) {
  try {
    const { offerId, buyerId, marginPerLb, toEmail } = (await req.json()) as Body;
    const offer = getOffer(offerId);
    if (!offer) return NextResponse.json({ error: "Offer not found" }, { status: 404 });
    const buyer = buyers.find((b) => b.id === buyerId);
    if (!buyer) return NextResponse.json({ error: "Buyer not found" }, { status: 404 });

    const supplier = offer.supplierId ? suppliers.find((s) => s.id === offer.supplierId) : null;
    const origin = supplier?.quote_to_city || supplier?.account_city || offer.parsed.supplierCityHint;
    const candidates = await rankCandidates(offer.parsed, origin || null, [buyer], { [buyerId]: marginPerLb });
    const candidate = candidates[0];
    if (!candidate) return NextResponse.json({ error: "Buyer no longer matches" }, { status: 400 });

    const { subject, html } = buildDraftEmail(offer, candidate);
    const draft = await createDraft({
      toEmail: toEmail || null,
      toName: buyer.account_name.replace(/^\d+-/, ""),
      subject,
      html,
    });
    setOfferStatus(offer.id, "drafted");
    return NextResponse.json({ ok: true, draft });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
