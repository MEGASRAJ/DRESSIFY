'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Camera, Upload, X, Info, Shirt, Sparkles, CameraOff } from 'lucide-react';
import SiteLayout from '@/components/site-layout';
import { supabase } from '@/lib/supabase';
import { formatINR, finalPrice, type Product } from '@/lib/types';
import { toast } from '@/hooks/use-toast';

/* Realistic garment overlay positions by product category — used for the
   demo preview silhouette. A real try-on API would replace this entirely. */
const GARMENT_STYLE: Record<string, React.CSSProperties> = {
  men: { top: '18%', height: '42%', width: '58%' },
  women: { top: '18%', height: '46%', width: '52%' },
  unisex: { top: '16%', height: '44%', width: '60%' },
};

export default function VirtualTryOnPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [photo, setPhoto] = useState<string | null>(null);
  const [selected, setSelected] = useState<Product | null>(null);
  const [category, setCategory] = useState<'women' | 'men' | 'unisex'>('women');
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    supabase.from('products').select('*').eq('is_active', true).then(({ data }) => {
      setProducts((data as Product[]) ?? []);
    });
  }, []);

  const byCategory = useMemo(() => products.filter((p) => p.category === category || p.category === 'unisex'), [products]);

  function onFile(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast({ title: 'Please upload an image file (JPG or PNG).' });
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      toast({ title: 'Image is too large — please use one under 8 MB.' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setPhoto(reader.result as string);
    reader.readAsDataURL(file);
  }

  return (
    <SiteLayout>
      <section className="bg-ink py-14 text-white">
        <div className="container-page text-center">
          <p className="eyebrow !text-rose-300 flex items-center justify-center gap-2">
            <Sparkles className="h-4 w-4" /> Virtual Try-On
          </p>
          <h1 className="mt-2 font-display text-4xl font-medium sm:text-5xl">See It On You</h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-beige-200">
            Upload a photo, pick a piece, and preview how it sits on your frame.
          </p>
        </div>
      </section>

      {/* Honest status banner */}
      <div className="container-page pt-8">
        <div className="flex items-start gap-3 rounded-md border border-amber-200 bg-amber-50 p-5 text-sm leading-relaxed text-amber-900">
          <Info className="mt-0.5 h-5 w-5 shrink-0" />
          <p>
            <strong>Demo preview mode.</strong> This preview overlays the garment silhouette on
            your photo to give a rough sense of fit and colour. Photorealistic AI try-on needs an
            image-generation API (for example, a virtual try-on service) connected to this app —
            until those credentials are configured, nothing here pretends to be AI-generated.
          </p>
        </div>
      </div>

      <div className="container-page grid gap-10 py-10 lg:grid-cols-[1fr_1fr]">
        {/* Left: preview */}
        <div>
          <div
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => { e.preventDefault(); setDragging(false); onFile(e.dataTransfer.files?.[0]); }}
            className={`relative flex min-h-[480px] items-center justify-center overflow-hidden rounded-md border-2 border-dashed transition ${
              dragging ? 'border-accent bg-rose-50' : 'border-border bg-beige-100'
            }`}
          >
            {photo ? (
              <>
                <img src={photo} alt="Your upload" className="max-h-[640px] w-full object-contain" />
                {selected && (
                  <div
                    className="pointer-events-none absolute left-1/2 -translate-x-1/2 opacity-80 mix-blend-multiply"
                    style={{ ...GARMENT_STYLE[selected.category], top: GARMENT_STYLE[selected.category].top }}
                  >
                    <img src={selected.image_url} alt="" className="h-full w-full rounded-[40%] object-cover" style={{ height: GARMENT_STYLE[selected.category].height, width: '100%' }} />
                  </div>
                )}
                <button
                  onClick={() => { setPhoto(null); setSelected(null); }}
                  aria-label="Remove photo"
                  className="absolute right-4 top-4 rounded-full bg-white/90 p-2 shadow transition hover:bg-white"
                >
                  <X className="h-4 w-4" />
                </button>
                <span className="absolute bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-ink/80 px-4 py-1.5 text-[11px] uppercase tracking-widest text-white backdrop-blur">
                  Demo overlay · not an AI try-on
                </span>
              </>
            ) : (
              <div className="px-8 text-center">
                <Camera className="mx-auto h-12 w-12 text-beige-400" />
                <p className="mt-4 font-display text-xl">Upload your photo</p>
                <p className="mx-auto mt-1 max-w-xs text-sm text-muted-foreground">
                  Drag &amp; drop a full or half-body photo, or browse from your device. Photos
                  never leave your browser.
                </p>
                <button
                  onClick={() => fileRef.current?.click()}
                  className="btn-shine mt-6 inline-flex items-center gap-2 rounded-sm bg-ink px-8 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-white transition hover:bg-ink-soft"
                >
                  <Upload className="h-4 w-4" /> Choose Photo
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => onFile(e.target.files?.[0])}
                />
              </div>
            )}
          </div>
        </div>

        {/* Right: product picker */}
        <div>
          <div className="mb-4 flex gap-1 rounded-sm border border-border bg-white p-1 w-fit">
            {(['women', 'men', 'unisex'] as const).map((c) => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={`rounded-sm px-5 py-2 text-xs font-semibold uppercase tracking-widest capitalize transition ${
                  category === c ? 'bg-ink text-white' : 'text-muted-foreground hover:text-ink'
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          <h2 className="mb-4 flex items-center gap-2 font-display text-xl font-medium">
            <Shirt className="h-5 w-5" /> Pick a piece to preview
          </h2>

          <div className="grid max-h-[560px] grid-cols-2 gap-4 overflow-y-auto pr-1 sm:grid-cols-3">
            {byCategory.map((p) => (
              <button
                key={p.id}
                onClick={() => setSelected(p)}
                className={`card-lift overflow-hidden rounded-md border-2 text-left transition ${
                  selected?.id === p.id ? 'border-accent ring-2 ring-accent ring-offset-2' : 'border-border'
                }`}
              >
                <div className="aspect-[3/4] overflow-hidden bg-beige-100">
                  <img src={p.image_url} alt={p.name} loading="lazy" className="h-full w-full object-cover" />
                </div>
                <div className="p-2.5">
                  <p className="truncate text-xs font-medium">{p.name}</p>
                  <p className="text-xs font-semibold">{formatINR(finalPrice(p.price, p.discount_percent))}</p>
                </div>
              </button>
            ))}
          </div>

          {selected && (
            <div className="mt-5 rounded-md border border-border bg-white p-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-display text-lg font-medium">{selected.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {selected.colors.join(' · ')} — {formatINR(finalPrice(selected.price, selected.discount_percent))}
                  </p>
                </div>
                <Link href={`/product/${selected.slug}`} className="rounded-sm bg-ink px-6 py-3 text-xs font-semibold uppercase tracking-widest text-white transition hover:bg-ink-soft">
                  View & Shop
                </Link>
              </div>
            </div>
          )}

          {!photo && (
            <p className="mt-5 flex items-center gap-2 text-xs text-muted-foreground">
              <CameraOff className="h-4 w-4" /> Upload a photo first to see the demo overlay.
            </p>
          )}
        </div>
      </div>
    </SiteLayout>
  );
}
