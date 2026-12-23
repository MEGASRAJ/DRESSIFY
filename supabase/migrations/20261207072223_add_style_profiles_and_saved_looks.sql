/*
# Style profiles and saved looks (AI Stylist Feature 8)

1. New Tables
- `style_profiles`
  - `id` (uuid, primary key)
  - `user_id` (uuid, not null, defaults to the authenticated user; one profile per user)
  - `favorite_colors` (text array, default empty)
  - `preferred_style` (text; ethnic | western | street | minimal)
  - `preferred_occasions` (text array, default empty)
  - `preferred_categories` (text array, default empty)
  - `budget` (integer, monthly/outfit budget in INR, default 0 = unset)
  - `created_at`, `updated_at` (timestamps)
- `saved_looks`
  - `id` (uuid, primary key)
  - `user_id` (uuid, not null, defaults to the authenticated user)
  - `title` (text, optional label for the combination)
  - `occasion` (text, optional)
  - `budget` (integer, optional budget used when the look was generated)
  - `product_ids` (uuid array, ordered: top, bottom, footwear, accessory, watch)
  - `created_at` (timestamp)

2. Security
- Enable RLS on both tables.
- Grant SELECT/INSERT/UPDATE/DELETE to `authenticated` only (requires sign-in).
- Owner-scoped CRUD policies via auth.uid().
- A unique index on style_profiles.user_id enables upsert ("one profile per user").

3. Notes
- product_ids reference products but use no hard FK cascade so archived
  products do not delete a user's saved look; the app filters missing ids.
*/

CREATE TABLE IF NOT EXISTS style_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  favorite_colors text[] NOT NULL DEFAULT '{}',
  preferred_style text NOT NULL DEFAULT 'minimal',
  preferred_occasions text[] NOT NULL DEFAULT '{}',
  preferred_categories text[] NOT NULL DEFAULT '{}',
  budget integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS saved_looks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text,
  occasion text,
  budget integer,
  product_ids uuid[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS style_profiles_user_id_key ON style_profiles (user_id);

ALTER TABLE style_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_looks ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON style_profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON saved_looks TO authenticated;

DROP POLICY IF EXISTS "select_own_style_profiles" ON style_profiles;
CREATE POLICY "select_own_style_profiles" ON style_profiles
FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_style_profiles" ON style_profiles;
CREATE POLICY "insert_own_style_profiles" ON style_profiles
FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_style_profiles" ON style_profiles;
CREATE POLICY "update_own_style_profiles" ON style_profiles
FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_style_profiles" ON style_profiles;
CREATE POLICY "delete_own_style_profiles" ON style_profiles
FOR DELETE TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "select_own_saved_looks" ON saved_looks;
CREATE POLICY "select_own_saved_looks" ON saved_looks
FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_saved_looks" ON saved_looks;
CREATE POLICY "insert_own_saved_looks" ON saved_looks
FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_saved_looks" ON saved_looks;
CREATE POLICY "update_own_saved_looks" ON saved_looks
FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_saved_looks" ON saved_looks;
CREATE POLICY "delete_own_saved_looks" ON saved_looks
FOR DELETE TO authenticated USING (auth.uid() = user_id);
