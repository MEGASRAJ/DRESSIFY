'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Mail, KeyRound } from 'lucide-react';
import SiteLayout from '@/components/site-layout';
import { supabase } from '@/lib/supabase';
import { toast } from '@/hooks/use-toast';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/login`,
    });
    setBusy(false);
    if (error) {
      setError('Could not send the reset link right now. Please check the address and try again.');
      return;
    }
    setSent(true);
  }

  return (
    <SiteLayout>
      <div className="container-page flex justify-center py-16">
        <div className="w-full max-w-md">
          <div className="rounded-md border border-border bg-white p-8 shadow-sm">
            <p className="eyebrow flex items-center gap-2"><KeyRound className="h-3.5 w-3.5 text-accent" /> Account recovery</p>
            <h1 className="mt-2 font-display text-3xl font-medium">Forgot Password</h1>

            {sent ? (
              <div className="mt-6 space-y-4">
                <p className="rounded-sm bg-green-50 px-4 py-3 text-sm text-green-800">
                  If an account exists for <strong>{email}</strong>, a reset link is on its way. Check
                  your inbox (and spam folder).
                </p>
                <Link href="/login" className="block text-center text-sm font-medium text-accent underline">
                  Back to sign in
                </Link>
              </div>
            ) : (
              <>
                <p className="mt-1 text-sm text-muted-foreground">Enter your email and we&apos;ll send you a reset link.</p>
                <form onSubmit={submit} className="mt-7 space-y-4">
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-semibold uppercase tracking-widest">Email</span>
                    <span className="flex items-center rounded-sm border border-input focus-within:ring-2 focus-within:ring-accent">
                      <Mail className="ml-3 h-4 w-4 text-muted-foreground" />
                      <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="h-11 w-full bg-transparent px-3 text-sm outline-none" />
                    </span>
                  </label>
                  {error && <p className="rounded-sm bg-rose-50 px-3 py-2 text-sm text-destructive">{error}</p>}
                  <button
                    disabled={busy}
                    className="btn-shine w-full rounded-sm bg-ink py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-white transition hover:bg-ink-soft disabled:opacity-60"
                  >
                    {busy ? 'Sending…' : 'Send Reset Link'}
                  </button>
                </form>
                <p className="mt-5 text-center text-xs text-muted-foreground">
                  Remembered it? <Link href="/login" className="text-accent underline">Sign in</Link>
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </SiteLayout>
  );
}
