/*
# Seed DRESSIFY catalog: categories, products, coupons, reviews

1. New Tables
- `categories` — display tiles for the three main categories (men, women, unisex)
  with name, slug, image, tagline. Public read.

2. Modified Tables
- `reviews` — `user_id` made nullable so curated demo reviews (with just an author
  name) can be seeded without fake auth users. Real reviews from the app still
  record the signed-in user via the existing DEFAULT auth.uid().

3. Data
- 3 categories (Men, Women, Unisex).
- 26 realistic demo products with INR prices, discounts, sizes, colors, style/color
  tags (used by the AI stylist), and featured/trending/new/bestseller flags.
- 3 discount coupons: WELCOME10, DRESSIFY20, FESTIVE30.
- Demo reviews for social proof.

4. Security
- RLS + public SELECT policy + grants on `categories` (public catalog data).
- All seed rows inserted as the privileged migration role; runtime access still
  governed by the policies from the schema migration.
*/

CREATE TABLE IF NOT EXISTS public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  tagline text NOT NULL DEFAULT '',
  image_url text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view categories" ON public.categories;
CREATE POLICY "Anyone can view categories" ON public.categories
FOR SELECT TO anon, authenticated USING (true);

GRANT SELECT ON public.categories TO anon, authenticated;

ALTER TABLE public.reviews ALTER COLUMN user_id DROP NOT NULL;

INSERT INTO public.categories (slug, name, tagline, image_url) VALUES
  ('men', 'Men', 'Sharp tailoring and festive ethnic wear', 'https://images.pexels.com/photos/31371016/pexels-photo-31371016.png?auto=compress&cs=tinysrgb&h=900&w=700'),
  ('women', 'Women', 'Sarees, dresses and contemporary fits', 'https://images.pexels.com/photos/14928074/pexels-photo-14928074.jpeg?auto=compress&cs=tinysrgb&h=900&w=700'),
  ('unisex', 'Unisex', 'Streetwear essentials for everyone', 'https://images.pexels.com/photos/18131871/pexels-photo-18131871.jpeg?auto=compress&cs=tinysrgb&h=900&w=700')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.products (slug, name, description, category, price, discount_percent, image_url, sizes, colors, tags, stock, is_featured, is_trending, is_new, is_best_seller) VALUES
  ('royal-maroon-embroidered-kurta', 'Royal Maroon Embroidered Kurta', 'Hand-embroidered maroon kurta in premium cotton-silk. Intricate zardosi detailing on the placket makes it perfect for weddings and festive evenings.', 'men', 3499, 20, 'https://images.pexels.com/photos/31371016/pexels-photo-31371016.png?auto=compress&cs=tinysrgb&h=900&w=700', '{S,M,L,XL,XXL}', '{Maroon,Cream,Black}', '{maroon,red,ethnic,festive,wedding,warm}', 32, true, true, false, true),
  ('ivory-silk-bandhgala', 'Ivory Silk Bandhgala Set', 'A regal bandhgala set in ivory silk with subtle self-texture. Pair with trousers for receptions or paired-up festive events.', 'men', 5499, 15, 'https://images.pexels.com/photos/23696193/pexels-photo-23696193.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{M,L,XL}', '{Ivory,Beige}', '{ivory,white,cream,ethnic,festive,neutral}', 18, true, false, true, false),
  ('ember-orange-threadwork-kurta', 'Ember Orange Threadwork Kurta', 'Vivid orange kurta with contrasting thread embroidery. Breathable cotton keeps you comfortable through long celebrations.', 'men', 2799, 25, 'https://images.pexels.com/photos/7956933/pexels-photo-7956933.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{S,M,L,XL}', '{Orange,Rust}', '{orange,warm,ethnic,festive,vibrant}', 24, false, true, false, false),
  ('pure-white-cotton-kurta', 'Pure White Cotton Kurta', 'The essential white kurta in soft, breathable cotton with a mandarin collar. A timeless staple for every wardrobe.', 'men', 1899, 10, 'https://images.pexels.com/photos/9870336/pexels-photo-9870336.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{S,M,L,XL,XXL}', '{White,Off-White}', '{white,ivory,neutral,ethnic,casual,summer}', 48, false, false, false, true),
  ('sage-embroidered-nehru-set', 'Sage Embroidered Nehru Set', 'Soft sage-green kurta with delicate resham embroidery and matching Nehru jacket. Understated elegance for daytime events.', 'men', 4299, 0, 'https://images.pexels.com/photos/28113612/pexels-photo-28113612.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{M,L,XL}', '{Sage,Green}', '{green,sage,cool,ethnic,dayevent}', 15, false, false, true, false),
  ('midnight-stage-sherwani', 'Midnight Stage Sherwani', 'Dramatic deep-tone sherwani with statement buttons and a structured silhouette, made for the groom''s crew and sangeet nights.', 'men', 8999, 30, 'https://images.pexels.com/photos/27798776/pexels-photo-27798776.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{M,L,XL}', '{Midnight Blue,Black}', '{blue,black,cool,wedding,ethnic,party}', 10, true, false, false, false),
  ('desert-beige-linen-kurta', 'Desert Beige Linen Kurta', 'Relaxed-fit linen kurta in warm beige. Textured, airy and endlessly versatile from brunch to evening majlis.', 'men', 2499, 15, 'https://images.pexels.com/photos/28758558/pexels-photo-28758558.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{S,M,L,XL,XXL}', '{Beige,Sand}', '{beige,neutral,warm,casual,summer,earth}', 36, false, true, false, true),
  ('heritage-necklace-kurta-look', 'Heritage Kurta with Beaded Necklace', 'Classic ivory kurta styled with an artisan beaded necklace set. A complete festive look in one purchase.', 'men', 3999, 10, 'https://images.pexels.com/photos/17261585/pexels-photo-17261585.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{M,L,XL}', '{Ivory,Gold}', '{ivory,neutral,ethnic,festive,accessorized}', 20, false, false, false, false),
  ('crimson-studio-kurta', 'Crimson Studio Kurta', 'Bold crimson kurta with a tailored fit and hidden placket. Made for statements at cocktail evenings.', 'men', 3199, 20, 'https://images.pexels.com/photos/26984682/pexels-photo-26984682.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{S,M,L,XL}', '{Crimson,Red}', '{red,crimson,warm,party,evening}', 22, false, false, true, false),
  ('sunflower-yellow-festive-kurta', 'Sunflower Yellow Festive Kurta', 'Radiant yellow kurta in mercerised cotton with wooden buttons. Haldi-ready and sunshine approved.', 'men', 2699, 15, 'https://images.pexels.com/photos/34423746/pexels-photo-34423746.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{S,M,L,XL}', '{Yellow,Mustard}', '{yellow,warm,festive,vibrant,dayevent}', 26, false, true, false, false),
  ('bridal-crimson-silk-saree', 'Bridal Crimson Silk Saree', 'Lustrous crimson silk saree with a gold zari border. A heirloom-quality drape for the bride''s biggest moments.', 'women', 7999, 25, 'https://images.pexels.com/photos/14928074/pexels-photo-14928074.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{Free Size}', '{Crimson,Red,Gold}', '{red,maroon,wedding,festive,ethnic,warm}', 12, true, true, false, true),
  ('amethyst-handloom-saree', 'Amethyst Handloom Saree', 'Handwoven purple saree with tonal temple border. Soft cotton-silk that drapes beautifully for pujas and evenings.', 'women', 4599, 20, 'https://images.pexels.com/photos/34481830/pexels-photo-34481830.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{Free Size}', '{Purple,Amethyst}', '{purple,cool,ethnic,festive}', 16, true, false, false, false),
  ('scarlet-floral-organza-saree', 'Scarlet Floral Organza Saree', 'Featherlight organza saree with printed florals and a scalloped edge. Romantic and easy to carry all day.', 'women', 3899, 15, 'https://images.pexels.com/photos/34964322/pexels-photo-34964322.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{Free Size}', '{Scarlet,Red,Pink}', '{red,pink,warm,dayevent,party,floral}', 19, false, true, true, false),
  ('cobalt-blue-chiffon-saree', 'Cobalt Blue Chiffon Saree', 'Flowy chiffon saree in striking cobalt blue with a sequin blouse piece. Made for celebrations under city lights.', 'women', 3299, 10, 'https://images.pexels.com/photos/7176430/pexels-photo-7176430.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{Free Size}', '{Blue,Cobalt}', '{blue,cool,party,evening,festive}', 21, false, false, false, true),
  ('heritage-ikat-saree', 'Heritage Ikat Cotton Saree', 'Traditional ikat weave in earthy tones with a contrast pallu. Handloom craft for the conscious wardrobe.', 'women', 2999, 0, 'https://images.pexels.com/photos/17040892/pexels-photo-17040892.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{Free Size}', '{Rust,Beige,Brown}', '{earth,beige,warm,ethnic,dayevent,neutral}', 25, false, false, false, false),
  ('teal-silk-festive-saree', 'Teal Silk Festive Saree', 'Deep teal silk saree with a shimmering border and ready pleats. Festive dressing made effortless.', 'women', 5299, 20, 'https://images.pexels.com/photos/7176438/pexels-photo-7176438.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{Free Size}', '{Teal,Green}', '{teal,green,cool,festive,ethnic,wedding}', 14, true, false, true, false),
  ('vermilion-city-saree', 'Vermilion City Saree', 'Bold vermilion drape with a matte finish and contrast blouse. Command every room you walk into.', 'women', 3599, 15, 'https://images.pexels.com/photos/34211597/pexels-photo-34211597.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{Free Size}', '{Vermilion,Red}', '{red,warm,party,evening,ethnic}', 17, false, true, false, false),
  ('regalia-ornate-anarkali', 'Regalia Ornate Anarkali', 'Floor-length anarkali with ornate gold embroidery and a net dupatta. Royal bearing for wedding season.', 'women', 6499, 30, 'https://images.pexels.com/photos/17152210/pexels-photo-17152210.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{S,M,L,XL}', '{Gold,Ivory}', '{gold,ivory,wedding,festive,ethnic,warm}', 9, true, false, false, true),
  ('noir-rose-saree', 'Noir Rose Saree', 'Black saree with rose-pink Highlights and a satin border. Modern, moody and magnetic.', 'women', 3399, 10, 'https://images.pexels.com/photos/33556315/pexels-photo-33556315.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{Free Size}', '{Black,Rose Pink}', '{black,rose,cool,party,evening}', 23, false, false, true, false),
  ('azure-satin-midi-dress', 'Azure Satin Midi Dress', 'Liquid-soft satin midi in deep azure with a bias-cut drape. Your plus-one to every event.', 'women', 2899, 20, 'https://images.pexels.com/photos/28698706/pexels-photo-28698706.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{XS,S,M,L,XL}', '{Azure,Blue}', '{blue,cool,party,evening,western}', 28, true, true, false, true),
  ('noir-sculpted-little-dress', 'Noir Sculpted Little Dress', 'The little black dress, sculpted. Structured crepe with a cinched waist — a forever classic.', 'women', 3199, 15, 'https://images.pexels.com/photos/29850173/pexels-photo-29850173.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{XS,S,M,L}', '{Black}', '{black,neutral,party,evening,western}', 30, false, false, false, true),
  ('ivory-sheer-sleeve-dress', 'Ivory Sheer-Sleeve Dress', 'Crisp ivory dress with sheer organza sleeves. Brunch-to-boardroom in one silhouette.', 'women', 2599, 10, 'https://images.pexels.com/photos/5549380/pexels-photo-5549380.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{XS,S,M,L,XL}', '{Ivory,White}', '{ivory,white,neutral,dayevent,western,summer}', 26, false, true, true, false),
  ('stardust-silver-shimmer-dress', 'Stardust Silver Shimmer Dress', 'Shimmer-knit bodycon in liquid silver. New Year''s called — it wants this dress.', 'women', 3499, 25, 'https://images.pexels.com/photos/7778893/pexels-photo-7778893.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{XS,S,M,L}', '{Silver,Grey}', '{silver,grey,cool,party,evening,vibrant}', 18, true, false, false, false),
  ('safari-print-midi-dress', 'Safari Print Midi Dress', 'Animal-print midi with flutter sleeves and a smocked back. Wild at heart, easy to wear.', 'women', 2299, 0, 'https://images.pexels.com/photos/26100339/pexels-photo-26100339.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{S,M,L,XL}', '{Beige,Brown}', '{earth,beige,casual,western,dayevent}', 27, false, false, false, false),
  ('electric-blue-slit-gown', 'Electric Blue Slit Gown', 'Floor-sweeping gown in electric blue with a thigh-high slit and cowl back. Red-carpet energy, delivered.', 'women', 4999, 20, 'https://images.pexels.com/photos/22608137/pexels-photo-22608137.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{XS,S,M,L}', '{Electric Blue}', '{blue,cool,party,evening,vibrant}', 12, true, true, true, false),
  ('graphite-graphic-tee-shirt', 'Graphite Graphic Shirt', 'Relaxed graphic shirt in breathable poplin with a boxy fit. Style it open over a tee or buttoned up.', 'men', 1499, 10, 'https://images.pexels.com/photos/12624659/pexels-photo-12624659.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{S,M,L,XL}', '{Graphite,Black}', '{black,neutral,casual,street,western}', 40, false, false, false, true),
  ('monsoon-floral-resort-shirt', 'Monsoon Floral Resort Shirt', 'Breezy resort shirt with an all-over floral print. Vacation energy, all season long.', 'men', 1699, 15, 'https://images.pexels.com/photos/2897531/pexels-photo-2897531.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{S,M,L,XL}', '{Teal,Multi}', '{teal,green,cool,casual,summer,floral}', 35, false, true, false, false),
  ('city-floral-camp-shirt', 'City Floral Camp Shirt', 'Camp-collar shirt in a soft floral print with tonal buttons. Your city-to-shore companion.', 'men', 1599, 0, 'https://images.pexels.com/photos/7823899/pexels-photo-7823899.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{S,M,L,XL}', '{Sky Blue,Multi}', '{blue,cool,casual,summer,floral}', 33, false, false, true, false),
  ('terra-corduroy overshirt', 'Terra Corduroy Overshirt', 'Warm corduroy overshirt in earthy terracotta with patch pockets. Layer it over everything.', 'men', 2199, 10, 'https://images.pexels.com/photos/3923106/pexels-photo-3923106.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{M,L,XL}', '{Terracotta,Brown}', '{earth,warm,casual,street,autumn}', 29, false, false, false, false),
  ('olive-check-flannel-shirt', 'Olive Check Flannel Shirt', 'Brushed flannel in a muted olive check. Soft from the first wear, softer after every wash.', 'men', 1799, 15, 'https://images.pexels.com/photos/14194973/pexels-photo-14194973.png?auto=compress&cs=tinysrgb&h=900&w=700', '{S,M,L,XL,XXL}', '{Olive,Green}', '{green,olive,cool,casual,autumn,earth}', 38, false, false, false, true),
  ('scarlet-sateen-shirt', 'Scarlet Sateen Shirt', 'Sleek sateen shirt in confident scarlet with a hidden placket. Boardroom by day, rooftop by night.', 'men', 1899, 20, 'https://images.pexels.com/photos/38107793/pexels-photo-38107793.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{S,M,L,XL}', '{Scarlet,Red}', '{red,warm,work,party,western}', 31, false, true, true, false),
  ('onyx-linen-blend-shirt', 'Onyx Linen-Blend Shirt', 'Matte black linen-blend shirt with a relaxed drape. Minimal, moody, indispensable.', 'men', 1699, 10, 'https://images.pexels.com/photos/3214809/pexels-photo-3214809.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{S,M,L,XL}', '{Onyx,Black}', '{black,neutral,casual,street,western}', 44, false, false, false, false),
  ('harbour-stripe-oxford', 'Harbour Stripe Oxford Shirt', 'Oxford shirt with heritage harbour stripes and a button-down collar. A quiet-luxury staple.', 'men', 2099, 0, 'https://images.pexels.com/photos/16548606/pexels-photo-16548606.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{S,M,L,XL,XXL}', '{Navy,White}', '{blue,white,neutral,work,casual,western}', 37, false, false, false, true),
  ('unisex-cloud-oversized-hoodie', 'Unisex Cloud Oversized Hoodie', 'Butter-soft 400 GSM fleece hoodie with an oversized unisex fit. Cloud status: achieved.', 'unisex', 2299, 20, 'https://images.pexels.com/photos/19461581/pexels-photo-19461581.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{XS,S,M,L,XL,XXL}', '{Ivory,Black,Sage}', '{ivory,black,sage,neutral,casual,street,winter}', 50, true, true, false, true),
  ('unisex-dusk-twinset-hoodie', 'Dusk Twinset Hoodie', 'Matching his-and-hers hoodies in a washed dusk tone. Couples who layer together, stay together.', 'unisex', 2699, 15, 'https://images.pexels.com/photos/30410057/pexels-photo-30410057.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{S,M,L,XL}', '{Dusk Grey,Sand}', '{grey,sand,neutral,casual,street,winter}', 34, true, false, true, false),
  ('unisex-cyber-street-hoodie', 'Cyber Street Hoodie', 'Heavyweight street hoodie with a dropped shoulder and kangaroo pocket. Built for the late-night crew.', 'unisex', 2499, 10, 'https://images.pexels.com/photos/18131871/pexels-photo-18131871.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{S,M,L,XL,XXL}', '{Charcoal,Black}', '{black,charcoal,neutral,street,casual,winter}', 42, false, true, false, true),
  ('unisex-onyx-tech-hoodie', 'Onyx Tech Hoodie', 'Matte onyx hoodie in tech fleece with zip pockets. Stealth comfort for city commutes.', 'unisex', 2999, 0, 'https://images.pexels.com/photos/10024021/pexels-photo-10024021.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{S,M,L,XL}', '{Onyx,Black}', '{black,neutral,street,athleisure,winter}', 28, false, false, true, false),
  ('unisex-graphite-essential-hoodie', 'Graphite Essential Hoodie', 'The essential graphite hoodie, garment-dyed for a lived-in feel from day one.', 'unisex', 1999, 15, 'https://images.pexels.com/photos/28701950/pexels-photo-28701950.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{XS,S,M,L,XL}', '{Graphite,Grey}', '{grey,black,neutral,casual,street,winter}', 46, false, false, false, true),
  ('unisex-forest-logo-hoodie', 'Forest Logo Hoodie', 'Deep forest-green hoodie with a tonal chest logo. Quiet statement, loud comfort.', 'unisex', 2399, 20, 'https://images.pexels.com/photos/6537359/pexels-photo-6537359.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{S,M,L,XL}', '{Forest Green}', '{green,forest,cool,casual,street,winter}', 39, true, false, false, false),
  ('unisex-ivory-heavyweight-hoodie', 'Ivory Heavyweight Hoodie', 'Heavyweight ivory hoodie with ribbed cuffs and a double-layer hood. Clean, bright, cozy.', 'unisex', 2599, 10, 'https://images.pexels.com/photos/8217415/pexels-photo-8217415.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{S,M,L,XL,XXL}', '{Ivory,Off-White}', '{ivory,white,neutral,casual,minimal,winter}', 41, false, true, false, true),
  ('unisex-studio-duo-hoodie', 'Studio Duo Hoodie', 'Studio-cut unisex hoodie with curved hem and brushed interior. Designed to be shared.', 'unisex', 2199, 0, 'https://images.pexels.com/photos/19461586/pexels-photo-19461586.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{S,M,L,XL}', '{Grey,Black}', '{grey,black,neutral,casual,minimal,winter}', 36, false, false, true, false),
  ('unisex-cobalt-heatlan-hoodie', 'Cobalt Heatlane Hoodie', 'Electric cobalt hoodie against a warm backdrop — literally. Bold colour, brushed warmth.', 'unisex', 2399, 15, 'https://images.pexels.com/photos/37468337/pexels-photo-37468337.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{S,M,L,XL}', '{Cobalt,Blue}', '{blue,cobalt,cool,street,vibrant,winter}', 30, true, true, true, false),
  ('aurora-street-jumpsuit', 'Aurora Street Jumpsuit', 'Geometric-print jumpsuit with a tie waist and wide legs. Art you can wear to dinner.', 'women', 3299, 20, 'https://images.pexels.com/photos/13899402/pexels-photo-13899402.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{XS,S,M,L}', '{Multi,Azure}', '{multi,blue,vibrant,western,party}', 20, false, false, true, false),
  ('prisma-colourblock-set', 'Prisma Colourblock Co-ord Set', 'Colour-blocked co-ord with a boxy top and palazzo pants. Bold palette, zero styling effort.', 'women', 2899, 15, 'https://images.pexels.com/photos/11034416/pexels-photo-11034416.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{S,M,L,XL}', '{Multi,Bright}', '{multi,vibrant,western,dayevent,party}', 24, true, false, false, false),
  ('sunset-ember-two-piece', 'Sunset Ember Two-Piece', 'Red-and-beige two-piece with fluid palazzos. Warm-toned dressing, mastered.', 'women', 2699, 10, 'https://images.pexels.com/photos/21263400/pexels-photo-21263400.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{XS,S,M,L}', '{Red,Beige}', '{red,beige,warm,western,dayevent}', 22, false, true, false, false),
  ('violet-hours-party-dress', 'Violet Hours Party Dress', 'Vivid violet party dress with a fit-and-flare silhouette. Own the dance floor.', 'women', 2499, 20, 'https://images.pexels.com/photos/11059420/pexels-photo-11059420.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{XS,S,M,L}', '{Violet,Purple}', '{purple,violet,cool,party,evening,vibrant}', 25, false, false, true, true),
  ('marigold-street-set', 'Marigold Street Set', 'Marigold-yellow co-ord with relaxed shorts and a crop top. Sunshine, styled.', 'women', 2199, 0, 'https://images.pexels.com/photos/6780091/pexels-photo-6780091.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{XS,S,M,L}', '{Marigold,Yellow}', '{yellow,warm,casual,summer,vibrant}', 29, false, false, false, false),
  ('nautical-striped-trouser-look', 'Nautical Striped Trouser Look', 'Striped shirt with high-waist blue trousers. Effortless nautical polish.', 'women', 2599, 15, 'https://images.pexels.com/photos/19397405/pexels-photo-19397405.jpeg?auto=compress&cs=tinysrgb&h=900&w=700', '{XS,S,M,L,XL}', '{Navy,White}', '{blue,white,neutral,work,dayevent,western}', 27, false, true, true, false)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.coupons (code, discount_percent, description) VALUES
  ('WELCOME10', 10, '10% off your first order'),
  ('DRESSIFY20', 20, '20% off on all full-price styles'),
  ('FESTIVE30', 30, 'Festive season special: 30% off')
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.reviews (product_id, author_name, rating, comment) SELECT p.id, v.author, v.rating, v.comment
FROM public.products p
JOIN (VALUES
  ('royal-maroon-embroidered-kurta', 'Arjun Mehta', 5, 'The embroidery is exquisite. Wore it to my cousin''s wedding and got compliments all night.'),
  ('royal-maroon-embroidered-kurta', 'Rahul Verma', 4, 'Rich colour and great fabric. Runs slightly slim, consider sizing up.'),
  ('bridal-crimson-silk-saree', 'Priya Iyer', 5, 'Heirloom quality. The zari border is even more beautiful in person.'),
  ('bridal-crimson-silk-saree', 'Sneha Kulkarni', 5, 'Draped like a dream on my wedding day. Worth every rupee.'),
  ('azure-satin-midi-dress', 'Ananya Sharma', 4, 'The satin feels expensive and the colour is stunning in evening light.'),
  ('unisex-cloud-oversized-hoodie', 'Kabir Singh', 5, 'Softest hoodie I own. The oversized fit is perfect.'),
  ('unisex-cloud-oversized-hoodie', 'Meghna Rao', 5, 'Bought one for me and one for my brother. Both obsessed.'),
  ('pure-white-cotton-kurta', 'Vikram Nair', 4, 'Crisp cotton, clean finish. My third DRESSIFY kurta.'),
  ('electric-blue-slit-gown', 'Ishita Roy', 5, 'Wore this to a cocktail party — felt like a celebrity.'),
  ('desert-beige-linen-kurta', 'Aditya Joshi', 4, 'Perfect summer kurta. Beige goes with everything.')
) v(slug, author, rating, comment) ON v.slug = p.slug
WHERE NOT EXISTS (SELECT 1 FROM public.reviews r WHERE r.product_id = p.id AND r.author_name = v.author);
