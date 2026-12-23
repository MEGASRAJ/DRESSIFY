'use client';

import React, { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { toast } from '@/hooks/use-toast';

export function Newsletter() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);

  async function subscribe(e: React.FormEvent) {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast({ title: 'Please enter a valid email address.' });
      return;
    }
    setBusy(true);
    const { error } = await supabase.from('newsletter_subscribers').insert({ email });
    setBusy(false);
    if (error) {
      if (error.code === '23505') {
        toast({ title: 'You are already subscribed.' });
      } else {
        toast({ title: 'Could not subscribe right now. Please try again.' });
      }
      return;
    }
    toast({ title: 'Welcome to the DRESSIFY list!', description: 'Look out for early drops and offers.' });
    setEmail('');
  }

  return (
    <form onSubmit={subscribe} className="mx-auto flex w-full max-w-md gap-2">
      <input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Your email address"
        className="h-11 flex-1 rounded-sm border border-input bg-white/95 px-4 text-sm outline-none ring-offset-background focus:ring-2 focus:ring-accent"
      />
      <button
        type="submit"
        disabled={busy}
        className="btn-shine h-11 rounded-sm bg-accent px-6 text-sm font-semibold text-white transition hover:bg-accent/90 disabled:opacity-60"
      >
        {busy ? 'Joining…' : 'Subscribe'}
      </button>
    </form>
  );
}
