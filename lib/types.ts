export type Category = 'men' | 'women' | 'unisex';

export interface Product {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: Category;
  price: number;
  discount_percent: number;
  image_url: string;
  gallery: string[];
  sizes: string[];
  colors: string[];
  tags: string[];
  stock: number;
  is_featured: boolean;
  is_trending: boolean;
  is_new: boolean;
  is_best_seller: boolean;
  is_active: boolean;
  created_at?: string;
  subcategory?: string | null;
  occasions?: string[];
  season?: string;
  rating?: number;
}

export interface CategoryTile {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  image_url: string;
}

export interface CartItem {
  id: string;
  user_id?: string;
  product_id: string;
  name: string;
  slug: string;
  image_url: string;
  unit_price: number;
  discount_percent: number;
  size: string;
  color: string;
  quantity: number;
}

export interface WishlistItem {
  id: string;
  product_id: string;
  name: string;
  slug: string;
  image_url: string;
  price: number;
  discount_percent: number;
}

export interface Address {
  id: string;
  full_name: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  pincode: string;
  is_default: boolean;
}

export type OrderStatus =
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';

export interface Order {
  id: string;
  status: OrderStatus;
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  coupon_code: string | null;
  payment_method: string;
  payment_status: string;
  ship_name: string;
  ship_phone: string;
  ship_line1: string;
  ship_line2: string | null;
  ship_city: string;
  ship_state: string;
  ship_pincode: string;
  created_at: string;
  order_items?: OrderItem[];
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  name: string;
  image_url: string;
  size: string;
  color: string;
  unit_price: number;
  quantity: number;
}

export interface Profile {
  id: string;
  email: string;
  display_name: string | null;
  phone: string | null;
  is_admin: boolean;
}

export interface Review {
  id: string;
  product_id: string;
  author_name: string;
  rating: number;
  comment: string;
  created_at: string;
}

export interface Coupon {
  code: string;
  discount_percent: number;
  description: string;
  is_active: boolean;
}

export const ORDER_STATUS_FLOW: OrderStatus[] = [
  'confirmed',
  'processing',
  'shipped',
  'out_for_delivery',
  'delivered',
];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  confirmed: 'Order Confirmed',
  processing: 'Processing',
  shipped: 'Shipped',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function finalPrice(price: number, discountPercent: number): number {
  return Math.round(price * (1 - discountPercent / 100));
}
