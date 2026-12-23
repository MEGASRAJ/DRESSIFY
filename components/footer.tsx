'use client';

import Link from 'next/link';
import { Instagram, Facebook, Twitter, MapPin, Phone, Mail } from 'lucide-react';
import { Logo } from '@/components/navbar';
import { Newsletter } from '@/components/newsletter';

export function Footer() {
  return (
    <footer className="bg-ink text-beige-100">
      <div className="container-page py-14">
        <div className="mb-12 rounded-md border border-beige-800 bg-ink-soft p-8 text-center">
          <p className="eyebrow mb-2 !text-beige-300">Join the list</p>
          <h3 className="mb-5 font-display text-2xl text-white">Get early access to drops & offers</h3>
          <Newsletter />
        </div>

        <div className="grid gap-10 md:grid-cols-4">
          <div>
            <Logo light />
            <p className="mt-3 text-sm leading-relaxed text-beige-300">
              Your Style. Your Identity. Premium Indian fashion with AI-powered styling, delivered
              across India.
            </p>
            <div className="mt-4 flex gap-3">
              <a href="#" aria-label="Instagram" className="rounded-full border border-beige-700 p-2 transition hover:bg-beige-800">
                <Instagram className="h-4 w-4" />
              </a>
              <a href="#" aria-label="Facebook" className="rounded-full border border-beige-700 p-2 transition hover:bg-beige-800">
                <Facebook className="h-4 w-4" />
              </a>
              <a href="#" aria-label="Twitter" className="rounded-full border border-beige-700 p-2 transition hover:bg-beige-800">
                <Twitter className="h-4 w-4" />
              </a>
            </div>
          </div>

          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-beige-300">Shop</p>
            <ul className="space-y-2 text-sm">
              <li><Link href="/shop/women" className="link-underline">Women</Link></li>
              <li><Link href="/shop/men" className="link-underline">Men</Link></li>
              <li><Link href="/shop/unisex" className="link-underline">Unisex</Link></li>
              <li><Link href="/collections" className="link-underline">Collections</Link></li>
              <li><Link href="/shop/all?sale=1" className="link-underline">Sale</Link></li>
            </ul>
          </div>

          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-beige-300">Company</p>
            <ul className="space-y-2 text-sm">
              <li><Link href="/ai-stylist" className="link-underline">AI Stylist</Link></li>
              <li><Link href="/account" className="link-underline">My Account</Link></li>
              <li><Link href="/wishlist" className="link-underline">Wishlist</Link></li>
              <li><Link href="/cart" className="link-underline">Cart</Link></li>
            </ul>
          </div>

          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-beige-300">Contact</p>
            <ul className="space-y-2.5 text-sm text-beige-300">
              <li className="flex items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0" /> 12 Style Lane, Bandra West, Mumbai 400050</li>
              <li className="flex items-center gap-2"><Phone className="h-4 w-4 shrink-0" /> +91 98765 43210</li>
              <li className="flex items-center gap-2"><Mail className="h-4 w-4 shrink-0" /> care@dressify.in</li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-beige-800 pt-6 text-xs text-beige-400 sm:flex-row">
          <p>© {new Date().getFullYear()} DRESSIFY. All rights reserved.</p>
          <p>Cash on Delivery · UPI · Cards · Net Banking</p>
        </div>
      </div>
    </footer>
  );
}
