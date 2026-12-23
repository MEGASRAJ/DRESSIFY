'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, Package, ArrowRight } from 'lucide-react';
import SiteLayout from '@/components/site-layout';
import { supabase } from '@/lib/supabase';
import { formatINR, ORDER_STATUS_LABELS, type Order, type OrderItem } from '@/lib/types';

function ConfirmationContent() {
  const params = useSearchParams();
  const orderId = params.get('orderId');
  const [order, setOrder] = useState<Order | null>(null);
  const [items, setItems] = useState<OrderItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!orderId) return;
    (async () => {
      const [o, it] = await Promise.all([
        supabase.from('orders').select('*').eq('id', orderId).maybeSingle(),
        supabase.from('order_items').select('*').eq('order_id', orderId),
      ]);
      setOrder((o.data as Order) ?? null);
      setItems((it.data as OrderItem[]) ?? []);
      setLoading(false);
    })();
  }, [orderId]);

  return (
    <div className="container-page max-w-2xl py-16 text-center">
      {loading ? (
        <div className="py-16"><div className="mx-auto h-16 w-16 animate-pulse rounded-full bg-beige-200" /></div>
      ) : !order ? (
        <>
          <p className="font-display text-3xl">We couldn&apos;t find that order</p>
          <Link href="/account" className="mt-6 inline-block rounded-sm bg-ink px-8 py-3.5 text-xs font-semibold uppercase tracking-widest text-white">
            View My Orders
          </Link>
        </>
      ) : (
        <>
          <CheckCircle2 className="mx-auto h-16 w-16 text-green-600" />
          <h1 className="mt-4 font-display text-4xl font-medium">Order Confirmed!</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Thank you, {order.ship_name.split(' ')[0]}. Your order is being prepared with care.
          </p>

          <div className="mt-8 rounded-md border border-border bg-white p-6 text-left">
            <div className="flex items-center justify-between border-b pb-4">
              <div>
                <p className="text-xs uppercase tracking-widest text-muted-foreground">Order</p>
                <p className="font-mono text-sm font-semibold">{order.id.slice(0, 8).toUpperCase()}</p>
              </div>
              <div className="text-right">
                <p className="text-xs uppercase tracking-widest text-muted-foreground">Status</p>
                <p className="text-sm font-semibold text-green-700">{ORDER_STATUS_LABELS[order.status]}</p>
              </div>
            </div>
            <div className="space-y-3 py-4">
              {items.map((it) => (
                <div key={it.id} className="flex items-center gap-3">
                  <img src={it.image_url} alt={it.name} className="h-14 w-12 rounded-sm object-cover" />
                  <div className="flex-1 text-left text-xs">
                    <p className="font-medium">{it.name}</p>
                    <p className="text-muted-foreground">{it.size} · {it.color} · Qty {it.quantity}</p>
                  </div>
                  <p className="text-xs font-semibold">{formatINR(it.unit_price * it.quantity)}</p>
                </div>
              ))}
            </div>
            <div className="space-y-1.5 border-t pt-4 text-sm">
              <div className="flex justify-between text-muted-foreground"><span>Subtotal</span><span>{formatINR(order.subtotal)}</span></div>
              {order.discount > 0 && <div className="flex justify-between text-green-700"><span>Discount {order.coupon_code ? `(${order.coupon_code})` : ''}</span><span>− {formatINR(order.discount)}</span></div>}
              <div className="flex justify-between text-muted-foreground"><span>Shipping</span><span>{order.shipping === 0 ? 'FREE' : formatINR(order.shipping)}</span></div>
              <div className="flex justify-between font-display text-lg font-semibold"><span>Total ({order.payment_method === 'cod' ? 'COD' : 'Prepaid'})</span><span>{formatINR(order.total)}</span></div>
            </div>
            <div className="mt-4 rounded-sm bg-beige-100 px-4 py-3 text-left text-xs leading-relaxed text-muted-foreground">
              Delivering to: {order.ship_line1}{order.ship_line2 ? `, ${order.ship_line2}` : ''}, {order.ship_city}, {order.ship_state} — {order.ship_pincode}
            </div>
          </div>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/account" className="btn-shine flex items-center gap-2 rounded-sm bg-ink px-8 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-white transition hover:bg-ink-soft">
              <Package className="h-4 w-4" /> Track Order
            </Link>
            <Link href="/shop/all" className="flex items-center gap-2 rounded-sm border border-ink px-8 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] transition hover:bg-ink hover:text-white">
              Continue Shopping <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </>
      )}
    </div>
  );
}

export default function OrderConfirmationPage() {
  return (
    <SiteLayout>
      <Suspense fallback={<div className="container-page py-24 text-center text-sm text-muted-foreground">Loading…</div>}>
        <ConfirmationContent />
      </Suspense>
    </SiteLayout>
  );
}
