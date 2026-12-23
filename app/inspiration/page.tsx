'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Sparkles } from 'lucide-react';
import SiteLayout from '@/components/site-layout';
import { supabase } from '@/lib/supabase';
import type { Product } from '@/lib/types';

const SECTIONS = [
  {
    id: 'trending',
    title: 'Trending Combinations',
    text: 'What the DRESSIFY community is wearing on repeat right now.',
    match: (p: Product) => p.is_trending,
  },
  {
    id: 'traditional',
    title: 'Traditional & Festive',
    text: 'Heirloom weaves, festive kurtas and regality for the mandap and beyond.',
    match: (p: Product) => p.tags.includes('ethnic') || p.tags.includes('festive') || p.tags.includes('wedding'),
  },
  {
    id: 'western',
    title: 'Western Elegance',
    text: 'Satin dresses, sateen shirts and sharp silhouettes for global taste.',
    match: (p: Product) => p.tags.includes('western'),
  },
  {
    id: 'casual',
    title: 'Casual Everyday',
    text: 'Easy cottons, camp collars and hoodies for life between occasions.',
    match: (p: Product) => p.tags.includes('casual') || p.tags.includes('street'),
  },
  {
    id: 'formal',
    title: 'Formal & Workwear',
    text: 'Quiet luxury for boardrooms: oxfords, chinos and structured minimalism.',
    match: (p: Product) => p.tags.includes('work') || p.tags.includes('minimal'),
  },
  {
    id: 'party',
    title: 'Party After Dark',
    text: 'Shimmer, statement colour and silhouettes built for the dance floor.',
    match: (p: Product) => p.tags.includes('party') || p.tags.includes('evening'),
  },
  {
    id: 'accessories',
    title: 'Accessory Ideas',
    text: 'Watches, juttis, totes and earrings that finish every look.',
    match: (p: Product) => p.tags.includes('accessory') || p.tags.includes('footwear'),
  },
] as const;

export default function InspirationPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.from('products').select('*').eq('is_active', true).then(({ data }) => {
      setProducts((data as Product[]) ?? []);
      setLoading(false);
    });
  }, []);

  const heroProducts = useMemo(() => products.filter((p) => p.is_featured).slice(0, 3), [products]);

  return (
    <SiteLayout>
      <section className="bg-ink py-14 text-white">
        <div className="container-page text-center">
          <p className="eyebrow !text-rose-300 flex items-center justify-center gap-2">
            <Sparkles className="h-4 w-4" /> Fashion Inspiration
          </p>
          <h1 className="mt-2 font-display text-4xl font-medium sm:text-5xl">The Style Journal</h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-beige-200">
            Outfit combinations, seasonal edits and accessorising ideas — all linked to pieces you
            can shop right now.
          </p>
        </div>
      </section>

      {/* Hero trio */}
      <section className="container-page py-12">
        <div className="grid gap-5 md:grid-cols-3">
          {heroProducts.map((p, i) => (
            <Link key={p.id} href={`/product/${p.slug}`} className="card-lift group relative overflow-hidden rounded-md">
              <img src={p.image_url} alt={p.name} className="aspect-[4/5] w-full object-cover transition-transform duration-700 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
              <div className="absolute bottom-0 p-6 text-white">
                <p className="text-[11px] uppercase tracking-[0.2em] text-white/80">Look {i + 1} of the week</p>
                <h3 className="mt-1 font-display text-2xl">{p.name}</h3>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {loading && <div className="container-page pb-12 text-center text-sm text-muted-foreground">Loading inspiration…</div>}

      {!loading && SECTIONS.map((s) => {
        const items = products.filter(s.match).slice(0, 4);
        if (!items.length) return null;
        return (
          <section key={s.id} className="container-page pb-14">
            <div className="mb-6 flex items-end justify-between">
              <div>
                <h2 className="font-display text-2xl font-medium sm:text-3xl">{s.title}</h2>
                <p className="mt-1 max-w-md text-sm text-muted-foreground">{s.text}</p>
              </div>
              <Link href="/shop/all" className="link-underline hidden items-center gap-1.5 text-sm font-medium text-accent sm:flex">
                Shop all <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
              {items.map((p) => (
                <Link key={p.id} href={`/product/${p.slug}`} className="card-lift group overflow-hidden rounded-md border border-border bg-white">
                  <div className="aspect-[3/4] overflow-hidden bg-beige-100">
                    <img src={p.image_url} alt={p.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                  </div>
                  <div className="space-y-1 p-4">
                    <h3 className="truncate font-display text-base font-medium">{p.name}</h3>
                    <p className="text-xs text-muted-foreground">{p.colors.slice(0, 3).join(' · ')}</p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        );
      })}

      <section className="container-page pb-16">
        <div className="rounded-md bg-beige-100 p-8 text-center sm:p-12">
          <h2 className="font-display text-3xl font-medium">Not sure which look is you?</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Take the style quiz or let the AI stylist compose a complete outfit for your next occasion.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/fashion-quiz" className="btn-shine rounded-sm bg-ink px-8 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-white transition hover:bg-ink-soft">
              Take the Style Quiz
            </Link>
            <Link href="/ai-stylist" className="rounded-sm border border-ink px-8 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] transition hover:bg-ink hover:text-white">
              Open AI Stylist
            </Link>
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}
