/*
# Shareable saved looks (unique links)

1. Modified Tables
- `saved_looks`
  - `share_token` (text, unique, nullable) — when set, the look can be viewed
    by anyone holding the link `/look/<share_token>`; null means private.

2. New Functions
- `get_shared_look(look_token text)` — SECURITY DEFINER, returns exactly one
  look (title, occasion, budget, product_ids) matching the token. Lets
  signed-out friends open a shared link without granting the anon role direct
  table access; unshared (null-token) rows are never reachable.

3. Security
- No new tables; RLS on saved_looks is unchanged (owner-scoped).
- EXECUTE on the new function granted to anon + authenticated only; revoked
  from PUBLIC (functions default to PUBLIC).
*/

ALTER TABLE saved_looks ADD COLUMN IF NOT EXISTS share_token text;
CREATE UNIQUE INDEX IF NOT EXISTS saved_looks_share_token_key ON saved_looks (share_token);

CREATE OR REPLACE FUNCTION get_shared_look(look_token text)
RETURNS TABLE (title text, occasion text, budget integer, product_ids uuid[])
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT sl.title, sl.occasion, sl.budget, sl.product_ids
  FROM saved_looks sl
  WHERE sl.share_token = look_token
  LIMIT 1;
$$;

REVOKE EXECUTE ON FUNCTION get_shared_look(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION get_shared_look(text) TO anon, authenticated;
