-- ============================================================================
-- SaparGo — Explicit PostgreSQL Role Grants for Supabase (anon & authenticated)
-- Defense-in-depth alongside Row Level Security (RLS).
-- ============================================================================

-- Schema usage
GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- Publicly readable catalog tables (filtered by RLS: published / verified only)
GRANT SELECT ON public.destinations TO anon, authenticated;
GRANT SELECT ON public.drivers TO anon, authenticated;
GRANT SELECT ON public.shared_rides TO anon, authenticated;
GRANT SELECT ON public.stays_and_experiences TO anon, authenticated;

-- Authenticated user tables (strictly scoped by RLS policies)
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.border_permit_requests TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.drivers TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.shared_rides TO authenticated;
GRANT SELECT, INSERT ON public.ride_bookings TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.stays_and_experiences TO authenticated;
GRANT SELECT ON public.payments TO authenticated;

-- Admin writes (controlled via RLS public.is_admin())
GRANT INSERT, UPDATE, DELETE ON public.destinations TO authenticated;
GRANT UPDATE ON public.ride_bookings TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.payments TO authenticated;

-- RPC & helper function permissions
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_driver_contact_for_booking(uuid) TO authenticated;
