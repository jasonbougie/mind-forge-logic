// Freight cost stub. Real implementation will hit Scott's broker API.
// For now: pseudo-distance from a stable hash of "Origin -> Destination" plus
// a per-mile cost. Same input always returns the same number, so the UI
// behaves consistently while the real API is wired up.

const RATE_PER_MILE_PER_LB = 0.0006; // ~$0.60 / mile / 1000 lbs

function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function estimateMiles(origin: string | null | undefined, dest: string | null | undefined): number {
  if (!origin || !dest) return 0;
  if (origin.trim().toLowerCase() === dest.trim().toLowerCase()) return 0;
  // 75 .. 2825 mile range, deterministic per pair
  return 75 + (hashString(`${origin}__${dest}`) % 2750);
}

export function freightPerLb(miles: number): number {
  return miles * RATE_PER_MILE_PER_LB;
}

export function getFreightQuote(origin: string | null | undefined, dest: string | null | undefined) {
  const miles = estimateMiles(origin, dest);
  return { miles, freightPerLb: freightPerLb(miles) };
}
