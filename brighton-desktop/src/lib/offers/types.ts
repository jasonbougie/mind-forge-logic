export type Buyer = {
  id: number;
  account_name: string;
  account_city: string | null;
  quote_to_city: string | null;
  owner: string | null;
  product_groups: string[];
  quality_tiers: string[];
};

export type Supplier = {
  id: number;
  account_name: string;
  account_city: string | null;
  quote_to_city: string | null;
  supplier_status: string | null;
};

export type ParsedOffer = {
  productGroup: string;
  quality: string;
  weightLbs: number;
  supplierPricePerLb: number;
  supplierCityHint: string | null;
  rawSummary: string;
};

export type Offer = {
  id: string;
  messageId: string;
  receivedAt: string;
  fromName: string | null;
  fromAddress: string | null;
  subject: string | null;
  bodyPreview: string;
  parsed: ParsedOffer;
  supplierId: number | null;
  status: "pending" | "drafted" | "skipped";
  createdAt: string;
};

export type CandidateBuyer = {
  buyer: Buyer;
  miles: number;
  freightPerLb: number;
  marginPerLb: number;
  finalPricePerLb: number;
};
