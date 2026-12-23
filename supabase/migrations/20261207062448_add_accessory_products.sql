/*
# Add accessory products (watches, sunglasses, belts, bags, scarves, heels, sandals)

1. Purpose
- The Complete Outfit Builder recommends accessories (watch, belt, bag, sunglasses,
  heels, sandals, scarves). The catalog only had jewellery and footwear, so most
  accessory slots were empty.

2. Data
- 7 new demo products, tagged `accessory` plus a subtype tag (watch, sunglasses, belt,
  bag, scarf, heels, sandals) the stylist uses to fill specific accessory slots.
- Idempotent via ON CONFLICT (slug) DO NOTHING.

3. Security
- No schema/policy changes; rows inherit public-catalog RLS on products.
*/

INSERT INTO public.products (slug, name, description, category, price, discount_percent, image_url, sizes, colors, tags, stock, is_featured, is_trending, is_new, is_best_seller) VALUES
  ('classic-chronograph-watch', 'Classic Chronograph Watch', 'Stainless-steel chronograph with a midnight dial and 5 ATM water resistance. Finishes every formal look.', 'unisex', 4499, 20, 'https://images.pexels.com/photos/190819/pexels-photo-190819.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{One Size}', '{Silver,Black}', '{accessory,watch,work,western,cool,neutral}', 20, true, false, false, true),
  ('gold-tone-minimal-watch', 'Gold-Tone Minimal Watch', 'A whisper-thin gold-tone watch with mesh strap. Quiet luxury for brunches and boardrooms alike.', 'women', 3299, 10, 'https://images.pexels.com/photos/9978564/pexels-photo-9978564.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{One Size}', '{Gold}', '{accessory,watch,work,dayevent,warm,minimal}', 16, false, true, false, false),
  ('retro-round-sunglasses', 'Retro Round Sunglasses', 'UV400 round sunglasses with a matte acetate frame. Instant polish, zero effort.', 'unisex', 1299, 15, 'https://images.pexels.com/photos/2699779/pexels-photo-2699779.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{One Size}', '{Black,Brown}', '{accessory,sunglasses,casual,street,summer,neutral}', 40, true, true, false, false),
  ('tan-leather-belt', 'Tan Leather Belt', 'Full-grain leather belt with a brushed brass buckle. Ages beautifully, dresses anything up.', 'men', 1499, 0, 'https://images.pexels.com/photos/2081194/pexels-photo-2081194.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{32,34,36,38}', '{Tan,Brown}', '{accessory,belt,work,western,warm,neutral}', 30, false, false, false, true),
  ('handwoven-tote-bag', 'Handwoven Tote Bag', 'Roomy handloom cotton tote with leather handles. Market runs to office days.', 'women', 1899, 10, 'https://images.pexels.com/photos/1152077/pexels-photo-1152077.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{One Size}', '{Beige,Ivory}', '{accessory,bag,dayevent,casual,earth,neutral}', 24, false, true, true, false),
  ('silk-embellished-scarf', 'Silk Embellished Scarf', 'Featherlight mulberry silk scarf with hand-rolled edges. Wear it knotted, draped or tied to a bag.', 'women', 1199, 0, 'https://images.pexels.com/photos/1451290/pexels-photo-1451290.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{One Size}', '{Rose Pink,Teal}', '{accessory,scarf,party,dayevent,cool}', 27, false, false, true, false),
  ('strappy-block-heel-sandals', 'Strappy Block-Heel Sandals', 'Genuine-leather strappy sandals on a comfortable 2.5-inch block heel. Dance-floor approved.', 'women', 2299, 20, 'https://images.pexels.com/photos/1478442/pexels-photo-1478442.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{4,5,6,7,8}', '{Ivory,Black,Gold}', '{footwear,heels,sandals,party,wedding,evening,warm}', 21, true, false, false, true),
  ('kolhapuri-craft-sandals', 'Kolhapuri Craft Sandals', 'Hand-braided pure-leather Kolhapuri chappals. Heritage craft for everyday ease.', 'men', 1699, 10, 'https://images.pexels.com/photos/14994016/pexels-photo-14994016.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{7,8,9,10,11}', '{Tan,Brown}', '{footwear,sandals,ethnic,casual,summer,earth}', 26, false, false, false, false)
ON CONFLICT (slug) DO NOTHING;
