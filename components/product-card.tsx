'use client';

import Link from 'next/link';
import { Heart, ShoppingBag, Star } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { useAuth, useCart, useWishlist } from '@/lib/store';
import { formatINR, finalPrice, type Product } from '@/lib/types';
import { useRouter } from 'next/navigation';

export function ProductCard({ product }: { product: Product }) {
  const { user } = useAuth();
  const { addToCart } = useCart();
  const { addToWishlist, inWishlist } = useWishlist();
  const router = useRouter();

  const price = finalPrice(product.price, product.discount_percent);
  const wished = inWishlist(product.id);

  async function handleAdd(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      toast({ title: 'Please sign in to add items to your cart.' });
      router.push('/login');
      return;
    }
    try {
      await addToCart(product);
      toast({ title: 'Added to cart', description: product.name });
    } catch {
      toast({ title: 'Could not add to cart. Please try again.' });
    }
  }

  async function handleWishlist(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      toast({ title: 'Please sign in to save favourites.' });
      router.push('/login');
      return;
    }
    if (wished) return;
    try {
      await addToWishlist(product);
      toast({ title: 'Saved to wishlist', description: product.name });
    } catch {
      toast({ title: 'Could not save to wishlist. Please try again.' });
    }
  }

  return (
    <Link
      href={`/product/${product.slug}`}
      className="card-lift group block overflow-hidden rounded-md border border-border bg-card"
    >
      <div className="relative aspect-[3/4] overflow-hidden bg-beige-100">
        <img
          src={product.image_url}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />
        {product.discount_percent > 0 && (
          <span className="absolute left-3 top-3 rounded-full bg-accent px-2.5 py-1 text-[11px] font-semibold text-white">
            {product.discount_percent}% OFF
          </span>
        )}
        {product.is_new && (
          <span className="absolute left-3 top-11 rounded-full bg-ink px-2.5 py-1 text-[11px] font-medium tracking-wide text-white">
            NEW
          </span>
        )}
        <button
          aria-label="Add to wishlist"
          onClick={handleWishlist}
          className="absolute right-3 top-3 rounded-full bg-white/90 p-2 shadow-sm backdrop-blur transition hover:scale-110"
        >
          <Heart
            className={`h-4 w-4 transition-colors ${wished ? 'fill-accent text-accent' : 'text-ink'}`}
          />
        </button>
        <div className="absolute inset-x-3 bottom-3 translate-y-14 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          <button
            onClick={handleAdd}
            className="btn-shine flex w-full items-center justify-center gap-2 rounded-sm bg-ink py-2.5 text-xs font-semibold uppercase tracking-widest text-white hover:bg-ink-soft"
          >
            <ShoppingBag className="h-4 w-4" /> Add to Cart
          </button>
        </div>
      </div>
      <div className="space-y-1 p-4">
        <p className="text-[11px] uppercase tracking-widest text-muted-foreground">
          {product.category}
        </p>
        <h3 className="truncate font-display text-base font-medium">{product.name}</h3>
        <div className="flex items-center gap-2">
          <span className="font-semibold">{formatINR(price)}</span>
          {product.discount_percent > 0 && (
            <span className="text-sm text-muted-foreground line-through">
              {formatINR(product.price)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

export function ProductCardMinimal({ product, reason }: { product: Product; reason?: string }) {
  return (
    <Link
      href={`/product/${product.slug}`}
      className="card-lift group block overflow-hidden rounded-md border border-border bg-card"
    >
      <div className="relative aspect-[3/4] overflow-hidden bg-beige-100">
        <img
          src={product.image_url}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
        {reason && (
          <span className="absolute left-3 top-3 rounded-full bg-ink/85 px-2.5 py-1 text-[10px] font-medium uppercase tracking-widest text-white backdrop-blur">
            {reason}
          </span>
        )}
      </div>
      <div className="space-y-1 p-4">
        <h3 className="truncate font-display text-base font-medium">{product.name}</h3>
        <div className="flex items-center gap-2">
          <span className="font-semibold">{formatINR(finalPrice(product.price, product.discount_percent))}</span>
          {product.discount_percent > 0 && (
            <span className="text-sm text-muted-foreground line-through">{formatINR(product.price)}</span>
          )}
        </div>
      </div>
    </Link>
  );
}

export function StarRating({ rating, count }: { rating: number; count?: number }) {
  return (
    <span className="inline-flex items-center gap-1">
      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
      <span className="text-xs font-medium">{rating.toFixed(1)}</span>
      {count !== undefined && <span className="text-xs text-muted-foreground">({count})</span>}
    </span>
  );
}
