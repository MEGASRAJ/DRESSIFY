'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, ChevronLeft, RefreshCcw, Sparkles } from 'lucide-react';
import SiteLayout from '@/components/site-layout';
import { supabase } from '@/lib/supabase';
import { formatINR, finalPrice, type Product } from '@/lib/types';
import { recommendProducts, scoreProfile, type StylePrefs } from '@/lib/stylist';

interface Question {
  id: string;
  title: string;
  options: { value: string; label: string; emoji?: string }[];
}

const QUESTIONS: Question[] = [
  {
    id: 'style',
    title: 'Which wardrobe feels most like you?',
    options: [
      { value: 'ethnic', label: 'Rich textiles & traditional craft', emoji: '🪡' },
      { value: 'western', label: 'Modern, city-ready silhouettes', emoji: '🏙️' },
      { value: 'street', label: 'Relaxed layers & sneakers', emoji: '🛹' },
      { value: 'minimal', label: 'Clean lines, neutral everything', emoji: '🤍' },
    ],
  },
  {
    id: 'color',
    title: 'Pick a palette you reach for first',
    options: [
      { value: 'warm', label: 'Spice tones — marigold, rust, crimson', emoji: '🌶️' },
      { value: 'jewel', label: 'Jewel tones — emerald, cobalt, amethyst', emoji: '💎' },
      { value: 'neutral', label: 'Neutrals — ivory, beige, ink', emoji: '🤎' },
      { value: 'pastel', label: 'Soft pastels — blush, sage, powder', emoji: '🌸' },
    ],
  },
  {
    id: 'occasion',
    title: 'Where do you feel most dressed up?',
    options: [
      { value: 'wedding', label: 'Wedding functions & sangeets', emoji: '💍' },
      { value: 'party', label: 'Cocktails & late evenings', emoji: '🥂' },
      { value: 'work', label: 'The office & important meetings', emoji: '💼' },
      { value: 'casual', label: 'Coffee runs & weekend strolls', emoji: '☕' },
    ],
  },
  {
    id: 'fabric',
    title: 'Your dream outfit is made of…',
    options: [
      { value: 'silk', label: 'Lustrous silk with zari', emoji: '✨' },
      { value: 'cotton', label: 'Soft, breathable cotton', emoji: '🌿' },
      { value: 'denim', label: 'Sturdy denim & knits', emoji: '👖' },
      { value: 'linen', label: 'Airy linen & sheer organza', emoji: '🕊️' },
    ],
  },
  {
    id: 'budget',
    title: 'What is your comfort spend per piece?',
    options: [
      { value: '2000', label: 'Up to ₹2,000' },
      { value: '4000', label: 'Up to ₹4,000' },
      { value: '7000', label: 'Up to ₹7,000' },
      { value: '20000', label: 'No limit when it is right' },
    ],
  },
];

/* Map quiz answers to stylist prefs — colour answers map to real catalogue colours */
const COLOR_MAP: Record<string, string[]> = {
  warm: ['Red', 'Maroon', 'Orange', 'Yellow'],
  jewel: ['Blue', 'Teal', 'Green', 'Purple'],
  neutral: ['Black', 'White', 'Ivory', 'Beige', 'Grey'],
  pastel: ['Pink', 'Sage', 'Ivory', 'Sky Blue'],
};
const FABRIC_TAGS: Record<string, string> = {
  silk: 'festive', cotton: 'casual', denim: 'street', linen: 'summer',
};

export default function FashionQuizPage() {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [finished, setFinished] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);

  useMemo(() => {
    supabase.from('products').select('*').eq('is_active', true).then(({ data }) => setProducts((data as Product[]) ?? []));
  }, []);

  const profile = useMemo(() => (finished ? scoreProfile(answers) : null), [finished, answers]);

  const prefs: StylePrefs = useMemo(() => {
    if (!profile) {
      return { gender: 'unisex', style: 'minimal', colors: [], occasion: 'casual', budget: 20000 };
    }
    const colorKey = answers.color ?? 'neutral';
    return {
      gender: 'unisex',
      style: profile.stylePrefs.style,
      colors: COLOR_MAP[colorKey] ?? [],
      occasion: profile.stylePrefs.occasion,
      budget: Number(answers.budget ?? 20000),
      clothingType: FABRIC_TAGS[answers.fabric] ?? 'any',
    };
  }, [profile, answers]);

  const matches = useMemo(
    () => (profile ? recommendProducts(products, prefs, 8) : []),
    [profile, products, prefs]
  );

  function pick(value: string) {
    const q = QUESTIONS[step];
    const next = { ...answers, [q.id]: value };
    setAnswers(next);
    if (step === QUESTIONS.length - 1) setFinished(true);
    else setStep(step + 1);
  }

  function retake() {
    setAnswers({});
    setStep(0);
    setFinished(false);
  }

  const progress = Math.round(((finished ? QUESTIONS.length : step) / QUESTIONS.length) * 100);

  return (
    <SiteLayout>
      <section className="bg-ink py-14 text-white">
        <div className="container-page text-center">
          <p className="eyebrow !text-rose-300 flex items-center justify-center gap-2">
            <Sparkles className="h-4 w-4" /> Fashion Quiz
          </p>
          <h1 className="mt-2 font-display text-4xl font-medium sm:text-5xl">Discover Your Style DNA</h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-beige-200">
            Five quick questions. One personalised style profile — and pieces from our collection
            chosen to match it.
          </p>
        </div>
      </section>

      <div className="container-page max-w-3xl py-12">
        {/* Progress */}
        <div className="mb-10">
          <div className="mb-2 flex justify-between text-xs text-muted-foreground">
            <span>{finished ? 'Complete' : `Question ${step + 1} of ${QUESTIONS.length}`}</span>
            <span>{progress}%</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-beige-200">
            <div className="h-full rounded-full bg-accent transition-all duration-500" style={{ width: `${progress}%` }} />
          </div>
        </div>

        {!finished ? (
          <div key={step} className="animate-fade-up rounded-md border border-border bg-white p-8 sm:p-10">
            <h2 className="text-center font-display text-2xl font-medium sm:text-3xl">{QUESTIONS[step].title}</h2>
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              {QUESTIONS[step].options.map((o) => (
                <button
                  key={o.value}
                  onClick={() => pick(o.value)}
                  className="card-lift flex items-center gap-4 rounded-md border border-border bg-white p-5 text-left transition hover:border-ink"
                >
                  {o.emoji && <span className="text-2xl">{o.emoji}</span>}
                  <span className="text-sm font-medium">{o.label}</span>
                </button>
              ))}
            </div>
            {step > 0 && (
              <button onClick={() => setStep(step - 1)} className="mt-8 flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-ink">
                <ChevronLeft className="h-4 w-4" /> Previous question
              </button>
            )}
          </div>
        ) : profile && (
          <div className="animate-fade-up space-y-10">
            {/* Profile card */}
            <div className="rounded-md bg-ink p-8 text-center text-white sm:p-10">
              <CheckCircle2 className="mx-auto h-12 w-12 text-rose-300" />
              <p className="eyebrow mt-4 !text-rose-300">Your style profile</p>
              <h2 className="mt-2 font-display text-3xl font-medium">{profile.name}</h2>
              <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-beige-200">{profile.description}</p>
              <div className="mt-6 flex justify-center gap-3">
                {profile.palette.map((hex) => (
                  <span key={hex} className="h-10 w-10 rounded-full border-2 border-white/30" style={{ backgroundColor: hex }} />
                ))}
              </div>
            </div>

            {/* Matches */}
            <div>
              <p className="eyebrow">Chosen for {profile.name}s</p>
              <h3 className="mt-1 mb-6 font-display text-2xl font-medium">Your matches from DRESSIFY</h3>
              <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
                {matches.map((p) => (
                  <Link key={p.id} href={`/product/${p.slug}`} className="card-lift group overflow-hidden rounded-md border border-border bg-white">
                    <div className="aspect-[3/4] overflow-hidden bg-beige-100">
                      <img src={p.image_url} alt={p.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                    </div>
                    <div className="space-y-1 p-4">
                      <h4 className="truncate font-display text-base font-medium">{p.name}</h4>
                      <p className="font-semibold">{formatINR(finalPrice(p.price, p.discount_percent))}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-3">
              <button onClick={retake} className="inline-flex items-center gap-2 rounded-sm border border-ink px-8 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] transition hover:bg-ink hover:text-white">
                <RefreshCcw className="h-4 w-4" /> Retake Quiz
              </button>
              <Link href="/shop/all" className="btn-shine rounded-sm bg-ink px-8 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-white transition hover:bg-ink-soft">
                Shop All Styles
              </Link>
            </div>
          </div>
        )}
      </div>
    </SiteLayout>
  );
}
