'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import SiteLayout from '@/components/site-layout';
import { ProductCard, ProductCardMinimal } from '@/components/product-card';
import { Newsletter } from '@/components/newsletter';
import Link from 'next/link';
import type { Product, CategoryTile } from '@/lib/types';

const HERO_IMAGE =
  'https://images.pexels.com/photos/17152210/pexels-photo-17152210.jpeg?auto=compress&cs=tinysrgb&h=1200&w=900';
const HERO_SIDE =
  'https://images.pexels.com/photos/31371016/pexels-photo-31371016.png?auto=compress&cs=tinysrgb&h=900&w=700';

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<CategoryTile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [prodRes, catRes] = await Promise.all([
        supabase.from('products').select('*').eq('is_active', true),
        supabase.from('categories').select('*').order('name'),
      ]);
      setProducts((prodRes.data as Product[]) ?? []);
      setCategories((catRes.data as CategoryTile[]) ?? []);
      setLoading(false);
    })();
  }, []);

  const featured = products.filter((p) => p.is_featured).slice(0, 4);
  const trending = products.filter((p) => p.is_trending).slice(0, 4);
  const newArrivals = products.filter((p) => p.is_new).slice(0, 4);
  const bestSellers = products.filter((p) => p.is_best_seller).slice(0, 4);
  const onSale = products
    .filter((p) => p.discount_percent >= 25)
    .sort((a, b) => b.discount_percent - a.discount_percent)
    .slice(0, 4);

  function Section({
    eyebrow,
    title,
    href,
    items,
  }: {
    eyebrow: string;
    title: string;
    href: string;
    items: Product[];
  }) {
    if (!items.length) return null;
    return (
      <section className="container-page py-12">
        <div className="mb-7 flex items-end justify-between">
          <div>
            <p className="eyebrow">{eyebrow}</p>
            <h2 className="mt-1 font-display text-3xl font-medium">{title}</h2>
          </div>
          <Link href={href} className="link-underline text-sm font-medium text-accent">
            View all
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
          {items.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>
    );
  }

  return (
    <SiteLayout>
      {/* Hero */}
      <section className="relative overflow-hidden bg-beige-100">
        <div className="container-page grid items-center gap-10 py-16 lg:grid-cols-2 lg:py-24">
          <div className="animate-fade-up">
            <p className="eyebrow">New Season · Festive Edit 2026</p>
            <h1 className="mt-3 font-display text-5xl font-medium leading-[1.1] sm:text-6xl">
              Your Style.
              <br />
              <span className="italic text-accent">Your Identity.</span>
            </h1>
            <p className="mt-5 max-w-md leading-relaxed text-muted-foreground">
              Discover premium Indian fashion — handcrafted ethnic wear and sharp contemporary
              fits, curated for you by our AI stylist.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/shop/all"
                className="btn-shine rounded-sm bg-ink px-8 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-white transition hover:bg-ink-soft"
              >
                Shop Now
              </Link>
              <Link
                href="/ai-stylist"
                className="rounded-sm border border-ink px-8 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] transition hover:bg-ink hover:text-white"
              >
                Ask AI Stylist
              </Link>
            </div>
            <div className="mt-10 flex gap-8 text-sm">
              <div><span className="font-display text-2xl font-semibold">48+</span><p className="text-muted-foreground">Curated styles</p></div>
              <div><span className="font-display text-2xl font-semibold">25k+</span><p className="text-muted-foreground">Happy customers</p></div>
              <div><span className="font-display text-2xl font-semibold">4.8★</span><p className="text-muted-foreground">Average rating</p></div>
            </div>
          </div>
          <div className="relative hidden lg:block">
            <div className="overflow-hidden rounded-t-[10rem] rounded-b-md shadow-2xl">
              <img src={HERO_IMAGE} alt="DRESSIFY festive edit" className="aspect-[3/4] w-full object-cover" />
            </div>
            <div className="absolute -bottom-6 -left-10 w-44 overflow-hidden rounded-md border-4 border-white shadow-xl">
              <img src={HERO_SIDE} alt="Featured look" className="aspect-[3/4] w-full object-cover" />
            </div>
          </div>
        </div>
      </section>

      {/* Marquee */}
      <div className="overflow-hidden border-y bg-ink py-3">
        <div className="flex w-max animate-marquee gap-10 whitespace-nowrap text-xs font-medium uppercase tracking-[0.25em] text-beige-200">
          {Array.from({ length: 2 }).map((_, i) => (
            <span key={i} className="flex gap-10">
              <span>Free shipping over ₹1,999</span><span>·</span>
              <span>AI-powered styling</span><span>·</span>
              <span>Easy 15-day returns</span><span>·</span>
              <span>Cash on delivery</span><span>·</span>
              <span>Festive offers live now</span><span>·</span>
            </span>
          ))}
        </div>
      </div>

      {/* Categories */}
      <section className="container-page py-14">
        <div className="mb-8 text-center">
          <p className="eyebrow">Shop by category</p>
          <h2 className="mt-1 font-display text-3xl font-medium">Find your fit</h2>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {categories.map((c) => (
            <Link key={c.id} href={`/shop/${c.slug}`} className="card-lift group relative overflow-hidden rounded-md">
              <img src={c.image_url} alt={c.name} className="aspect-[4/5] w-full object-cover transition-transform duration-700 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
                <h3 className="font-display text-2xl">{c.name}</h3>
                <p className="mt-1 text-sm text-white/85">{c.tagline}</p>
                <span className="mt-3 inline-block text-xs font-semibold uppercase tracking-[0.2em] underline underline-offset-4">
                  Explore
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {loading && (
        <div className="container-page py-10 text-center text-sm text-muted-foreground">Loading the collection…</div>
      )}

      <Section eyebrow="Handpicked" title="Featured Products" href="/shop/all" items={featured} />
      <Section eyebrow="Everyone's wearing" title="Trending Now" href="/shop/all" items={trending} />
      <Section eyebrow="Just landed" title="New Arrivals" href="/shop/all" items={newArrivals} />
      <Section eyebrow="Crowd favourites" title="Best Sellers" href="/shop/all" items={bestSellers} />

      {/* Offers */}
      {onSale.length > 0 && (
        <section className="bg-ink py-14 text-white">
          <div className="container-page">
            <div className="mb-7 flex items-end justify-between">
              <div>
                <p className="eyebrow !text-rose-300">Limited time</p>
                <h2 className="mt-1 font-display text-3xl font-medium">Special Offers · Up to 30% Off</h2>
              </div>
              <Link href="/shop/all?sale=1" className="link-underline text-sm font-medium text-rose-300">
                View all deals
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
              {onSale.map((p) => (
                <ProductCardMinimal key={p.id} product={p} reason={`${p.discount_percent}% OFF`} />
              ))}
            </div>
            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              {[
                { code: 'WELCOME10', text: '10% off your first order' },
                { code: 'DRESSIFY20', text: '20% off full-price styles' },
                { code: 'FESTIVE30', text: 'Festive special: 30% off' },
              ].map((c) => (
                <div key={c.code} className="rounded-md border border-beige-800 bg-ink-soft p-5 text-center">
                  <p className="font-display text-xl tracking-wide text-rose-300">{c.code}</p>
                  <p className="mt-1 text-sm text-beige-200">{c.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* AI stylist banner */}
      <section className="container-page py-16">
        <div className="grid items-center gap-8 rounded-md bg-beige-100 p-8 md:grid-cols-2 md:p-12">
          <div>
            <p className="eyebrow">Powered by AI</p>
            <h2 className="mt-2 font-display text-3xl font-medium">Not sure what suits you?</h2>
            <p className="mt-3 max-w-md leading-relaxed text-muted-foreground">
              Pick your skin tone and our AI stylist builds a personalised palette of colours,
              outfit picks and accessories that flatter you most.
            </p>
            <Link
              href="/ai-stylist"
              className="btn-shine mt-6 inline-block rounded-sm bg-accent px-8 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-white transition hover:bg-accent/90"
            >
              Find My Palette
            </Link>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {['#F3D5C0', '#C68B59', '#6E4226'].map((tone, i) => (
              <div key={tone} className={`overflow-hidden rounded-md ${i === 1 ? 'row-span-1' : ''}`}>
                <div className="h-20 w-full" style={{ backgroundColor: tone }} />
              </div>
            ))}
            {['#111110', '#B25B71', '#E7DCC9'].map((c) => (
              <div key={c} className="h-20 w-full rounded-md" style={{ backgroundColor: c }} />
            ))}
          </div>
        </div>
      </section>

      {/* Newsletter */}
      <section className="container-page pb-16 text-center">
        <p className="eyebrow">Stay in touch</p>
        <h2 className="mt-1 font-display text-3xl font-medium">Never miss a drop</h2>
        <div className="mt-6">
          <NewsletterDark />
        </div>
      </section>
    </SiteLayout>
  );

  function NewsletterDark() {
    return (
      <div className="mx-auto max-w-md rounded-md bg-ink p-6">
        <Newsletter />
      </div>
    );
  }
}
