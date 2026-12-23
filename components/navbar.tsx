'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Heart, LayoutDashboard, Menu, Search, ShoppingBag, Sparkles, User2, X } from 'lucide-react';
import { useAuth, useCart, useWishlist } from '@/lib/store';

const NAV_LINKS = [
  { href: '/shop/women', label: 'Women' },
  { href: '/shop/men', label: 'Men' },
  { href: '/shop/unisex', label: 'Unisex' },
  { href: '/collections', label: 'Collections' },
  { href: '/ai-stylist', label: 'AI Stylist' },
  { href: '/colour-match', label: 'Colour Match' },
  { href: '/virtual-try-on', label: 'Try-On' },
  { href: '/fashion-quiz', label: 'Style Quiz' },
  { href: '/inspiration', label: 'Inspiration' },
];

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className={`font-display text-2xl font-bold tracking-[0.08em] ${light ? 'text-white' : 'text-ink'}`}>
      DRESSIFY
    </span>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const { user, profile, signOut } = useAuth();
  const { cartCount } = useCart();
  const { items: wishlist } = useWishlist();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  const isAdmin = profile?.is_admin === true;

  return (
    <header
      className={`sticky top-0 z-50 border-b bg-white/90 backdrop-blur transition-shadow ${
        scrolled ? 'shadow-[0_10px_30px_-18px_rgba(17,17,16,0.35)]' : ''
      }`}
    >
      <div className="bg-ink py-1.5 text-center text-[11px] font-medium uppercase tracking-[0.2em] text-beige-100">
        Free shipping across India on orders over ₹1,999
      </div>
      <div className="container-page flex h-16 items-center gap-6">
        <button
          className="lg:hidden"
          aria-label="Toggle menu"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>

        <Link href="/" className="shrink-0">
          <Logo />
        </Link>

        <nav className="hidden items-center gap-7 text-sm font-medium lg:flex">
          {NAV_LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`link-underline transition-colors hover:text-accent ${
                pathname.startsWith(l.href) ? 'text-accent' : 'text-ink'
              }`}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1">
          <form
            action="/shop/all"
            className="hidden items-center rounded-sm border border-input bg-beige-50 pr-2 md:flex"
          >
            <input
              name="q"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search styles…"
              className="h-9 w-44 bg-transparent px-3 text-sm outline-none"
            />
            <button aria-label="Search">
              <Search className="h-4 w-4 text-muted-foreground" />
            </button>
          </form>

          {isAdmin && (
            <Link
              href="/admin"
              aria-label="Admin dashboard"
              className="rounded-full p-2.5 transition hover:bg-beige-100"
            >
              <LayoutDashboard className="h-5 w-5" />
            </Link>
          )}

          <Link href="/wishlist" aria-label="Wishlist" className="relative rounded-full p-2.5 transition hover:bg-beige-100">
            <Heart className="h-5 w-5" />
            {wishlist.length > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-accent text-[10px] font-bold text-white">
                {wishlist.length}
              </span>
            )}
          </Link>

          <Link href="/cart" aria-label="Cart" className="relative rounded-full p-2.5 transition hover:bg-beige-100">
            <ShoppingBag className="h-5 w-5" />
            {cartCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-accent text-[10px] font-bold text-white">
                {cartCount}
              </span>
            )}
          </Link>

          {user ? (
            <div className="relative group">
              <Link href="/account" aria-label="Account" className="rounded-full p-2.5 transition hover:bg-beige-100">
                <User2 className="h-5 w-5" />
              </Link>
              <div className="invisible absolute right-0 top-full w-44 rounded-sm border border-border bg-white py-1 opacity-0 shadow-lg transition-all group-hover:visible group-hover:opacity-100">
                <Link href="/account" className="block px-4 py-2 text-sm hover:bg-beige-50">
                  My Account
                </Link>
                <button
                  onClick={() => signOut()}
                  className="block w-full px-4 py-2 text-left text-sm text-destructive hover:bg-beige-50"
                >
                  Sign Out
                </button>
              </div>
            </div>
          ) : (
            <Link
              href="/login"
              className="ml-2 hidden rounded-sm bg-ink px-4 py-2 text-xs font-semibold uppercase tracking-widest text-white transition hover:bg-ink-soft sm:block"
            >
              Sign In
            </Link>
          )}
        </div>
      </div>

      {open && (
        <nav className="border-t bg-white px-4 py-3 lg:hidden">
          {NAV_LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="block py-2.5 text-sm font-medium">
              {l.label}
            </Link>
          ))}
          {!user && (
            <Link href="/login" className="block py-2.5 text-sm font-medium text-accent">
              Sign In
            </Link>
          )}
        </nav>
      )}
    </header>
  );
}

export function SparkleIcon() {
  return <Sparkles className="h-4 w-4" />;
}
