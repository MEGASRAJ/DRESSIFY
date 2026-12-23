'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Palette, Repeat, ShoppingBag } from 'lucide-react';
import SiteLayout from '@/components/site-layout';
import { supabase } from '@/lib/supabase';
import { useCart } from '@/lib/store';
import { formatINR, finalPrice, type Product } from '@/lib/types';
import { matchingColors, colorHex, areColorsCompatible } from '@/lib/stylist';
import { toast } from '@/hooks/use-toast';

/* Catalogue-wide palette: every colour family we stock, with swatch hexes. */
const PALETTE: { name: string; hex: string }[] = [
  { name: 'Green', hex: '#2E5C3F' }, { name: 'Olive Green', hex: '#6B6B3A' },
  { name: 'Sage', hex: '#9CAF88' }, { name: 'Navy', hex: '#222C4E' },
  { name: 'Blue', hex: '#2757A8' }, { name: 'Sky Blue', hex: '#87B5E0' },
  { name: 'Teal', hex: '#17707A' }, { name: 'Black', hex: '#111110' },
  { name: 'Charcoal', hex: '#3A3A38' }, { name: 'Grey', hex: '#8A8A8A' },
  { name: 'Silver', hex: '#C0C0C0' }, { name: 'White', hex: '#FFFFFF' },
  { name: 'Ivory', hex: '#F5F0E6' }, { name: 'Cream', hex: '#F3EDE3' },
  { name: 'Beige', hex: '#D6C4A6' }, { name: 'Tan', hex: '#C2A982' },
  { name: 'Brown', hex: '#6B4A2E' }, { name: 'Maroon', hex: '#5E2222' },
  { name: 'Red', hex: '#C0282C' }, { name: 'Pink', hex: '#E8A0B4' },
  { name: 'Rose Pink', hex: '#DFA8B3' }, { name: 'Purple', hex: '#6B3FA0' },
  { name: 'Yellow', hex: '#E8C228' }, { name: 'Mustard', hex: '#D4A017' },
  { name: 'Orange', hex: '#E07020' }, { name: 'Rust', hex: '#A64B2A' },
  { name: 'Gold', hex: '#C9A227' },
];

const PAIR_DIRECTIONS = [
  { id: 'top-bottom', label: 'Shirt / T-shirt / Kurta → Bottom' },
  { id: 'bottom-top', label: 'Pants / Jeans → Shirt' },
  { id: 'dress-shoes', label: 'Dress → Shoes' },
  { id: 'saree-blouse', label: 'Saree → Blouse / Footwear' },
  { id: 'top-skirt', label: 'Top → Skirt' },
  { id: 'blazer-trouser', label: 'Blazer → Trouser' },
  { id: 'footwear-outfit', label: 'Shoes → Outfit' },
  { id: 'outfit-accessory', label: 'Outfit → Accessories' },
] as const;

type Direction = (typeof PAIR_DIRECTIONS)[number]['id'];

export default function ColourMatchPage() {
  const { addToCart } = useCart();
  const [products, setProducts] = useState<Product[]>([]);
  const [selected, setSelected] = useState<string>('Green');
  const [direction, setDirection] = useState<Direction>('top-bottom');

  useEffect(() => {
    supabase.from('products').select('*').eq('is_active', true).then(({ data }) => setProducts((data as Product[]) ?? []));
  }, []);

  const matches = useMemo(() => matchingColors(selected), [selected]);

  const matchSlots = useMemo(() => {
    const bottomish = (p: Product) => /pant|jean|trouser|skirt|palazzo|bottom|legging/i.test(p.name + ' ' + p.tags.join(' '));
    const footwearish = (p: Product) => p.tags.includes('footwear');
    const accessoryish = (p: Product) => p.tags.includes('accessory');
    const topish = (p: Product) => !bottomish(p) && !footwearish(p) && !accessoryish(p);
    switch (direction) {
      case 'top-bottom': return { find: bottomish, label: 'Bottoms' };
      case 'bottom-top': return { find: topish, label: 'Shirts & Tops' };
      case 'dress-shoes': return { find: footwearish, label: 'Footwear' };
      case 'saree-blouse': return { find: (p: Product) => /blouse/i.test(p.name) || (topish(p) && /saree|blouse/i.test(p.tags.join(' '))), label: 'Blouses & Tops' };
      case 'top-skirt': return { find: (p: Product) => /skirt|palazzo/i.test(p.name + ' ' + p.tags.join(' ')), label: 'Skirts' };
      case 'blazer-trouser': return { find: (p: Product) => /trouser|pant|formal/i.test(p.name + ' ' + p.tags.join(' ')), label: 'Trousers' };
      case 'footwear-outfit': return { find: topish, label: 'Outfit pieces' };
      case 'outfit-accessory': return { find: accessoryish, label: 'Accessories' };
    }
  }, [direction]);

  const matchedProducts = useMemo(
    () =>
      products
        .filter((p) => matchSlots.find(p))
        .sort((a, b) => {
          const aMatch = a.colors.some((c) => matches.some((m) => c.toLowerCase().includes(m.toLowerCase()) || m.toLowerCase().includes(c.toLowerCase()))) ? 1 : 0;
          const bMatch = b.colors.some((c) => matches.some((m) => c.toLowerCase().includes(m.toLowerCase()) || m.toLowerCase().includes(c.toLowerCase()))) ? 1 : 0;
          return bMatch - aMatch;
        })
        .slice(0, 8),
    [products, matches, matchSlots]
  );

  const compatibleSwatches = useMemo(
    () => PALETTE.filter((c) => c.name !== selected && areColorsCompatible(selected, c.name)),
    [selected]
  );

  async function quickAdd(p: Product) {
    try {
      await addToCart(p);
      toast({ title: 'Added to cart', description: p.name });
    } catch {
      toast({ title: 'Please sign in to add items.' });
    }
  }

  return (
    <SiteLayout>
      <section className="bg-ink py-14 text-white">
        <div className="container-page text-center">
          <p className="eyebrow !text-rose-300 flex items-center justify-center gap-2">
            <Palette className="h-4 w-4" /> Smart Colour Combinations
          </p>
          <h1 className="mt-2 font-display text-4xl font-medium sm:text-5xl">Colour Match Studio</h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-beige-200">
            &ldquo;I have a green shirt — what goes with it?&rdquo; Pick any colour, in either
            direction, and get pairings that work plus real pieces from our collection.
          </p>
        </div>
      </section>

      <div className="container-page grid gap-10 py-12 lg:grid-cols-[380px_1fr]">
        {/* Picker */}
        <div className="space-y-8">
          <div className="rounded-md border border-border bg-white p-6">
            <p className="eyebrow mb-3">I&apos;m pairing…</p>
            <div className="mb-6 space-y-1.5">
              {PAIR_DIRECTIONS.map((d) => (
                <button
                  key={d.id}
                  onClick={() => setDirection(d.id)}
                  className={`block w-full rounded-sm border px-4 py-2.5 text-left text-sm transition ${
                    direction === d.id ? 'border-ink bg-beige-100 font-medium' : 'border-border hover:border-ink'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>

            <p className="eyebrow mb-3">My colour</p>
            <div className="flex flex-wrap gap-2.5">
              {PALETTE.map((c) => (
                <button
                  key={c.name}
                  title={c.name}
                  aria-label={c.name}
                  onClick={() => setSelected(c.name)}
                  className={`h-9 w-9 rounded-full border-2 transition ${
                    selected === c.name ? 'border-ink ring-2 ring-accent ring-offset-2' : 'border-border hover:scale-110'
                  }`}
                  style={{ background: c.hex }}
                />
              ))}
            </div>
            <p className="mt-4 font-display text-xl">
              <span className="inline-block h-5 w-5 rounded-full border border-border align-middle" style={{ background: colorHex(selected) }} />{' '}
              {selected}
            </p>
          </div>

          {/* Matching swatches */}
          <div className="rounded-md border border-border bg-white p-6">
            <p className="eyebrow mb-4 flex items-center gap-2"><Repeat className="h-4 w-4" /> Pairs beautifully with</p>
            <div className="space-y-3">
              {matches.map((m) => {
                const hex = PALETTE.find((p) => p.name === m)?.hex ?? colorHex(m);
                return (
                  <div key={m} className="flex items-center gap-3">
                    <span className="h-8 w-8 shrink-0 rounded-full border border-border" style={{ background: hex }} />
                    <span className="text-sm font-medium">{m}</span>
                  </div>
                );
              })}
            </div>
            <p className="mt-5 border-t pt-4 text-xs leading-relaxed text-muted-foreground">
              Rule-based colour harmony (works offline). An AI vision service can deepen these
              suggestions later — the integration point is ready in the styling engine.
            </p>
          </div>
        </div>

        {/* Results */}
        <div>
          <div className="mb-6 flex items-end justify-between">
            <div>
              <p className="eyebrow">{matchSlots.label} in your palette</p>
              <h2 className="mt-1 font-display text-3xl font-medium">
                {matches.slice(0, 3).join(', ')} &amp; more
              </h2>
            </div>
            <Link href="/shop/all" className="link-underline hidden text-sm font-medium text-accent sm:block">
              Browse everything
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
            {matchedProducts.map((p) => (
              <div key={p.id} className="card-lift group overflow-hidden rounded-md border border-border bg-white">
                <Link href={`/product/${p.slug}`} className="block aspect-[3/4] overflow-hidden bg-beige-100">
                  <img src={p.image_url} alt={p.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                </Link>
                <div className="space-y-1.5 p-4">
                  <p className="truncate text-sm font-medium">{p.name}</p>
                  <p className="text-xs text-muted-foreground">{p.colors.join(' · ')}</p>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{formatINR(finalPrice(p.price, p.discount_percent))}</span>
                    <button onClick={() => quickAdd(p)} aria-label={`Add ${p.name}`} className="rounded-full bg-ink p-2 text-white transition hover:bg-accent">
                      <ShoppingBag className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {matchedProducts.length === 0 && (
            <p className="py-16 text-center text-sm text-muted-foreground">
              No {matchSlots.label.toLowerCase()} in those colours yet — try another shade.
            </p>
          )}

          {/* Style-note */}
          <div className="mt-10 rounded-md bg-beige-100 p-6">
            <p className="eyebrow mb-2">Stylist&apos;s note</p>
            <p className="text-sm leading-relaxed text-muted-foreground">
              <strong className="text-ink">{selected}</strong> sits next to{' '}
              <strong className="text-ink">{matches.slice(0, 2).join(' and ')}</strong> best. Keep
              large areas in the pairing colour and use the accent for accessories — a belt, watch
              strap or scarf ties the look together.
            </p>
          </div>
        </div>
      </div>
    </SiteLayout>
  );
}
