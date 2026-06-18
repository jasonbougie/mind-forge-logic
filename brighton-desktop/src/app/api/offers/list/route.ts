import { NextResponse } from "next/server";
import { listOffers } from "@/lib/db";
import { rankCandidates } from "@/lib/offers/matching";
import { buyers, suppliers } from "@/lib/data/buyers";

export async function GET() {
  try {
    const offers = listOffers();
    const withCandidates = await Promise.all(
      offers.map(async (offer) => {
        const supplier = offer.supplierId ? suppliers.find((s) => s.id === offer.supplierId) : null;
        const origin = supplier?.quote_to_city || supplier?.account_city || offer.parsed.supplierCityHint;
        const candidates = await rankCandidates(offer.parsed, origin || null, buyers);
        return { offer, supplier, candidates };
      }),
    );
    return NextResponse.json({ offers: withCandidates });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
