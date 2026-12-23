'use client';

import Link from 'next/link';
import { Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import SiteLayout from '@/components/site-layout';
import { useAuth, useCart, useWishlist } from '@/lib/store';
import { formatINR, finalPrice } from '@/lib/types';
import { toast } from '@/hooks/use-toast';

export default function WishlistPage() {
  const { user } = useAuth();
  const { items, loading, removeFromWishlist } = useWishlist();
  const { addToCart } = useCart();

  if (!user && !loading) {
    return (
      <SiteLayout>
        <div className="py-24 text-center">
          <p className="font-display text-3xl">Sign in to view your wishlist</p>
          <p className="mt-2 text-sm text-muted-foreground">Your saved styles are waiting on the other side.</p>
          <Link href="/login" className="mt-6 inline-block rounded-sm bg-ink px-8 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-white">
            Sign In
          </Link>
        </div>
      </SiteLayout>
    );
  }

  return (
    <SiteLayout>
      <section className="border-b bg-beige-100 py-10">
        <div className="container-page">
          <p className="eyebrow">Saved for later</p>
          <h1 className="mt-1 font-display text-4xl font-medium">My Wishlist</h1>
        </div>
      </section>

      <div className="container-page py-10">
        {loading ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => <div key={i} className="aspect-[3/4] animate-pulse rounded-md bg-beige-100" />)}
          </div>
        ) : items.length === 0 ? (
          <div className="py-24 text-center">
            <p className="font-display text-3xl">No favourites yet</p>
            <p className="mt-2 text-sm text-muted-foreground">Tap the heart on any product to save it here.</p>
            <Link href="/shop/all" className="btn-shine mt-6 inline-block rounded-sm bg-ink px-8 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-white">
              Discover Styles
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {items.map((w) => (
              <div key={w.id} className="flex flex-col gap-4 rounded-md border border-border bg-white p-4 sm:flex-row sm:items-center">
                <Link href={`/product/${w.slug}`} className="shrink-0 overflow-hidden rounded-sm">
                  <img src={w.image_url} alt={w.name} className="h-36 w-28 object-cover" />
                </Link>
                <div className="flex-1">
                  <Link href={`/product/${w.slug}`} className="font-display text-xl font-medium hover:text-accent">{w.name}</Link>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="font-semibold">{formatINR(finalPrice(w.price, w.discount_percent))}</span>
                    {w.discount_percent > 0 && (
                      <span className="text-sm text-muted-foreground line-through">{formatINR(w.price)}</span>
                    )}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={async () => {
                      try {
                        await addToCart({ ...w, description: '', category: 'women', sizes: ['M'], colors: [], tags: [], stock: 10, is_featured: false, is_trending: false, is_new: false, is_best_seller: false, is_active: true } as never, { size: 'M' });
                        toast({ title: 'Moved to cart', description: w.name });
                      } catch {
                        toast({ title: 'Could not move to cart. Please try again.' });
                      }
                    }}
                    className="btn-shine flex items-center gap-2 rounded-sm bg-ink px-5 py-3 text-xs font-semibold uppercase tracking-widest text-white transition hover:bg-ink-soft"
                  >
                    <ShoppingBag className="h-4 w-4" /> Move to Cart
                  </button>
                  <button
                    onClick={() => removeFromWishlist(w.id)}
                    aria-label="Remove from wishlist"
                    className="rounded-sm border border-input p-3 text-muted-foreground transition hover:border-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
            <Link href="/shop/all" className="inline-flex items-center gap-2 pt-2 text-sm font-medium text-accent">
              Continue shopping <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}
      </div>
    </SiteLayout>
  );
}
