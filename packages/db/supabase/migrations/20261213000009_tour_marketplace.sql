-- ============================================================================
-- SaparGo — 2-Sided Tour Marketplace (Tour Companies + Instagram Feed + Commission Ledger)
-- 1. tour_companies: Separate company accounts (pending -> admin approved)
-- 2. company_tours: Visual tours posted by approved companies
-- 3. tour_bookings: Traveler seat requests with automatic SaparGo commission calculation
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.tour_companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id uuid UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  company_name text NOT NULL CHECK (char_length(trim(company_name)) BETWEEN 2 AND 120),
  contact_name text NOT NULL CHECK (char_length(trim(contact_name)) BETWEEN 2 AND 120),
  phone_whatsapp text NOT NULL CHECK (char_length(trim(phone_whatsapp)) BETWEEN 6 AND 40),
  telegram_chat_id text,
  instagram_handle text,
  city text NOT NULL DEFAULT 'Bishkek',
  commission_rate numeric(5,2) NOT NULL DEFAULT 12.00 CHECK (commission_rate BETWEEN 0 AND 50),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_tour_companies_status
  ON public.tour_companies (status, created_at DESC);

CREATE TABLE IF NOT EXISTS public.company_tours (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.tour_companies(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 3 AND 160),
  destination_slug text NOT NULL DEFAULT 'kel-suu',
  departure_city text NOT NULL DEFAULT 'Bishkek',
  departure_date date NOT NULL,
  duration_days int NOT NULL DEFAULT 2 CHECK (duration_days BETWEEN 1 AND 30),
  price_per_person_usd numeric(10,2) NOT NULL CHECK (price_per_person_usd > 0),
  total_seats int NOT NULL DEFAULT 6 CHECK (total_seats BETWEEN 1 AND 60),
  booked_seats int NOT NULL DEFAULT 0 CHECK (booked_seats >= 0),
  cover_image_url text NOT NULL,
  description text NOT NULL DEFAULT '',
  included_items text[] NOT NULL DEFAULT '{}',
  status text NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'full', 'archived')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_company_tours_feed
  ON public.company_tours (status, departure_date ASC);

CREATE TABLE IF NOT EXISTS public.tour_bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_ref text UNIQUE NOT NULL,
  tour_id uuid NOT NULL REFERENCES public.company_tours(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES public.tour_companies(id) ON DELETE CASCADE,
  traveler_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  traveler_name text NOT NULL CHECK (char_length(trim(traveler_name)) BETWEEN 2 AND 120),
  traveler_phone text NOT NULL CHECK (char_length(trim(traveler_phone)) BETWEEN 6 AND 40),
  people_count int NOT NULL CHECK (people_count BETWEEN 1 AND 30),
  price_per_person_usd numeric(10,2) NOT NULL,
  total_usd numeric(10,2) NOT NULL,
  commission_rate numeric(5,2) NOT NULL DEFAULT 12.00,
  commission_usd numeric(10,2) NOT NULL,
  company_payout_usd numeric(10,2) NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled')),
  commission_paid boolean NOT NULL DEFAULT false,
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_tour_bookings_company_created
  ON public.tour_bookings (company_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_tour_bookings_commission
  ON public.tour_bookings (commission_paid, created_at DESC);

-- Enable RLS on all 3 tables
ALTER TABLE public.tour_companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_tours ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tour_bookings ENABLE ROW LEVEL SECURITY;

-- ── tour_companies RLS ──
DROP POLICY IF EXISTS "tour_companies_owner_select" ON public.tour_companies;
CREATE POLICY "tour_companies_owner_select"
  ON public.tour_companies FOR SELECT
  USING (owner_user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "tour_companies_owner_insert" ON public.tour_companies;
CREATE POLICY "tour_companies_owner_insert"
  ON public.tour_companies FOR INSERT
  WITH CHECK (owner_user_id = auth.uid() AND status = 'pending');

DROP POLICY IF EXISTS "tour_companies_owner_update" ON public.tour_companies;
CREATE POLICY "tour_companies_owner_update"
  ON public.tour_companies FOR UPDATE
  USING (owner_user_id = auth.uid() OR public.is_admin())
  WITH CHECK (public.is_admin() OR (owner_user_id = auth.uid() AND status = (SELECT tc.status FROM public.tour_companies tc WHERE tc.id = tour_companies.id)));

DROP POLICY IF EXISTS "tour_companies_admin_delete" ON public.tour_companies;
CREATE POLICY "tour_companies_admin_delete"
  ON public.tour_companies FOR DELETE
  USING (public.is_admin());

-- ── company_tours RLS ──
DROP POLICY IF EXISTS "company_tours_public_read" ON public.company_tours;
CREATE POLICY "company_tours_public_read"
  ON public.company_tours FOR SELECT
  USING (
    status IN ('published', 'full')
    AND EXISTS (
      SELECT 1 FROM public.tour_companies tc
      WHERE tc.id = company_tours.company_id AND tc.status = 'approved'
    )
    OR EXISTS (
      SELECT 1 FROM public.tour_companies tc
      WHERE tc.id = company_tours.company_id AND tc.owner_user_id = auth.uid()
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "company_tours_approved_company_insert" ON public.company_tours;
CREATE POLICY "company_tours_approved_company_insert"
  ON public.company_tours FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.tour_companies tc
      WHERE tc.id = company_tours.company_id
        AND tc.owner_user_id = auth.uid()
        AND tc.status = 'approved'
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "company_tours_owner_update" ON public.company_tours;
CREATE POLICY "company_tours_owner_update"
  ON public.company_tours FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.tour_companies tc
      WHERE tc.id = company_tours.company_id AND tc.owner_user_id = auth.uid()
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "company_tours_owner_delete" ON public.company_tours;
CREATE POLICY "company_tours_owner_delete"
  ON public.company_tours FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.tour_companies tc
      WHERE tc.id = company_tours.company_id AND tc.owner_user_id = auth.uid()
    )
    OR public.is_admin()
  );

-- ── tour_bookings RLS ──
DROP POLICY IF EXISTS "tour_bookings_company_and_admin_read" ON public.tour_bookings;
CREATE POLICY "tour_bookings_company_and_admin_read"
  ON public.tour_bookings FOR SELECT
  USING (
    traveler_user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.tour_companies tc
      WHERE tc.id = tour_bookings.company_id AND tc.owner_user_id = auth.uid()
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "tour_bookings_company_and_admin_update" ON public.tour_bookings;
CREATE POLICY "tour_bookings_company_and_admin_update"
  ON public.tour_bookings FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.tour_companies tc
      WHERE tc.id = tour_bookings.company_id AND tc.owner_user_id = auth.uid()
    )
    OR public.is_admin()
  );

GRANT SELECT ON public.company_tours TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.company_tours TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tour_companies TO authenticated;
GRANT SELECT, UPDATE ON public.tour_bookings TO authenticated;

-- Safe public feed RPC: returns published tours with verified company badge (without exposing private phone)
CREATE OR REPLACE FUNCTION public.get_public_tour_feed()
RETURNS jsonb
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', t.id,
        'title', t.title,
        'destination_slug', t.destination_slug,
        'departure_city', t.departure_city,
        'departure_date', t.departure_date,
        'duration_days', t.duration_days,
        'price_per_person_usd', t.price_per_person_usd,
        'total_seats', t.total_seats,
        'booked_seats', t.booked_seats,
        'seats_left', GREATEST(t.total_seats - t.booked_seats, 0),
        'cover_image_url', t.cover_image_url,
        'description', t.description,
        'included_items', t.included_items,
        'status', t.status,
        'company_id', c.id,
        'company_name', c.company_name,
        'company_city', c.city,
        'company_instagram', c.instagram_handle
      )
      ORDER BY t.departure_date ASC, t.created_at DESC
    ),
    '[]'::jsonb
  )
  FROM public.company_tours t
  JOIN public.tour_companies c ON c.id = t.company_id
  WHERE t.status IN ('published', 'full')
    AND c.status = 'approved';
$$;

GRANT EXECUTE ON FUNCTION public.get_public_tour_feed() TO anon, authenticated;

-- Atomic server-side tour booking RPC: reserves seats + computes exact SaparGo commission
CREATE OR REPLACE FUNCTION public.book_company_tour(
  p_tour_id uuid,
  p_traveler_name text,
  p_traveler_phone text,
  p_people_count int,
  p_notes text DEFAULT '',
  p_traveler_user_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_tour public.company_tours%ROWTYPE;
  v_company public.tour_companies%ROWTYPE;
  v_ref text;
  v_total numeric(10,2);
  v_commission numeric(10,2);
  v_payout numeric(10,2);
  v_new_booked int;
  v_booking_id uuid;
BEGIN
  IF p_people_count < 1 OR p_people_count > 30 THEN
    RAISE EXCEPTION 'Invalid people_count';
  END IF;

  SELECT * INTO v_tour
  FROM public.company_tours
  WHERE id = p_tour_id
  FOR UPDATE;

  IF NOT FOUND OR v_tour.status <> 'published' THEN
    RAISE EXCEPTION 'Tour not available';
  END IF;

  IF v_tour.booked_seats + p_people_count > v_tour.total_seats THEN
    RAISE EXCEPTION 'Not enough seats remaining';
  END IF;

  SELECT * INTO v_company
  FROM public.tour_companies
  WHERE id = v_tour.company_id AND status = 'approved';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Tour company is not approved';
  END IF;

  v_total := ROUND(v_tour.price_per_person_usd * p_people_count, 2);
  v_commission := ROUND(v_total * (v_company.commission_rate / 100.0), 2);
  v_payout := ROUND(v_total - v_commission, 2);
  v_ref := 'TOUR-' || lpad(floor(1000 + random() * 9000)::text, 4, '0');
  v_new_booked := v_tour.booked_seats + p_people_count;

  INSERT INTO public.tour_bookings (
    booking_ref,
    tour_id,
    company_id,
    traveler_user_id,
    traveler_name,
    traveler_phone,
    people_count,
    price_per_person_usd,
    total_usd,
    commission_rate,
    commission_usd,
    company_payout_usd,
    status,
    notes
  )
  VALUES (
    v_ref,
    v_tour.id,
    v_company.id,
    p_traveler_user_id,
    trim(p_traveler_name),
    trim(p_traveler_phone),
    p_people_count,
    v_tour.price_per_person_usd,
    v_total,
    v_company.commission_rate,
    v_commission,
    v_payout,
    'pending',
    COALESCE(trim(p_notes), '')
  )
  RETURNING id INTO v_booking_id;

  UPDATE public.company_tours
  SET
    booked_seats = v_new_booked,
    status = CASE WHEN v_new_booked >= total_seats THEN 'full' ELSE 'published' END
  WHERE id = v_tour.id;

  RETURN jsonb_build_object(
    'booking_id', v_booking_id,
    'booking_ref', v_ref,
    'tour_title', v_tour.title,
    'departure_date', v_tour.departure_date,
    'company_name', v_company.company_name,
    'company_telegram_chat_id', v_company.telegram_chat_id,
    'company_phone', v_company.phone_whatsapp,
    'people_count', p_people_count,
    'price_per_person_usd', v_tour.price_per_person_usd,
    'total_usd', v_total,
    'commission_rate', v_company.commission_rate,
    'commission_usd', v_commission,
    'company_payout_usd', v_payout,
    'seats_left', GREATEST(v_tour.total_seats - v_new_booked, 0)
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.book_company_tour(uuid, text, text, int, text, uuid) TO anon, authenticated;

-- Public storage bucket for tour cover photos
INSERT INTO storage.buckets (id, name, public)
VALUES ('tour-photos', 'tour-photos', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "tour_photos_public_read" ON storage.objects;
CREATE POLICY "tour_photos_public_read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'tour-photos');

DROP POLICY IF EXISTS "tour_photos_approved_company_upload" ON storage.objects;
CREATE POLICY "tour_photos_approved_company_upload"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'tour-photos'
    AND (
      public.is_admin()
      OR EXISTS (
        SELECT 1 FROM public.tour_companies tc
        WHERE tc.owner_user_id = auth.uid() AND tc.status = 'approved'
      )
    )
  );
