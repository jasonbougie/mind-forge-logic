const RATE_PER_MILE_PER_LB = 0.0006;

function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function stubMiles(origin: string, dest: string): number {
  if (origin.trim().toLowerCase() === dest.trim().toLowerCase()) return 0;
  return 75 + (hashString(`${origin}__${dest}`) % 2750);
}

async function googleMaps(origin: string, dest: string, apiKey: string): Promise<number | null> {
  const url = new URL("https://maps.googleapis.com/maps/api/distancematrix/json");
  url.searchParams.set("origins", origin);
  url.searchParams.set("destinations", dest);
  url.searchParams.set("units", "imperial");
  url.searchParams.set("key", apiKey);
  try {
    const r = await fetch(url, { cache: "no-store" });
    if (!r.ok) return null;
    const j = await r.json();
    const m = j?.rows?.[0]?.elements?.[0]?.distance?.value;
    if (typeof m !== "number") return null;
    return Math.round(m / 1609.344);
  } catch {
    return null;
  }
}

export async function getFreightQuote(
  origin: string | null | undefined,
  dest: string | null | undefined,
): Promise<{ miles: number; freightPerLb: number }> {
  if (!origin || !dest) return { miles: 0, freightPerLb: 0 };
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  let miles: number | null = null;
  if (apiKey) miles = await googleMaps(origin, dest, apiKey);
  if (miles == null) miles = stubMiles(origin, dest);
  return { miles, freightPerLb: miles * RATE_PER_MILE_PER_LB };
}
