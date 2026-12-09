-- ============================================================================
-- SaparGo — Manas Airport (FRU) Pre-Arrival Pickup & Hotel Transfer System
-- Tourists submit flight/arrival/hotel details before landing;
-- Admin assigns driver, car brand, plate number & car photo and confirms.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.airport_transfers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_ref text UNIQUE NOT NULL,
  traveler_name text NOT NULL CHECK (char_length(trim(traveler_name)) BETWEEN 2 AND 120),
  contact_phone text NOT NULL CHECK (char_length(trim(contact_phone)) BETWEEN 6 AND 40),
  contact_email text,
  flight_number text NOT NULL CHECK (char_length(trim(flight_number)) BETWEEN 2 AND 24),
  arrival_datetime timestamptz NOT NULL,
  passengers_count int NOT NULL DEFAULT 2 CHECK (passengers_count BETWEEN 1 AND 12),
  luggage_count int NOT NULL DEFAULT 2 CHECK (luggage_count BETWEEN 0 AND 20),
  hotel_name_address text NOT NULL CHECK (char_length(trim(hotel_name_address)) BETWEEN 2 AND 240),
  vehicle_class text NOT NULL DEFAULT 'sedan' CHECK (vehicle_class IN ('sedan', 'comfort_minivan', 'vip_4x4')),
  estimated_price_usd numeric(10,2) NOT NULL DEFAULT 18,
  notes text NOT NULL DEFAULT '',
  locale text NOT NULL DEFAULT 'en',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled')),
  assigned_driver_name text,
  assigned_driver_phone text,
  assigned_car_brand text,
  assigned_car_plate text,
  assigned_car_photo_url text,
  admin_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_airport_transfers_status_arrival
  ON public.airport_transfers (status, arrival_datetime ASC);

CREATE INDEX IF NOT EXISTS idx_airport_transfers_ref
  ON public.airport_transfers (booking_ref);

ALTER TABLE public.airport_transfers ENABLE ROW LEVEL SECURITY;

-- Public pre-arrival submission (no account required before landing in Kyrgyzstan)
DROP POLICY IF EXISTS "airport_transfers_insert_public" ON public.airport_transfers;
CREATE POLICY "airport_transfers_insert_public"
  ON public.airport_transfers FOR INSERT
  WITH CHECK (status = 'pending');

-- Strict privacy: ONLY admins can list, assign drivers/cars, or delete transfers
DROP POLICY IF EXISTS "airport_transfers_admin_select" ON public.airport_transfers;
CREATE POLICY "airport_transfers_admin_select"
  ON public.airport_transfers FOR SELECT
  USING (public.is_admin());

DROP POLICY IF EXISTS "airport_transfers_admin_update" ON public.airport_transfers;
CREATE POLICY "airport_transfers_admin_update"
  ON public.airport_transfers FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "airport_transfers_admin_delete" ON public.airport_transfers;
CREATE POLICY "airport_transfers_admin_delete"
  ON public.airport_transfers FOR DELETE
  USING (public.is_admin());

GRANT INSERT ON public.airport_transfers TO anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON public.airport_transfers TO authenticated;

-- Safe public tracker by exact booking_ref (e.g. 'FRU-4821')
-- Returns flight/hotel status + assigned vehicle photo/plate/driver without exposing other rows
CREATE OR REPLACE FUNCTION public.get_airport_transfer_by_ref(p_ref text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  rec public.airport_transfers%ROWTYPE;
BEGIN
  SELECT * INTO rec
  FROM public.airport_transfers
  WHERE upper(booking_ref) = upper(trim(p_ref))
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  RETURN jsonb_build_object(
    'booking_ref', rec.booking_ref,
    'traveler_name', rec.traveler_name,
    'flight_number', rec.flight_number,
    'arrival_datetime', rec.arrival_datetime,
    'passengers_count', rec.passengers_count,
    'luggage_count', rec.luggage_count,
    'hotel_name_address', rec.hotel_name_address,
    'vehicle_class', rec.vehicle_class,
    'estimated_price_usd', rec.estimated_price_usd,
    'status', rec.status,
    'assigned_driver_name', rec.assigned_driver_name,
    'assigned_driver_phone', rec.assigned_driver_phone,
    'assigned_car_brand', rec.assigned_car_brand,
    'assigned_car_plate', rec.assigned_car_plate,
    'assigned_car_photo_url', rec.assigned_car_photo_url,
    'admin_note', rec.admin_note
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_airport_transfer_by_ref(text) TO anon, authenticated;

-- Public bucket for assigned transfer vehicle photos (admins upload, tourists view)
INSERT INTO storage.buckets (id, name, public)
VALUES ('transfer-vehicles', 'transfer-vehicles', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "transfer_vehicles_public_read" ON storage.objects;
CREATE POLICY "transfer_vehicles_public_read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'transfer-vehicles');

DROP POLICY IF EXISTS "transfer_vehicles_admin_write" ON storage.objects;
CREATE POLICY "transfer_vehicles_admin_write"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'transfer-vehicles' AND public.is_admin());

DROP POLICY IF EXISTS "transfer_vehicles_admin_update" ON storage.objects;
CREATE POLICY "transfer_vehicles_admin_update"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'transfer-vehicles' AND public.is_admin());
