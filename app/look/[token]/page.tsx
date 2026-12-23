'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Share2, ShoppingBag } from 'lucide-react';
import SiteLayout from '@/components/site-layout';
import { supabase } from '@/lib/supabase';
import { useCart } from '@/lib/store';
import { formatINR, type Product } from '@/lib/types';
import { finalPriceOf, OCCASIONS } from '@/lib/stylist';
import { toast } from '@/hooks/use-toast';

const SLOT_LABELS: Record<string, string> = {
  top: 'Main Piece', bottom: 'Bottom Wear', footwear: 'Footwear',
  accessory: 'Accessory', watch: 'Watch',
};

interface SharedLook {
  title: string | null;
  occasion: string | null;
  budget: number | null;
  product_ids: string[];
}

export default function SharedLookPage() {
  const params = useParams<{ token: string }>();
  const token = params?.token;
  const { addToCart } = useCart();

  const [look, setLook] = useState<SharedLook | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'missing'>('loading');

  useEffect(() => {
    if (!token) return;
    (async () => {
      const { data, error } = await supabase.rpc('get_shared_look', { look_token: token });
      if (error || !data || (data as SharedLook[]).length === 0) {
        setState('missing');
        return;
      }
      const shared = (data as SharedLook[])[0];
      setLook(shared);
      if (shared.product_ids?.length) {
        const { data: prods } = await supabase.from('products').select('*').in('id', shared.product_ids);
        setProducts((prods as Product[]) ?? []);
      }
      setState('ready');
    })();
  }, [token]);

  async function addWholeLook() {
    if (!look) return;
    try {
      for (const id of look.product_ids) {
        const p = products.find((x) => x.id === id);
        if (p) await addToCart(p);
      }
      toast({ title: 'Outfit added to your cart.' });
    } catch {
      toast({ title: 'Sign in to shop this look.' });
    }
  }

  const slots = look
    ? (['top', 'bottom', 'footwear', 'accessory', 'watch'] as const)
        .map((key, i) => ({ key, p: products.find((x) => x.id === look.product_ids[i]) }))
        .filter((s) => s.p)
    : [];
  const total = slots.reduce((s, x) => s + (x.p ? finalPriceOf(x.p) : 0), 0);

  return (
    <SiteLayout>
      <section className="bg-ink py-14 text-white">
        <div className="container-page text-center">
          <p className="eyebrow !text-rose-300 flex items-center justify-center gap-2">
            <Share2 className="h-4 w-4" /> Shared Look
          </p>
          <h1 className="mt-2 font-display text-4xl font-medium sm:text-5xl">
            {look?.title ?? 'A Styled Outfit'}
          </h1>
          {look?.occasion && (
            <p className="mt-3 text-sm text-beige-200">
              Styled for {OCCASIONS.find((o) => o.id === look.occasion)?.label ?? look.occasion}
              {look.budget ? ` · Budget ${formatINR(look.budget)}` : ''}
            </p>
          )}
        </div>
      </section>

      <div className="container-page py-12">
        {state === 'loading' && (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="aspect-[3/4] animate-pulse rounded-md bg-beige-200" />
            ))}
          </div>
        )}

        {state === 'missing' && (
          <div className="mx-auto max-w-md rounded-md border border-border bg-white p-10 text-center">
            <h2 className="font-display text-2xl font-medium">This link is not available</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              The shared look may have been removed, or the link is incomplete.
            </p>
            <Link href="/ai-stylist" className="mt-6 inline-block rounded-sm bg-ink px-8 py-3.5 text-xs font-semibold uppercase tracking-widest text-white hover:bg-ink-soft">
              Create Your Own Look
            </Link>
          </div>
        )}

        {state === 'ready' && look && (
          <div className="space-y-10">
            <div className="grid grid-cols-2 gap-4 md:grid-cols-5 md:gap-5">
              {slots.map(({ key, p }) => (
                <Link key={key} href={`/product/${p!.slug}`} className="card-lift group overflow-hidden rounded-md border border-border bg-white">
                  <div className="relative aspect-[3/4] overflow-hidden bg-beige-100">
                    <img src={p!.image_url} alt={p!.name} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                    <span className="absolute left-3 top-3 rounded-full bg-ink/85 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-widest text-white backdrop-blur">
                      {SLOT_LABELS[key]}
                    </span>
                  </div>
                  <div className="space-y-1 p-4">
                    <h3 className="truncate font-display text-sm font-medium">{p!.name}</h3>
                    <p className="font-semibold">{formatINR(finalPriceOf(p!))}</p>
                  </div>
                </Link>
              ))}
            </div>

            <div className="mx-auto max-w-xl rounded-md border border-border bg-white p-6 text-center">
              <p className="eyebrow mb-2">Total look</p>
              <p className="font-display text-3xl font-semibold">{formatINR(total)}</p>
              <button
                onClick={addWholeLook}
                className="btn-shine mt-5 inline-flex items-center gap-2 rounded-sm bg-accent px-8 py-3.5 text-xs font-semibold uppercase tracking-widest text-white hover:bg-accent/90"
              >
                <ShoppingBag className="h-4 w-4" /> Add Outfit to Cart
              </button>
              <p className="mt-4 text-xs text-muted-foreground">
                Individual pieces can be swapped or removed in the cart.
              </p>
            </div>

            <div className="text-center">
              <Link href="/ai-stylist" className="text-sm font-medium text-accent">
                Want your own personalised outfit? Open the AI Stylist
              </Link>
            </div>
          </div>
        )}
      </div>
    </SiteLayout>
  );
}
