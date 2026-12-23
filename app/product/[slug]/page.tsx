'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Heart, ShoppingBag, Star, Zap, ChevronRight, Truck, RotateCcw, ShieldCheck } from 'lucide-react';
import SiteLayout from '@/components/site-layout';
import { ProductCard } from '@/components/product-card';
import { supabase } from '@/lib/supabase';
import { useAuth, useCart, useRecent, useWishlist } from '@/lib/store';
import { formatINR, finalPrice, type Product, type Review } from '@/lib/types';
import { toast } from '@/hooks/use-toast';

export default function ProductPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { addToCart } = useCart();
  const { addToWishlist, inWishlist } = useWishlist();
  const { pushRecent, recent } = useRecent();

  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [size, setSize] = useState<string>('');
  const [color, setColor] = useState<string>('');
  const [activeImage, setActiveImage] = useState<string>('');
  const [buying, setBuying] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [authorName, setAuthorName] = useState('');

  useEffect(() => {
    (async () => {
      setLoading(true);
      const { data } = await supabase.from('products').select('*').eq('slug', slug).maybeSingle();
      const p = (data as Product) ?? null;
      setProduct(p);
      setActiveImage(p?.image_url ?? '');
      setSize(p?.sizes?.[0] ?? '');
      setColor(p?.colors?.[0] ?? '');
      if (p) {
        pushRecent(p);
        const [rel, rev] = await Promise.all([
          supabase.from('products').select('*').eq('category', p.category).eq('is_active', true).neq('id', p.id).limit(4),
          supabase.from('reviews').select('*').eq('product_id', p.id).order('created_at', { ascending: false }),
        ]);
        setRelated((rel.data as Product[]) ?? []);
        setReviews((rev.data as Review[]) ?? []);
      }
      setLoading(false);
    })();
  }, [slug, pushRecent]);

  const avgRating = useMemo(
    () => (reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0),
    [reviews]
  );

  const handleAdd = useCallback(async () => {
    if (!product) return;
    if (!user) {
      toast({ title: 'Please sign in to add items to your cart.' });
      router.push('/login');
      return;
    }
    try {
      await addToCart(product, { size, color });
      toast({ title: 'Added to cart', description: product.name });
    } catch {
      toast({ title: 'Could not add to cart. Please try again.' });
    }
  }, [product, user, size, color, addToCart, router]);

  async function handleBuyNow() {
    if (!product) return;
    if (!user) {
      toast({ title: 'Please sign in to continue.' });
      router.push('/login');
      return;
    }
    setBuying(true);
    try {
      await addToCart(product, { size, color });
      router.push('/checkout');
    } catch {
      toast({ title: 'Could not start checkout. Please try again.' });
    } finally {
      setBuying(false);
    }
  }

  async function submitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!product || !user) return;
    const name = authorName.trim() || profileName();
    if (!name) {
      toast({ title: 'Please add your name to the review.' });
      return;
    }
    const { error } = await supabase.from('reviews').insert({
      product_id: product.id,
      author_name: name,
      rating: reviewRating,
      comment: reviewComment.trim(),
    });
    if (error) {
      toast({ title: 'Could not submit review. Please try again.' });
      return;
    }
    toast({ title: 'Thanks for your review!' });
    setReviewComment('');
    setReviews((prev) => [
      {
        id: crypto.randomUUID(),
        product_id: product.id,
        author_name: name,
        rating: reviewRating,
        comment: reviewComment.trim(),
        created_at: new Date().toISOString(),
      },
      ...prev,
    ]);
  }

  function profileName() {
    return user?.email?.split('@')[0] ?? '';
  }

  if (loading) {
    return (
      <SiteLayout>
        <div className="container-page grid gap-10 py-12 md:grid-cols-2">
          <div className="aspect-[3/4] animate-pulse rounded-md bg-beige-100" />
          <div className="space-y-4">
            <div className="h-8 w-2/3 animate-pulse rounded bg-beige-100" />
            <div className="h-6 w-1/3 animate-pulse rounded bg-beige-100" />
            <div className="h-32 animate-pulse rounded bg-beige-100" />
          </div>
        </div>
      </SiteLayout>
    );
  }

  if (!product) {
    return (
      <SiteLayout>
        <div className="container-page py-24 text-center">
          <p className="font-display text-3xl">We couldn&apos;t find that piece</p>
          <p className="mt-2 text-muted-foreground">It may have sold out or been renamed.</p>
          <Link href="/shop/all" className="mt-6 inline-block rounded-sm bg-ink px-8 py-3 text-xs font-semibold uppercase tracking-widest text-white">
            Browse the collection
          </Link>
        </div>
      </SiteLayout>
    );
  }

  const price = finalPrice(product.price, product.discount_percent);
  const gallery = [product.image_url, ...(product.gallery ?? [])].slice(0, 4);
  const wished = inWishlist(product.id);
  const others = recent.filter((p) => p.id !== product.id).slice(0, 4);

  return (
    <SiteLayout>
      <div className="container-page flex items-center gap-1.5 py-4 text-xs text-muted-foreground">
        <Link href="/shop/all">Shop</Link>
        <ChevronRight className="h-3 w-3" />
        <Link href={`/shop/${product.category}`}>{product.category}</Link>
        <ChevronRight className="h-3 w-3" />
        <span className="truncate text-foreground">{product.name}</span>
      </div>

      <div className="container-page grid gap-10 pb-14 lg:grid-cols-2">
        {/* Gallery */}
        <div className="flex gap-3">
          <div className="hidden w-20 shrink-0 flex-col gap-3 md:flex">
            {gallery.map((g) => (
              <button
                key={g}
                onClick={() => setActiveImage(g)}
                className={`overflow-hidden rounded-sm border-2 transition ${activeImage === g ? 'border-ink' : 'border-transparent'}`}
              >
                <img src={g} alt="" className="aspect-[3/4] w-full object-cover" />
              </button>
            ))}
          </div>
          <div className="relative flex-1 overflow-hidden rounded-md bg-beige-100">
            <img src={activeImage} alt={product.name} className="aspect-[3/4] w-full object-cover" />
            {product.discount_percent > 0 && (
              <span className="absolute left-4 top-4 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-white">
                {product.discount_percent}% OFF
              </span>
            )}
          </div>
        </div>

        {/* Details */}
        <div className="space-y-6">
          <div>
            <p className="eyebrow">{product.category}</p>
            <h1 className="mt-1 font-display text-3xl font-medium sm:text-4xl">{product.name}</h1>
            {reviews.length > 0 && (
              <div className="mt-2 flex items-center gap-1.5">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                <span className="text-sm font-medium">{avgRating.toFixed(1)}</span>
                <span className="text-sm text-muted-foreground">({reviews.length} review{reviews.length > 1 ? 's' : ''})</span>
              </div>
            )}
          </div>

          <div className="flex items-baseline gap-3">
            <span className="font-display text-3xl font-semibold">{formatINR(price)}</span>
            {product.discount_percent > 0 && (
              <>
                <span className="text-lg text-muted-foreground line-through">{formatINR(product.price)}</span>
                <span className="rounded bg-rose-100 px-2 py-0.5 text-xs font-semibold text-accent">
                  Save {formatINR(product.price - price)}
                </span>
              </>
            )}
          </div>

          <p className="leading-relaxed text-muted-foreground">{product.description}</p>

          {/* Availability */}
          <p className={`text-sm font-medium ${product.stock > 5 ? 'text-green-700' : product.stock > 0 ? 'text-amber-600' : 'text-destructive'}`}>
            {product.stock > 5 ? 'In stock — ships in 24 hours' : product.stock > 0 ? `Hurry! Only ${product.stock} left` : 'Sold out'}
          </p>

          {/* Sizes */}
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-widest">Select size</p>
            <div className="flex flex-wrap gap-2">
              {product.sizes.map((s) => (
                <button
                  key={s}
                  onClick={() => setSize(s)}
                  className={`min-w-11 rounded-sm border px-3 py-2 text-sm transition ${
                    size === s ? 'border-ink bg-ink text-white' : 'border-input hover:border-ink'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Colours */}
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-widest">Colour · <span className="font-normal normal-case text-muted-foreground">{color}</span></p>
            <div className="flex gap-2">
              {product.colors.map((c) => (
                <button
                  key={c}
                  title={c}
                  onClick={() => setColor(c)}
                  className={`h-9 w-9 rounded-full border-2 transition ${
                    color === c ? 'border-ink ring-2 ring-accent ring-offset-2' : 'border-border'
                  }`}
                  style={{ background: SWATCH(c) }}
                />
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap gap-3 pt-2">
            <button
              onClick={handleAdd}
              disabled={product.stock === 0}
              className="btn-shine flex flex-1 items-center justify-center gap-2 rounded-sm bg-ink py-4 text-xs font-semibold uppercase tracking-[0.18em] text-white transition hover:bg-ink-soft disabled:opacity-50"
            >
              <ShoppingBag className="h-4 w-4" /> Add to Cart
            </button>
            <button
              onClick={handleBuyNow}
              disabled={product.stock === 0 || buying}
              className="btn-shine flex flex-1 items-center justify-center gap-2 rounded-sm bg-accent py-4 text-xs font-semibold uppercase tracking-[0.18em] text-white transition hover:bg-accent/90 disabled:opacity-50"
            >
              <Zap className="h-4 w-4" /> {buying ? 'Redirecting…' : 'Buy Now'}
            </button>
            <button
              aria-label="Wishlist"
              onClick={() => {
                if (!user) { router.push('/login'); return; }
                if (!wished) addToWishlist(product);
              }}
              className="rounded-sm border border-input px-4 transition hover:border-ink"
            >
              <Heart className={`h-5 w-5 ${wished ? 'fill-accent text-accent' : ''}`} />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-3 border-t pt-6 text-center text-xs text-muted-foreground">
            <div><Truck className="mx-auto mb-1.5 h-5 w-5 text-ink" />Free shipping over ₹1,999</div>
            <div><RotateCcw className="mx-auto mb-1.5 h-5 w-5 text-ink" />15-day easy returns</div>
            <div><ShieldCheck className="mx-auto mb-1.5 h-5 w-5 text-ink" />Secure checkout</div>
          </div>
        </div>
      </div>

      {/* Reviews */}
      <section className="border-t bg-beige-50 py-14">
        <div className="container-page grid gap-10 lg:grid-cols-2">
          <div>
            <h2 className="mb-6 font-display text-2xl font-medium">Reviews ({reviews.length})</h2>
            {reviews.length === 0 ? (
              <p className="text-sm text-muted-foreground">No reviews yet — be the first!</p>
            ) : (
              <div className="space-y-5">
                {reviews.map((r) => (
                  <div key={r.id} className="rounded-md border border-border bg-white p-5">
                    <div className="mb-1.5 flex items-center gap-2">
                      <span className="flex text-amber-400">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star key={i} className={`h-3.5 w-3.5 ${i < r.rating ? 'fill-amber-400' : 'text-border'}`} />
                        ))}
                      </span>
                      <span className="text-sm font-medium">{r.author_name}</span>
                    </div>
                    <p className="text-sm leading-relaxed text-muted-foreground">{r.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div>
            <h3 className="mb-4 font-display text-2xl font-medium">Write a review</h3>
            {!user ? (
              <p className="text-sm text-muted-foreground">
                Please <Link href="/login" className="text-accent underline">sign in</Link> to share your review.
              </p>
            ) : (
              <form onSubmit={submitReview} className="space-y-4 rounded-md border border-border bg-white p-6">
                <div className="flex gap-1.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button type="button" key={n} onClick={() => setReviewRating(n)} aria-label={`${n} star`}>
                      <Star className={`h-6 w-6 ${n <= reviewRating ? 'fill-amber-400 text-amber-400' : 'text-border'}`} />
                    </button>
                  ))}
                </div>
                <input
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder={`Your name (${profileName()})`}
                  className="h-10 w-full rounded-sm border border-input px-3 text-sm outline-none focus:ring-2 focus:ring-accent"
                />
                <textarea
                  required
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="How was the fit, fabric and finish?"
                  rows={4}
                  className="w-full rounded-sm border border-input p-3 text-sm outline-none focus:ring-2 focus:ring-accent"
                />
                <button className="btn-shine rounded-sm bg-ink px-8 py-3 text-xs font-semibold uppercase tracking-widest text-white transition hover:bg-ink-soft">
                  Submit Review
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="container-page py-14">
          <h2 className="mb-7 font-display text-3xl font-medium">You may also like</h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
            {related.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}

      {others.length > 0 && (
        <section className="container-page pb-16">
          <h2 className="mb-7 font-display text-2xl font-medium">Recently viewed</h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
            {others.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}
    </SiteLayout>
  );
}

function SWATCH(color: string): string {
  const map: Record<string, string> = {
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
  };
  return map[color] ?? '#CCC';
}
