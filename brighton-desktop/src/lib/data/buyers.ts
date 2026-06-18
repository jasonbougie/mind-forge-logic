import buyersJson from "../../../data/buyers.json";
import suppliersJson from "../../../data/suppliers.json";
import type { Buyer, Supplier } from "../offers/types";

export const buyers: Buyer[] = buyersJson as Buyer[];
export const suppliers: Supplier[] = suppliersJson as Supplier[];

export function findSupplierByCityHint(hint: string | null | undefined): Supplier | null {
  if (!hint) return null;
  const h = hint.trim().toLowerCase();
  return (
    suppliers.find((s) => (s.account_city || "").toLowerCase() === h) ||
    suppliers.find((s) => (s.quote_to_city || "").toLowerCase() === h) ||
    suppliers.find((s) => s.account_name.toLowerCase().includes(h)) ||
    null
  );
}
