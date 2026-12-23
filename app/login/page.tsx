'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Mail, Lock, LogIn, Sparkles } from 'lucide-react';
import SiteLayout from '@/components/site-layout';
import { supabase } from '@/lib/supabase';
import { toast } from '@/hooks/use-toast';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) {
      setError(
        error.message === 'Invalid login credentials'
          ? 'That email and password combination is incorrect.'
          : 'Could not sign in right now. Please try again.'
      );
      return;
    }
    toast({ title: 'Welcome back to DRESSIFY!' });
    router.push('/');
  }

  return (
    <SiteLayout>
      <div className="container-page flex justify-center py-16">
        <div className="w-full max-w-md">
          <div className="rounded-md border border-border bg-white p-8 shadow-sm">
            <p className="eyebrow flex items-center gap-2"><Sparkles className="h-3.5 w-3.5 text-accent" /> Welcome back</p>
            <h1 className="mt-2 font-display text-3xl font-medium">Sign In</h1>
            <p className="mt-1 text-sm text-muted-foreground">Your cart, wishlist and orders await.</p>

            <form onSubmit={submit} className="mt-7 space-y-4">
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold uppercase tracking-widest">Email</span>
                <span className="flex items-center rounded-sm border border-input focus-within:ring-2 focus-within:ring-accent">
                  <Mail className="ml-3 h-4 w-4 text-muted-foreground" />
                  <input
                    type="email" required value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="h-11 w-full bg-transparent px-3 text-sm outline-none"
                  />
                </span>
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold uppercase tracking-widest">Password</span>
                <span className="flex items-center rounded-sm border border-input focus-within:ring-2 focus-within:ring-accent">
                  <Lock className="ml-3 h-4 w-4 text-muted-foreground" />
                  <input
                    type="password" required minLength={6} value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="h-11 w-full bg-transparent px-3 text-sm outline-none"
                  />
                </span>
              </label>

              {error && <p className="rounded-sm bg-rose-50 px-3 py-2 text-sm text-destructive">{error}</p>}

              <button
                disabled={busy}
                className="btn-shine flex w-full items-center justify-center gap-2 rounded-sm bg-ink py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-white transition hover:bg-ink-soft disabled:opacity-60"
              >
                <LogIn className="h-4 w-4" /> {busy ? 'Signing in…' : 'Sign In'}
              </button>
            </form>

            <div className="mt-5 flex justify-between text-xs">
              <Link href="/register" className="font-medium text-accent underline">Create an account</Link>
              <Link href="/forgot-password" className="text-muted-foreground underline">Forgot password?</Link>
            </div>
          </div>
          <p className="mt-4 text-center text-xs text-muted-foreground">
            New here? <Link href="/register" className="text-accent underline">Join DRESSIFY</Link> for early drops and faster checkout.
          </p>
        </div>
      </div>
    </SiteLayout>
  );
}
