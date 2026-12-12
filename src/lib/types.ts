export type ProjectStatus =
  | "Draft"
  | "Sent"
  | "Revisi"
  | "Approved"
  | "DP 50%"
  | "Lunas";

export interface CompanyProfile {
  id: number;
  brand_name: string;
  legal_name: string;
  logo_url: string;
  bank_name: string;
  bank_account: string;
  bank_holder: string;
  default_org_fee_pct: number;
  default_ppn_pct: number;
  default_terms: string[];
}

export interface Client {
  id: number;
  name: string;
  pic_name: string;
  phone: string;
  email: string;
  address: string;
  notes: string;
  created_at: string;
  project_count?: number;
}

export interface Project {
  id: number;
  client_id: number;
  client_name?: string;
  name: string;
  status: ProjectStatus;
  notes: string;
  created_at: string;
  quotation_count?: number;
  total_value?: number;
}

export interface QuotationItem {
  id: number;
  category_id: number;
  parent_id: number | null;
  sort_order: number;
  name: string;
  spec: string;
  qty: number;
  qty_unit: string;
  duration: number;
  duration_unit: string;
  unit_price: number;
  is_by_client: boolean;
  is_included: boolean;
  client_label: string;
  sub_items?: QuotationItem[];
}

export interface QuotationCategory {
  id: number;
  quotation_id: number;
  sort_order: number;
  name: string;
  show_qty_total: boolean;
  items: QuotationItem[];
}

export interface Quotation {
  id: number;
  project_id: number;
  project_name?: string;
  client_id?: number;
  client_name?: string;
  quote_number: string;
  city: string;
  event_date: string;
  venue: string;
  status: ProjectStatus;
  org_fee_pct: number;
  ppn_pct: number;
  terms: string[];
  created_at: string;
  updated_at: string;
  categories?: QuotationCategory[];
}

export interface CatalogItem {
  id: number;
  category_name: string;
  name: string;
  spec: string;
  qty: number;
  qty_unit: string;
  duration: number;
  duration_unit: string;
  unit_price: number;
  sub_items: { name: string; spec: string; qty: number; qty_unit: string }[];
}

export interface Talent {
  id: number;
  name: string;
  city: string;
  category: string;
  notes: string;
}

export function calcItemPrice(item: Pick<QuotationItem, "qty" | "duration" | "unit_price" | "is_by_client" | "is_included">): number {
  if (item.is_by_client || item.is_included) return 0;
  return (item.qty || 0) * (item.duration || 0) * (item.unit_price || 0);
}

export function calcCategorySubtotal(cat: QuotationCategory): number {
  let sum = 0;
  for (const item of cat.items) {
    sum += calcItemPrice(item);
    if (item.sub_items) {
      for (const sub of item.sub_items) {
        sum += calcItemPrice(sub);
      }
    }
  }
  return sum;
}

export function calcQuotationTotals(q: { categories?: QuotationCategory[]; org_fee_pct: number; ppn_pct: number }) {
  const subtotal = (q.categories || []).reduce((acc, cat) => acc + calcCategorySubtotal(cat), 0);
  const orgFee = Math.round(subtotal * ((q.org_fee_pct || 0) / 100));
  const grandTotalBeforeTax = subtotal + orgFee;
  const ppn = Math.round(grandTotalBeforeTax * ((q.ppn_pct || 0) / 100));
  const grandTotal = grandTotalBeforeTax + ppn;
  return { subtotal, orgFee, grandTotalBeforeTax, ppn, grandTotal };
}

export function formatRp(val: number): string {
  return new Intl.NumberFormat("id-ID").format(Math.round(val));
}
