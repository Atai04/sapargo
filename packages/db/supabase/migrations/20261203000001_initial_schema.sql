-- ============================================================================
-- SaparGo — Initial PostgreSQL Schema, RLS Policies & Storage Rules
-- Reference: ARCHITECTURE.md Section 4 & PLAN.md Section 6
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- Utility Triggers
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 1. User Profiles (linked to auth.users)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'tourist'
    CHECK (role IN ('tourist', 'driver', 'host', 'admin')),
  full_name text,
  phone text,
  telegram_chat_id text,
  preferred_locale text NOT NULL DEFAULT 'en'
    CHECK (preferred_locale IN ('en', 'ru', 'tr', 'ky', 'ar', 'ko')),
  preferred_currency text NOT NULL DEFAULT 'USD'
    CHECK (preferred_currency IN ('USD', 'KGS', 'EUR')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Automatically provision a profile when a user signs up in Supabase Auth
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, preferred_locale)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'preferred_locale', 'en')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Admin role check helper (SECURITY DEFINER avoids recursive RLS on profiles)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

-- ----------------------------------------------------------------------------
-- 2. Destinations & Offline Map Packs
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.destinations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name_i18n jsonb NOT NULL,
  summary_i18n jsonb NOT NULL,
  region text,
  requires_border_permit boolean NOT NULL DEFAULT false,
  permit_zone_code text,
  vehicle_requirement text
    CHECK (vehicle_requirement IN ('4x4_required', 'sedan_ok', 'hiking_only')),
  road_status text NOT NULL DEFAULT 'open'
    CHECK (road_status IN ('open', 'caution', 'closed_snow')),
  best_months int[],
  latitude double precision,
  longitude double precision,
  offline_bundle_url text,
  offline_bundle_size_mb numeric(8,2),
  fair_prices_json jsonb,
  cover_image_url text,
  is_published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_destinations_published_region
  ON public.destinations (is_published, region);

CREATE TRIGGER trg_destinations_updated_at
  BEFORE UPDATE ON public.destinations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. Border Permit Requests (Private Passports + Offline PDF Delivery)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.border_permit_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  zone_code text NOT NULL,
  entry_date date NOT NULL,
  exit_date date NOT NULL,
  travelers_count int NOT NULL CHECK (travelers_count > 0),
  travelers_data jsonb NOT NULL DEFAULT '[]'::jsonb,
  passport_storage_paths text[] NOT NULL DEFAULT '{}',
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'paid', 'submitted_to_agency', 'approved', 'rejected')),
  approved_pdf_path text,
  approved_at timestamptz,
  passports_purged_at timestamptz,
  total_amount_usd numeric(10,2),
  agency_cost_usd numeric(10,2),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_permit_dates CHECK (exit_date >= entry_date)
);

CREATE INDEX IF NOT EXISTS idx_permits_user_status
  ON public.border_permit_requests (user_id, status);
CREATE INDEX IF NOT EXISTS idx_permits_status_created
  ON public.border_permit_requests (status, created_at DESC);

CREATE TRIGGER trg_permits_updated_at
  BEFORE UPDATE ON public.border_permit_requests
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. Verified 4x4 Drivers & Vehicles
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.drivers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  vehicle_model text NOT NULL,
  vehicle_plate text NOT NULL,
  seat_capacity int NOT NULL CHECK (seat_capacity BETWEEN 1 AND 16),
  languages text[] NOT NULL DEFAULT '{ky,ru}',
  vehicle_photos text[] NOT NULL DEFAULT '{}',
  is_verified boolean NOT NULL DEFAULT false,
  rating_avg numeric(2,1) NOT NULL DEFAULT 5.0 CHECK (rating_avg BETWEEN 1.0 AND 5.0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_drivers_verified ON public.drivers (is_verified);

CREATE TRIGGER trg_drivers_updated_at
  BEFORE UPDATE ON public.drivers
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 5. Shared 4x4 Rides (Join existing group or Start a new group)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.shared_rides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  destination_id uuid NOT NULL REFERENCES public.destinations(id) ON DELETE RESTRICT,
  driver_id uuid REFERENCES public.drivers(id) ON DELETE SET NULL,
  created_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  departure_city text NOT NULL,
  departure_date date NOT NULL,
  return_date date,
  total_seats int NOT NULL CHECK (total_seats BETWEEN 1 AND 16),
  booked_seats int NOT NULL DEFAULT 0 CHECK (booked_seats >= 0),
  total_vehicle_price_usd numeric(10,2) NOT NULL CHECK (total_vehicle_price_usd > 0),
  price_per_seat_usd numeric(10,2) NOT NULL CHECK (price_per_seat_usd > 0),
  commission_rate numeric(4,2) NOT NULL DEFAULT 0.15 CHECK (commission_rate BETWEEN 0.05 AND 0.35),
  status text NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'confirmed', 'full', 'in_progress', 'completed', 'cancelled')),
  notes_i18n jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_booked_lte_total CHECK (booked_seats <= total_seats)
);

CREATE INDEX IF NOT EXISTS idx_shared_rides_lookup
  ON public.shared_rides (destination_id, departure_date, status);

CREATE TRIGGER trg_shared_rides_updated_at
  BEFORE UPDATE ON public.shared_rides
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 6. 4x4 Seat Bookings (Disintermediation Guard: contact_unlocked)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ride_bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ride_id uuid NOT NULL REFERENCES public.shared_rides(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  seats_booked int NOT NULL CHECK (seats_booked > 0),
  deposit_paid_usd numeric(10,2) NOT NULL CHECK (deposit_paid_usd >= 0),
  remaining_cash_usd numeric(10,2) NOT NULL CHECK (remaining_cash_usd >= 0),
  status text NOT NULL DEFAULT 'pending_payment'
    CHECK (status IN ('pending_payment', 'paid', 'driver_confirmed', 'cancelled', 'refunded')),
  contact_unlocked boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ride_bookings_user ON public.ride_bookings (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ride_bookings_ride ON public.ride_bookings (ride_id, status);

CREATE TRIGGER trg_ride_bookings_updated_at
  BEFORE UPDATE ON public.ride_bookings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 7. (Phase 2) Yurt Camps & Authentic Local Experiences
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.stays_and_experiences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  host_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  destination_id uuid NOT NULL REFERENCES public.destinations(id) ON DELETE RESTRICT,
  category text NOT NULL
    CHECK (category IN ('yurt_camp', 'guesthouse', 'glamping', 'horse_trek', 'eagle_hunt', 'workshop')),
  title_i18n jsonb NOT NULL,
  description_i18n jsonb NOT NULL,
  amenities_json jsonb,
  price_per_person_usd numeric(10,2) NOT NULL CHECK (price_per_person_usd > 0),
  photos text[] NOT NULL DEFAULT '{}',
  is_verified boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_stays_destination_verified
  ON public.stays_and_experiences (destination_id, is_verified);

CREATE TRIGGER trg_stays_updated_at
  BEFORE UPDATE ON public.stays_and_experiences
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 8. Provider-Agnostic Payments & Payout Ledger
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  entity_type text NOT NULL
    CHECK (entity_type IN ('border_permit', 'ride_booking', 'stay_booking', 'pro_kit')),
  entity_id uuid NOT NULL,
  provider text NOT NULL
    CHECK (provider IN ('sandbox', 'freedompay', 'stripe', 'revenuecat')),
  provider_payment_id text,
  amount_usd numeric(10,2) NOT NULL CHECK (amount_usd >= 0),
  platform_fee_usd numeric(10,2) NOT NULL DEFAULT 0 CHECK (platform_fee_usd >= 0),
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'succeeded', 'failed', 'refunded')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_payments_user ON public.payments (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payments_entity ON public.payments (entity_type, entity_id);

CREATE TRIGGER trg_payments_updated_at
  BEFORE UPDATE ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Security Functions: Contact Unlock & 14-Day Passport Data Purge
-- ----------------------------------------------------------------------------

-- Disintermediation rule: Returns driver contact ONLY when booking belongs to
-- auth.uid() AND deposit + driver confirmation has unlocked contact details.
CREATE OR REPLACE FUNCTION public.get_driver_contact_for_booking(p_booking_id uuid)
RETURNS TABLE (
  driver_name text,
  driver_phone text,
  driver_telegram_chat_id text,
  vehicle_model text,
  vehicle_plate text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    p.full_name AS driver_name,
    p.phone AS driver_phone,
    p.telegram_chat_id AS driver_telegram_chat_id,
    d.vehicle_model,
    d.vehicle_plate
  FROM public.ride_bookings rb
  JOIN public.shared_rides sr ON sr.id = rb.ride_id
  JOIN public.drivers d ON d.id = sr.driver_id
  JOIN public.profiles p ON p.id = d.profile_id
  WHERE rb.id = p_booking_id
    AND (rb.user_id = auth.uid() OR public.is_admin())
    AND rb.contact_unlocked = true
    AND rb.status = 'driver_confirmed';
$$;

-- KVKK/GDPR 14-day retention helper (invoked by scheduled Edge Function / pg_cron)
CREATE OR REPLACE FUNCTION public.find_passports_due_for_purge()
RETURNS TABLE (
  permit_id uuid,
  passport_storage_paths text[]
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id, passport_storage_paths
  FROM public.border_permit_requests
  WHERE status = 'approved'
    AND approved_at IS NOT NULL
    AND approved_at <= now() - interval '14 days'
    AND passports_purged_at IS NULL
    AND array_length(passport_storage_paths, 1) > 0;
$$;

-- ----------------------------------------------------------------------------
-- Row Level Security (RLS)
-- ----------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.destinations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.border_permit_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.drivers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shared_rides ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ride_bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stays_and_experiences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

-- Profiles: users read/update only themselves; admins read/manage all
CREATE POLICY "profiles_select_own_or_admin" ON public.profiles
  FOR SELECT USING (id = auth.uid() OR public.is_admin());

CREATE POLICY "profiles_update_own_or_admin" ON public.profiles
  FOR UPDATE USING (id = auth.uid() OR public.is_admin())
  WITH CHECK (id = auth.uid() OR public.is_admin());

-- Destinations: published destinations are public; admins manage all
CREATE POLICY "destinations_select_published" ON public.destinations
  FOR SELECT USING (is_published = true OR public.is_admin());

CREATE POLICY "destinations_admin_all" ON public.destinations
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Border permits: strictly private to owner and admin
CREATE POLICY "permits_select_own_or_admin" ON public.border_permit_requests
  FOR SELECT USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "permits_insert_own" ON public.border_permit_requests
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "permits_update_own_draft_or_admin" ON public.border_permit_requests
  FOR UPDATE USING ((user_id = auth.uid() AND status = 'draft') OR public.is_admin())
  WITH CHECK ((user_id = auth.uid() AND status = 'draft') OR public.is_admin());

-- Drivers: verified vehicles visible publicly (phone stays hidden in profiles!); driver edits own
CREATE POLICY "drivers_select_verified_or_own" ON public.drivers
  FOR SELECT USING (is_verified = true OR profile_id = auth.uid() OR public.is_admin());

CREATE POLICY "drivers_manage_own_or_admin" ON public.drivers
  FOR ALL USING (profile_id = auth.uid() OR public.is_admin())
  WITH CHECK (profile_id = auth.uid() OR public.is_admin());

-- Shared rides: active rides visible publicly; authenticated users can start a group
CREATE POLICY "rides_select_public" ON public.shared_rides
  FOR SELECT USING (status <> 'cancelled' OR created_by = auth.uid() OR public.is_admin());

CREATE POLICY "rides_insert_authenticated" ON public.shared_rides
  FOR INSERT WITH CHECK (created_by = auth.uid());

CREATE POLICY "rides_update_creator_or_admin" ON public.shared_rides
  FOR UPDATE USING (created_by = auth.uid() OR public.is_admin())
  WITH CHECK (created_by = auth.uid() OR public.is_admin());

-- Ride bookings: strictly private to traveler, assigned driver, or admin
CREATE POLICY "bookings_select_own_or_admin" ON public.ride_bookings
  FOR SELECT USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "bookings_insert_own" ON public.ride_bookings
  FOR INSERT WITH CHECK (user_id = auth.uid() AND contact_unlocked = false);

CREATE POLICY "bookings_update_admin" ON public.ride_bookings
  FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Stays & experiences: verified listings are public; hosts manage their own
CREATE POLICY "stays_select_verified_or_host" ON public.stays_and_experiences
  FOR SELECT USING (is_verified = true OR host_id = auth.uid() OR public.is_admin());

CREATE POLICY "stays_manage_host_or_admin" ON public.stays_and_experiences
  FOR ALL USING (host_id = auth.uid() OR public.is_admin())
  WITH CHECK (host_id = auth.uid() OR public.is_admin());

-- Payments: strictly private to owner or admin; writes via service role / admin
CREATE POLICY "payments_select_own_or_admin" ON public.payments
  FOR SELECT USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "payments_admin_all" ON public.payments
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ----------------------------------------------------------------------------
-- Private Storage Buckets for Passports & Approved Permit PDFs
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('passports', 'passports', false, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']),
  ('permits-pdf', 'permits-pdf', false, 15728640, ARRAY['application/pdf'])
ON CONFLICT (id) DO NOTHING;

-- Folder convention: passports/{user_id}/{permit_id}/filename
CREATE POLICY "passports_owner_upload" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'passports'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "passports_owner_or_admin_read" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'passports'
    AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin())
  );

CREATE POLICY "passports_admin_delete" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'passports' AND public.is_admin()
  );

-- Folder convention: permits-pdf/{user_id}/{permit_id}/permit.pdf
CREATE POLICY "permits_pdf_owner_or_admin_read" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'permits-pdf'
    AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin())
  );

CREATE POLICY "permits_pdf_admin_write" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'permits-pdf' AND public.is_admin()
  );
