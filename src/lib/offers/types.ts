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

export type Offer = {
  supplierId: number | null;
  supplierLabel: string;
  productGroup: string;
  quality: string;
  weightLbs: number;
  supplierPricePerLb: number;
};

export type CandidateBuyer = {
  buyer: Buyer;
  miles: number;
  freightPerLb: number;
  marginPerLb: number;
  finalPricePerLb: number;
};
