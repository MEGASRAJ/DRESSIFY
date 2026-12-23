'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Mail, Lock, User2, UserPlus } from 'lucide-react';
import SiteLayout from '@/components/site-layout';
import { supabase } from '@/lib/supabase';
import { toast } from '@/hooks/use-toast';

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: name } },
    });
    setBusy(false);
    if (error) {
      if (error.message.includes('already registered')) {
        setError('An account with this email already exists. Try signing in.');
      } else {
        setError('Could not create your account right now. Please try again.');
      }
      return;
    }
    toast({ title: 'Welcome to DRESSIFY!', description: 'Your account is ready.' });
    router.push('/');
  }

  return (
    <SiteLayout>
      <div className="container-page flex justify-center py-16">
        <div className="w-full max-w-md">
          <div className="rounded-md border border-border bg-white p-8 shadow-sm">
            <p className="eyebrow">Join the house</p>
            <h1 className="mt-2 font-display text-3xl font-medium">Create Account</h1>
            <p className="mt-1 text-sm text-muted-foreground">One account for carts, wishlists and orders.</p>

            <form onSubmit={submit} className="mt-7 space-y-4">
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold uppercase tracking-widest">Full name</span>
                <span className="flex items-center rounded-sm border border-input focus-within:ring-2 focus-within:ring-accent">
                  <User2 className="ml-3 h-4 w-4 text-muted-foreground" />
                  <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Aarav Kapoor" className="h-11 w-full bg-transparent px-3 text-sm outline-none" />
                </span>
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold uppercase tracking-widest">Email</span>
                <span className="flex items-center rounded-sm border border-input focus-within:ring-2 focus-within:ring-accent">
                  <Mail className="ml-3 h-4 w-4 text-muted-foreground" />
                  <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="h-11 w-full bg-transparent px-3 text-sm outline-none" />
                </span>
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold uppercase tracking-widest">Password</span>
                <span className="flex items-center rounded-sm border border-input focus-within:ring-2 focus-within:ring-accent">
                  <Lock className="ml-3 h-4 w-4 text-muted-foreground" />
                  <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 6 characters" className="h-11 w-full bg-transparent px-3 text-sm outline-none" />
                </span>
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold uppercase tracking-widest">Confirm password</span>
                <span className="flex items-center rounded-sm border border-input focus-within:ring-2 focus-within:ring-accent">
                  <Lock className="ml-3 h-4 w-4 text-muted-foreground" />
                  <input type="password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Repeat password" className="h-11 w-full bg-transparent px-3 text-sm outline-none" />
                </span>
              </label>

              {error && <p className="rounded-sm bg-rose-50 px-3 py-2 text-sm text-destructive">{error}</p>}

              <button
                disabled={busy}
                className="btn-shine flex w-full items-center justify-center gap-2 rounded-sm bg-ink py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-white transition hover:bg-ink-soft disabled:opacity-60"
              >
                <UserPlus className="h-4 w-4" /> {busy ? 'Creating account…' : 'Create Account'}
              </button>
            </form>

            <p className="mt-5 text-center text-xs text-muted-foreground">
              Already have an account? <Link href="/login" className="text-accent underline">Sign in</Link>
            </p>
          </div>
        </div>
      </div>
    </SiteLayout>
  );
}
