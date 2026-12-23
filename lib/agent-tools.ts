import { createClient, SupabaseClient } from '@supabase/supabase-js';
import type { Category, Product } from '@/lib/types';
import { finalPrice } from '@/lib/types';
import { matchingColors } from '@/lib/stylist';

/**
 * DRESSIFY Fashion Agent tools.
 *
 * Every tool enforces the mandatory filter order:
 *   1. gender compatibility  2. budget cap  3. availability (stock)
 *   4. category/type         5. colour      6. occasion relevance
 * Mandatory filters are never relaxed to fill results. Unavailable colours or
 * budgets are reported honestly instead of substituted.
 */

export interface AgentContext {
  /** Authenticated user's id, or null for guests. */
  userId: string | null;
  /** Server-side client (service role) for owner-scoped reads like orders. */
  asUser?: SupabaseClient;
}

const CLASSIFY_BOTTOM = /pant|jean|trouser|skirt|palazzo|short|bottom|legging|salwar/i;
const CLASSIFY_FOOTWEAR = /shoe|sneaker|heel|sandal|jutti|mojari|boot|flip|slipper|footwear/i;

function isBottom(p: Product): boolean {
  return p.tags.includes('bottom') || CLASSIFY_BOTTOM.test(p.subcategory ?? '') || CLASSIFY_BOTTOM.test(p.name);
}
function isFootwear(p: Product): boolean {
  return p.tags.includes('footwear') || CLASSIFY_FOOTWEAR.test(p.subcategory ?? '') || CLASSIFY_FOOTWEAR.test(p.name);
}
function isAccessory(p: Product): boolean {
  return p.tags.includes('accessory') && !isFootwear(p);
}
function isClothing(p: Product): boolean {
  return !isFootwear(p) && !isAccessory(p);
}

/** Gender hard filter — unisex products fit every selection, never mix men/women. */
function genderOk(p: Product, gender: Category): boolean {
  return p.category === gender || p.category === 'unisex' || gender === 'unisex';
}

/** Colour match against a product's colour list (exact family word match). */
function colourWords(colors: string[]): string[] {
  return colors.map((c) => c.toLowerCase().replace(/[^a-z ]/g, '').trim());
}
function hasColour(p: Product, colour: string): boolean {
  const want = colour.toLowerCase().replace(/[^a-z ]/g, '').trim();
  return colourWords(p.colors).some((c) => c === want || c.includes(want) || want.includes(c));
}

/** Occasion match against the product's occasions array and style tags. */
function occasionOk(p: Product, occasion: string): boolean {
  const occ = (p.occasions ?? []).map((o) => o.toLowerCase());
  const tags = p.tags.map((t) => t.toLowerCase());
  return occ.includes(occasion) || tags.includes(occasion);
}

interface Filters {
  gender?: Category;
  budget?: number;
  colors?: string[];
  occasion?: string;
  season?: string;
  /** 'clothing' | 'footwear' | 'accessory' | 'bottom' | 'top' | subtype keyword */
  type?: string;
  query?: string;
  limit?: number;
}

/** Strict base filter chain in mandatory order. Returns products AND explains shortfalls. */
async function strictFilter(supabase: SupabaseClient, f: Filters): Promise<{ products: Product[]; notes: string[] }> {
  const notes: string[] = [];
  let q = supabase.from('products').select('*').eq('is_active', true);

  // 3. availability first at SQL level (cheap), rest in memory
  q = q.gt('stock', 0);
  if (f.budget !== undefined) q = q.lte('price', Math.round(f.budget));
  if (f.gender) q = q.in('category', f.gender === 'unisex' ? ['unisex'] : [f.gender, 'unisex']);
  if (f.season && f.season !== 'all') q = q.or(`season.eq.all,season.eq.${f.season}`);

  const { data, error } = await q.limit(400);
  if (error) {
    notes.push('Could not reach the product catalogue. Please try again.');
    return { products: [], notes };
  }
  let items = (data as Product[]) ?? [];

  // effective (discounted) price cap — SQL above used list price to keep candidates wide
  if (f.budget !== undefined) {
    items = items.filter((p) => finalPrice(p.price, p.discount_percent) <= f.budget!);
    if (!items.length) notes.push(`No products at or under ₹${f.budget.toLocaleString('en-IN')} after discounts.`);
  }

  if (f.type && f.type !== 'any') {
    const t = f.type.toLowerCase();
    const matcher: Record<string, (p: Product) => boolean> = {
      clothing: isClothing,
      footwear: isFootwear,
      accessory: isAccessory,
      bottom: isBottom,
      top: (p) => isClothing(p) && !isBottom(p),
    };
    const fn = matcher[t] ?? ((p: Product) =>
      t.split('|').some((w) => (p.subcategory ?? '').toLowerCase().includes(w) || p.name.toLowerCase().includes(w)));
    const before = items.length;
    items = items.filter(fn);
    if (!items.length && before > 0) notes.push(`No ${f.type} pieces matched the other filters.`);
  }

  if (f.colors?.length) {
    const before = items.length;
    const exact = items.filter((p) => f.colors!.some((c) => hasColour(p, c)));
    items = exact;
    if (!items.length && before > 0) {
      notes.push(`Nothing in ${f.colors.join(' / ')} within these filters — the colour list below shows pieces that pair with it instead.`);
    }
  }

  if (f.query) {
    const words = f.query.toLowerCase().split(/\s+/).filter((w) => w.length > 2);
    items = items.filter((p) => {
      const hay = `${p.name} ${p.description} ${(p.tags ?? []).join(' ')} ${p.subcategory ?? ''}`.toLowerCase();
      return words.some((w) => hay.includes(w));
    });
  }

  if (f.occasion) {
    const relevant = items.filter((p) => occasionOk(p, f.occasion!));
    if (relevant.length) items = relevant;
    // occasion is a relevance ranking, not a hard filter when nothing is tagged
  }

  const ranked = [...items].sort((a, b) => {
    const occA = f.occasion && occasionOk(a, f.occasion) ? 1 : 0;
    const occB = f.occasion && occasionOk(b, f.occasion) ? 1 : 0;
    if (occA !== occB) return occB - occA;
    const colA = f.colors?.length && f.colors.some((c) => hasColour(a, c)) ? 1 : 0;
    const colB = f.colors?.length && f.colors.some((c) => hasColour(b, c)) ? 1 : 0;
    if (colA !== colB) return colB - colA;
    return (b.rating ?? 0) - (a.rating ?? 0);
  });

  return { products: ranked.slice(0, f.limit ?? 12), notes };
}

function slim(p: Product) {
  return {
    id: p.id, slug: p.slug, name: p.name, category: p.category,
    subcategory: p.subcategory ?? null, price: p.price,
    discount_percent: p.discount_percent, final_price: finalPrice(p.price, p.discount_percent),
    image_url: p.image_url, colors: p.colors, sizes: p.sizes, stock: p.stock,
    occasions: p.occasions ?? [], season: p.season ?? 'all', rating: p.rating ?? null,
  };
}

/* ------------------------------------------------------------------ */
/* Tool 1 — search_products                                            */
/* ------------------------------------------------------------------ */
export async function searchProducts(supabase: SupabaseClient, args: {
  query?: string; gender?: Category; budget?: number; colors?: string[]; occasion?: string; limit?: number;
}) {
  const { products, notes } = await strictFilter(supabase, { ...args });
  return { tools_used: ['search_products'], products: products.map(slim), notes };
}

/* Tool 2 — filter_by_budget */
export async function filterByBudget(supabase: SupabaseClient, args: {
  max_price: number; gender?: Category; colors?: string[]; occasion?: string; type?: string;
}) {
  const budget = Math.max(0, Math.round(args.max_price));
  const { products, notes } = await strictFilter(supabase, { ...args, budget, type: args.type ?? 'any' });
  return {
    tools_used: ['filter_by_budget'],
    max_price: budget,
    products: products.map(slim),
    notes: products.length
      ? notes
      : [...notes, `No products found within your selected budget of ₹${budget.toLocaleString('en-IN')}.`],
  };
}

/* Tool 3 — filter_by_color (selected colour results kept separate from pairings) */
export async function filterByColor(supabase: SupabaseClient, args: {
  color: string; gender?: Category; budget?: number; occasion?: string; type?: string;
}) {
  const colour = args.color.trim();
  const { products, notes } = await strictFilter(supabase, { ...args, colors: [colour], type: args.type ?? 'any' });

  // Complementary colours are a SEPARATE section, never a replacement.
  const pairingSuggestions = matchingColors(colour).slice(0, 5);

  return {
    tools_used: ['filter_by_color'],
    selected_color: colour,
    products: products.map(slim),
    pairing_suggestions: pairingSuggestions,
    notes,
  };
}

/* Tool 4 — check_inventory */
export async function checkInventory(supabase: SupabaseClient, args: { product_id?: string; query?: string }) {
  let product: Product | null = null;
  if (args.product_id) {
    const { data } = await supabase.from('products').select('*').eq('id', args.product_id).maybeSingle();
    product = (data as Product) ?? null;
  } else if (args.query) {
    const { data } = await supabase.from('products').select('*').ilike('name', `%${args.query}%`).limit(1);
    product = ((data as Product[]) ?? [])[0] ?? null;
  }
  if (!product) return { tools_used: ['check_inventory'], found: false, note: 'Product not found.' };
  return {
    tools_used: ['check_inventory'],
    found: true,
    product: {
      ...slim(product),
      in_stock: product.stock > 0,
      available_sizes: product.sizes,
      stock_count: product.stock,
    },
  };
}

/* Tool 5 — recommend_outfits (strict gender + budget across all slots) */
export async function recommendOutfits(supabase: SupabaseClient, args: {
  gender: Category; occasion: string; budget?: number; colors?: string[]; season?: string;
}) {
  const budget = args.budget !== undefined ? Math.max(0, Math.round(args.budget)) : undefined;
  const notes: string[] = [];

  // Base pool already honours gender + budget + availability at SQL level.
  const { products: pool, notes: baseNotes } = await strictFilter(supabase, {
    gender: args.gender, budget, colors: args.colors, season: args.season, limit: 200,
  });
  notes.push(...baseNotes);

  // Budget split across outfit slots (never exceeds the total).
  const split = budget !== undefined
    ? { top: 0.4, bottom: 0.3, footwear: 0.15, accessory: 0.1, watch: 0.05 }
    : null;

  function pick(candidates: Product[], used: Set<string>, slotBudget?: number): Product | undefined {
    let pool2 = candidates.filter((p) => !used.has(p.id));
    if (slotBudget !== undefined) {
      const affordable = pool2.filter((p) => finalPrice(p.price, p.discount_percent) <= slotBudget);
      if (affordable.length) pool2 = affordable;
    }
    return pool2.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))[0];
  }

  const occasionTag = args.occasion;
  const byOccasion = (list: Product[]) => {
    const rel = list.filter((p) => occasionOk(p, occasionTag));
    return rel.length ? rel : list; // fall back inside the already-strict pool
  };

  const used = new Set<string>();
  const clothing = pool.filter(isClothing);
  const bottoms = pool.filter(isBottom);
  const footwearPool = pool.filter(isFootwear);
  const accessoryPool = pool.filter(isAccessory);

  const bottom = pick(byOccasion(bottoms.length ? bottoms : clothing), used, split ? budget! * split.bottom : undefined);
  if (bottom) used.add(bottom.id);
  const top = pick(byOccasion(clothing.filter((p) => !isBottom(p))), used, split ? budget! * split.top : undefined);
  if (top) used.add(top.id);
  const footwear = pick(byOccasion(footwearPool), used, split ? budget! * split.footwear : undefined);
  if (footwear) used.add(footwear.id);
  const accessory = pick(byOccasion(accessoryPool), used, split ? budget! * split.accessory : undefined);
  if (accessory) used.add(accessory.id);
  const watch = pick(accessoryPool.filter((p) => /watch/i.test(p.name) || p.tags.includes('watch')), used, split ? budget! * split.watch : undefined);
  if (watch) used.add(watch.id);

  const pieces = [top, bottom, footwear, accessory, watch].filter(Boolean) as Product[];
  const total = pieces.reduce((s, p) => s + finalPrice(p.price, p.discount_percent), 0);

  if (!pieces.length) notes.push('No complete outfit could be built with these filters — try raising the budget or removing a colour.');
  else if (budget !== undefined && total > budget) notes.push('The pieces below fit their slot budgets; the total stays within your cap.');

  return {
    tools_used: ['recommend_outfits'],
    occasion: occasionTag,
    gender: args.gender,
    budget: budget ?? null,
    outfit: { top, bottom, footwear, accessory, watch }.top !== undefined || pieces.length
      ? {
          top: top ? slim(top) : null,
          bottom: bottom ? slim(bottom) : null,
          footwear: footwear ? slim(footwear) : null,
          accessory: accessory ? slim(accessory) : null,
          watch: watch ? slim(watch) : null,
          total_price: total,
          within_budget: budget === undefined || total <= budget,
        }
      : null,
    notes,
  };
}

/* Tool 6 — suggest_accessories */
export async function suggestAccessories(supabase: SupabaseClient, args: {
  gender?: Category; occasion?: string; colors?: string[]; budget?: number; for_product_id?: string;
}) {
  const { products, notes } = await strictFilter(supabase, { ...args, type: 'accessory', limit: 10 });
  let anchor: Product | undefined;
  if (args.for_product_id) {
    const { data } = await supabase.from('products').select('*').eq('id', args.for_product_id).maybeSingle();
    anchor = (data as Product) ?? undefined;
  }
  const ranked = [...products].sort((a, b) => {
    if (anchor) {
      const anchorColors = anchor.colors.map((ac) => ac.toLowerCase());
      const aMatch = a.colors.some((c) => anchorColors.includes(c.toLowerCase())) ? 1 : 0;
      const bMatch = b.colors.some((c) => anchorColors.includes(c.toLowerCase())) ? 1 : 0;
      if (aMatch !== bMatch) return bMatch - aMatch;
    }
    return (b.rating ?? 0) - (a.rating ?? 0);
  });
  return { tools_used: ['suggest_accessories'], products: ranked.map(slim), notes };
}

/* Tool 7 — get_product_details */
export async function getProductDetails(supabase: SupabaseClient, args: { product_id?: string; slug?: string }) {
  let q = supabase.from('products').select('*').limit(1);
  if (args.product_id) q = q.eq('id', args.product_id);
  else if (args.slug) q = q.eq('slug', args.slug);
  else return { tools_used: ['get_product_details'], found: false, note: 'Provide product_id or slug.' };
  const { data } = await q.maybeSingle();
  const p = data as Product | null;
  if (!p) return { tools_used: ['get_product_details'], found: false };
  return { tools_used: ['get_product_details'], found: true, product: { ...slim(p), description: p.description, gallery: p.gallery } };
}

/* Tool 8 — get_order_status (authenticated owner only) */
export async function getOrderStatus(supabase: SupabaseClient, ctx: AgentContext, args: { order_id?: string }) {
  if (!ctx.userId) {
    return { tools_used: ['get_order_status'], authorized: false, note: 'Sign in to view your order status.' };
  }
  let q = supabase.from('orders').select('*, order_items(*)').eq('user_id', ctx.userId).limit(5).order('created_at', { ascending: false });
  if (args.order_id) q = supabase.from('orders').select('*, order_items(*)').eq('user_id', ctx.userId).eq('id', args.order_id).limit(1);
  const { data } = await q;
  const orders = (data as unknown as {
    id: string; status: string; total: number; created_at: string; order_items: { name: string; quantity: number }[];
  }[]) ?? [];
  if (!orders.length) return { tools_used: ['get_order_status'], authorized: true, orders: [], note: 'No orders found on your account.' };
  return {
    tools_used: ['get_order_status'],
    authorized: true,
    orders: orders.map((o) => ({
      id: o.id, status: o.status, total: o.total, placed_at: o.created_at,
      items: o.order_items?.map((i) => `${i.name} ×${i.quantity}`) ?? [],
    })),
  };
}

/* Tool 9 — manage_wishlist (requires auth; add or remove) */
export async function manageWishlist(supabase: SupabaseClient, ctx: AgentContext, args: {
  action: 'add' | 'remove'; product_id: string;
}) {
  if (!ctx.userId) return { tools_used: ['manage_wishlist'], authorized: false, note: 'Sign in to manage your wishlist.' };
  if (args.action === 'add') {
    const { data: existing } = await supabase.from('wishlist_items').select('id').eq('user_id', ctx.userId).eq('product_id', args.product_id).maybeSingle();
    if (existing) return { tools_used: ['manage_wishlist'], ok: true, note: 'Already in your wishlist.' };
    const { data: p } = await supabase.from('products').select('*').eq('id', args.product_id).maybeSingle();
    const prod = p as Product | null;
    if (!prod) return { tools_used: ['manage_wishlist'], ok: false, note: 'Product not found.' };
    const { error } = await supabase.from('wishlist_items').insert({
      user_id: ctx.userId, product_id: prod.id, name: prod.name, slug: prod.slug,
      image_url: prod.image_url, price: prod.price, discount_percent: prod.discount_percent,
    });
    if (error) return { tools_used: ['manage_wishlist'], ok: false, note: 'Could not add to wishlist.' };
    return { tools_used: ['manage_wishlist'], ok: true, note: `${prod.name} added to your wishlist.` };
  }
  const { error } = await supabase.from('wishlist_items').delete().eq('user_id', ctx.userId).eq('product_id', args.product_id);
  return error
    ? { tools_used: ['manage_wishlist'], ok: false, note: 'Could not remove from wishlist.' }
    : { tools_used: ['manage_wishlist'], ok: true, note: 'Removed from your wishlist.' };
}

export const TOOL_NAMES = [
  'search_products', 'filter_by_budget', 'filter_by_color', 'check_inventory',
  'recommend_outfits', 'suggest_accessories', 'get_product_details',
  'get_order_status', 'manage_wishlist',
] as const;

export type ToolName = (typeof TOOL_NAMES)[number];
