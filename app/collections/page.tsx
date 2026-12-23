'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import SiteLayout from '@/components/site-layout';
import { supabase } from '@/lib/supabase';
import type { Product } from '@/lib/types';

const COLLECTIONS = [
  { key: 'wedding', title: 'The Wedding Edit', text: 'Regal silhouettes and heirloom drapes for the biggest celebrations.', tags: ['wedding'] },
  { key: 'festive', title: 'Festive Favourites', text: 'Diwali-ready kurtas and shimmering sarees for the season of light.', tags: ['festive'] },
  { key: 'party', title: 'After Dark', text: 'Cocktail dresses, shimmer gowns and statement shirts for the night ahead.', tags: ['party', 'evening'] },
  { key: 'summer', title: 'Summer Ease', text: 'Breezy linens, airy cottons and resort shirts for sunny days.', tags: ['summer'] },
  { key: 'street', title: 'Street Staples', text: 'Oversized hoodies and graphic layers for everyday attitude.', tags: ['street', 'casual'] },
  { key: 'work', title: 'The 9-to-6 Edit', text: 'Polished shirts and quiet-luxury staples for the workweek.', tags: ['work'] },
] as const;

export default function CollectionsPage() {
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    supabase.from('products').select('*').eq('is_active', true).then(({ data }) => setProducts((data as Product[]) ?? []));
  }, []);

  const tiles = useMemo(
    () =>
      COLLECTIONS.map((c) => ({
        ...c,
        items: products.filter((p) => c.tags.some((t) => p.tags.includes(t))),
      })),
    [products]
  );

  return (
    <SiteLayout>
      <section className="border-b bg-beige-100 py-10">
        <div className="container-page">
          <p className="eyebrow">DRESSIFY</p>
          <h1 className="mt-1 font-display text-4xl font-medium">Trending Collections</h1>
          <p className="mt-2 max-w-lg text-sm text-muted-foreground">
            Curated edits for every mood and moment — handpicked from the season&apos;s best.
          </p>
        </div>
      </section>

      <div className="container-page py-10">
        <div className="grid gap-6 md:grid-cols-2">
          {tiles.map((c) => (
            <Link
              href={`/shop/all?q=${c.tags[0]}`}
              key={c.key}
              className="card-lift group relative overflow-hidden rounded-md"
            >
              {c.items[0] ? (
                <img src={c.items[0].image_url} alt={c.title} className="aspect-[16/9] w-full object-cover transition-transform duration-700 group-hover:scale-105" />
              ) : (
                <div className="aspect-[16/9] w-full bg-beige-200" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
              <div className="absolute bottom-0 p-6 text-white">
                <h2 className="font-display text-2xl">{c.title}</h2>
                <p className="mt-1 max-w-sm text-sm text-white/85">{c.text}</p>
                <span className="mt-3 inline-block text-xs font-semibold uppercase tracking-[0.2em] underline underline-offset-4">
                  {c.items.length} styles →
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </SiteLayout>
  );
}
