'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Heart, MapPin, Package, ShoppingBag, User2, CheckCircle2, Truck, ClipboardList } from 'lucide-react';
import SiteLayout from '@/components/site-layout';
import { useAuth, useCart, useWishlist } from '@/lib/store';
import { supabase } from '@/lib/supabase';
import {
  formatINR, ORDER_STATUS_FLOW, ORDER_STATUS_LABELS,
  type Address, type Order, type OrderItem, type OrderStatus,
} from '@/lib/types';
import { toast } from '@/hooks/use-toast';

const STATUS_ICONS: Record<string, typeof CheckCircle2> = {
  confirmed: ClipboardList, processing: Package, shipped: Truck,
  out_for_delivery: Truck, delivered: CheckCircle2,
};

export default function AccountPage() {
  const router = useRouter();
  const { user, profile, loading: authLoading, signOut } = useAuth();
  const { cartCount } = useCart();
  const { items: wishlist } = useWishlist();
  const [tab, setTab] = useState<'orders' | 'addresses' | 'profile'>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [orderItems, setOrderItems] = useState<Record<string, OrderItem[]>>({});
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddrForm, setShowAddrForm] = useState(false);
  const [form, setForm] = useState({ full_name: '', phone: '', line1: '', line2: '', city: '', state: '', pincode: '' });
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');

  useEffect(() => {
    if (!authLoading && !user) router.push('/login');
  }, [authLoading, user, router]);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.display_name ?? '');
      setPhone(profile.phone ?? '');
    }
  }, [profile]);

  const loadOrders = useCallback(async () => {
    const { data } = await supabase.from('orders').select('*').order('created_at', { ascending: false });
    const list = (data as Order[]) ?? [];
    setOrders(list);
    if (list.length) {
      const { data: items } = await supabase.from('order_items').select('*');
      const grouped: Record<string, OrderItem[]> = {};
      ((items as OrderItem[]) ?? []).forEach((it) => {
        grouped[it.order_id] = [...(grouped[it.order_id] ?? []), it];
      });
      setOrderItems(grouped);
    }
    setLoading(false);
  }, []);

  const loadAddresses = useCallback(async () => {
    const { data } = await supabase.from('addresses').select('*').order('is_default', { ascending: false });
    setAddresses((data as Address[]) ?? []);
  }, []);

  useEffect(() => {
    if (!user) return;
    loadOrders();
    loadAddresses();
  }, [user, loadOrders, loadAddresses]);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabase.from('profiles').update({ display_name: displayName, phone }).eq('id', user!.id);
    toast({ title: error ? 'Could not save profile.' : 'Profile updated.' });
  }

  async function addAddress() {
    if (!/^\d{10}$/.test(form.phone)) { toast({ title: 'Phone must be exactly 10 digits.' }); return; }
    if (!/^\d{6}$/.test(form.pincode)) { toast({ title: 'PIN code must be exactly 6 digits.' }); return; }
    const { data, error } = await supabase.from('addresses').insert({ ...form, is_default: addresses.length === 0 }).select();
    if (error || !data) { toast({ title: 'Could not save address.' }); return; }
    setAddresses((prev) => [...prev, (data as Address[])[0]]);
    setShowAddrForm(false);
    setForm({ full_name: '', phone: '', line1: '', line2: '', city: '', state: '', pincode: '' });
    toast({ title: 'Address saved.' });
  }

  if (authLoading || !user) {
    return <SiteLayout><div className="container-page py-24 text-center text-sm text-muted-foreground">Loading your account…</div></SiteLayout>;
  }

  const stats = [
    { icon: ShoppingBag, label: 'Cart items', value: cartCount, href: '/cart' },
    { icon: Heart, label: 'Wishlist', value: wishlist.length, href: '/wishlist' },
    { icon: Package, label: 'Orders', value: orders.length, href: '#orders' },
  ];

  return (
    <SiteLayout>
      <section className="border-b bg-beige-100 py-10">
        <div className="container-page flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="eyebrow">My DRESSIFY</p>
            <h1 className="mt-1 font-display text-4xl font-medium">Hello, {(displayName || profile?.email)?.split(' ')[0]}</h1>
          </div>
          <div className="flex gap-3">
            {stats.map((s) => (
              <Link key={s.label} href={s.href} className="card-lift flex items-center gap-3 rounded-md border border-border bg-white px-4 py-3">
                <s.icon className="h-5 w-5 text-accent" />
                <span><span className="block font-display text-lg font-semibold leading-none">{s.value}</span><span className="text-[11px] text-muted-foreground">{s.label}</span></span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <div className="container-page py-8">
        <div className="mb-8 flex gap-1 rounded-sm border border-border bg-white p-1 w-fit">
          {(['orders', 'addresses', 'profile'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`rounded-sm px-5 py-2 text-xs font-semibold uppercase tracking-widest transition ${
                tab === t ? 'bg-ink text-white' : 'text-muted-foreground hover:text-ink'
              }`}
            >
              {t === 'orders' ? 'Orders' : t === 'addresses' ? 'Addresses' : 'Profile'}
            </button>
          ))}
        </div>

        {tab === 'orders' && (
          <div id="orders" className="space-y-6">
            {loading ? (
              Array.from({ length: 2 }).map((_, i) => <div key={i} className="h-40 animate-pulse rounded-md bg-beige-100" />)
            ) : orders.length === 0 ? (
              <div className="py-16 text-center">
                <p className="font-display text-2xl">No orders yet</p>
                <Link href="/shop/all" className="mt-5 inline-block rounded-sm bg-ink px-8 py-3 text-xs font-semibold uppercase tracking-widest text-white">Start Shopping</Link>
              </div>
            ) : (
              orders.map((o) => {
                const stepIdx = ORDER_STATUS_FLOW.indexOf(o.status as OrderStatus);
                return (
                  <div key={o.id} className="rounded-md border border-border bg-white p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
                      <div>
                        <p className="font-mono text-sm font-semibold">#{o.id.slice(0, 8).toUpperCase()}</p>
                        <p className="text-xs text-muted-foreground">
                          Placed {new Date(o.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} · {o.payment_method === 'cod' ? 'Cash on Delivery' : 'Prepaid'}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-display text-lg font-semibold">{formatINR(o.total)}</p>
                        <p className={`text-xs font-medium ${o.status === 'cancelled' ? 'text-destructive' : 'text-green-700'}`}>{ORDER_STATUS_LABELS[o.status]}</p>
                      </div>
                    </div>

                    {/* Tracking */}
                    <div className="mt-5 flex items-center">
                      {ORDER_STATUS_FLOW.map((s, i) => {
                        const Icon = STATUS_ICONS[s];
                        const done = stepIdx >= i && o.status !== 'cancelled';
                        return (
                          <div key={s} className="flex flex-1 items-center last:flex-none">
                            <div className="flex flex-col items-center gap-1">
                              <span className={`flex h-8 w-8 items-center justify-center rounded-full border-2 ${done ? 'border-accent bg-accent text-white' : 'border-border bg-white text-muted-foreground'}`}>
                                <Icon className="h-4 w-4" />
                              </span>
                              <span className={`whitespace-nowrap text-[10px] font-medium ${done ? 'text-ink' : 'text-muted-foreground'}`}>{ORDER_STATUS_LABELS[s]}</span>
                            </div>
                            {i < ORDER_STATUS_FLOW.length - 1 && <div className={`mx-1 mb-4 h-0.5 flex-1 ${stepIdx > i ? 'bg-accent' : 'bg-border'}`} />}
                          </div>
                        );
                      })}
                    </div>

                    <div className="mt-5 flex flex-wrap gap-3 border-t pt-4">
                      {(orderItems[o.id] ?? []).map((it) => (
                        <div key={it.id} className="flex items-center gap-2.5">
                          <img src={it.image_url} alt={it.name} className="h-14 w-12 rounded-sm object-cover" />
                          <div className="text-xs">
                            <p className="font-medium">{it.name}</p>
                            <p className="text-muted-foreground">{it.size} · {it.color} · Qty {it.quantity}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {tab === 'addresses' && (
          <div className="space-y-4">
            {addresses.map((a) => (
              <div key={a.id} className="flex items-start justify-between gap-4 rounded-md border border-border bg-white p-5">
                <div className="text-sm">
                  <p className="font-semibold">{a.full_name} {a.is_default && <span className="ml-2 rounded bg-rose-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-accent">Default</span>}</p>
                  <p className="mt-1 text-muted-foreground">{a.line1}{a.line2 ? `, ${a.line2}` : ''}, {a.city}, {a.state} — {a.pincode}</p>
                  <p className="mt-0.5 text-muted-foreground">Phone: {a.phone}</p>
                </div>
                <button
                  onClick={async () => { await supabase.from('addresses').delete().eq('id', a.id); setAddresses((p) => p.filter((x) => x.id !== a.id)); }}
                  className="text-xs font-medium text-destructive underline"
                >
                  Remove
                </button>
              </div>
            ))}

            {showAddrForm ? (
              <div className="rounded-md border border-border bg-white p-5">
                <div className="grid gap-3 sm:grid-cols-2">
                  {(['full_name', 'phone', 'line1', 'line2', 'city', 'state', 'pincode'] as const).map((k) => (
                    <label key={k} className={k === 'line1' || k === 'line2' ? 'sm:col-span-2' : ''}>
                      <span className="mb-1 block text-xs font-semibold uppercase tracking-widest">{k.replace('_', ' ')}</span>
                      <input value={form[k]} onChange={(e) => setForm((p) => ({ ...p, [k]: e.target.value }))} className="h-10 w-full rounded-sm border border-input px-3 text-sm outline-none focus:ring-2 focus:ring-accent" />
                    </label>
                  ))}
                </div>
                <button onClick={addAddress} className="mt-4 rounded-sm bg-ink px-6 py-2.5 text-xs font-semibold uppercase tracking-widest text-white">Save Address</button>
              </div>
            ) : (
              <button onClick={() => setShowAddrForm(true)} className="flex items-center gap-2 text-sm font-medium text-accent">
                <MapPin className="h-4 w-4" /> Add new address
              </button>
            )}
          </div>
        )}

        {tab === 'profile' && (
          <form onSubmit={saveProfile} className="max-w-md space-y-5 rounded-md border border-border bg-white p-6">
            <div>
              <span className="mb-1 block text-xs font-semibold uppercase tracking-widest">Email</span>
              <p className="h-10 rounded-sm bg-beige-100 px-3 py-2.5 text-sm text-muted-foreground">{profile?.email}</p>
            </div>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-widest">Display name</span>
              <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="h-10 w-full rounded-sm border border-input px-3 text-sm outline-none focus:ring-2 focus:ring-accent" />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-widest">Phone</span>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="10-digit mobile" className="h-10 w-full rounded-sm border border-input px-3 text-sm outline-none focus:ring-2 focus:ring-accent" />
            </label>
            <div className="flex gap-3">
              <button className="btn-shine rounded-sm bg-ink px-8 py-3 text-xs font-semibold uppercase tracking-widest text-white">Save Changes</button>
              <button type="button" onClick={() => signOut()} className="rounded-sm border border-destructive px-6 py-3 text-xs font-semibold uppercase tracking-widest text-destructive transition hover:bg-destructive hover:text-white">
                Sign Out
              </button>
            </div>
          </form>
        )}
      </div>
    </SiteLayout>
  );
}
