-- ============================================================================
-- SaparGo — Admin-Only Visitor & Traffic Analytics (site_visits + RPCs)
-- Strict privacy: anonymous visitor_id (no IPs stored), SELECT restricted to
-- profiles.role = 'admin' via public.is_admin().
-- ============================================================================

-- 1. Site Visits Table
CREATE TABLE IF NOT EXISTS public.site_visits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  visitor_id text NOT NULL,
  session_id text NOT NULL,
  path text NOT NULL,
  locale text NOT NULL DEFAULT 'en',
  device_type text NOT NULL DEFAULT 'desktop'
    CHECK (device_type IN ('mobile', 'tablet', 'desktop')),
  referrer text,
  user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_site_visits_created_at
  ON public.site_visits (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_site_visits_visitor_id
  ON public.site_visits (visitor_id);

CREATE INDEX IF NOT EXISTS idx_site_visits_locale_created
  ON public.site_visits (locale, created_at DESC);

-- Enable strict Row Level Security: ONLY admins can read rows directly
ALTER TABLE public.site_visits ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "site_visits_select_admin_only" ON public.site_visits;
CREATE POLICY "site_visits_select_admin_only"
  ON public.site_visits FOR SELECT
  USING (public.is_admin());

-- Explicit grants: authenticated admins can read via RLS; inserts go through RPC
GRANT SELECT ON public.site_visits TO authenticated;

-- 2. Public Write RPC (called silently from public pages to record page views)
CREATE OR REPLACE FUNCTION public.record_site_visit(
  p_visitor_id text,
  p_session_id text,
  p_path text,
  p_locale text DEFAULT 'en',
  p_device_type text DEFAULT 'desktop',
  p_referrer text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_device text;
  v_locale text;
  v_user_id uuid := auth.uid();
BEGIN
  IF p_visitor_id IS NULL OR length(trim(p_visitor_id)) = 0 OR length(p_visitor_id) > 128 THEN
    RETURN;
  END IF;

  IF p_path IS NULL OR length(trim(p_path)) = 0 OR length(p_path) > 300 THEN
    RETURN;
  END IF;

  v_device := CASE
    WHEN p_device_type IN ('mobile', 'tablet', 'desktop') THEN p_device_type
    ELSE 'desktop'
  END;

  v_locale := CASE
    WHEN p_locale IN ('en', 'ru', 'tr', 'ky', 'ar', 'ko') THEN p_locale
    ELSE 'en'
  END;

  INSERT INTO public.site_visits (
    visitor_id,
    session_id,
    path,
    locale,
    device_type,
    referrer,
    user_id
  )
  VALUES (
    left(trim(p_visitor_id), 128),
    left(COALESCE(NULLIF(trim(p_session_id), ''), trim(p_visitor_id)), 128),
    left(trim(p_path), 300),
    v_locale,
    v_device,
    NULLIF(left(COALESCE(trim(p_referrer), ''), 300), ''),
    v_user_id
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.record_site_visit(text, text, text, text, text, text)
  TO anon, authenticated;

-- 3. Admin-Only Aggregated Analytics RPC (invisible to non-admins)
CREATE OR REPLACE FUNCTION public.get_admin_visit_stats()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_result jsonb;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Admin access required';
  END IF;

  SELECT jsonb_build_object(
    'total_visits', (SELECT count(*) FROM public.site_visits),
    'unique_visitors', (SELECT count(DISTINCT visitor_id) FROM public.site_visits),
    'today_visits', (
      SELECT count(*) FROM public.site_visits
      WHERE created_at >= date_trunc('day', now())
    ),
    'today_unique', (
      SELECT count(DISTINCT visitor_id) FROM public.site_visits
      WHERE created_at >= date_trunc('day', now())
    ),
    'last_24h_visits', (
      SELECT count(*) FROM public.site_visits
      WHERE created_at >= now() - interval '24 hours'
    ),
    'last_7d_visits', (
      SELECT count(*) FROM public.site_visits
      WHERE created_at >= now() - interval '7 days'
    ),
    'registered_users', (SELECT count(*) FROM public.profiles),
    'by_locale', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('locale', locale, 'visits', cnt) ORDER BY cnt DESC)
      FROM (
        SELECT locale, count(*)::int AS cnt
        FROM public.site_visits
        GROUP BY locale
      ) l
    ), '[]'::jsonb),
    'by_device', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('device', device_type, 'visits', cnt) ORDER BY cnt DESC)
      FROM (
        SELECT device_type, count(*)::int AS cnt
        FROM public.site_visits
        GROUP BY device_type
      ) d
    ), '[]'::jsonb),
    'top_pages', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('path', path, 'visits', cnt) ORDER BY cnt DESC)
      FROM (
        SELECT path, count(*)::int AS cnt
        FROM public.site_visits
        GROUP BY path
        ORDER BY cnt DESC
        LIMIT 8
      ) p
    ), '[]'::jsonb),
    'daily_series', COALESCE((
      SELECT jsonb_agg(
        jsonb_build_object(
          'day', to_char(day_bucket, 'YYYY-MM-DD'),
          'visits', COALESCE(v.cnt, 0),
          'unique_visitors', COALESCE(v.uniq, 0)
        )
        ORDER BY day_bucket ASC
      )
      FROM generate_series(
        date_trunc('day', now()) - interval '6 days',
        date_trunc('day', now()),
        interval '1 day'
      ) AS day_bucket
      LEFT JOIN (
        SELECT
          date_trunc('day', created_at) AS d,
          count(*)::int AS cnt,
          count(DISTINCT visitor_id)::int AS uniq
        FROM public.site_visits
        WHERE created_at >= date_trunc('day', now()) - interval '6 days'
        GROUP BY 1
      ) v ON v.d = day_bucket
    ), '[]'::jsonb),
    'recent_visits', COALESCE((
      SELECT jsonb_agg(
        jsonb_build_object(
          'id', r.id,
          'path', r.path,
          'locale', r.locale,
          'device_type', r.device_type,
          'referrer', r.referrer,
          'created_at', r.created_at
        )
        ORDER BY r.created_at DESC
      )
      FROM (
        SELECT id, path, locale, device_type, referrer, created_at
        FROM public.site_visits
        ORDER BY created_at DESC
        LIMIT 15
      ) r
    ), '[]'::jsonb)
  ) INTO v_result;

  RETURN v_result;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_admin_visit_stats() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;
