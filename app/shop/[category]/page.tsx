'use client';

import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { SlidersHorizontal, X } from 'lucide-react';
import SiteLayout from '@/components/site-layout';
import { ProductCard } from '@/components/product-card';
import { supabase } from '@/lib/supabase';
import type { Category, Product } from '@/lib/types';

const SORTS = [
  { value: 'featured', label: 'Featured' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'newest', label: 'Newest' },
  { value: 'rating', label: 'Top Rated' },
] as const;

const SIZE_FILTERS = ['XS', 'S', 'M', 'L', 'XL', 'Free Size'];
const COLOR_SWATCHES: Record<string, string> = {
  Black: '#111110', White: '#FFFFFF', Ivory: '#F5F0E6', 'Off-White': '#F5F0E6',
  Beige: '#D6C4A6', Sand: '#E4D5B0', Maroon: '#5E2222', Cream: '#F3EDE3',
  Orange: '#E07020', Rust: '#A64B2A', Red: '#C0282C', Crimson: '#B03040',
  Green: '#2E5C3F', Sage: '#9CAF88', 'Midnight Blue': '#1B2540', Blue: '#2757A8',
  Cobalt: '#1F4FB8', 'Electric Blue': '#2B6CD4', Teal: '#17707A', Purple: '#6B3FA0',
  Amethyst: '#7D5BA6', Violet: '#7B4FA6', Gold: '#C9A227', Rose: '#DFA8B3',
  'Rose Pink': '#DFA8B3', Pink: '#E8A0B4', Yellow: '#E8C228', Mustard: '#D4A017',
  Brown: '#6B4A2E', Terracotta: '#B95C3C', Grey: '#8A8A8A', Graphite: '#4A4A48',
  Silver: '#C0C0C0', Olive: '#6B6B3A', 'Forest Green': '#2E4A2E', Charcoal: '#3A3A38',
  Onyx: '#16161A', Navy: '#222C4E', 'Sky Blue': '#87B5E0', Multi: 'linear-gradient(135deg,#e07020,#2757A8,#2E5C3F)',
  Bright: 'linear-gradient(135deg,#e8c228,#e07020,#B25B71)', Dusk: '#8A8494',
};

function ShopContent() {
  const params = useSearchParams();
  const categoryParam = params.get('category') ?? 'all';
  const searchParam = params.get('q') ?? '';
  const saleParam = params.get('sale') === '1';

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(searchParam);
  const [sort, setSort] = useState<string>('featured');
  const [maxPrice, setMaxPrice] = useState<number>(10000);
  const [selSizes, setSelSizes] = useState<string[]>([]);
  const [selColors, setSelColors] = useState<string[]>([]);
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => setSearch(searchParam), [searchParam]);

  useEffect(() => {
    setLoading(true);
    let query = supabase.from('products').select('*').eq('is_active', true);
    if (categoryParam !== 'all') query = query.eq('category', categoryParam);
    query.then(({ data }) => {
      setProducts((data as Product[]) ?? []);
      setLoading(false);
    });
  }, [categoryParam]);

  const allColors = useMemo(
    () => Array.from(new Set(products.flatMap((p) => p.colors))).sort(),
    [products]
  );

  const filtered = useMemo(() => {
    let list = products.filter((p) => {
      const effective = Math.round(p.price * (1 - p.discount_percent / 100));
      if (saleParam && p.discount_percent <= 0) return false;
      if (effective > maxPrice) return false;
      if (selSizes.length && !p.sizes.some((s) => selSizes.includes(s))) return false;
      if (selColors.length && !p.colors.some((c) => selColors.includes(c))) return false;
      if (search) {
        const q = search.toLowerCase();
        const hay = `${p.name} ${p.description} ${p.category} ${p.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    switch (sort) {
      case 'price_asc': list = [...list].sort((a, b) => a.price - b.price); break;
      case 'price_desc': list = [...list].sort((a, b) => b.price - a.price); break;
      case 'newest': list = [...list].sort((a, b) => (b.is_new ? 1 : 0) - (a.is_new ? 1 : 0)); break;
      default: list = [...list].sort((a, b) => (b.is_featured ? 1 : 0) - (a.is_featured ? 1 : 0));
    }
    return list;
  }, [products, search, sort, maxPrice, selSizes, selColors, saleParam]);

  const toggle = useCallback((list: string[], set: (v: string[]) => void, value: string) => {
    set(list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
  }, []);

  const title = categoryParam === 'all' ? 'All Styles' : categoryParam.charAt(0).toUpperCase() + categoryParam.slice(1);

  const filterPanel = (
    <div className="space-y-6">
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-widest">Price</p>
        <input
          type="range" min={999} max={10000} step={500} value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          className="w-full accent-[#B25B71]"
        />
        <p className="mt-1 text-sm text-muted-foreground">Up to ₹{maxPrice.toLocaleString('en-IN')}</p>
      </div>
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-widest">Size</p>
        <div className="flex flex-wrap gap-2">
          {SIZE_FILTERS.map((s) => (
            <button
              key={s}
              onClick={() => toggle(selSizes, setSelSizes, s)}
              className={`rounded-sm border px-3 py-1.5 text-xs transition ${
                selSizes.includes(s) ? 'border-ink bg-ink text-white' : 'border-input hover:border-ink'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-widest">Colour</p>
        <div className="flex flex-wrap gap-2">
          {allColors.map((c) => (
            <button
              key={c}
              title={c}
              onClick={() => toggle(selColors, setSelColors, c)}
              className={`h-7 w-7 rounded-full border-2 transition ${
                selColors.includes(c) ? 'border-ink ring-2 ring-accent ring-offset-2' : 'border-border'
              }`}
              style={{ background: COLOR_SWATCHES[c] ?? '#CCC' }}
            />
          ))}
        </div>
      </div>
      {(selSizes.length || selColors.length || maxPrice < 10000) && (
        <button
          onClick={() => { setSelSizes([]); setSelColors([]); setMaxPrice(10000); }}
          className="text-xs font-medium text-accent underline"
        >
          Clear all filters
        </button>
      )}
    </div>
  );

  return (
    <SiteLayout>
      <section className="border-b bg-beige-100 py-10">
        <div className="container-page">
          <p className="eyebrow">DRESSIFY</p>
          <h1 className="mt-1 font-display text-4xl font-medium">{title}</h1>
        </div>
      </section>

      <div className="container-page flex gap-8 py-8">
        <aside className="hidden w-60 shrink-0 lg:block">{filterPanel}</aside>
        <div className="flex-1">
          <div className="mb-6 flex flex-wrap items-center gap-3">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search styles…"
              className="h-10 flex-1 min-w-40 rounded-sm border border-input bg-white px-4 text-sm outline-none focus:ring-2 focus:ring-accent"
            />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="h-10 rounded-sm border border-input bg-white px-3 text-sm outline-none"
            >
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
            <button
              onClick={() => setShowFilters((v) => !v)}
              className="flex h-10 items-center gap-2 rounded-sm border border-input bg-white px-4 text-sm lg:hidden"
            >
              <SlidersHorizontal className="h-4 w-4" /> Filters
            </button>
          </div>

          {showFilters && (
            <div className="mb-6 rounded-md border border-border bg-white p-5 lg:hidden">
              {filterPanel}
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="aspect-[3/4] animate-pulse rounded-md bg-beige-100" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-20 text-center">
              <p className="font-display text-2xl">Nothing matches those filters</p>
              <p className="mt-2 text-sm text-muted-foreground">Try widening your search or clearing filters.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4 md:gap-6">
              {filtered.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          )}
        </div>
      </div>
    </SiteLayout>
  );
}

export default function ShopPage() {
  return (
    <Suspense fallback={<div className="container-page py-20 text-center text-sm text-muted-foreground">Loading…</div>}>
      <ShopContent />
    </Suspense>
  );
}
