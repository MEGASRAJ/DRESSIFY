import type { Product } from '@/lib/types';

export interface StylePrefs {
  gender: 'women' | 'men' | 'unisex';
  style: 'ethnic' | 'western' | 'street' | 'minimal';
  colors: string[];
  occasion: string;
  budget: number;
  season?: string;
  clothingType?: string;
}

export interface Outfit {
  top?: Product;
  bottom?: Product;
  footwear?: Product;
  accessory?: Product;
  watch?: Product;
  score: number;
}

export const OCCASIONS = [
  { id: 'college', label: 'College', style: 'street' as const, weather: 'all', intensity: 1 },
  { id: 'college-farewell', label: 'College Farewell', style: 'western' as const, weather: 'all', intensity: 2 },
  { id: 'office', label: 'Office', style: 'minimal' as const, weather: 'all', intensity: 1 },
  { id: 'job-interview', label: 'Job Interview', style: 'minimal' as const, weather: 'all', intensity: 2 },
  { id: 'wedding', label: 'Wedding', style: 'ethnic' as const, weather: 'all', intensity: 3 },
  { id: 'reception', label: 'Reception', style: 'western' as const, weather: 'evening', intensity: 3 },
  { id: 'birthday-party', label: 'Birthday Party', style: 'western' as const, weather: 'all', intensity: 2 },
  { id: 'engagement', label: 'Engagement', style: 'ethnic' as const, weather: 'all', intensity: 3 },
  { id: 'date-night', label: 'Date Night', style: 'western' as const, weather: 'evening', intensity: 2 },
  { id: 'festival', label: 'Festival', style: 'ethnic' as const, weather: 'all', intensity: 2 },
  { id: 'family-function', label: 'Family Function', style: 'ethnic' as const, weather: 'all', intensity: 2 },
  { id: 'business-meeting', label: 'Business Meeting', style: 'minimal' as const, weather: 'all', intensity: 2 },
  { id: 'beach-party', label: 'Beach Party', style: 'western' as const, weather: 'summer', intensity: 1 },
  { id: 'casual-outing', label: 'Casual Outing', style: 'street' as const, weather: 'all', intensity: 1 },
  { id: 'travel', label: 'Travel', style: 'street' as const, weather: 'all', intensity: 1 },
  { id: 'gym', label: 'Gym', style: 'street' as const, weather: 'all', intensity: 1 },
  { id: 'sports', label: 'Sports', style: 'street' as const, weather: 'all', intensity: 1 },
  { id: 'photoshoot', label: 'Photoshoot', style: 'western' as const, weather: 'all', intensity: 3 },
  { id: 'graduation', label: 'Graduation', style: 'western' as const, weather: 'all', intensity: 2 },
  { id: 'traditional-events', label: 'Traditional Events', style: 'ethnic' as const, weather: 'all', intensity: 2 },
];

/* ---------------- Colour harmony engine (rule-based fallback) ---------------- */

interface ColorRule {
  hex: string;
  family: string;
  pairsWith: string[];
}

const COLOR_RULES: Record<string, ColorRule> = {
  green: { hex: '#2E5C3F', family: 'green', pairsWith: ['Black', 'Beige', 'Cream', 'White', 'Navy', 'Dark Blue'] },
  navy: { hex: '#222C4E', family: 'blue', pairsWith: ['Cream', 'Grey', 'White', 'Beige', 'Sky Blue'] },
  blue: { hex: '#2757A8', family: 'blue', pairsWith: ['White', 'Black', 'Beige', 'Cream', 'Grey'] },
  'sky-blue': { hex: '#87B5E0', family: 'blue', pairsWith: ['Navy', 'White', 'Beige', 'Grey'] },
  white: { hex: '#FFFFFF', family: 'neutral', pairsWith: ['Black', 'Navy', 'Grey', 'Olive Green', 'Blue', 'Beige'] },
  ivory: { hex: '#F5F0E6', family: 'neutral', pairsWith: ['Black', 'Brown', 'Maroon', 'Gold', 'Teal'] },
  cream: { hex: '#F3EDE3', family: 'neutral', pairsWith: ['Navy', 'Brown', 'Olive Green', 'Maroon'] },
  black: { hex: '#111110', family: 'neutral', pairsWith: ['White', 'Sky Blue', 'Olive Green', 'Pink', 'Beige', 'Red'] },
  grey: { hex: '#8A8A8A', family: 'neutral', pairsWith: ['White', 'Black', 'Navy', 'Pink', 'Maroon'] },
  beige: { hex: '#D6C4A6', family: 'neutral', pairsWith: ['White', 'Navy', 'Brown', 'Olive Green', 'Black'] },
  brown: { hex: '#6B4A2E', family: 'earth', pairsWith: ['Ivory', 'Cream', 'Beige', 'Teal', 'Sky Blue'] },
  tan: { hex: '#C2A982', family: 'earth', pairsWith: ['White', 'Ivory', 'Navy', 'Teal'] },
  maroon: { hex: '#5E2222', family: 'red', pairsWith: ['Ivory', 'Gold', 'Cream', 'Beige'] },
  red: { hex: '#C0282C', family: 'red', pairsWith: ['Black', 'White', 'Navy', 'Beige'] },
  crimson: { hex: '#B03040', family: 'red', pairsWith: ['Black', 'Ivory', 'Gold'] },
  pink: { hex: '#E8A0B4', family: 'pink', pairsWith: ['Navy', 'White', 'Grey', 'Teal', 'Denim'] },
  'rose-pink': { hex: '#DFA8B3', family: 'pink', pairsWith: ['Navy', 'Ivory', 'Teal'] },
  purple: { hex: '#6B3FA0', family: 'purple', pairsWith: ['Ivory', 'Grey', 'Cream', 'Black'] },
  violet: { hex: '#7B4FA6', family: 'purple', pairsWith: ['Ivory', 'Cream', 'Navy'] },
  yellow: { hex: '#E8C228', family: 'warm', pairsWith: ['Grey', 'Navy', 'White', 'Black'] },
  mustard: { hex: '#D4A017', family: 'warm', pairsWith: ['Navy', 'Ivory', 'Brown', 'White'] },
  orange: { hex: '#E07020', family: 'warm', pairsWith: ['Navy', 'White', 'Teal', 'Black'] },
  rust: { hex: '#A64B2A', family: 'warm', pairsWith: ['Ivory', 'Cream', 'Navy', 'Teal'] },
  teal: { hex: '#17707A', family: 'cool', pairsWith: ['Ivory', 'Cream', 'Black', 'Gold', 'White'] },
  'olive-green': { hex: '#6B6B3A', family: 'green', pairsWith: ['White', 'Cream', 'Beige', 'Black', 'Tan'] },
  sage: { hex: '#9CAF88', family: 'green', pairsWith: ['Ivory', 'White', 'Brown', 'Black'] },
  gold: { hex: '#C9A227', family: 'warm', pairsWith: ['Ivory', 'Black', 'Maroon', 'Teal'] },
  silver: { hex: '#C0C0C0', family: 'neutral', pairsWith: ['Black', 'Navy', 'White', 'Charcoal'] },
  charcoal: { hex: '#3A3A38', family: 'neutral', pairsWith: ['White', 'Ivory', 'Sky Blue', 'Pink'] },
  onyx: { hex: '#16161A', family: 'neutral', pairsWith: ['White', 'Ivory', 'Grey', 'Silver'] },
};

function ruleFor(color: string): ColorRule | undefined {
  const key = color.toLowerCase().replace(/[^a-z-]/g, '');
  if (COLOR_RULES[key]) return COLOR_RULES[key];
  const partial = Object.keys(COLOR_RULES).find((k) => key.includes(k) || k.includes(key));
  return partial ? COLOR_RULES[partial] : undefined;
}

export function matchingColors(color: string): string[] {
  return ruleFor(color)?.pairsWith ?? ['White', 'Black', 'Beige'];
}

export function areColorsCompatible(a: string, b: string): boolean {
  const rule = ruleFor(a);
  if (!rule) return true;
  const bl = b.toLowerCase();
  return rule.pairsWith.some((p) => bl.includes(p.toLowerCase()) || p.toLowerCase().includes(bl));
}

export function colorHex(color: string): string {
  return ruleFor(color)?.hex ?? '#CCC';
}

/* ---------------- Product classification ---------------- */

const ACCESSORY_SUBTYPES = ['watch', 'sunglasses', 'belt', 'bag', 'scarf', 'wallet', 'cap', 'hat', 'tie', 'socks', 'bracelet', 'chain', 'earrings', 'necklace'];

export function isFootwear(p: Product) {
  return p.tags.includes('footwear');
}
export function isPureAccessory(p: Product) {
  return p.tags.includes('accessory') && !p.tags.includes('footwear');
}
export function isBottom(p: Product) {
  return p.tags.includes('bottom') || /pant|jean|trouser|skirt|palazzo|short/i.test(p.name);
}

function subtype(p: Product): string {
  const found = ACCESSORY_SUBTYPES.find((s) => p.tags.includes(s));
  if (found) return found;
  if (isFootwear(p)) return 'footwear';
  if (/earring|necklace|bracelet|chain|jewe/i.test(p.name)) return 'jewellery';
  if (/bag|tote|clutch/i.test(p.name)) return 'bag';
  return 'accessory';
}

/* ---------------- Scoring ---------------- */

const SEASON_TAGS: Record<string, string[]> = {
  summer: ['summer', 'linen', 'cotton'],
  winter: ['winter', 'hoodie', 'flannel', 'fleece'],
  autumn: ['autumn', 'flannel', 'corduroy'],
  spring: ['floral', 'pastel', 'summer'],
  all: [],
};

function slotScore(p: Product, prefs: StylePrefs): number {
  let score = 0;
  const tags = p.tags.map((t) => t.toLowerCase());
  const colors = p.colors.map((c) => c.toLowerCase().replace(/[^a-z]/g, ''));
  const occ = OCCASIONS.find((o) => o.id === prefs.occasion);

  if (p.category === prefs.gender) score += 4;
  else if (p.category === 'unisex') score += 1.5;

  if (tags.includes(prefs.style)) score += 3;
  if (occ && tags.includes(occ.id)) score += 4;
  if (tags.includes(prefs.occasion)) score += 4;

  const legacyMap: Record<string, string> = {
    casual: 'casual', work: 'work', party: 'party', festive: 'festive',
    wedding: 'wedding', dayevent: 'dayevent',
  };
  if (legacyMap[prefs.occasion] && tags.includes(legacyMap[prefs.occasion])) score += 3;

  if (prefs.season && SEASON_TAGS[prefs.season]?.some((t) => tags.includes(t))) score += 2;

  if (prefs.clothingType) {
    const ct = prefs.clothingType.toLowerCase();
    if (p.name.toLowerCase().includes(ct) || tags.includes(ct)) score += 3;
  }

  const compatible = prefs.colors.filter((c) => colors.some((pc) => areColorsCompatible(c, pc)));
  if (prefs.colors.length) {
    const exact = prefs.colors.filter((c) => colors.some((pc) => pc.includes(c.toLowerCase().replace(/[^a-z]/g, ''))));
    score += exact.length * 2.5 + compatible.length * 0.5;
  }

  const effective = Math.round(p.price * (1 - p.discount_percent / 100));
  if (effective <= prefs.budget) score += 2;
  if (p.is_best_seller) score += 1;
  if (p.is_trending) score += 0.5;
  if (p.stock <= 0) score -= 10;
  return score;
}

function pickBest(candidates: Product[], prefs: StylePrefs, used: Set<string>, budgetLeft?: number): Product | undefined {
  let pool = candidates.filter((p) => !used.has(p.id));
  if (budgetLeft !== undefined) {
    const affordable = pool.filter((p) => finalPriceOf(p) <= budgetLeft);
    if (affordable.length) pool = affordable;
  }
  const scored = pool
    .map((p) => ({ p, s: slotScore(p, prefs) }))
    .sort((a, b) => b.s - a.s);
  return scored[0]?.p;
}

export function finalPriceOf(p: Product): number {
  return Math.round(p.price * (1 - p.discount_percent / 100));
}

/* ---------------- Outfit assembly ---------------- */

export function buildOutfit(products: Product[], prefs: StylePrefs, totalBudget?: number): Outfit {
  const active = products.filter((p) => p.is_active && p.stock > 0);
  const used = new Set<string>();

  // Split total budget across slots when planning a full look.
  let budgetLeft = totalBudget;
  const spend = (spent: number) => { if (budgetLeft !== undefined) budgetLeft -= spent; };

  const footwear = pickBest(active.filter(isFootwear), prefs, used, budgetLeft ? budgetLeft * 0.25 : undefined);
  if (footwear) { used.add(footwear.id); spend(finalPriceOf(footwear)); }

  const accessory = pickBest(active.filter((p) => isPureAccessory(p) && ['jewellery', 'bag', 'scarf', 'accessory'].includes(subtype(p))), prefs, used, budgetLeft ? budgetLeft * 0.3 : undefined);
  if (accessory) { used.add(accessory.id); spend(finalPriceOf(accessory)); }

  const watch = pickBest(active.filter((p) => subtype(p) === 'watch'), prefs, used, budgetLeft ? budgetLeft * 0.25 : undefined);
  if (watch) { used.add(watch.id); spend(finalPriceOf(watch)); }

  const bottom = pickBest(active.filter((p) => isBottom(p)), prefs, used, budgetLeft ? budgetLeft * 0.4 : undefined);
  if (bottom) { used.add(bottom.id); spend(finalPriceOf(bottom)); }

  const top = pickBest(active.filter((p) => !isBottom(p) && !isFootwear(p) && !isPureAccessory(p)), prefs, used, budgetLeft);
  if (top) { used.add(top.id); spend(finalPriceOf(top)); }

  const picked = [top, bottom, footwear, accessory, watch].filter(Boolean) as Product[];
  const score = picked.reduce((s, p) => s + slotScore(p, prefs), 0);
  return { top, bottom, footwear, accessory, watch, score };
}

export function recommendProducts(products: Product[], prefs: StylePrefs, limit = 8): Product[] {
  return products
    .filter((p) => p.is_active)
    .map((p) => ({ p, s: slotScore(p, prefs) }))
    .filter((x) => x.s > 2)
    .sort((a, b) => b.s - a.s)
    .slice(0, limit)
    .map((x) => x.p);
}

/* Accessory recommendations grouped by subtype for the outfit builder's replace flow */
export function accessoriesBySlot(products: Product[], prefs: StylePrefs) {
  const active = products.filter((p) => p.is_active);
  return {
    watch: active.filter((p) => subtype(p) === 'watch').sort((a, b) => slotScore(b, prefs) - slotScore(a, prefs)),
    jewellery: active.filter((p) => subtype(p) === 'jewellery').sort((a, b) => slotScore(b, prefs) - slotScore(a, prefs)),
    bag: active.filter((p) => subtype(p) === 'bag').sort((a, b) => slotScore(b, prefs) - slotScore(a, prefs)),
    scarf: active.filter((p) => subtype(p) === 'scarf').sort((a, b) => slotScore(b, prefs) - slotScore(a, prefs)),
    sunglasses: active.filter((p) => subtype(p) === 'sunglasses').sort((a, b) => slotScore(b, prefs) - slotScore(a, prefs)),
    belt: active.filter((p) => subtype(p) === 'belt').sort((a, b) => slotScore(b, prefs) - slotScore(a, prefs)),
    footwear: active.filter(isFootwear).sort((a, b) => slotScore(b, prefs) - slotScore(a, prefs)),
  };
}

/* ---------------- Style profiles for the Fashion Quiz ---------------- */

export interface StyleProfile {
  key: string;
  name: string;
  description: string;
  stylePrefs: Pick<StylePrefs, 'style' | 'occasion'>;
  palette: string[];
}

export function scoreProfile(answers: Record<string, string>): StyleProfile {
  const counts: Record<string, number> = {};
  Object.values(answers).forEach((v) => { counts[v] = (counts[v] ?? 0) + 1; });
  const profiles: StyleProfile[] = [
    {
      key: 'regal-traditionalist', name: 'The Regal Traditionalist',
      description: 'You gravitate towards heirloom craft, rich textiles and silhouettes with a story. Ethnic wear is your power dressing.',
      stylePrefs: { style: 'ethnic', occasion: 'festive' },
      palette: ['#5E2222', '#C9A227', '#F3EDE3', '#0F6B45'],
    },
    {
      key: 'street-icon', name: 'The Street Style Icon',
      description: 'Comfort-first, trend-always. Oversized layers, sneakers and effortless cool define your wardrobe.',
      stylePrefs: { style: 'street', occasion: 'casual' },
      palette: ['#111110', '#8A8A8A', '#2E5C3F', '#FFFFFF'],
    },
    {
      key: 'minimal-maven', name: 'The Minimal Maven',
      description: 'Less, but better. Quiet luxury, clean lines and a neutral palette that always looks expensive.',
      stylePrefs: { style: 'minimal', occasion: 'work' },
      palette: ['#F5F0EA', '#D6C4A6', '#333333', '#FFFFFF'],
    },
    {
      key: 'glam-hour', name: 'The Golden-Hour Glam',
      description: 'You dress for the after-dark. Shimmer, statement silhouettes and heads that turn when you enter.',
      stylePrefs: { style: 'western', occasion: 'party' },
      palette: ['#111110', '#B25B71', '#C0C0C0', '#7D5BA6'],
    },
  ];
  return profiles
    .map((p) => ({
      p,
      s: (counts[p.stylePrefs.style] ?? 0) * 2 + (counts[p.stylePrefs.occasion] ?? 0),
    }))
    .sort((a, b) => b.s - a.s)[0].p;
}
