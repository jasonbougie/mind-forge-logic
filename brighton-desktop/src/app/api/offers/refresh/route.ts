import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { listRecentMessages } from "@/lib/graph/readMail";
import { parseOfferEmail } from "@/lib/claude/parseOffer";
import { knownMessageIds, upsertOffer } from "@/lib/db";
import { findSupplierByCityHint } from "@/lib/data/buyers";

export async function POST() {
  try {
    const folder = process.env.OUTLOOK_FOLDER || "Inbox";
    const limit = parseInt(process.env.OUTLOOK_FETCH_LIMIT || "25", 10);
    const messages = await listRecentMessages(folder, limit);

    const known = knownMessageIds();
    const fresh = messages.filter((m) => !known.has(m.id));

    let added = 0;
    for (const m of fresh) {
      const body = m.body?.content ?? m.bodyPreview ?? "";
      const parsed = await parseOfferEmail({ subject: m.subject, body });
      const supplier = findSupplierByCityHint(parsed.supplierCityHint);
      upsertOffer({
        id: randomUUID(),
        messageId: m.id,
        receivedAt: m.receivedDateTime,
        fromName: m.from?.emailAddress?.name ?? null,
        fromAddress: m.from?.emailAddress?.address ?? null,
        subject: m.subject,
        bodyPreview: m.bodyPreview ?? "",
        parsed,
        supplierId: supplier?.id ?? null,
      });
      added++;
    }

    return NextResponse.json({ scanned: messages.length, added });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
