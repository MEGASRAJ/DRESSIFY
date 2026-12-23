'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BarChart3, Package, Plus, ShieldAlert, ShoppingCart, Tag, Trash2, Users2, Pencil, X } from 'lucide-react';
import SiteLayout from '@/components/site-layout';
import { useAuth } from '@/lib/store';
import { supabase } from '@/lib/supabase';
import { formatINR, type Order, type OrderStatus, type Product } from '@/lib/types';
import { toast } from '@/hooks/use-toast';

const STATUSES: OrderStatus[] = ['confirmed', 'processing', 'shipped', 'out_for_delivery', 'delivered', 'cancelled'];
const EMPTY_PRODUCT = {
  slug: '', name: '', description: '', category: 'women', price: 999, discount_percent: 0,
  image_url: '', sizes: 'S,M,L,XL', colors: 'Black,Ivory', tags: 'casual', stock: 10,
  is_featured: false, is_trending: false, is_new: true, is_best_seller: false, is_active: true,
};

export default function AdminPage() {
  const router = useRouter();
  const { user, profile, loading: authLoading } = useAuth();
  const [tab, setTab] = useState<'overview' | 'products' | 'orders' | 'users' | 'discounts'>('overview');
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [users, setUsers] = useState<{ id: string; email: string; display_name: string | null; is_admin: boolean; created_at: string }[]>([]);
  const [coupons, setCoupons] = useState<{ code: string; discount_percent: number; description: string; is_active: boolean }[]>([]);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState<typeof EMPTY_PRODUCT>(EMPTY_PRODUCT);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && (!user || profile?.is_admin !== true)) router.push('/login');
  }, [authLoading, user, profile, router]);

  const load = useCallback(async () => {
    const [p, o, u, c] = await Promise.all([
      supabase.from('products').select('*').order('created_at', { ascending: false }),
      supabase.from('orders').select('*').order('created_at', { ascending: false }),
      supabase.from('profiles').select('*').order('created_at', { ascending: false }),
      supabase.from('coupons').select('*').order('code'),
    ]);
    setProducts((p.data as Product[]) ?? []);
    setOrders((o.data as Order[]) ?? []);
    setUsers((u.data as { id: string; email: string; display_name: string | null; is_admin: boolean; created_at: string }[]) ?? []);
    setCoupons((c.data as { code: string; discount_percent: number; description: string; is_active: boolean }[]) ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (profile?.is_admin) load();
  }, [profile, load]);

  const revenue = useMemo(() => orders.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + o.total, 0), [orders]);
  const unitsSold = useMemo(() => orders.filter((o) => o.status !== 'cancelled').length, [orders]);

  function startEdit(p: Product | null) {
    if (p) {
      setEditing(p);
      setForm({
        ...p,
        sizes: p.sizes.join(','), colors: p.colors.join(','), tags: p.tags.join(','),
      } as typeof EMPTY_PRODUCT);
    } else {
      setEditing(null);
      setForm(EMPTY_PRODUCT);
    }
    setShowForm(true);
  }

  async function saveProduct() {
    const payload = {
      slug: form.slug || form.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
      name: form.name,
      description: form.description,
      category: form.category,
      price: Number(form.price),
      discount_percent: Number(form.discount_percent),
      image_url: form.image_url || 'https://images.pexels.com/photos/8484131/pexels-photo-8484131.jpeg?auto=compress&cs=tinysrgb&h=900&w=700',
      sizes: form.sizes.split(',').map((s) => s.trim()).filter(Boolean),
      colors: form.colors.split(',').map((s) => s.trim()).filter(Boolean),
      tags: form.tags.split(',').map((s) => s.trim()).filter(Boolean),
      stock: Number(form.stock),
      is_featured: form.is_featured,
      is_trending: form.is_trending,
      is_new: form.is_new,
      is_best_seller: form.is_best_seller,
      is_active: form.is_active,
    };
    if (!payload.name) { toast({ title: 'Product name is required.' }); return; }
    const error = editing
      ? (await supabase.from('products').update(payload).eq('id', editing.id)).error
      : (await supabase.from('products').insert(payload)).error;
    if (error) { toast({ title: 'Could not save the product.', description: error.message }); return; }
    toast({ title: editing ? 'Product updated.' : 'Product added.' });
    setShowForm(false);
    load();
  }

  async function deleteProduct(id: string) {
    const { error } = await supabase.from('products').update({ is_active: false }).eq('id', id);
    if (error) { toast({ title: 'Could not remove product.' }); return; }
    toast({ title: 'Product removed from storefront.' });
    load();
  }

  async function updateOrderStatus(id: string, status: OrderStatus) {
    const { error } = await supabase.from('orders').update({ status }).eq('id', id);
    if (error) { toast({ title: 'Could not update order.' }); return; }
    setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status } : o)));
    toast({ title: `Order marked ${status.replace(/_/g, ' ')}.` });
  }

  if (authLoading || !profile?.is_admin) {
    return <SiteLayout><div className="container-page py-24 text-center text-sm text-muted-foreground">Verifying admin access…</div></SiteLayout>;
  }

  const TABS = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'products', label: 'Products', icon: Package },
    { id: 'orders', label: 'Orders', icon: ShoppingCart },
    { id: 'users', label: 'Users', icon: Users2 },
    { id: 'discounts', label: 'Discounts', icon: Tag },
  ] as const;

  return (
    <SiteLayout>
      <section className="bg-ink py-10 text-white">
        <div className="container-page">
          <p className="eyebrow !text-rose-300 flex items-center gap-2"><ShieldAlert className="h-4 w-4" /> Admin only</p>
          <h1 className="mt-1 font-display text-4xl font-medium">DRESSIFY Dashboard</h1>
        </div>
      </section>

      <div className="container-page py-8">
        <div className="mb-8 flex gap-1 overflow-x-auto rounded-sm border border-border bg-white p-1 w-fit">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 whitespace-nowrap rounded-sm px-4 py-2 text-xs font-semibold uppercase tracking-widest transition ${
                tab === t.id ? 'bg-ink text-white' : 'text-muted-foreground hover:text-ink'
              }`}
            >
              <t.icon className="h-4 w-4" /> {t.label}
            </button>
          ))}
        </div>

        {loading ? <div className="h-40 animate-pulse rounded-md bg-beige-100" /> : (
          <>
            {tab === 'overview' && (
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    { label: 'Revenue', value: formatINR(revenue) },
                    { label: 'Orders', value: orders.length },
                    { label: 'Products', value: products.filter((p) => p.is_active).length },
                    { label: 'Registered users', value: users.length },
                  ].map((s) => (
                    <div key={s.label} className="rounded-md border border-border bg-white p-6">
                      <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">{s.label}</p>
                      <p className="mt-2 font-display text-3xl font-semibold">{s.value}</p>
                    </div>
                  ))}
                </div>
                <div className="rounded-md border border-border bg-white p-6">
                  <h3 className="mb-4 font-display text-lg font-medium">Recent orders</h3>
                  {orders.slice(0, 5).map((o) => (
                    <div key={o.id} className="flex items-center justify-between border-b py-2.5 text-sm last:border-0">
                      <span className="font-mono text-xs">#{o.id.slice(0, 8).toUpperCase()}</span>
                      <span className="capitalize">{o.ship_name}</span>
                      <span className="text-xs text-muted-foreground">{new Date(o.created_at).toLocaleDateString('en-IN')}</span>
                      <span className="font-semibold">{formatINR(o.total)}</span>
                    </div>
                  ))}
                  {orders.length === 0 && <p className="text-sm text-muted-foreground">No orders yet.</p>}
                </div>
              </div>
            )}

            {tab === 'products' && (
              <div>
                <button onClick={() => startEdit(null)} className="btn-shine mb-5 flex items-center gap-2 rounded-sm bg-accent px-6 py-3 text-xs font-semibold uppercase tracking-widest text-white">
                  <Plus className="h-4 w-4" /> Add Product
                </button>
                {showForm && (
                  <div className="mb-6 rounded-md border border-border bg-white p-6">
                    <div className="mb-4 flex items-center justify-between">
                      <h3 className="font-display text-lg font-medium">{editing ? 'Edit' : 'New'} product</h3>
                      <button onClick={() => setShowForm(false)}><X className="h-4 w-4" /></button>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {([
                        ['name', 'Name'], ['slug', 'Slug (auto if blank)'], ['image_url', 'Image URL'],
                        ['price', 'Price (₹)'], ['discount_percent', 'Discount %'], ['stock', 'Stock'],
                        ['sizes', 'Sizes (comma-sep)'], ['colors', 'Colours (comma-sep)'], ['tags', 'Tags (comma-sep)'],
                      ] as const).map(([k, label]) => (
                        <label key={k} className={k === 'image_url' ? 'sm:col-span-2' : ''}>
                          <span className="mb-1 block text-xs font-semibold uppercase tracking-widest">{label}</span>
                          <input
                            value={String(form[k])}
                            onChange={(e) => setForm((p) => ({ ...p, [k]: e.target.value }))}
                            className="h-10 w-full rounded-sm border border-input px-3 text-sm outline-none focus:ring-2 focus:ring-accent"
                          />
                        </label>
                      ))}
                      <label>
                        <span className="mb-1 block text-xs font-semibold uppercase tracking-widest">Category</span>
                        <select value={form.category} onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))} className="h-10 w-full rounded-sm border border-input px-3 text-sm">
                          <option value="women">Women</option><option value="men">Men</option><option value="unisex">Unisex</option>
                        </select>
                      </label>
                    </div>
                    <label className="mt-3 block">
                      <span className="mb-1 block text-xs font-semibold uppercase tracking-widest">Description</span>
                      <textarea rows={3} value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="w-full rounded-sm border border-input p-3 text-sm outline-none focus:ring-2 focus:ring-accent" />
                    </label>
                    <div className="mt-3 flex flex-wrap gap-4 text-xs">
                      {([['is_featured', 'Featured'], ['is_trending', 'Trending'], ['is_new', 'New'], ['is_best_seller', 'Best seller'], ['is_active', 'Active']] as const).map(([k, label]) => (
                        <label key={k} className="flex items-center gap-1.5">
                          <input type="checkbox" checked={Boolean(form[k])} onChange={(e) => setForm((p) => ({ ...p, [k]: e.target.checked }))} />
                          {label}
                        </label>
                      ))}
                    </div>
                    <button onClick={saveProduct} className="mt-5 rounded-sm bg-ink px-8 py-3 text-xs font-semibold uppercase tracking-widest text-white">
                      {editing ? 'Save Changes' : 'Add Product'}
                    </button>
                  </div>
                )}
                <div className="overflow-x-auto rounded-md border border-border bg-white">
                  <table className="w-full text-sm">
                    <thead className="border-b bg-beige-50 text-left text-xs uppercase tracking-widest text-muted-foreground">
                      <tr>{['Product', 'Category', 'Price', 'Stock', 'Status', ''].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}</tr>
                    </thead>
                    <tbody>
                      {products.map((p) => (
                        <tr key={p.id} className="border-b last:border-0">
                          <td className="px-4 py-3"><div className="flex items-center gap-3"><img src={p.image_url} alt="" className="h-12 w-10 rounded-sm object-cover" /><span className="font-medium">{p.name}</span></div></td>
                          <td className="px-4 py-3 capitalize">{p.category}</td>
                          <td className="px-4 py-3">{formatINR(p.price)}</td>
                          <td className="px-4 py-3">{p.stock}</td>
                          <td className="px-4 py-3">{p.is_active ? <span className="text-green-700">Active</span> : <span className="text-muted-foreground">Hidden</span>}</td>
                          <td className="px-4 py-3">
                            <div className="flex gap-2">
                              <button onClick={() => startEdit(p)} aria-label="Edit" className="p-1.5 text-muted-foreground hover:text-ink"><Pencil className="h-4 w-4" /></button>
                              <button onClick={() => deleteProduct(p.id)} aria-label="Delete" className="p-1.5 text-muted-foreground hover:text-destructive"><Trash2 className="h-4 w-4" /></button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {tab === 'orders' && (
              <div className="space-y-4">
                {orders.length === 0 && <p className="text-sm text-muted-foreground">No orders yet.</p>}
                {orders.map((o) => (
                  <div key={o.id} className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-white p-5">
                    <div>
                      <p className="font-mono text-sm font-semibold">#{o.id.slice(0, 8).toUpperCase()}</p>
                      <p className="text-xs text-muted-foreground">{o.ship_name} · {o.ship_city} · {new Date(o.created_at).toLocaleDateString('en-IN')} · {o.payment_method.toUpperCase()}</p>
                    </div>
                    <p className="font-semibold">{formatINR(o.total)}</p>
                    <select
                      value={o.status}
                      onChange={(e) => updateOrderStatus(o.id, e.target.value as OrderStatus)}
                      className="h-9 rounded-sm border border-input px-3 text-xs capitalize outline-none"
                    >
                      {STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
                    </select>
                  </div>
                ))}
              </div>
            )}

            {tab === 'users' && (
              <div className="overflow-x-auto rounded-md border border-border bg-white">
                <table className="w-full text-sm">
                  <thead className="border-b bg-beige-50 text-left text-xs uppercase tracking-widest text-muted-foreground">
                    <tr>{['Email', 'Name', 'Admin', 'Joined'].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}</tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u.id} className="border-b last:border-0">
                        <td className="px-4 py-3">{u.email}</td>
                        <td className="px-4 py-3">{u.display_name ?? '—'}</td>
                        <td className="px-4 py-3">{u.is_admin ? <span className="rounded bg-ink px-2 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-white">Admin</span> : 'Customer'}</td>
                        <td className="px-4 py-3 text-muted-foreground">{new Date(u.created_at).toLocaleDateString('en-IN')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {tab === 'discounts' && (
              <div className="space-y-4">
                {coupons.map((c) => (
                  <div key={c.code} className="flex items-center justify-between rounded-md border border-border bg-white p-5">
                    <div>
                      <p className="font-mono text-sm font-semibold tracking-widest text-accent">{c.code}</p>
                      <p className="text-xs text-muted-foreground">{c.description}</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="font-display text-xl font-semibold">{c.discount_percent}%</span>
                      <button
                        onClick={async () => {
                          await supabase.from('coupons').update({ is_active: !c.is_active }).eq('code', c.code);
                          setCoupons((prev) => prev.map((x) => (x.code === c.code ? { ...x, is_active: !c.is_active } : x)));
                        }}
                        className={`rounded-sm px-4 py-2 text-[10px] font-semibold uppercase tracking-widest ${c.is_active ? 'bg-green-100 text-green-800' : 'bg-beige-100 text-muted-foreground'}`}
                      >
                        {c.is_active ? 'Active' : 'Inactive'}
                      </button>
                    </div>
                  </div>
                ))}
                <p className="text-xs text-muted-foreground">
                  New coupons can be added to the database with a code, percentage and description — they apply at cart instantly.
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </SiteLayout>
  );
}
