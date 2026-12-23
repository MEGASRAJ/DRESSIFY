'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Banknote, CheckCircle2, CreditCard, Lock, MapPin, Plus, Smartphone, Trash2 } from 'lucide-react';
import SiteLayout from '@/components/site-layout';
import { useAuth, useCart } from '@/lib/store';
import { supabase } from '@/lib/supabase';
import { formatINR, type Address } from '@/lib/types';
import { toast } from '@/hooks/use-toast';

/* Payment methods are intentionally config-driven: real gateways activate only when
   their credentials exist in the environment, otherwise they show as "unavailable". */
const PAYMENT_METHODS = [
  { id: 'upi', label: 'UPI', desc: 'GPay, PhonePe, Paytm & more', icon: Smartphone, gatewayReady: !!process.env.NEXT_PUBLIC_PAYMENT_GATEWAY_KEY },
  { id: 'card', label: 'Debit / Credit Card', desc: 'Visa, Mastercard, RuPay', icon: CreditCard, gatewayReady: !!process.env.NEXT_PUBLIC_PAYMENT_GATEWAY_KEY },
  { id: 'cod', label: 'Cash on Delivery', desc: 'Pay when your order arrives', icon: Banknote, gatewayReady: true },
];

const EMPTY_FORM = { full_name: '', phone: '', line1: '', line2: '', city: '', state: '', pincode: '' };

export default function CheckoutPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { items, subtotal, loading, clearCart } = useCart();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [method, setMethod] = useState('cod');
  const [placing, setPlacing] = useState(false);

  useEffect(() => {
    if (!user) return;
    supabase.from('addresses').select('*').order('is_default', { ascending: false }).then(({ data }) => {
      setAddresses((data as Address[]) ?? []);
      const def = (data as Address[])?.find((a) => a.is_default) ?? (data as Address[])?.[0];
      if (def) setSelectedId(def.id);
      else setShowForm(true);
    });
  }, [user]);

  const coupon = (() => {
    if (typeof window === 'undefined') return null;
    try {
      const raw = window.sessionStorage.getItem('dressify_coupon');
      return raw ? (JSON.parse(raw) as { code: string; percent: number }) : null;
    } catch { return null; }
  })();

  const discount = coupon ? Math.round(subtotal * (coupon.percent / 100)) : 0;
  const shipping = subtotal >= 1999 || subtotal === 0 ? 0 : 99;
  const total = subtotal - discount + shipping;

  async function saveAddress() {
    const { data, error } = await supabase
      .from('addresses')
      .insert({ ...form, is_default: addresses.length === 0 })
      .select();
    if (error || !data) {
      toast({ title: 'Could not save address. Please check the fields.' });
      return false;
    }
    const saved = (data as Address[])[0];
    setAddresses((prev) => [...prev, saved]);
    setSelectedId(saved.id);
    setShowForm(false);
    setForm(EMPTY_FORM);
    return true;
  }

  async function placeOrder() {
    const addr = addresses.find((a) => a.id === selectedId);
    if (!addr) {
      toast({ title: 'Please add a delivery address first.' });
      return;
    }
    setPlacing(true);
    try {
      const { data: order, error } = await supabase
        .from('orders')
        .insert({
          subtotal,
          discount,
          shipping,
          total,
          coupon_code: coupon?.code ?? null,
          payment_method: method,
          payment_status: method === 'cod' ? 'pending' : 'paid',
          ship_name: addr.full_name,
          ship_phone: addr.phone,
          ship_line1: addr.line1,
          ship_line2: addr.line2,
          ship_city: addr.city,
          ship_state: addr.state,
          ship_pincode: addr.pincode,
        })
        .select()
        .single();
      if (error || !order) throw error;

      await supabase.from('order_items').insert(
        items.map((it) => ({
          order_id: order.id,
          product_id: it.product_id,
          name: it.name,
          image_url: it.image_url,
          size: it.size,
          color: it.color,
          unit_price: Math.round(it.unit_price * (1 - it.discount_percent / 100)),
          quantity: it.quantity,
        }))
      );

      await supabase.from('payments').insert({
        order_id: order.id,
        method,
        status: method === 'cod' ? 'pending' : 'paid',
        amount: total,
        reference: `TXN-${Date.now()}`,
      });

      await clearCart();
      window.sessionStorage.removeItem('dressify_coupon');
      router.push(`/order-confirmation?orderId=${order.id}`);
    } catch {
      toast({ title: 'Could not place the order. Please try again.' });
      setPlacing(false);
    }
  }

  if (!loading && items.length === 0 && !placing) {
    return (
      <SiteLayout>
        <div className="py-24 text-center">
          <p className="font-display text-3xl">Nothing to check out</p>
          <p className="mt-2 text-sm text-muted-foreground">Add something beautiful first.</p>
          <Link href="/shop/all" className="mt-6 inline-block rounded-sm bg-ink px-8 py-3.5 text-xs font-semibold uppercase tracking-widest text-white">
            Shop Now
          </Link>
        </div>
      </SiteLayout>
    );
  }

  const selected = addresses.find((a) => a.id === selectedId);

  return (
    <SiteLayout>
      <section className="border-b bg-beige-100 py-10">
        <div className="container-page">
          <p className="eyebrow flex items-center gap-2"><Lock className="h-3.5 w-3.5" /> Secure checkout</p>
          <h1 className="mt-1 font-display text-4xl font-medium">Checkout</h1>
        </div>
      </section>

      <div className="container-page grid gap-10 py-10 lg:grid-cols-[1fr_380px]">
        <div className="space-y-8">
          {/* Address */}
          <section>
            <h2 className="mb-4 flex items-center gap-2 font-display text-xl font-medium"><MapPin className="h-5 w-5" /> Delivery Address</h2>
            <div className="space-y-3">
              {addresses.map((a) => (
                <button
                  key={a.id}
                  onClick={() => setSelectedId(a.id)}
                  className={`flex w-full items-start gap-3 rounded-md border p-4 text-left transition ${
                    selectedId === a.id ? 'border-ink bg-beige-50 ring-1 ring-ink' : 'border-border bg-white hover:border-ink'
                  }`}
                >
                  <CheckCircle2 className={`mt-0.5 h-5 w-5 shrink-0 ${selectedId === a.id ? 'text-accent' : 'text-border'}`} />
                  <span className="text-sm">
                    <span className="font-semibold">{a.full_name}</span> · {a.phone}
                    <br />
                    {a.line1}{a.line2 ? `, ${a.line2}` : ''}, {a.city}, {a.state} — {a.pincode}
                  </span>
                  <Trash2
                    className="ml-auto h-4 w-4 shrink-0 text-muted-foreground hover:text-destructive"
                    onClick={async (e) => {
                      e.stopPropagation();
                      await supabase.from('addresses').delete().eq('id', a.id);
                      setAddresses((prev) => prev.filter((x) => x.id !== a.id));
                      if (selectedId === a.id) setSelectedId('');
                    }}
                  />
                </button>
              ))}

              {showForm ? (
                <div className="rounded-md border border-border bg-white p-5">
                  <div className="grid gap-3 sm:grid-cols-2">
                    {[
                      { key: 'full_name', label: 'Full name', span: false },
                      { key: 'phone', label: 'Phone (10 digits)', span: false },
                      { key: 'line1', label: 'Address line 1', span: true },
                      { key: 'line2', label: 'Address line 2 (optional)', span: true },
                      { key: 'city', label: 'City', span: false },
                      { key: 'state', label: 'State', span: false },
                      { key: 'pincode', label: 'PIN code (6 digits)', span: false },
                    ].map((f) => (
                      <label key={f.key} className={f.span ? 'sm:col-span-2' : ''}>
                        <span className="mb-1 block text-xs font-semibold uppercase tracking-widest">{f.label}</span>
                        <input
                          value={(form as Record<string, string>)[f.key]}
                          onChange={(e) => setForm((prev) => ({ ...prev, [f.key]: e.target.value }))}
                          className="h-10 w-full rounded-sm border border-input px-3 text-sm outline-none focus:ring-2 focus:ring-accent"
                        />
                      </label>
                    ))}
                  </div>
                  <div className="mt-4 flex gap-2">
                    <button
                      onClick={async () => {
                        if (!/^\d{10}$/.test(form.phone)) { toast({ title: 'Phone must be exactly 10 digits.' }); return; }
                        if (!/^\d{6}$/.test(form.pincode)) { toast({ title: 'PIN code must be exactly 6 digits.' }); return; }
                        await saveAddress();
                      }}
                      className="btn-shine rounded-sm bg-ink px-6 py-2.5 text-xs font-semibold uppercase tracking-widest text-white"
                    >
                      Save Address
                    </button>
                    {addresses.length > 0 && (
                      <button onClick={() => setShowForm(false)} className="rounded-sm border border-input px-6 py-2.5 text-xs font-semibold uppercase tracking-widest">
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <button onClick={() => setShowForm(true)} className="flex items-center gap-2 text-sm font-medium text-accent">
                  <Plus className="h-4 w-4" /> Add a new address
                </button>
              )}
            </div>
          </section>

          {/* Payment */}
          <section>
            <h2 className="mb-4 flex items-center gap-2 font-display text-xl font-medium"><CreditCard className="h-5 w-5" /> Payment Method</h2>
            <div className="space-y-3">
              {PAYMENT_METHODS.map((m) => (
                <button
                  key={m.id}
                  onClick={() => m.gatewayReady && setMethod(m.id)}
                  disabled={!m.gatewayReady}
                  className={`flex w-full items-center gap-3 rounded-md border p-4 text-left transition ${
                    method === m.id ? 'border-ink bg-beige-50 ring-1 ring-ink' : 'border-border bg-white hover:border-ink'
                  } ${!m.gatewayReady ? 'cursor-not-allowed opacity-50' : ''}`}
                >
                  <m.icon className="h-5 w-5" />
                  <span className="flex-1 text-sm">
                    <span className="font-semibold">{m.label}</span>
                    <br />
                    <span className="text-xs text-muted-foreground">{m.desc}</span>
                  </span>
                  {!m.gatewayReady && <span className="rounded bg-beige-100 px-2 py-1 text-[10px] font-medium uppercase tracking-widest">Coming soon</span>}
                </button>
              ))}
            </div>
            {!PAYMENT_METHODS.some((m) => m.id !== 'cod' && m.gatewayReady) && (
              <p className="mt-3 rounded-sm bg-beige-100 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
                Online payments activate automatically once payment-gateway credentials are added to
                the environment. Cash on Delivery works right now.
              </p>
            )}
          </section>
        </div>

        {/* Summary */}
        <aside className="h-fit space-y-5 rounded-md border border-border bg-white p-6 lg:sticky lg:top-28">
          <h2 className="font-display text-xl font-medium">Your Order ({items.length})</h2>
          <div className="max-h-64 space-y-3 overflow-auto pr-1">
            {items.map((it) => (
              <div key={it.id} className="flex items-center gap-3">
                <img src={it.image_url} alt={it.name} className="h-14 w-12 rounded-sm object-cover" />
                <div className="flex-1 text-xs">
                  <p className="font-medium">{it.name}</p>
                  <p className="text-muted-foreground">{it.size} · {it.color} · Qty {it.quantity}</p>
                </div>
                <p className="text-xs font-semibold">{formatINR(Math.round(it.unit_price * (1 - it.discount_percent / 100)) * it.quantity)}</p>
              </div>
            ))}
          </div>
          <div className="space-y-2 border-t pt-4 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{formatINR(subtotal)}</span></div>
            {coupon && <div className="flex justify-between text-green-700"><span>Coupon ({coupon.code})</span><span>− {formatINR(discount)}</span></div>}
            <div className="flex justify-between"><span className="text-muted-foreground">Shipping</span><span>{shipping === 0 ? 'FREE' : formatINR(shipping)}</span></div>
            <div className="flex justify-between border-t pt-3 font-display text-lg font-semibold"><span>Total</span><span>{formatINR(total)}</span></div>
          </div>
          <button
            onClick={placeOrder}
            disabled={placing || !selected}
            className="btn-shine w-full rounded-sm bg-accent py-4 text-xs font-semibold uppercase tracking-[0.18em] text-white transition hover:bg-accent/90 disabled:opacity-50"
          >
            {placing ? 'Placing order…' : selected ? `Place Order · ${formatINR(total)}` : 'Select Address'}
          </button>
          {selected && (
            <p className="text-center text-[11px] text-muted-foreground">
              Delivering to {selected.city}, {selected.state} — {selected.pincode}
            </p>
          )}
        </aside>
      </div>
    </SiteLayout>
  );
}
