/*
# Add footwear and accessory products for AI Stylist outfit building

1. Purpose
- The AI Stylist builds complete looks (top, bottom, footwear, accessory). The catalog
  had no footwear or accessories, so those slots were always empty.

2. Data
- 6 new demo products: embroidered juttis and mojari (ethnic footwear), white sneakers
  (casual footwear), and jewellery sets (accessories). All carry a `footwear` or
  `accessory` tag so the stylist can slot them into outfits.
- Idempotent: safe to re-run, existing rows untouched.

3. Security
- No schema or policy changes; new rows inherit the public-catalog RLS from the base
  products table.
*/

INSERT INTO public.products (slug, name, description, category, price, discount_percent, image_url, sizes, colors, tags, stock, is_featured, is_trending, is_new, is_best_seller) VALUES
  ('regal-embroidered-juttis', 'Regal Embroidered Juttis', 'Hand-embroidered juttis with gold threadwork on velvet-soft fabric. Cushioned insole, festive soul.', 'unisex', 1899, 10, 'https://images.pexels.com/photos/13013630/pexels-photo-13013630.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{6,7,8,9,10}', '{Gold,Ivory}', '{footwear,accessory,ethnic,festive,wedding,warm}', 25, true, false, false, true),
  ('noir-mojari-wedding-shoes', 'Noir Embroidered Mojari', 'Black mojari with delicate silver embroidery. The finishing touch for sherwani and kurta looks.', 'men', 2199, 0, 'https://images.pexels.com/photos/37396065/pexels-photo-37396065.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{7,8,9,10,11}', '{Black,Silver}', '{footwear,accessory,ethnic,wedding,cool}', 18, false, true, false, false),
  ('classic-white-urban-sneakers', 'Classic White Urban Sneakers', 'Minimalist white sneakers with a cushioned sole. The most versatile pair you will own.', 'unisex', 2799, 15, 'https://images.pexels.com/photos/12628400/pexels-photo-12628400.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{6,7,8,9,10,11}', '{White}', '{footwear,accessory,casual,street,western,neutral}', 34, true, true, false, true),
  ('heirloom-necklace-set', 'Heirloom Necklace & Earring Set', 'An heirloom-quality necklace and earring set in gold plating with hand-set stones. Made for the mandap and the museum.', 'women', 3499, 20, 'https://images.pexels.com/photos/7541805/pexels-photo-7541805.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{One Size}', '{Gold,Ivory}', '{accessory,wedding,festive,ethnic,warm}', 15, true, false, false, true),
  ('blush-pearl-jewellery-set', 'Blush Pearl Jewellery Set', 'Soft pastel necklace and earrings with pearl detailing. Daytime elegance for brunches and mehendis.', 'women', 1599, 0, 'https://images.pexels.com/photos/39952029/pexels-photo-39952029.png?auto=compress&cs=tinysrgb&h=900&w=700', '{One Size}', '{Rose Pink,Ivory}', '{accessory,dayevent,casual,cool}', 22, false, false, true, false),
  ('evening-gold-drop-earrings', 'Evening Gold Drop Earrings', 'Sculptural gold drop earrings that catch the light with every turn. Party season essential.', 'women', 1299, 10, 'https://images.pexels.com/photos/36324985/pexels-photo-36324985.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{One Size}', '{Gold}', '{accessory,party,evening,warm}', 28, false, true, false, false)
ON CONFLICT (slug) DO NOTHING;
