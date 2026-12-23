'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { supabase } from '@/lib/supabase';
import type { User } from '@supabase/supabase-js';
import type { CartItem, Profile, Product, WishlistItem } from '@/lib/types';

/* ---------------- Auth ---------------- */

interface AuthCtx {
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}
const AuthContext = createContext<AuthCtx>({
  user: null,
  profile: null,
  loading: true,
  signOut: async () => {},
  refreshProfile: async () => {},
});
export const useAuth = () => useContext(AuthContext);

export const RECENT_KEY = 'dressify_recent';

/* ---------------- Cart ---------------- */

interface CartCtx {
  items: CartItem[];
  loading: boolean;
  addToCart: (
    product: Product,
    opts?: { size?: string; color?: string; quantity?: number }
  ) => Promise<void>;
  updateQuantity: (id: string, quantity: number) => Promise<void>;
  removeItem: (id: string) => Promise<void>;
  clearCart: () => Promise<void>;
  cartCount: number;
  subtotal: number;
}
const CartContext = createContext<CartCtx>({
  items: [],
  loading: true,
  addToCart: async () => {},
  updateQuantity: async () => {},
  removeItem: async () => {},
  clearCart: async () => {},
  cartCount: 0,
  subtotal: 0,
});
export const useCart = () => useContext(CartContext);

/* ---------------- Wishlist ---------------- */

interface WishlistCtx {
  items: WishlistItem[];
  loading: boolean;
  addToWishlist: (product: Product) => Promise<void>;
  removeFromWishlist: (id: string) => Promise<void>;
  inWishlist: (productId: string) => boolean;
}
const WishlistContext = createContext<WishlistCtx>({
  items: [],
  loading: true,
  addToWishlist: async () => {},
  removeFromWishlist: async () => {},
  inWishlist: () => false,
});
export const useWishlist = () => useContext(WishlistContext);

/* ---------------- Recently viewed (local) ---------------- */

interface RecentCtx {
  recent: Product[];
  pushRecent: (product: Product) => void;
}
const RecentContext = createContext<RecentCtx>({ recent: [], pushRecent: () => {} });
export const useRecent = () => useContext(RecentContext);

function readLocalJSON<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function StoreProviders({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<CartItem[]>([]);
  const [cartLoading, setCartLoading] = useState(true);
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [wishlistLoading, setWishlistLoading] = useState(true);
  const [recent, setRecent] = useState<Product[]>([]);

  const loadProfile = useCallback(async (userId: string) => {
    const { data } = await supabase
      .from('profiles')
      .select('id, email, display_name, phone, is_admin')
      .eq('id', userId)
      .maybeSingle();
    setProfile((data as Profile) ?? null);
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      if (data.session?.user) loadProfile(data.session.user.id);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        (async () => loadProfile(session.user.id))();
      } else {
        setProfile(null);
      }
    });

    return () => subscription.unsubscribe();
  }, [loadProfile]);

  useEffect(() => {
    setRecent(readLocalJSON<Product[]>(RECENT_KEY, []));
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!user) {
        setItems([]);
        setCartLoading(false);
        setWishlist([]);
        setWishlistLoading(false);
        return;
      }
      setCartLoading(true);
      setWishlistLoading(true);
      const [cart, wl] = await Promise.all([
        supabase.from('cart_items').select('*').order('created_at', { ascending: false }),
        supabase.from('wishlist_items').select('*').order('created_at', { ascending: false }),
      ]);
      if (cancelled) return;
      setItems((cart.data as CartItem[]) ?? []);
      setWishlist((wl.data as WishlistItem[]) ?? []);
      setCartLoading(false);
      setWishlistLoading(false);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const addToCart = useCallback(
    async (product: Product, opts?: { size?: string; color?: string; quantity?: number }) => {
      if (!user) throw new Error('signin');
      const size = opts?.size ?? product.sizes?.[0] ?? 'M';
      const color = opts?.color ?? product.colors?.[0] ?? 'Default';
      const quantity = opts?.quantity ?? 1;

      const { data: existing } = await supabase
        .from('cart_items')
        .select('id, quantity')
        .eq('user_id', user.id)
        .eq('product_id', product.id)
        .eq('size', size)
        .eq('color', color)
        .maybeSingle();

      if (existing) {
        const { data, error } = await supabase
          .from('cart_items')
          .update({ quantity: existing.quantity + quantity })
          .eq('id', existing.id)
          .select();
        if (error) throw error;
        setItems((prev) =>
          prev.map((it) => (it.id === existing.id ? (data as CartItem[])[0] : it))
        );
      } else {
        const { data, error } = await supabase
          .from('cart_items')
          .insert({
            product_id: product.id,
            name: product.name,
            slug: product.slug,
            image_url: product.image_url,
            unit_price: product.price,
            discount_percent: product.discount_percent,
            size,
            color,
            quantity,
          })
          .select();
        if (error) throw error;
        setItems((prev) => [...(data as CartItem[]), ...prev]);
      }
    },
    [user]
  );

  const updateQuantity = useCallback(async (id: string, quantity: number) => {
    if (quantity < 1) return;
    const { error } = await supabase.from('cart_items').update({ quantity }).eq('id', id);
    if (error) throw error;
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, quantity } : it)));
  }, []);

  const removeItem = useCallback(async (id: string) => {
    const { error } = await supabase.from('cart_items').delete().eq('id', id);
    if (error) throw error;
    setItems((prev) => prev.filter((it) => it.id !== id));
  }, []);

  const clearCart = useCallback(async () => {
    if (!user) return;
    const { error } = await supabase.from('cart_items').delete().eq('user_id', user.id);
    if (error) throw error;
    setItems([]);
  }, [user]);

  const addToWishlist = useCallback(
    async (product: Product) => {
      if (!user) throw new Error('signin');
      const { data, error } = await supabase
        .from('wishlist_items')
        .upsert(
          {
            product_id: product.id,
            name: product.name,
            slug: product.slug,
            image_url: product.image_url,
            price: product.price,
            discount_percent: product.discount_percent,
          },
          { onConflict: 'user_id,product_id' }
        )
        .select();
      if (error) throw error;
      setWishlist((prev) => {
        const rest = prev.filter((w) => w.product_id !== product.id);
        return [...((data as WishlistItem[]) ?? []), ...rest];
      });
    },
    [user]
  );

  const removeFromWishlist = useCallback(async (id: string) => {
    const { error } = await supabase.from('wishlist_items').delete().eq('id', id);
    if (error) throw error;
    setWishlist((prev) => prev.filter((w) => w.id !== id));
  }, []);

  const inWishlist = useCallback(
    (productId: string) => wishlist.some((w) => w.product_id === productId),
    [wishlist]
  );

  const pushRecent = useCallback((product: Product) => {
    setRecent((prev) => {
      const next = [product, ...prev.filter((p) => p.id !== product.id)].slice(0, 8);
      try {
        window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const cartCount = useMemo(() => items.reduce((n, it) => n + it.quantity, 0), [items]);
  const subtotal = useMemo(
    () =>
      items.reduce(
        (sum, it) =>
          sum + Math.round(it.unit_price * (1 - it.discount_percent / 100)) * it.quantity,
        0
      ),
    [items]
  );

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setProfile(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        signOut,
        refreshProfile: () => loadProfile(user?.id ?? ''),
      }}
    >
      <CartContext.Provider
        value={{
          items,
          loading: cartLoading,
          addToCart,
          updateQuantity,
          removeItem,
          clearCart,
          cartCount,
          subtotal,
        }}
      >
        <WishlistContext.Provider
          value={{
            items: wishlist,
            loading: wishlistLoading,
            addToWishlist,
            removeFromWishlist,
            inWishlist,
          }}
        >
          <RecentContext.Provider value={{ recent, pushRecent }}>{children}</RecentContext.Provider>
        </WishlistContext.Provider>
      </CartContext.Provider>
    </AuthContext.Provider>
  );
}
