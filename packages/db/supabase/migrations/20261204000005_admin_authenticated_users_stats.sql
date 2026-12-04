-- ============================================================================
-- SaparGo — Admin-Only Authenticated Users & Login Analytics
-- Counts ONLY real registered / signed-in users (email/Gmail accounts) from
-- auth.users + public.profiles + public.user_logins. Strictly admin-only.
-- ============================================================================

-- 1. Track every real authenticated login event (zero anonymous/bot hits)
CREATE TABLE IF NOT EXISTS public.user_logins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  locale text NOT NULL DEFAULT 'en',
  device_type text NOT NULL DEFAULT 'desktop'
    CHECK (device_type IN ('mobile', 'tablet', 'desktop')),
  logged_in_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_user_logins_user_id
  ON public.user_logins (user_id, logged_in_at DESC);

CREATE INDEX IF NOT EXISTS idx_user_logins_time
  ON public.user_logins (logged_in_at DESC);

ALTER TABLE public.user_logins ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "user_logins_select_admin_only" ON public.user_logins;
CREATE POLICY "user_logins_select_admin_only"
  ON public.user_logins FOR SELECT
  USING (public.is_admin());

GRANT SELECT ON public.user_logins TO authenticated;

-- 2. Authenticated-only login recorder (deduplicated per user within 5 minutes)
CREATE OR REPLACE FUNCTION public.record_user_login(
  p_locale text DEFAULT 'en',
  p_device_type text DEFAULT 'desktop'
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_locale text;
  v_device text;
  v_recent_exists boolean;
BEGIN
  IF v_user_id IS NULL THEN
    RETURN;
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.user_logins
    WHERE user_id = v_user_id
      AND logged_in_at >= now() - interval '5 minutes'
  ) INTO v_recent_exists;

  IF v_recent_exists THEN
    RETURN;
  END IF;

  v_locale := CASE
    WHEN p_locale IN ('en', 'ru', 'tr', 'ky', 'ar', 'ko') THEN p_locale
    ELSE 'en'
  END;

  v_device := CASE
    WHEN p_device_type IN ('mobile', 'tablet', 'desktop') THEN p_device_type
    ELSE 'desktop'
  END;

  INSERT INTO public.user_logins (user_id, locale, device_type)
  VALUES (v_user_id, v_locale, v_device);
END;
$$;

GRANT EXECUTE ON FUNCTION public.record_user_login(text, text) TO authenticated;

-- 3. Admin-Only Real Authenticated Users & Logins Summary RPC
CREATE OR REPLACE FUNCTION public.get_admin_user_stats()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_result jsonb;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Admin access required';
  END IF;

  SELECT jsonb_build_object(
    'total_users', (SELECT count(*)::int FROM auth.users),
    'gmail_users', (
      SELECT count(*)::int FROM auth.users
      WHERE lower(COALESCE(email, '')) LIKE '%@gmail.com'
    ),
    'today_signups', (
      SELECT count(*)::int FROM auth.users
      WHERE created_at >= date_trunc('day', now())
    ),
    'today_active_users', (
      SELECT count(*)::int FROM auth.users
      WHERE last_sign_in_at >= date_trunc('day', now())
    ),
    'last_7d_active_users', (
      SELECT count(*)::int FROM auth.users
      WHERE last_sign_in_at >= now() - interval '7 days'
    ),
    'total_logins', GREATEST(
      (SELECT count(*)::int FROM public.user_logins),
      (SELECT count(*)::int FROM auth.users WHERE last_sign_in_at IS NOT NULL)
    ),
    'by_locale', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('locale', loc, 'users', cnt) ORDER BY cnt DESC)
      FROM (
        SELECT COALESCE(p.preferred_locale, 'en') AS loc, count(*)::int AS cnt
        FROM auth.users u
        LEFT JOIN public.profiles p ON p.id = u.id
        GROUP BY 1
      ) l
    ), '[]'::jsonb),
    'daily_series', COALESCE((
      SELECT jsonb_agg(
        jsonb_build_object(
          'day', to_char(day_bucket, 'YYYY-MM-DD'),
          'signups', COALESCE(s.cnt, 0),
          'logins', COALESCE(lg.cnt, 0)
        )
        ORDER BY day_bucket ASC
      )
      FROM generate_series(
        date_trunc('day', now()) - interval '6 days',
        date_trunc('day', now()),
        interval '1 day'
      ) AS day_bucket
      LEFT JOIN (
        SELECT date_trunc('day', created_at) AS d, count(*)::int AS cnt
        FROM auth.users
        WHERE created_at >= date_trunc('day', now()) - interval '6 days'
        GROUP BY 1
      ) s ON s.d = day_bucket
      LEFT JOIN (
        SELECT date_trunc('day', logged_in_at) AS d, count(*)::int AS cnt
        FROM public.user_logins
        WHERE logged_in_at >= date_trunc('day', now()) - interval '6 days'
        GROUP BY 1
      ) lg ON lg.d = day_bucket
    ), '[]'::jsonb),
    'users', COALESCE((
      SELECT jsonb_agg(
        jsonb_build_object(
          'id', row_data.id,
          'email', row_data.email,
          'full_name', row_data.full_name,
          'role', row_data.role,
          'preferred_locale', row_data.preferred_locale,
          'created_at', row_data.created_at,
          'last_sign_in_at', row_data.last_sign_in_at,
          'email_confirmed', row_data.email_confirmed,
          'login_count', row_data.login_count
        )
        ORDER BY COALESCE(row_data.last_sign_in_at, row_data.created_at) DESC
      )
      FROM (
        SELECT
          u.id,
          COALESCE(u.email, '') AS email,
          COALESCE(NULLIF(p.full_name, ''), NULLIF(u.raw_user_meta_data ->> 'full_name', ''), '') AS full_name,
          COALESCE(p.role, 'tourist') AS role,
          COALESCE(p.preferred_locale, 'en') AS preferred_locale,
          u.created_at,
          u.last_sign_in_at,
          (u.email_confirmed_at IS NOT NULL) AS email_confirmed,
          GREATEST(
            (SELECT count(*)::int FROM public.user_logins ul WHERE ul.user_id = u.id),
            CASE WHEN u.last_sign_in_at IS NOT NULL THEN 1 ELSE 0 END
          ) AS login_count
        FROM auth.users u
        LEFT JOIN public.profiles p ON p.id = u.id
        ORDER BY COALESCE(u.last_sign_in_at, u.created_at) DESC
        LIMIT 50
      ) row_data
    ), '[]'::jsonb)
  ) INTO v_result;

  RETURN v_result;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_admin_user_stats() TO authenticated;
