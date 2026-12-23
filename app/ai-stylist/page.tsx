'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Sparkles, Wand2, RefreshCcw, ShoppingBag, Wallet, ArrowRight, Repeat, Heart, Share2 } from 'lucide-react';
import SiteLayout from '@/components/site-layout';
import { supabase } from '@/lib/supabase';
import { useAuth, useCart } from '@/lib/store';
import { formatINR, finalPrice, type Product } from '@/lib/types';
import {
  OCCASIONS, buildOutfit, accessoriesBySlot, recommendProducts,
  finalPriceOf, colorHex, type Outfit, type StylePrefs,
} from '@/lib/stylist';
import { toast } from '@/hooks/use-toast';
import StylistChat from '@/components/stylist-chat';

const COLOR_CHOICES = ['Black', 'White', 'Ivory', 'Beige', 'Red', 'Maroon', 'Pink', 'Orange', 'Yellow', 'Green', 'Teal', 'Blue', 'Purple', 'Gold', 'Grey'];
const STYLES = [
  { v: 'ethnic', l: 'Ethnic & Traditional' },
  { v: 'western', l: 'Western & Chic' },
  { v: 'street', l: 'Street & Relaxed' },
  { v: 'minimal', l: 'Minimal & Clean' },
] as const;
const SEASONS = ['summer', 'winter', 'autumn', 'spring', 'all'] as const;
const CLOTHING_TYPES = ['kurta', 'saree', 'dress', 'shirt', 'hoodie', 'any'] as const;
const BUDGETS = [2500, 5000, 8000, 15000, 30000];

const SWATCH: Record<string, string> = {
  Black: '#111110', White: '#FFFFFF', Ivory: '#F5F0E6', Beige: '#D6C4A6',
  Red: '#C0282C', Maroon: '#5E2222', Pink: '#E8A0B4', Orange: '#E07020',
  Yellow: '#E8C228', Green: '#2E5C3F', Teal: '#17707A', Blue: '#2757A8',
  Purple: '#6B3FA0', Gold: '#C9A227', Grey: '#8A8A8A',
};

const SLOT_LABELS: Record<string, string> = {
  top: 'Main Piece', bottom: 'Bottom Wear', footwear: 'Footwear',
  accessory: 'Accessory', watch: 'Watch',
};

interface SavedLookRow {
  id: string;
  title: string | null;
  occasion: string | null;
  budget: number | null;
  product_ids: string[];
}

interface StyleProfileRow {
  favorite_colors: string[] | null;
  preferred_style: string | null;
  preferred_occasions: string[] | null;
  preferred_categories: string[] | null;
  budget: number | null;
}

export default function AIStylistPage() {
  const { addToCart } = useCart();
  const { user } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const [occasion, setOccasion] = useState('wedding');
  const [gender, setGender] = useState<StylePrefs['gender']>('women');
  const [style, setStyle] = useState<StylePrefs['style']>('ethnic');
  const [colors, setColors] = useState<string[]>([]);
  const [budget, setBudget] = useState(15000);
  const [season, setSeason] = useState<string>('all');
  const [clothingType, setClothingType] = useState<string>('any');
  const [outfit, setOutfit] = useState<Outfit | null>(null);
  const [alternates, setAlternates] = useState<Record<string, Product[]>>({});
  const [generating, setGenerating] = useState(false);
  const [savedLooks, setSavedLooks] = useState<Outfit[]>([]);
  const [profileSaved, setProfileSaved] = useState(false);

  useEffect(() => {
    supabase.from('products').select('*').eq('is_active', true).then(({ data }) => {
      setProducts((data as Product[]) ?? []);
      setLoading(false);
    });
  }, []);

  /* Personalized Style Profile: prefill the builder from the saved profile. */
  useEffect(() => {
    if (!user) { setProfileSaved(false); return; }
    supabase.from('style_profiles').select('*').maybeSingle().then(({ data }) => {
      const p = data as StyleProfileRow | null;
      if (!p) return;
      if (p.favorite_colors?.length) setColors(p.favorite_colors);
      if (p.preferred_style) setStyle(p.preferred_style as StylePrefs['style']);
      if (p.preferred_occasions?.length) setOccasion(p.preferred_occasions[0]);
      if (p.budget && p.budget >= 2000) setBudget(p.budget);
      setProfileSaved(true);
    });
  }, [user]);

  /* Saved combinations, persisted per account. */
  useEffect(() => {
    if (!user) { setSavedLooks([]); return; }
    supabase.from('saved_looks').select('*').order('created_at', { ascending: false }).limit(6)
      .then(async ({ data }) => {
        const looks = (data ?? []) as SavedLookRow[];
        const ids = Array.from(new Set(looks.flatMap((l) => l.product_ids)));
        if (!ids.length) { setSavedLooks([]); return; }
        const { data: prods } = await supabase.from('products').select('*').in('id', ids);
        const map = new Map(((prods ?? []) as Product[]).map((p) => [p.id, p]));
        setSavedLooks(looks.map((l) => ({
          top: map.get(l.product_ids[0]),
          bottom: map.get(l.product_ids[1]),
          footwear: map.get(l.product_ids[2]),
          accessory: map.get(l.product_ids[3]),
          watch: map.get(l.product_ids[4]),
          score: 0,
        })).filter((o) => o.top || o.bottom || o.footwear || o.accessory || o.watch));
      });
  }, [user]);

  const prefs: StylePrefs = useMemo(
    () => ({ gender, style, colors, occasion, budget, season, clothingType }),
    [gender, style, colors, occasion, budget, season, clothingType]
  );

  function generate() {
    setGenerating(true);
    setTimeout(() => {
      const o = buildOutfit(products, prefs, budget);
      setOutfit(o);
      setAlternates(accessoriesBySlot(products, prefs));
      setGenerating(false);
      setTimeout(() => document.getElementById('stylist-results')?.scrollIntoView({ behavior: 'smooth' }), 80);
    }, 800);
  }

  function replaceSlot(slot: keyof Outfit, product: Product) {
    if (!outfit) return;
    setOutfit({ ...outfit, [slot]: product });
  }

  async function addSingle(p: Product) {
    if (!user) { toast({ title: 'Please sign in to shop the look.' }); return; }
    try {
      await addToCart(p);
      toast({ title: 'Added to cart', description: p.name });
    } catch { toast({ title: 'Could not add to cart.' }); }
  }

  async function addWholeOutfit() {
    if (!outfit || !user) { if (!user) toast({ title: 'Please sign in to shop the look.' }); return; }
    const pieces = [outfit.top, outfit.bottom, outfit.footwear, outfit.accessory, outfit.watch].filter(Boolean) as Product[];
    try {
      for (const p of pieces) await addToCart(p);
      toast({ title: `Outfit added — ${pieces.length} pieces in your cart.` });
    } catch { toast({ title: 'Could not add the full outfit.' }); }
  }

  function saveLook() {
    if (!outfit) return;
    setSavedLooks((prev) => [outfit, ...prev].slice(0, 6));
    if (user) {
      const ids = [outfit.top?.id, outfit.bottom?.id, outfit.footwear?.id, outfit.accessory?.id, outfit.watch?.id]
        .filter(Boolean) as string[];
      supabase.from('saved_looks').insert({
        title: `${OCCASIONS.find((o) => o.id === occasion)?.label ?? 'Look'} · ${formatINR(total)}`,
        occasion,
        budget,
        product_ids: ids,
      }).then(({ error }) => {
        toast(error
          ? { title: 'Saved for this session only — could not reach your account.' }
          : { title: 'Look saved to your style board.' });
      });
    } else {
      toast({ title: 'Saved for this session. Sign in to keep your looks.' });
    }
  }

  async function shareLook() {
    if (!outfit) return;
    if (!user) { toast({ title: 'Sign in to share a look with a link.' }); return; }
    const ids = [outfit.top?.id, outfit.bottom?.id, outfit.footwear?.id, outfit.accessory?.id, outfit.watch?.id]
      .filter(Boolean) as string[];
    if (!ids.length) { toast({ title: 'Generate an outfit first.' }); return; }
    const token = crypto.randomUUID().replace(/-/g, '').slice(0, 16);
    const { error } = await supabase.from('saved_looks').insert({
      title: `${OCCASIONS.find((o) => o.id === occasion)?.label ?? 'Look'} · ${formatINR(total)}`,
      occasion,
      budget,
      product_ids: ids,
      share_token: token,
    });
    if (error) { toast({ title: 'Could not create the share link. Please try again.' }); return; }
    setSavedLooks((prev) => [outfit, ...prev].slice(0, 6));
    const url = `${window.location.origin}/look/${token}`;
    try {
      await navigator.clipboard.writeText(url);
      toast({ title: 'Share link copied to clipboard', description: 'Anyone with the link can view this outfit.' });
    } catch {
      toast({ title: 'Share link created', description: url });
    }
  }

  async function saveProfile() {
    if (!user) { toast({ title: 'Sign in to save your style profile.' }); return; }
    const { error } = await supabase.from('style_profiles').upsert({
      favorite_colors: colors,
      preferred_style: style,
      preferred_occasions: [occasion],
      preferred_categories: [clothingType, gender],
      budget,
      updated_at: new Date().toISOString(),
    });
    if (error) { toast({ title: 'Could not save your preferences. Please try again.' }); return; }
    setProfileSaved(true);
    toast({ title: 'Style profile saved', description: 'Next time, the stylist starts from these preferences.' });
  }

  const slots: { key: keyof Outfit; p?: Product }[] = outfit ? [
    { key: 'top', p: outfit.top },
    { key: 'bottom', p: outfit.bottom },
    { key: 'footwear', p: outfit.footwear },
    { key: 'accessory', p: outfit.accessory },
    { key: 'watch', p: outfit.watch },
  ] : [];

  const total = slots.reduce((s, x) => s + (x.p ? finalPriceOf(x.p) : 0), 0);
  const overBudget = total > budget;

  return (
    <SiteLayout>
      <section className="bg-ink py-14 text-white">
        <div className="container-page text-center">
          <p className="eyebrow !text-rose-300 flex items-center justify-center gap-2">
            <Sparkles className="h-4 w-4" /> Personal Fashion Stylist
          </p>
          <h1 className="mt-2 font-display text-4xl font-medium sm:text-5xl">Complete Looks. Built for You.</h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-beige-200">
            Pick an occasion and a budget — the stylist composes a head-to-toe outfit from our
            real collection, with swappable pieces and matching accessories.
          </p>
        </div>
      </section>

      {/* Conversational agent */}
      <section className="container-page pb-4">
        <div className="mx-auto max-w-4xl">
          <p className="eyebrow mb-3 flex items-center gap-2"><Sparkles className="h-4 w-4 text-accent" /> Chat with the agent</p>
          <StylistChat />
        </div>
      </section>

      {/* Builder */}
      <section className="container-page py-12">
        <div className="mx-auto max-w-4xl space-y-8 rounded-md border border-border bg-white p-6 sm:p-10">
          <Group label="1 · What's the occasion?">
            <div className="flex flex-wrap gap-2">
              {OCCASIONS.map((o) => (
                <Chip key={o.id} active={occasion === o.id} onClick={() => { setOccasion(o.id); setStyle(o.style); }}>
                  {o.label}
                </Chip>
              ))}
            </div>
          </Group>

          <div className="grid gap-8 sm:grid-cols-2">
            <Group label="2 · Styling">
              <div className="flex flex-wrap gap-2">
                {(['women', 'men', 'unisex'] as const).map((g) => (
                  <Chip key={g} active={gender === g} onClick={() => setGender(g)} className="capitalize">{g}</Chip>
                ))}
              </div>
            </Group>
            <Group label="3 · Clothing style">
              <div className="flex flex-wrap gap-2">
                {STYLES.map((s) => (
                  <Chip key={s.v} active={style === s.v} onClick={() => setStyle(s.v)}>{s.l}</Chip>
                ))}
              </div>
            </Group>
          </div>

          <Group label="4 · Preferred colours (optional)">
            <div className="flex flex-wrap gap-2.5">
              {COLOR_CHOICES.map((c) => (
                <button
                  key={c} title={c} aria-label={c}
                  onClick={() => setColors((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]))}
                  className={`h-9 w-9 rounded-full border-2 transition ${colors.includes(c) ? 'ring-2 ring-accent ring-offset-2 border-ink' : 'border-border hover:scale-110'}`}
                  style={{ background: SWATCH[c] }}
                />
              ))}
            </div>
          </Group>

          <div className="grid gap-8 sm:grid-cols-2">
            <Group label="5 · Season / weather">
              <div className="flex flex-wrap gap-2">
                {SEASONS.map((s) => (
                  <Chip key={s} active={season === s} onClick={() => setSeason(s)} className="capitalize">{s}</Chip>
                ))}
              </div>
            </Group>
            <Group label="6 · Preferred clothing type">
              <div className="flex flex-wrap gap-2">
                {CLOTHING_TYPES.map((c) => (
                  <Chip key={c} active={clothingType === c} onClick={() => setClothingType(c)} className="capitalize">{c}</Chip>
                ))}
              </div>
            </Group>
          </div>

          <Group label={`7 · Total outfit budget — ${formatINR(budget)}`}>
            <input
              type="range" min={2000} max={30000} step={500} value={budget}
              onChange={(e) => setBudget(Number(e.target.value))}
              className="w-full accent-[#B25B71]"
            />
            <div className="mt-2 flex flex-wrap gap-2">
              {BUDGETS.map((b) => (
                <Chip key={b} active={budget === b} onClick={() => setBudget(b)}>{formatINR(b)}</Chip>
              ))}
            </div>
          </Group>

          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              onClick={generate} disabled={generating || loading}
              className="btn-shine flex flex-1 items-center justify-center gap-2 rounded-sm bg-accent py-4 text-xs font-semibold uppercase tracking-[0.2em] text-white transition hover:bg-accent/90 disabled:opacity-60 sm:px-12"
            >
              <Wand2 className="h-4 w-4" /> {generating ? 'Styling you…' : 'Generate My Outfit'}
            </button>
            <button
              onClick={saveProfile}
              className={`flex items-center justify-center gap-2 rounded-sm border px-8 py-4 text-xs font-semibold uppercase tracking-[0.2em] transition hover:bg-ink hover:text-white ${
                profileSaved ? 'border-green-700 text-green-700 hover:bg-transparent hover:text-green-700' : 'border-ink'
              }`}
            >
              {profileSaved ? 'Profile Saved ✓' : 'Save My Style Profile'}
            </button>
          </div>
        </div>
      </section>

      {/* Outfit board */}
      {outfit && (
        <section id="stylist-results" className="border-t bg-beige-50 py-14">
          <div className="container-page space-y-10">
            <div className="text-center">
              <p className="eyebrow flex items-center justify-center gap-2"><Sparkles className="h-4 w-4 text-accent" /> Fashion board</p>
              <h2 className="mt-2 font-display text-3xl font-medium">
                {OCCASIONS.find((o) => o.id === occasion)?.label} Look
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Swap any piece below · Budget {formatINR(budget)}
              </p>
            </div>

            {generating ? (
              <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
                {Array.from({ length: 5 }).map((_, i) => <div key={i} className="aspect-[3/4] animate-pulse rounded-md bg-beige-200" />)}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-4 md:grid-cols-5 md:gap-5">
                  {slots.map(({ key, p }) => (
                    <div key={key} className="card-lift group relative overflow-hidden rounded-md border border-border bg-white">
                      {p ? (
                        <>
                          <div className="relative aspect-[3/4] overflow-hidden bg-beige-100">
                            <img src={p.image_url} alt={p.name} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                            <span className="absolute left-3 top-3 rounded-full bg-ink/85 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-widest text-white backdrop-blur">
                              {SLOT_LABELS[key]}
                            </span>
                          </div>
                          <div className="space-y-1.5 p-4">
                            <h3 className="truncate font-display text-sm font-medium">{p.name}</h3>
                            <p className="font-semibold">{formatINR(finalPriceOf(p))}</p>
                            <div className="flex gap-2 pt-1">
                              <button onClick={() => addSingle(p)} className="flex-1 rounded-sm bg-ink px-2 py-2 text-[10px] font-semibold uppercase tracking-widest text-white hover:bg-ink-soft">
                                Add
                              </button>
                              <Link href={`/product/${p.slug}`} className="flex-1 rounded-sm border border-ink px-2 py-2 text-center text-[10px] font-semibold uppercase tracking-widest hover:bg-ink hover:text-white">
                                Buy
                              </Link>
                            </div>
                            {(alternates[key] ?? alternates[key === 'top' ? 'footwear' : key])?.length > 0 && (
                              <details className="pt-1">
                                <summary className="flex cursor-pointer items-center gap-1 text-[10px] font-medium uppercase tracking-widest text-accent">
                                  <Repeat className="h-3 w-3" /> Swap piece
                                </summary>
                                <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
                                  {(alternates[key] ?? []).slice(0, 6).map((alt) => (
                                    <button key={alt.id} onClick={() => replaceSlot(key, alt)} title={alt.name} className="shrink-0">
                                      <img src={alt.image_url} alt={alt.name} className={`h-16 w-14 rounded-sm border-2 object-cover ${p.id === alt.id ? 'border-accent' : 'border-transparent'}`} />
                                    </button>
                                  ))}
                                </div>
                              </details>
                            )}
                          </div>
                        </>
                      ) : (
                        <div className="flex aspect-[3/4] items-center justify-center bg-beige-100 p-4 text-center text-xs text-muted-foreground">
                          No {SLOT_LABELS[key]?.toLowerCase()} matches — add more colours or raise the budget.
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Budget planner */}
                <div className="mx-auto max-w-xl rounded-md border border-border bg-white p-6">
                  <p className="eyebrow mb-4 flex items-center gap-2"><Wallet className="h-4 w-4" /> Budget planner</p>
                  <div className="space-y-2 text-sm">
                    {slots.filter((s) => s.p).map(({ key, p }) => (
                      <div key={key} className="flex justify-between">
                        <span className="text-muted-foreground">{SLOT_LABELS[key]} · {p!.name}</span>
                        <span>{formatINR(finalPriceOf(p!))}</span>
                      </div>
                    ))}
                    <div className="flex justify-between border-t pt-3 font-display text-lg font-semibold">
                      <span>Total</span>
                      <span className={overBudget ? 'text-destructive' : 'text-green-700'}>{formatINR(total)}</span>
                    </div>
                    {overBudget && (
                      <p className="rounded-sm bg-rose-50 px-3 py-2 text-xs text-destructive">
                        This look is {formatINR(total - budget)} over budget — swap a piece or raise the budget.
                      </p>
                    )}
                  </div>
                  <div className="mt-5 flex flex-wrap gap-3">
                    <button onClick={addWholeOutfit} className="btn-shine flex flex-1 items-center justify-center gap-2 rounded-sm bg-accent px-6 py-3.5 text-xs font-semibold uppercase tracking-widest text-white hover:bg-accent/90">
                      <ShoppingBag className="h-4 w-4" /> Add Outfit to Cart
                    </button>
                    <button onClick={saveLook} className="flex items-center gap-2 rounded-sm border border-ink px-6 py-3.5 text-xs font-semibold uppercase tracking-widest transition hover:bg-ink hover:text-white">
                      <Heart className="h-4 w-4" /> Save Look
                    </button>
                    <button onClick={shareLook} className="flex items-center gap-2 rounded-sm border border-ink px-6 py-3.5 text-xs font-semibold uppercase tracking-widest transition hover:bg-ink hover:text-white">
                      <Share2 className="h-4 w-4" /> Share
                    </button>
                    <button onClick={generate} className="flex items-center gap-2 rounded-sm border border-ink px-6 py-3.5 text-xs font-semibold uppercase tracking-widest transition hover:bg-ink hover:text-white">
                      <RefreshCcw className="h-4 w-4" /> Regenerate
                    </button>
                  </div>
                </div>

                {/* Saved looks */}
                {savedLooks.length > 0 && (
                  <div>
                    <p className="eyebrow">Your style board</p>
                    <h3 className="mt-1 mb-5 font-display text-2xl font-medium">Saved combinations</h3>
                    <div className="flex gap-4 overflow-x-auto pb-2">
                      {savedLooks.map((look, i) => (
                        <div key={i} className="flex shrink-0 gap-1.5 rounded-md border border-border bg-white p-3">
                          {[look.top, look.bottom, look.footwear, look.accessory, look.watch].filter(Boolean).map((p) => (
                            <img key={p!.id} src={p!.image_url} alt={p!.name} className="h-20 w-16 rounded-sm object-cover" />
                          ))}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="text-center">
                  <Link href="/colour-match" className="inline-flex items-center gap-2 text-sm font-medium text-accent">
                    Want colour-pairing ideas instead? Try the Colour Match Studio <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </>
            )}
          </div>
        </section>
      )}
    </SiteLayout>
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">{label}</p>
      {children}
    </div>
  );
}

function Chip({ active, onClick, children, className = '' }: { active: boolean; onClick: () => void; children: React.ReactNode; className?: string }) {
  return (
    <button
      onClick={onClick}
      className={`rounded-sm border px-4 py-2 text-sm transition ${
        active ? 'border-ink bg-ink text-white' : 'border-input bg-white hover:border-ink'
      } ${className}`}
    >
      {children}
    </button>
  );
}
