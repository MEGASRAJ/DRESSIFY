'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Bot, Send, ShoppingBag, Sparkles, User2 } from 'lucide-react';
import { useAuth, useCart } from '@/lib/store';
import { supabase } from '@/lib/supabase';
import { formatINR } from '@/lib/types';
import { toast } from '@/hooks/use-toast';

interface ProductCardData {
  id: string; slug: string; name: string; image_url: string;
  price: number; discount_percent: number; final_price: number;
  colors: string[]; sizes: string[]; category: string;
}

interface ChatMsg {
  role: 'user' | 'assistant';
  content: string;
  products?: ProductCardData[];
  pairing_suggestions?: string[];
  notes?: string[];
  mode?: 'llm' | 'rule';
}

const SUGGESTIONS = [
  'I need a party outfit under ₹2000 in black',
  "I have a green shirt — what goes with it?",
  'Suggest a wedding outfit for women under ₹5000',
  'Where is my order?',
];

function ProductMiniCard({ p }: { p: ProductCardData }) {
  const { addToCart } = useCart();
  const { user } = useAuth();

  async function add() {
    if (!user) { toast({ title: 'Please sign in to add items to your cart.' }); return; }
    try {
      const full = {
        ...p,
        description: '', gallery: [], tags: [], stock: 1, is_featured: false,
        is_trending: false, is_new: false, is_best_seller: false, is_active: true,
      } as Parameters<typeof addToCart>[0];
      await addToCart(full);
      toast({ title: 'Added to cart', description: p.name });
    } catch {
      toast({ title: 'Could not add to cart.' });
    }
  }

  return (
    <div className="flex w-full max-w-[260px] gap-3 rounded-md border border-border bg-white p-2.5">
      <Link href={`/product/${p.slug}`} className="shrink-0">
        <img src={p.image_url} alt={p.name} className="h-20 w-16 rounded-sm bg-beige-100 object-cover" />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
        <div className="min-w-0">
          <Link href={`/product/${p.slug}`} className="block truncate text-xs font-medium hover:text-accent">{p.name}</Link>
          <p className="mt-0.5 text-[11px] text-muted-foreground">{p.sizes.length ? `Sizes ${p.sizes.slice(0, 4).join(', ')}` : 'Select size on page'}</p>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold">{formatINR(p.final_price)}</span>
          <div className="flex gap-1">
            <button onClick={add} aria-label={`Add ${p.name} to cart`} className="rounded-sm bg-ink p-1.5 text-white transition hover:bg-accent">
              <ShoppingBag className="h-3 w-3" />
            </button>
            <Link href={`/product/${p.slug}`} className="rounded-sm border border-ink px-2 py-1 text-[9px] font-semibold uppercase tracking-wider leading-none flex items-center">
              View
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function StylistChat() {
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: 'assistant',
      content: "Hi! I'm your DRESSIFY shopping agent. Tell me what you're looking for — an occasion, a colour, a budget — and I'll find real pieces from our collection.",
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages, loading]);

  async function send(text: string) {
    const message = text.trim();
    if (!message || loading) return;
    setInput('');
    const history = messages.map((m) => ({ role: m.role, content: m.content }));
    setMessages((prev) => [...prev, { role: 'user', content: message }]);
    setLoading(true);
    try {
      // Session token read from the auth client so the header stays current.
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch('/api/stylist-chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}),
        },
        body: JSON.stringify({ message, history }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Agent unavailable');
      setMessages((prev) => [...prev, {
        role: 'assistant', content: data.reply, products: data.products,
        pairing_suggestions: data.pairing_suggestions, notes: data.notes, mode: data.mode,
      }]);
    } catch (err) {
      setMessages((prev) => [...prev, {
        role: 'assistant',
        content: err instanceof Error ? err.message : 'Something went wrong. Please try again.',
      }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex h-[560px] flex-col rounded-md border border-border bg-white">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-border bg-ink px-5 py-3.5 text-white">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent/20">
          <Sparkles className="h-4 w-4 text-rose-300" />
        </span>
        <div>
          <p className="font-display text-sm font-medium">Fashion Shopping Agent</p>
          <p className="text-[10px] uppercase tracking-[0.18em] text-beige-200">Live catalogue · real prices</p>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-5">
        {messages.map((m, i) => (
          <div key={i} className={`flex gap-2.5 ${m.role === 'user' ? 'justify-end' : ''}`}>
            {m.role === 'assistant' && (
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-beige-200 text-ink">
                <Bot className="h-3.5 w-3.5" />
              </span>
            )}
            <div className={`max-w-[85%] space-y-2 ${m.role === 'user' ? 'order-1' : ''}`}>
              <div className={`rounded-md px-4 py-2.5 text-sm leading-relaxed whitespace-pre-line ${
                m.role === 'user' ? 'bg-ink text-white' : 'border border-border bg-beige-50 text-ink'
              }`}>
                {m.content}
                {m.mode === 'rule' && m.role === 'assistant' && (
                  <span className="mt-1.5 block text-[9px] uppercase tracking-[0.15em] text-muted-foreground">
                    Rule-based matching · add an AI key for conversational replies
                  </span>
                )}
              </div>

              {m.products && m.products.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {m.products.slice(0, 6).map((p) => <ProductMiniCard key={p.id} p={p} />)}
                </div>
              )}

              {m.pairing_suggestions && m.pairing_suggestions.length > 0 && (
                <div className="rounded-md border border-border bg-beige-100 px-3 py-2 text-xs">
                  <span className="font-medium">Pairs well with:</span> {m.pairing_suggestions.join(', ')}
                </div>
              )}

              {m.notes?.map((n, j) => (
                <p key={j} className="text-[11px] italic text-muted-foreground">{n}</p>
              ))}
            </div>
            {m.role === 'user' && (
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink text-white">
                <User2 className="h-3.5 w-3.5" />
              </span>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex gap-2.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-beige-200 text-ink">
              <Bot className="h-3.5 w-3.5" />
            </span>
            <div className="flex items-center gap-1.5 rounded-md border border-border bg-beige-50 px-4 py-3">
              {[0, 150, 300].map((d) => (
                <span key={d} className="h-1.5 w-1.5 animate-bounce rounded-full bg-accent" style={{ animationDelay: `${d}ms` }} />
              ))}
              <span className="ml-1.5 text-[11px] text-muted-foreground">Checking the catalogue…</span>
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Suggestions */}
      {messages.length <= 1 && (
        <div className="flex flex-wrap gap-2 border-t border-border px-4 py-3">
          {SUGGESTIONS.map((s) => (
            <button key={s} onClick={() => send(s)} className="rounded-full border border-border px-3 py-1.5 text-[11px] transition hover:border-ink hover:bg-beige-50">
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <form
        onSubmit={(e) => { e.preventDefault(); send(input); }}
        className="flex items-center gap-2 border-t border-border p-3"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="e.g. black party outfit under ₹2000…"
          maxLength={1000}
          className="h-11 flex-1 rounded-sm border border-input bg-beige-50 px-3.5 text-sm outline-none focus:border-ink"
        />
        <button
          type="submit" disabled={loading || !input.trim()}
          aria-label="Send message"
          className="flex h-11 w-11 items-center justify-center rounded-sm bg-accent text-white transition hover:bg-accent/90 disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
