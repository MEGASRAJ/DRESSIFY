# Project memory

## Product intent & audience

- DRESSIFY: Next.js fashion e-commerce storefront (Men/Women/Unisex) upgraded into an "AI personal fashion consultant" experience.
- Pages: home, shop, product details, cart, wishlist, checkout, auth, account, admin, AI Stylist, Colour Match Studio, Try-On, Style Quiz, Style Journal, plus a public shared-look page. All 19 routes compile.
- AI stylist suite: 20-occasion selector with gender/style/colours/budget/season/clothing-type inputs; bidirectional rule-based colour-matching engine; 5-slot outfit builder with per-item swap; budget planner warning before overspend; add single piece or whole outfit to cart.
- Outfit sharing: saved looks can be shared via unique link (token-based); public page shows a styled board (piece names, prices, occasion, total) with add-whole-outfit-to-cart; invalid/revoked tokens show a friendly "not available" page. Looks stay private until explicitly shared.
- Style Quiz: five questions (wardrobe feel, palette, occasion, fabric, budget) → scoring engine names a style profile (e.g. "The Regal Traditionalist"), shows colour palette, recommends 8 real catalogue products. Retake resets; answers can be saved into the style profile via the Stylist page.
- Recommendations use real catalogue products (DB prices, sizes, images); no fake listings; unavailable items get available alternatives.

## Brand personality & voice

- Premium fashion identity: black, white, warm beige, soft rose, elegant typography, smooth animations, fashion-board layout, colour swatches.
- Honest "needs configuration" states where an external AI/payment API would be required.

## Visual design & UX direction

- Shared navbar/footer wrap all pages; navbar includes AI Stylist, Colour Match, Try-On, Style Quiz, Inspiration (desktop + mobile).
- Product card pattern reused across rails (shop, wishlist, inspiration, outfit board); stylist board uses a "fashion board" style with per-item swap controls.
- Home is statically rendered (first load ~138 kB).

## Decisions, constraints & rationale

- Global client-side state in `lib/store.tsx` (`StoreProviders`: auth, cart, wishlist, recently-viewed); check named vs default exports before importing.
- Shared types imported from project type definitions, never redeclared.
- Colour matching is a rule-based engine (no AI API dependency), supporting all pairings bidirectionally.
- Sharing uses a secure share-token column on saved outfits with a public read path; sharing is opt-in and revocable.
- Style profile (colours, styles, occasions, categories, budget) and saved outfit combos persisted in secure DB tables; pre-fills the stylist for signed-in users; guests save session-only with sign-in prompt.
- Quiz scoring: all five answers must influence recommendations (fabric answer initially ignored — fixed: silk biases toward festive, denim toward streetwear). Any new quiz input must be wired into the scoring engine.
- Past failure mode: partial edits leaving dangling signatures/references broke the build — rewrite affected files cleanly in one pass, then verify with `tsc` + production build.
- Keep Lucide imports explicit to avoid collisions with router link components.
- Per `.bolt/prompt`: stick to Tailwind + shadcn/ui + lucide-react; add `"use client"` for hooks in Server Components.

## Open questions & assumptions

- Admin scope (entities, permissions) undefined.
- Checkout/payment provider undecided; honest placeholder states exist.
- External AI API not integrated — rule-based fallback is the active engine; whether to add a real AI provider later is open.
- Exact DB schema for products/stylist/share tables not yet recorded here.