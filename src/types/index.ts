export type Role = "admin" | "editor" | "viewer";

export interface User {
  id: string;
  name: string;
  email: string;
  password: string;
  role: Role;
  createdAt: string;
  isActive: boolean;
}

export interface UserSession {
  id: string;
  name: string;
  email: string;
  role: Role;
  token?: string;
}

export interface ProductFeature {
  id?: number;
  feature: string;
  feature_en: string;
  sort_order?: number;
}

export interface ProductSpecification {
  id?: number;
  spec_key: string;
  spec_value: string;
  sort_order?: number;
}

export interface InformationItem {
  id: number;
  image: string;
  title_mn: string;
  title_en: string;
  description_mn: string;
  description_en: string;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
}

export interface Category {
  id: string;
  order: number;
  name: string;
  nameEn: string;
  slug: string;
  description?: string;
  descriptionEn?: string;
  icon?: string;
}

export interface Product {
  id: number;
  brand: string;
  category_id?: string;
  name: string;
  name_en: string;
  description: string;
  description_en: string;
  image: string;
  brochure?: string;
  is_featured?: boolean;
  is_new?: boolean;
  has_warranty?: boolean;
  features?: ProductFeature[];
  specifications?: ProductSpecification[];
  created_at?: string;
  updated_at?: string;
}

export type StockOrigin = "DOMESTIC" | "IMPORTED";
export type StockOrgType = "PHARMACY" | "SUPPLIER" | "FACTORY";

export interface StockRow {
  id: number;
  product_id: number;
  product_name: string;
  brand: string;
  batch_no: string;
  barcode: string;
  registration_no: string;
  quantity: number;
  unit_price: number;
  origin: StockOrigin;
  expiry_date: string | null;
  manufacture_date: string | null;
  branch_no: string;
}

export interface StockSubmission {
  id: number;
  balance_date: string;
  idempotency_key: string;
  remote_batch_id: number | null;
  status: string;
  row_total: number;
  message: string;
  created_at: string;
}

export type InquiryType = "product" | "service" | "contact";

export interface ProductInquiry {
  id: number;
  organization_name: string;
  phone: string;
  email: string;
  product_name: string;
  product_id: number | null;
  brand: string;
  requirements: string;
  inquiry_type: InquiryType;
  is_read: boolean;
  created_at: string;
}
