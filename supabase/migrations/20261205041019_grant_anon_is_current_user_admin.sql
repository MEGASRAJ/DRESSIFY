/*
# Fix: grant anon execute on is_current_user_admin

1. Purpose
- The products SELECT policy runs `public.is_current_user_admin()` for both anon and
  authenticated roles, but EXECUTE on the function was granted to authenticated only.
  Anonymous visitors therefore got "permission denied for function is_current_user_admin"
  (HTTP 401) when loading the product catalog.

2. Security changes
- Grant EXECUTE on `is_current_user_admin()` to anon as well. The function is a read-only
  boolean check on the caller's own profile, so exposing it to anon is safe. It remains
  revoked from PUBLIC (the wide default).
*/

REVOKE EXECUTE ON FUNCTION public.is_current_user_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_current_user_admin() TO anon, authenticated;
