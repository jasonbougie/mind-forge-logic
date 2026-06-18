"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import type { Offer, CandidateBuyer, Supplier } from "@/lib/offers/types";
import { RefreshCcw, LogIn, LogOut, ExternalLink, ChevronDown, ChevronRight } from "lucide-react";

type OfferRow = { offer: Offer; supplier: Supplier | null; candidates: CandidateBuyer[] };
type AuthStatus = { signedIn: boolean; username?: string; name?: string | null };

export default function OffersClient() {
  const [auth, setAuth] = useState<AuthStatus | null>(null);
  const [rows, setRows] = useState<OfferRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [marginOverrides, setMarginOverrides] = useState<Record<string, Record<number, number>>>({});

  useEffect(() => {
    void refreshAuth();
  }, []);

  useEffect(() => {
    if (auth?.signedIn) void loadOffers();
  }, [auth?.signedIn]);

  async function refreshAuth() {
    const r = await fetch("/api/auth/status");
    setAuth(await r.json());
  }

  async function loadOffers() {
    setLoading(true);
    try {
      const r = await fetch("/api/offers/list");
      const j = await r.json();
      if (j.error) throw new Error(j.error);
      setRows(j.offers ?? []);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function refreshFromOutlook() {
    setRefreshing(true);
    try {
      const r = await fetch("/api/offers/refresh", { method: "POST" });
      const j = await r.json();
      if (j.error) throw new Error(j.error);
      toast.success(`Scanned ${j.scanned}, added ${j.added}`);
      await loadOffers();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setRefreshing(false);
    }
  }

  async function signOut() {
    await fetch("/api/auth/signout", { method: "POST" });
    setAuth({ signedIn: false });
    setRows([]);
  }

  async function generateDraft(row: OfferRow, c: CandidateBuyer) {
    const margin = marginOverrides[row.offer.id]?.[c.buyer.id] ?? c.marginPerLb;
    try {
      const r = await fetch("/api/offers/draft", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ offerId: row.offer.id, buyerId: c.buyer.id, marginPerLb: margin, toEmail: null }),
      });
      const j = await r.json();
      if (j.error) throw new Error(j.error);
      toast.success(`Draft created${j.draft?.webLink ? " — opening Outlook" : ""}`);
      if (j.draft?.webLink) window.open(j.draft.webLink, "_blank", "noopener");
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  function updateMargin(offerId: string, buyerId: number, value: number) {
    setMarginOverrides((prev) => ({
      ...prev,
      [offerId]: { ...(prev[offerId] || {}), [buyerId]: value },
    }));
  }

  if (auth === null) return <Shell><p style={{ color: "var(--muted)" }}>Loading…</p></Shell>;

  if (!auth.signedIn) {
    return (
      <Shell>
        <div style={{ textAlign: "center", marginTop: 80 }}>
          <h2 style={{ fontSize: 22, marginBottom: 12 }}>Sign in to Outlook to begin</h2>
          <p style={{ color: "var(--muted)", marginBottom: 24, maxWidth: 520, margin: "0 auto 24px" }}>
            Brighton Offers reads offers from your Outlook inbox, parses them with Claude, matches buyers, and creates
            Outlook drafts you can review and send. Tokens stay on this machine in <code>~/.brighton/</code>.
          </p>
          <a
            href="/api/auth/signin"
            style={btnPrimary}
          >
            <LogIn size={16} /> Sign in with Microsoft
          </a>
        </div>
      </Shell>
    );
  }

  return (
    <Shell
      right={
        <>
          <span style={{ color: "var(--muted)", fontSize: 13 }}>{auth.name || auth.username}</span>
          <button onClick={refreshFromOutlook} disabled={refreshing} style={btnSecondary}>
            <RefreshCcw size={14} className={refreshing ? "spin" : ""} /> {refreshing ? "Refreshing…" : "Refresh"}
          </button>
          <button onClick={signOut} style={btnGhost}>
            <LogOut size={14} /> Sign out
          </button>
        </>
      }
    >
      {loading && <p style={{ color: "var(--muted)" }}>Loading offers…</p>}
      {!loading && rows.length === 0 && (
        <div style={{ textAlign: "center", padding: 48, color: "var(--muted)" }}>
          No offers yet. Click <strong>Refresh</strong> to pull new messages from your Outlook inbox.
        </div>
      )}
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {rows.map((row) => {
          const isOpen = !!expanded[row.offer.id];
          return (
            <div key={row.offer.id} style={card}>
              <button
                onClick={() => setExpanded((e) => ({ ...e, [row.offer.id]: !isOpen }))}
                style={{ ...cardHeaderBtn, opacity: row.offer.status === "drafted" ? 0.65 : 1 }}
              >
                <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  {isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                  <strong>{row.offer.parsed.productGroup}</strong>
                  <span style={tag}>{row.offer.parsed.quality}</span>
                  <span style={{ color: "var(--muted)" }}>
                    {row.offer.parsed.weightLbs.toLocaleString()} lbs @ ${row.offer.parsed.supplierPricePerLb.toFixed(4)}/lb
                  </span>
                </span>
                <span style={{ color: "var(--muted)", fontSize: 12 }}>
                  {row.offer.fromName || row.offer.fromAddress || "(unknown sender)"} · {row.candidates.length} buyers ·{" "}
                  {row.offer.status}
                </span>
              </button>

              {isOpen && (
                <div style={{ padding: "8px 16px 16px" }}>
                  <p style={{ color: "var(--muted)", fontSize: 13, marginBottom: 12 }}>
                    {row.offer.parsed.rawSummary || row.offer.bodyPreview}
                  </p>
                  {row.candidates.length === 0 ? (
                    <p style={{ color: "var(--muted)" }}>
                      No buyers match {row.offer.parsed.productGroup} + {row.offer.parsed.quality}.
                    </p>
                  ) : (
                    <table>
                      <thead>
                        <tr style={{ color: "var(--muted)", fontSize: 12 }}>
                          <th style={th}>Buyer</th>
                          <th style={th}>Quote-to</th>
                          <th style={{ ...th, textAlign: "right" }}>Mi</th>
                          <th style={{ ...th, textAlign: "right" }}>Frt $/lb</th>
                          <th style={{ ...th, textAlign: "right" }}>Margin $/lb</th>
                          <th style={{ ...th, textAlign: "right" }}>Final $/lb</th>
                          <th style={th}></th>
                        </tr>
                      </thead>
                      <tbody>
                        {row.candidates.map((c) => {
                          const margin = marginOverrides[row.offer.id]?.[c.buyer.id] ?? c.marginPerLb;
                          const finalPrice = row.offer.parsed.supplierPricePerLb + c.freightPerLb + margin;
                          return (
                            <tr key={c.buyer.id} style={tr}>
                              <td style={td}>{c.buyer.account_name.replace(/^\d+-/, "")}</td>
                              <td style={td}>{c.buyer.quote_to_city || c.buyer.account_city || "—"}</td>
                              <td style={{ ...td, textAlign: "right" }}>{c.miles}</td>
                              <td style={{ ...td, textAlign: "right" }}>${c.freightPerLb.toFixed(4)}</td>
                              <td style={{ ...td, textAlign: "right" }}>
                                <input
                                  type="number"
                                  step="0.005"
                                  value={margin}
                                  onChange={(e) => updateMargin(row.offer.id, c.buyer.id, parseFloat(e.target.value || "0"))}
                                  style={marginInput}
                                />
                              </td>
                              <td style={{ ...td, textAlign: "right", fontWeight: 600 }}>${finalPrice.toFixed(4)}</td>
                              <td style={{ ...td, textAlign: "right" }}>
                                <button onClick={() => generateDraft(row, c)} style={btnSecondary}>
                                  <ExternalLink size={12} /> Draft
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Shell>
  );
}

function Shell({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div style={{ minHeight: "100vh" }}>
      <header style={{ borderBottom: "1px solid var(--border)", padding: "12px 20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h1 style={{ fontSize: 18, fontWeight: 600 }}>Brighton Offers</h1>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>{right}</div>
      </header>
      <main style={{ maxWidth: 1280, margin: "0 auto", padding: "20px 20px 60px" }}>{children}</main>
      <style>{`.spin { animation: sp 1s linear infinite; } @keyframes sp { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

const btnPrimary: React.CSSProperties = {
  display: "inline-flex", alignItems: "center", gap: 8, padding: "10px 16px", borderRadius: 8,
  background: "var(--accent)", color: "#0a0d14", textDecoration: "none", fontWeight: 600,
};
const btnSecondary: React.CSSProperties = {
  display: "inline-flex", alignItems: "center", gap: 6, padding: "6px 10px", borderRadius: 6,
  background: "transparent", color: "var(--text)", border: "1px solid var(--border)", cursor: "pointer", fontSize: 13,
};
const btnGhost: React.CSSProperties = {
  display: "inline-flex", alignItems: "center", gap: 6, padding: "6px 10px", borderRadius: 6,
  background: "transparent", color: "var(--muted)", border: "1px solid transparent", cursor: "pointer", fontSize: 13,
};
const card: React.CSSProperties = { border: "1px solid var(--border)", borderRadius: 10, background: "var(--surface)" };
const cardHeaderBtn: React.CSSProperties = {
  width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center",
  padding: "14px 16px", background: "transparent", color: "var(--text)", border: 0, cursor: "pointer", textAlign: "left",
};
const tag: React.CSSProperties = {
  display: "inline-block", padding: "1px 8px", borderRadius: 999, background: "var(--border)",
  color: "var(--text)", fontSize: 11, fontWeight: 600,
};
const th: React.CSSProperties = { padding: "8px 6px", borderBottom: "1px solid var(--border)", textAlign: "left", fontWeight: 500 };
const td: React.CSSProperties = { padding: "8px 6px", borderBottom: "1px solid var(--border)", fontSize: 13 };
const tr: React.CSSProperties = {};
const marginInput: React.CSSProperties = {
  width: 96, padding: "4px 8px", borderRadius: 4, background: "var(--bg)",
  border: "1px solid var(--border)", textAlign: "right",
};
