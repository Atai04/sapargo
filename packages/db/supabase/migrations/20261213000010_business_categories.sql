-- ============================================================================
-- SaparGo — Multi-Category Business Marketplace (Tour, Hotel, Yurt, Taxi)
-- Businesses register once, get admin approval, then publish their own listings
-- with their own prices under: tour | hotel | yurt | taxi.
-- ============================================================================

ALTER TABLE public.tour_companies
  ADD COLUMN IF NOT EXISTS business_type text NOT NULL DEFAULT 'tour'
  CHECK (business_type IN ('tour', 'hotel', 'yurt', 'taxi'));

ALTER TABLE public.company_tours
  ADD COLUMN IF NOT EXISTS category text NOT NULL DEFAULT 'tour'
  CHECK (category IN ('tour', 'hotel', 'yurt', 'taxi'));

ALTER TABLE public.company_tours
  ADD COLUMN IF NOT EXISTS price_unit text NOT NULL DEFAULT 'person'
  CHECK (price_unit IN ('person', 'night', 'car'));

CREATE INDEX IF NOT EXISTS idx_company_tours_category_feed
  ON public.company_tours (category, status, departure_date ASC);

-- Update public feed RPC to return category, price_unit, and business_type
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
        'category', t.category,
        'price_unit', t.price_unit,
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
        'company_type', c.business_type,
        'company_city', c.city,
        'company_instagram', c.instagram_handle
      )
      ORDER BY t.created_at DESC, t.departure_date ASC
    ),
    '[]'::jsonb
  )
  FROM public.company_tours t
  JOIN public.tour_companies c ON c.id = t.company_id
  WHERE t.status IN ('published', 'full')
    AND c.status = 'approved';
$$;

GRANT EXECUTE ON FUNCTION public.get_public_tour_feed() TO anon, authenticated;
