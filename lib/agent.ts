import { createClient, SupabaseClient } from '@supabase/supabase-js';
import type { Category } from '@/lib/types';
import { formatINR } from '@/lib/types';
import { OCCASIONS } from '@/lib/stylist';
import {
  searchProducts, filterByBudget, filterByColor, checkInventory,
  recommendOutfits, suggestAccessories, getProductDetails, getOrderStatus,
  type AgentContext,
} from '@/lib/agent-tools';

/**
 * The Fashion Shopping Agent.
 *
 * Two modes, both calling the same strict database tools (never inventing
 * products or prices):
 *  - LLM mode: an OpenAI tool-calling loop decides which tools to call.
 *  - Rule mode (no API key): a transparent intent parser maps the message to
 *    tool calls. Responses are labelled rule-based, never as AI.
 */

export interface ChatMessage { role: 'user' | 'assistant'; content: string }

export interface ProductCardData {
  id: string; slug: string; name: string; image_url: string;
  price: number; discount_percent: number; final_price: number;
  colors: string[]; sizes: string[]; category: string;
}

export interface AgentResponse {
  reply: string;
  products: ProductCardData[];
  mode: 'llm' | 'rule';
  tools_used: string[];
  pairing_suggestions?: string[];
  outfit_total?: number | null;
  within_budget?: boolean | null;
  notes?: string[];
}

function serviceClient(supabaseUrl: string, serviceKey: string) {
  return createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
}

/* ---------------- Rule-based intent parsing ---------------- */

const COLOUR_WORDS = [
  'white', 'black', 'grey', 'gray', 'navy', 'sky blue', 'blue', 'royal blue',
  'green', 'olive green', 'mint green', 'beige', 'cream', 'brown', 'maroon',
  'red', 'pink', 'light pink', 'lavender', 'purple', 'yellow', 'mustard',
  'orange', 'teal', 'gold', 'silver', 'rust', 'sage', 'ivory', 'charcoal',
];

function parseColours(text: string): string[] {
  const t = text.toLowerCase();
  const found: string[] = [];
  for (const c of COLOUR_WORDS) {
    if (t.includes(c)) {
      const pretty = c.replace(/\b\w/g, (m) => m.toUpperCase());
      if (!found.some((f) => f.toLowerCase() === pretty.toLowerCase() || pretty.toLowerCase().includes(f.toLowerCase()))) {
        found.push(pretty);
      }
    }
  }
  return found.slice(0, 3);
}

function parseBudget(text: string): number | undefined {
  const t = text.toLowerCase().replace(/,/g, '');
  const m = t.match(/(?:under|below|upto|up to|less than|max(?:imum)?|within|budget(?: of)?)\s*(?:rs\.?|₹|inr)?\s*(\d{3,6})/) ?? t.match(/(?:rs\.?|₹|inr)\s*(\d{3,6})/);
  if (m) return Number(m[1]);
  return undefined;
}

function parseGender(text: string): Category | undefined {
  const t = text.toLowerCase();
  if (/\bmen'?s?\b|\bfor men\b|\bmale\b/.test(t)) return 'men';
  if (/\bwomen'?s?\b|\bfor women\b|\bfemale\b|\bladies\b/.test(t)) return 'women';
  if (/\bunisex\b/.test(t)) return 'unisex';
  return undefined;
}

function parseOccasion(text: string): string | undefined {
  const t = text.toLowerCase();
  const alias: Record<string, string> = {
    'party': 'birthday-party', 'birthday': 'birthday-party',
    'college': 'college', 'farewell': 'college-farewell',
    'office': 'office', 'work': 'office', 'meeting': 'business-meeting',
    'interview': 'job-interview', 'job': 'job-interview',
    'wedding': 'wedding', 'shaadi': 'wedding',
    'reception': 'reception', 'engagement': 'engagement',
    'date': 'date-night', 'festival': 'festival', 'diwali': 'festival',
    'family': 'family-function', 'beach': 'beach-party',
    'travel': 'travel', 'gym': 'gym', 'sports': 'sports',
    'graduation': 'graduation', 'photoshoot': 'photoshoot',
    'traditional': 'traditional-events', 'casual': 'casual-outing',
    'outing': 'casual-outing',
  };
  for (const [key, id] of Object.entries(alias)) {
    if (new RegExp(`\\b${key}\\b`).test(t)) return id;
  }
  return undefined;
}

function parseType(text: string): string | undefined {
  const t = text.toLowerCase();
  if (/kurta|saree|dress|shirt|t-?shirt|hoodie|kurti|lehenga|jeans|top\b/.test(t)) {
    if (/jean/.test(t)) return 'bottom';
    if (/kurt[ai]/.test(t)) return 'kurta';
    return t.match(/kurta|saree|dress|shirt|t-?shirt|hoodie|kurti|lehenga|top/)?.[0].replace(/t-?shirt/i, 't-shirt');
  }
  if (/shoe|sneaker|heel|sandal/.test(t)) return 'footwear';
  if (/watch|bag|belt|sunglass|wallet|scarf|earring|necklace/.test(t)) return 'accessory';
  if (/outfit|look|dress me|full|complete/.test(t)) return 'outfit';
  return undefined;
}

function titleCase(s: string) { return s.replace(/\b\w/g, (m) => m.toUpperCase()); }

async function runRuleAgent(
  supabase: SupabaseClient,
  message: string,
  ctx: AgentContext
): Promise<AgentResponse> {
  const gender = parseGender(message) ?? 'unisex';
  const budget = parseBudget(message);
  const colors = parseColours(message);
  const occasion = parseOccasion(message);
  const type = parseType(message);
  const toolsUsed: string[] = [];
  const notes: string[] = [];
  let products: ProductCardData[] = [];
  let pairing: string[] | undefined;
  let outfitTotal: number | null | undefined;
  let withinBudget: boolean | null | undefined;
  let reply: string;

  const toCards = (rows: unknown[]): ProductCardData[] =>
    (rows as { id: string; slug: string; name: string; image_url: string; price: number; discount_percent: number; final_price: number; colors: string[]; sizes: string[]; category: string }[])
      .map((p) => ({ ...p }));

  if (/\border|track|order status|my order/i.test(message)) {
    const res = await getOrderStatus(supabase, ctx, {});
    toolsUsed.push('get_order_status');
    const orders = res.orders ?? [];
    if (!res.authorized) {
      reply = 'Please sign in and I can show the status of your orders.';
    } else if (!orders.length) {
      reply = "You don't have any orders yet. Once you place one, I can track it for you.";
    } else {
      reply = `Here are your recent orders:\n${orders
        .map((o) => `• ${o.id.slice(0, 8)}… — ${o.status.replace(/_/g, ' ')} — ${formatINR(o.total)}`)
        .join('\n')}`;
    }
    return { reply, products, mode: 'rule', tools_used: toolsUsed, notes };
  }

  if (type === 'outfit' || /complete outfit|whole look|dress me/i.test(message) || (occasion && !type)) {
    const res = await recommendOutfits(supabase, { gender, occasion: occasion ?? 'casual-outing', budget, colors });
    toolsUsed.push('recommend_outfits');
    const o = res.outfit;
    const pieces = [o?.top, o?.bottom, o?.footwear, o?.accessory, o?.watch].filter(Boolean) as ProductCardData[];
    products = pieces;
    outfitTotal = o?.total_price ?? null;
    withinBudget = o?.within_budget ?? null;
    const parts: string[] = [];
    parts.push(`Here's a ${occasion ? occasion.replace(/-/g, ' ') : 'casual'} look for ${gender === 'unisex' ? 'you' : gender}`);
    if (budget) parts.push(`within ${formatINR(budget)}`);
    parts.push(pieces.length ? ', picked from our live catalogue:' : '.');
    reply = pieces.length
      ? `${parts.join(' ')}\n${pieces.map((p) => `• ${p.name} — ${formatINR(p.final_price)}`).join('\n')}`
      : "I couldn't build a complete outfit with those filters. Try a higher budget or remove a colour restriction.";
    if (budget !== undefined && withinBudget === false) {
      reply += `\nNote: the closest matching pieces total ${formatINR(outfitTotal ?? 0)}, above your ${formatINR(budget)} cap — swap or remove a piece in the board below.`;
    }
    notes.push(...res.notes);
    return { reply, products, mode: 'rule', tools_used: toolsUsed, outfit_total: outfitTotal, within_budget: withinBudget, notes };
  }

  if (colors.length && !type) {
    const res = await filterByColor(supabase, { color: colors[0], gender, budget, occasion });
    toolsUsed.push('filter_by_color');
    products = toCards(res.products);
    pairing = res.pairing_suggestions;
    reply = products.length
      ? `Pieces in ${res.selected_color}${budget ? ` under ${formatINR(budget)}` : ''} — shown first, with the colours that pair with ${res.selected_color} listed separately below.`
      : `I couldn't find ${res.selected_color} pieces with those filters. Colours that pair well with ${res.selected_color}: ${res.pairing_suggestions.join(', ')}.`;
    notes.push(...res.notes);
    return { reply, products, mode: 'rule', tools_used: toolsUsed, pairing_suggestions: pairing, notes };
  }

  if (budget !== undefined && !type) {
    const res = await filterByBudget(supabase, { max_price: budget, gender, colors, occasion });
    toolsUsed.push('filter_by_budget');
    products = toCards(res.products);
    reply = products.length
      ? `Everything here is at or under ${formatINR(budget)}.`
      : `No products found within your selected budget of ${formatINR(budget)}. Try raising it a little — I won't show over-budget pieces.`;
    notes.push(...res.notes);
    return { reply, products, mode: 'rule', tools_used: toolsUsed, notes };
  }

  // Generic search (with type / colour / budget applied if present)
  const res = await searchProducts(supabase, { query: message, gender, budget, colors, occasion, limit: 8 });
  toolsUsed.push('search_products');
  products = toCards(res.products);
  reply = products.length
    ? `Here's what matched${occasion ? ` for ${occasion.replace(/-/g, ' ')}` : ''}${budget ? ` under ${formatINR(budget)}` : ''}:`
    : "I couldn't find pieces matching that. Try a different word, colour, or a higher budget.";
  notes.push(...res.notes);
  return { reply, products, mode: 'rule', tools_used: toolsUsed, notes };
}

/* ---------------- LLM tool-calling agent (optional) ---------------- */

const SYSTEM_PROMPT = `You are DRESSIFY's AI Fashion Shopping Agent for an Indian fashion store (prices in INR).
You MUST use the provided tools to query the real product database — never invent products, prices, colours, genders or stock.
Mandatory filters, in order, and never relaxed: gender compatibility, budget cap, availability (stock>0), category, colour, occasion relevance.
If nothing matches, say so honestly and suggest what the customer could change (higher budget, another colour).
Never place orders or take payments — only recommend and explain. Keep replies warm and concise.`;

async function runLlmAgent(
  supabase: SupabaseClient,
  message: string,
  history: ChatMessage[],
  ctx: AgentContext
): Promise<AgentResponse> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error('OPENAI_API_KEY not set');
  const { default: OpenAI } = await import('openai');
  const openai = new OpenAI({ apiKey });

  const tools = [
    {
      type: 'function' as const,
      function: {
        name: 'search_products',
        description: 'Search products by keywords, gender, budget, colours, occasion',
        parameters: {
          type: 'object',
          properties: {
            query: { type: 'string' }, gender: { type: 'string', enum: ['men', 'women', 'unisex'] },
            budget: { type: 'number' }, colors: { type: 'array', items: { type: 'string' } },
            occasion: { type: 'string' },
          },
        },
      },
    },
    {
      type: 'function' as const,
      function: {
        name: 'filter_by_budget',
        description: 'Products at or under a max price (INR). Mandatory cap.',
        parameters: {
          type: 'object',
          properties: {
            max_price: { type: 'number' }, gender: { type: 'string', enum: ['men', 'women', 'unisex'] },
            colors: { type: 'array', items: { type: 'string' } }, occasion: { type: 'string' },
            type: { type: 'string' },
          },
          required: ['max_price'],
        },
      },
    },
    {
      type: 'function' as const,
      function: {
        name: 'filter_by_color',
        description: 'Products in a specific colour; pairing suggestions returned separately',
        parameters: {
          type: 'object',
          properties: {
            color: { type: 'string' }, gender: { type: 'string', enum: ['men', 'women', 'unisex'] },
            budget: { type: 'number' }, occasion: { type: 'string' }, type: { type: 'string' },
          },
          required: ['color'],
        },
      },
    },
    {
      type: 'function' as const,
      function: {
        name: 'recommend_outfits',
        description: 'Build a complete outfit (top, bottom, footwear, accessories) within strict filters',
        parameters: {
          type: 'object',
          properties: {
            gender: { type: 'string', enum: ['men', 'women', 'unisex'] }, occasion: { type: 'string' },
            budget: { type: 'number' }, colors: { type: 'array', items: { type: 'string' } },
            season: { type: 'string' },
          },
          required: ['gender', 'occasion'],
        },
      },
    },
    {
      type: 'function' as const,
      function: {
        name: 'suggest_accessories',
        description: 'Matching shoes, watches, bags and accessories',
        parameters: {
          type: 'object',
          properties: {
            gender: { type: 'string', enum: ['men', 'women', 'unisex'] }, occasion: { type: 'string' },
            colors: { type: 'array', items: { type: 'string' } }, budget: { type: 'number' },
            for_product_id: { type: 'string' },
          },
        },
      },
    },
    {
      type: 'function' as const,
      function: {
        name: 'check_inventory',
        description: 'Check stock and available sizes for a product',
        parameters: {
          type: 'object',
          properties: { product_id: { type: 'string' }, query: { type: 'string' } },
        },
      },
    },
    {
      type: 'function' as const,
      function: {
        name: 'get_product_details',
        description: 'Full details for one product by id or slug',
        parameters: { type: 'object', properties: { product_id: { type: 'string' }, slug: { type: 'string' } } },
      },
    },
    {
      type: 'function' as const,
      function: {
        name: 'get_order_status',
        description: "Authenticated customer's order status",
        parameters: { type: 'object', properties: { order_id: { type: 'string' } } },
      },
    },
  ];

  const messages: Array<{ role: 'system' | 'user' | 'assistant' | 'tool'; content: string; tool_call_id?: string }> = [
    { role: 'system', content: SYSTEM_PROMPT },
    ...history.slice(-6).map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content })),
    { role: 'user', content: message },
  ];

  const toolsUsed = new Set<string>();
  let products: ProductCardData[] = [];
  let pairing: string[] | undefined;
  let reply = '';

  for (let hop = 0; hop < 4; hop++) {
    const res = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: messages as never,
      tools,
    });
    const choice = res.choices[0];
    if (choice.finish_reason === 'tool_calls' && choice.message.tool_calls?.length) {
      messages.push({ role: 'assistant', content: choice.message.content ?? '' });
      for (const call of choice.message.tool_calls) {
        if (call.type !== 'function') continue;
        const args = JSON.parse(call.function.arguments || '{}');
        let out: unknown;
        switch (call.function.name) {
          case 'search_products': out = await searchProducts(supabase, args); break;
          case 'filter_by_budget': out = await filterByBudget(supabase, args); break;
          case 'filter_by_color': out = await filterByColor(supabase, args); break;
          case 'recommend_outfits': out = await recommendOutfits(supabase, args); break;
          case 'suggest_accessories': out = await suggestAccessories(supabase, args); break;
          case 'check_inventory': out = await checkInventory(supabase, args); break;
          case 'get_product_details': out = await getProductDetails(supabase, args); break;
          case 'get_order_status': out = await getOrderStatus(supabase, ctx, args); break;
          default: out = { error: 'unknown tool' };
        }
        toolsUsed.add(call.function.name);
        const obj = out as { products?: (ProductCardData & { final_price: number })[]; pairing_suggestions?: string[] };
        if (obj.products?.length) products = obj.products;
        if (obj.pairing_suggestions) pairing = obj.pairing_suggestions;
        messages.push({ role: 'tool', tool_call_id: call.id, content: JSON.stringify(out).slice(0, 6000) });
      }
      continue;
    }
    reply = choice.message.content ?? "I'm not sure how to help with that.";
    break;
  }

  return { reply, products, mode: 'llm', tools_used: Array.from(toolsUsed), pairing_suggestions: pairing };
}

/* ---------------- Entry point ---------------- */

export async function runStylistAgent(
  supabaseUrl: string,
  serviceKey: string,
  message: string,
  history: ChatMessage[],
  ctx: AgentContext
): Promise<AgentResponse> {
  const supabase = serviceClient(supabaseUrl, serviceKey);
  if (process.env.OPENAI_API_KEY) {
    try {
      return await runLlmAgent(supabase, message, history, ctx);
    } catch (err) {
      console.error('LLM agent failed, falling back to rule mode:', err);
    }
  }
  return runRuleAgent(supabase, message, ctx);
}
