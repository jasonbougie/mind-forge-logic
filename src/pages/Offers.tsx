import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Copy, Mail, Truck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import type { Buyer, Supplier, Offer, CandidateBuyer } from "@/lib/offers/types";
import { ALL_PRODUCT_GROUPS, ALL_QUALITY_TIERS, parseOfferText } from "@/lib/offers/parseOffer";
import { getFreightQuote } from "@/lib/offers/freight";
import { buildDraftEmail } from "@/lib/offers/draftEmail";

const DEFAULT_MARGIN_PER_LB = 0.05;

type SortKey = "freight" | "name" | "final";

export default function Offers() {
  const [buyers, setBuyers] = useState<Buyer[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);

  const [rawOffer, setRawOffer] = useState("");
  const [offer, setOffer] = useState<Offer | null>(null);
  const [marginOverrides, setMarginOverrides] = useState<Record<number, number>>({});
  const [sortKey, setSortKey] = useState<SortKey>("freight");

  const [draftOpen, setDraftOpen] = useState(false);
  const [draft, setDraft] = useState<{ subject: string; body: string; buyer: Buyer } | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [b, s] = await Promise.all([
        supabase.from("buyers" as never).select("*"),
        supabase.from("suppliers" as never).select("*"),
      ]);
      if (cancelled) return;
      if (b.error) toast.error(`Failed to load buyers: ${b.error.message}`);
      if (s.error) toast.error(`Failed to load suppliers: ${s.error.message}`);
      setBuyers((b.data ?? []) as Buyer[]);
      setSuppliers((s.data ?? []) as Supplier[]);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  function ingestOffer() {
    if (!rawOffer.trim()) {
      toast.error("Paste an offer first");
      return;
    }
    const parsed = parseOfferText(rawOffer);
    setOffer({
      supplierId: null,
      supplierLabel: "",
      ...parsed,
    });
    setMarginOverrides({});
  }

  const candidates: CandidateBuyer[] = useMemo(() => {
    if (!offer) return [];
    const supplier = suppliers.find((s) => s.id === offer.supplierId);
    const origin = supplier?.quote_to_city || supplier?.account_city || offer.supplierLabel;

    const matched = buyers.filter((b) => {
      const groupHit = b.product_groups.some((g) => g === offer.productGroup);
      const qualityHit = b.quality_tiers.some((q) => q === offer.quality);
      return groupHit && qualityHit;
    });

    const rows = matched.map<CandidateBuyer>((buyer) => {
      const dest = buyer.quote_to_city || buyer.account_city;
      const { miles, freightPerLb } = getFreightQuote(origin, dest);
      const marginPerLb = marginOverrides[buyer.id] ?? DEFAULT_MARGIN_PER_LB;
      const finalPricePerLb = offer.supplierPricePerLb + freightPerLb + marginPerLb;
      return { buyer, miles, freightPerLb, marginPerLb, finalPricePerLb };
    });

    rows.sort((a, b) => {
      if (sortKey === "freight") return a.freightPerLb - b.freightPerLb;
      if (sortKey === "final") return a.finalPricePerLb - b.finalPricePerLb;
      return a.buyer.account_name.localeCompare(b.buyer.account_name);
    });

    return rows;
  }, [offer, buyers, suppliers, marginOverrides, sortKey]);

  function generateDraft(c: CandidateBuyer) {
    if (!offer) return;
    const { subject, body } = buildDraftEmail(offer, c);
    setDraft({ subject, body, buyer: c.buyer });
    setDraftOpen(true);
  }

  async function copyDraft() {
    if (!draft) return;
    await navigator.clipboard.writeText(`Subject: ${draft.subject}\n\n${draft.body}`);
    toast.success("Draft copied to clipboard");
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b">
        <div className="mx-auto max-w-7xl px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link to="/" className="text-muted-foreground hover:text-foreground">
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <h1 className="text-xl font-semibold flex items-center gap-2">
              <Truck className="w-5 h-5" /> Offers — buyer match
            </h1>
          </div>
          <Badge variant="secondary">{loading ? "Loading…" : `${buyers.length} buyers · ${suppliers.length} suppliers`}</Badge>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-6 space-y-6">
        <section className="rounded-lg border p-5 space-y-3">
          <h2 className="font-medium">1. Paste an inbound offer</h2>
          <Textarea
            value={rawOffer}
            onChange={(e) => setRawOffer(e.target.value)}
            placeholder="Paste forwarded supplier email here (product, weight, price/lb, quality)…"
            rows={6}
          />
          <div className="flex justify-end">
            <Button onClick={ingestOffer}>Parse offer</Button>
          </div>
        </section>

        {offer && (
          <section className="rounded-lg border p-5 space-y-4">
            <h2 className="font-medium">2. Review parsed values</h2>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              <div>
                <Label>Supplier</Label>
                <Select
                  value={offer.supplierId ? String(offer.supplierId) : "none"}
                  onValueChange={(v) => {
                    const id = v === "none" ? null : parseInt(v, 10);
                    const sup = suppliers.find((s) => s.id === id);
                    setOffer({ ...offer, supplierId: id, supplierLabel: sup?.account_name ?? "" });
                  }}
                >
                  <SelectTrigger><SelectValue placeholder="Pick supplier" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">— unknown —</SelectItem>
                    {suppliers.map((s) => (
                      <SelectItem key={s.id} value={String(s.id)}>{s.account_name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Product group</Label>
                <Select value={offer.productGroup} onValueChange={(v) => setOffer({ ...offer, productGroup: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {ALL_PRODUCT_GROUPS.map((g) => <SelectItem key={g} value={g}>{g}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Quality</Label>
                <Select value={offer.quality} onValueChange={(v) => setOffer({ ...offer, quality: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {ALL_QUALITY_TIERS.map((q) => <SelectItem key={q} value={q}>{q}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Weight (lbs)</Label>
                <Input
                  type="number"
                  value={offer.weightLbs}
                  onChange={(e) => setOffer({ ...offer, weightLbs: parseInt(e.target.value || "0", 10) })}
                />
              </div>
              <div>
                <Label>Supplier $ / lb</Label>
                <Input
                  type="number"
                  step="0.0001"
                  value={offer.supplierPricePerLb}
                  onChange={(e) => setOffer({ ...offer, supplierPricePerLb: parseFloat(e.target.value || "0") })}
                />
              </div>
            </div>
          </section>
        )}

        {offer && (
          <section className="rounded-lg border p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-medium">
                3. Candidate buyers
                <span className="ml-2 text-sm text-muted-foreground">
                  {candidates.length} match {offer.productGroup} · {offer.quality}
                </span>
              </h2>
              <div className="flex items-center gap-2">
                <Label htmlFor="sort">Sort</Label>
                <Select value={sortKey} onValueChange={(v) => setSortKey(v as SortKey)}>
                  <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="freight">Freight (closest)</SelectItem>
                    <SelectItem value="final">Final $/lb (low)</SelectItem>
                    <SelectItem value="name">Buyer name</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {candidates.length === 0 ? (
              <p className="text-sm text-muted-foreground">No buyers match this group + quality. Try a different quality tier.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Buyer</TableHead>
                    <TableHead>Quote-to</TableHead>
                    <TableHead className="text-right">Miles</TableHead>
                    <TableHead className="text-right">Freight $/lb</TableHead>
                    <TableHead className="text-right">Margin $/lb</TableHead>
                    <TableHead className="text-right">Final $/lb</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {candidates.map((c) => (
                    <TableRow key={c.buyer.id}>
                      <TableCell className="font-medium">{c.buyer.account_name.replace(/^\d+-/, "")}</TableCell>
                      <TableCell>{c.buyer.quote_to_city || c.buyer.account_city || "—"}</TableCell>
                      <TableCell className="text-right">{c.miles}</TableCell>
                      <TableCell className="text-right">${c.freightPerLb.toFixed(4)}</TableCell>
                      <TableCell className="text-right w-32">
                        <Input
                          className="h-8 text-right"
                          type="number"
                          step="0.005"
                          value={c.marginPerLb}
                          onChange={(e) => setMarginOverrides({ ...marginOverrides, [c.buyer.id]: parseFloat(e.target.value || "0") })}
                        />
                      </TableCell>
                      <TableCell className="text-right font-semibold">${c.finalPricePerLb.toFixed(4)}</TableCell>
                      <TableCell>
                        <Button size="sm" variant="secondary" onClick={() => generateDraft(c)}>
                          <Mail className="w-3.5 h-3.5 mr-1" /> Draft
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </section>
        )}
      </main>

      <Dialog open={draftOpen} onOpenChange={setDraftOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Draft for {draft?.buyer.account_name.replace(/^\d+-/, "")}</DialogTitle>
          </DialogHeader>
          {draft && (
            <div className="space-y-3">
              <div>
                <Label>Subject</Label>
                <Input readOnly value={draft.subject} />
              </div>
              <div>
                <Label>Body</Label>
                <Textarea readOnly value={draft.body} rows={14} />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="secondary" onClick={() => setDraftOpen(false)}>Close</Button>
                <Button onClick={copyDraft}><Copy className="w-4 h-4 mr-1" /> Copy</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
