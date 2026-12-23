import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { runStylistAgent, type ChatMessage } from '@/lib/agent';

export const dynamic = 'force-dynamic';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const message = typeof body.message === 'string' ? body.message.trim().slice(0, 1000) : '';
    const history: ChatMessage[] = Array.isArray(body.history)
      ? body.history
          .filter((m: unknown) => m && typeof (m as ChatMessage).content === 'string')
          .slice(-10)
          .map((m: ChatMessage) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content).slice(0, 2000) }))
      : [];
    if (!message) {
      return NextResponse.json({ error: 'Message is required.' }, { status: 400, headers: CORS });
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !serviceKey) {
      return NextResponse.json(
        { error: 'The shopping agent is not configured (missing SUPABASE_SERVICE_ROLE_KEY on the server).' },
        { status: 503, headers: CORS }
      );
    }

    // Resolve the caller's identity from their access token — never from the request body.
    const authHeader = req.headers.get('authorization') ?? '';
    const accessToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
    let userId: string | null = null;
    if (accessToken) {
      const admin = createClient(url, serviceKey, { auth: { persistSession: false } });
      const { data } = await admin.auth.getUser(accessToken);
      userId = data.user?.id ?? null;
    }

    const result = await runStylistAgent(url, serviceKey, message, history, { userId });
    return NextResponse.json(result, { headers: CORS });
  } catch (err) {
    console.error('stylist-chat error:', err);
    return NextResponse.json({ error: 'The agent could not process that. Please try again.' }, { status: 500, headers: CORS });
  }
}
