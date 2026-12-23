'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Minus, Plus, Trash2, ArrowRight, Tag } from 'lucide-react';
import SiteLayout from '@/components/site-layout';
import { useAuth, useCart } from '@/lib/store';
import { supabase } from '@/lib/supabase';
import { formatINR, finalPrice } from '@/lib/types';
import { toast } from '@/hooks/use-toast';

export default function CartPage() {
  const { user } = useAuth();
  const { items, loading, updateQuantity, removeItem, subtotal } = useCart();
  const [coupon, setCoupon] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; percent: number } | null>(null);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (!user) return;
    const saved = window.sessionStorage.getItem('dressify_coupon');
    if (saved) {
      try { setAppliedCoupon(JSON.parse(saved)); } catch {}
    }
  }, [user]);

  const discount = appliedCoupon ? Math.round(subtotal * (appliedCoupon.percent / 100)) : 0;
  const shipping = subtotal >= 1999 || subtotal === 0 ? 0 : 99;
  const total = subtotal - discount + shipping;

  async function applyCoupon() {
    const code = coupon.trim().toUpperCase();
    if (!code) return;
    setChecking(true);
    const { data } = await supabase.from('coupons').select('*').eq('code', code).eq('is_active', true).maybeSingle();
    setChecking(false);
    if (!data) {
      toast({ title: 'That coupon code is not valid.' });
      return;
    }
    setAppliedCoupon({ code: data.code, percent: data.discount_percent });
    window.sessionStorage.setItem('dressify_coupon', JSON.stringify({ code: data.code, percent: data.discount_percent }));
    toast({ title: `Coupon applied — ${data.discount_percent}% off!`, description: data.description });
  }

  function removeCoupon() {
    setAppliedCoupon(null);
    window.sessionStorage.removeItem('dressify_coupon');
  }

  if (!user && !loading) {
    return (
      <SiteLayout>
        <EmptyState
          title="Sign in to view your cart"
          text="Your cart follows you across devices once you sign in."
          cta="Sign In"
          href="/login"
        />
      </SiteLayout>
    );
  }

  return (
    <SiteLayout>
      <section className="border-b bg-beige-100 py-10">
        <div className="container-page">
          <p className="eyebrow">Your bag</p>
          <h1 className="mt-1 font-display text-4xl font-medium">Shopping Cart</h1>
        </div>
      </section>

      <div className="container-page py-10">
        {loading ? (
          <div className="space-y-4">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-28 animate-pulse rounded-md bg-beige-100" />)}</div>
        ) : items.length === 0 ? (
          <EmptyState title="Your cart is empty" text="Discover the new season's edit and fill it with favourites." cta="Shop Now" href="/shop/all" />
        ) : (
          <div className="grid gap-10 lg:grid-cols-[1fr_380px]">
            <div className="space-y-4">
              {items.map((it) => {
                const unit = finalPrice(it.unit_price, it.discount_percent);
                return (
                  <div key={it.id} className="flex gap-4 rounded-md border border-border bg-white p-4">
                    <Link href={`/product/${it.slug}`} className="shrink-0 overflow-hidden rounded-sm">
                      <img src={it.image_url} alt={it.name} className="h-28 w-24 object-cover" />
                    </Link>
                    <div className="flex flex-1 flex-col">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <Link href={`/product/${it.slug}`} className="font-display text-lg font-medium hover:text-accent">{it.name}</Link>
                          <p className="mt-0.5 text-xs text-muted-foreground">Size {it.size} · {it.color}</p>
                        </div>
                        <button onClick={() => removeItem(it.id)} aria-label="Remove" className="p-1.5 text-muted-foreground transition hover:text-destructive">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="mt-auto flex items-center justify-between">
                        <div className="flex items-center rounded-sm border border-input">
                          <button onClick={() => updateQuantity(it.id, it.quantity - 1)} className="p-2 disabled:opacity-30" disabled={it.quantity <= 1} aria-label="Decrease"><Minus className="h-3.5 w-3.5" /></button>
                          <span className="w-8 text-center text-sm font-medium">{it.quantity}</span>
                          <button onClick={() => updateQuantity(it.id, it.quantity + 1)} className="p-2" aria-label="Increase"><Plus className="h-3.5 w-3.5" /></button>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold">{formatINR(unit * it.quantity)}</p>
                          {it.discount_percent > 0 && <p className="text-xs text-muted-foreground line-through">{formatINR(it.unit_price * it.quantity)}</p>}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <aside className="h-fit space-y-5 rounded-md border border-border bg-white p-6 lg:sticky lg:top-28">
              <h2 className="font-display text-xl font-medium">Order Summary</h2>
              <div className="space-y-2 text-sm">
                <Row label="Subtotal" value={formatINR(subtotal)} />
                {appliedCoupon && <Row label={`Coupon (${appliedCoupon.code})`} value={`− ${formatINR(discount)}`} accent />}
                <Row label="Shipping" value={shipping === 0 ? 'FREE' : formatINR(shipping)} />
                <div className="border-t pt-3">
                  <Row label="Total" value={formatINR(total)} bold />
                </div>
              </div>

              <div>
                <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest"><Tag className="h-3.5 w-3.5" /> Coupon</p>
                {appliedCoupon ? (
                  <div className="flex items-center justify-between rounded-sm bg-rose-50 px-3 py-2 text-sm">
                    <span><span className="font-semibold text-accent">{appliedCoupon.code}</span> · {appliedCoupon.percent}% off</span>
                    <button onClick={removeCoupon} className="text-xs text-muted-foreground underline">Remove</button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      value={coupon}
                      onChange={(e) => setCoupon(e.target.value.toUpperCase())}
                      placeholder="e.g. WELCOME10"
                      className="h-10 flex-1 rounded-sm border border-input px-3 text-sm outline-none focus:ring-2 focus:ring-accent"
                    />
                    <button onClick={applyCoupon} disabled={checking} className="rounded-sm bg-ink px-4 text-xs font-semibold uppercase tracking-widest text-white transition hover:bg-ink-soft disabled:opacity-50">
                      {checking ? '…' : 'Apply'}
                    </button>
                  </div>
                )}
              </div>

              <Link
                href="/checkout"
                className="btn-shine flex items-center justify-center gap-2 rounded-sm bg-accent py-4 text-xs font-semibold uppercase tracking-[0.18em] text-white transition hover:bg-accent/90"
              >
                Proceed to Checkout <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/shop/all" className="block text-center text-xs font-medium text-muted-foreground underline">
                Continue shopping
              </Link>
            </aside>
          </div>
        )}
      </div>
    </SiteLayout>
  );
}

function Row({ label, value, bold, accent }: { label: string; value: string; bold?: boolean; accent?: boolean }) {
  return (
    <div className="flex justify-between">
      <span className={bold ? 'font-semibold' : 'text-muted-foreground'}>{label}</span>
      <span className={`${bold ? 'font-display text-lg font-semibold' : ''} ${accent ? 'text-green-700' : ''}`}>{value}</span>
    </div>
  );
}

function EmptyState({ title, text, cta, href }: { title: string; text: string; cta: string; href: string }) {
  return (
    <div className="py-24 text-center">
      <p className="font-display text-3xl">{title}</p>
      <p className="mt-2 text-sm text-muted-foreground">{text}</p>
      <Link href={href} className="btn-shine mt-6 inline-block rounded-sm bg-ink px-8 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-white transition hover:bg-ink-soft">
        {cta}
      </Link>
    </div>
  );
}
