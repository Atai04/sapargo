-- ============================================================================
-- SaparGo Sprint 3 — Atomic Seat Booking, Sandbox Payment Confirmation &
-- Telegram Driver Confirmation Helpers
-- ============================================================================

-- 1. Atomically reserve seats on a shared 4x4 ride (prevents overbooking under concurrency)
CREATE OR REPLACE FUNCTION public.create_ride_booking_atomic(
  p_ride_id uuid,
  p_seats_booked int,
  p_deposit_paid_usd numeric,
  p_remaining_cash_usd numeric
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_total_seats int;
  v_booked_seats int;
  v_status text;
  v_booking_id uuid;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_seats_booked <= 0 THEN
    RAISE EXCEPTION 'Seats booked must be greater than zero';
  END IF;

  SELECT total_seats, booked_seats, status
  INTO v_total_seats, v_booked_seats, v_status
  FROM public.shared_rides
  WHERE id = p_ride_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Shared ride not found';
  END IF;

  IF v_status NOT IN ('open', 'confirmed') THEN
    RAISE EXCEPTION 'This ride is no longer accepting bookings (status: %)', v_status;
  END IF;

  IF v_booked_seats + p_seats_booked > v_total_seats THEN
    RAISE EXCEPTION 'Not enough seats remaining (% left)', (v_total_seats - v_booked_seats);
  END IF;

  INSERT INTO public.ride_bookings (
    ride_id,
    user_id,
    seats_booked,
    deposit_paid_usd,
    remaining_cash_usd,
    status,
    contact_unlocked
  )
  VALUES (
    p_ride_id,
    v_user_id,
    p_seats_booked,
    p_deposit_paid_usd,
    p_remaining_cash_usd,
    'pending_payment',
    false
  )
  RETURNING id INTO v_booking_id;

  UPDATE public.shared_rides
  SET
    booked_seats = v_booked_seats + p_seats_booked,
    status = CASE
      WHEN v_booked_seats + p_seats_booked >= v_total_seats THEN 'full'
      ELSE status
    END
  WHERE id = p_ride_id;

  RETURN v_booking_id;
END;
$$;

-- 2. Confirm a sandbox payment for the authenticated user's own permit or ride booking
CREATE OR REPLACE FUNCTION public.confirm_sandbox_payment(
  p_entity_type text,
  p_entity_id uuid,
  p_provider_payment_id text,
  p_amount_usd numeric,
  p_platform_fee_usd numeric
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_payment_id uuid;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_entity_type = 'border_permit' THEN
    UPDATE public.border_permit_requests
    SET status = 'paid'
    WHERE id = p_entity_id AND user_id = v_user_id AND status = 'draft';

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Border permit draft not found for current user';
    END IF;
  ELSIF p_entity_type = 'ride_booking' THEN
    UPDATE public.ride_bookings
    SET status = 'paid'
    WHERE id = p_entity_id AND user_id = v_user_id AND status = 'pending_payment';

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Ride booking pending payment not found for current user';
    END IF;
  ELSE
    RAISE EXCEPTION 'Unsupported entity_type: %', p_entity_type;
  END IF;

  INSERT INTO public.payments (
    user_id,
    entity_type,
    entity_id,
    provider,
    provider_payment_id,
    amount_usd,
    platform_fee_usd,
    status
  )
  VALUES (
    v_user_id,
    p_entity_type,
    p_entity_id,
    'sandbox',
    p_provider_payment_id,
    p_amount_usd,
    p_platform_fee_usd,
    'succeeded'
  )
  RETURNING id INTO v_payment_id;

  RETURN v_payment_id;
END;
$$;

-- 3. Sandbox helper to simulate a driver pressing "✅ Кабыл алуу / Принять" in Telegram
--    Only allowed for a paid booking belonging to the current user (or admin)
CREATE OR REPLACE FUNCTION public.confirm_ride_driver_sandbox(p_booking_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  UPDATE public.ride_bookings
  SET
    status = 'driver_confirmed',
    contact_unlocked = true
  WHERE id = p_booking_id
    AND (user_id = v_user_id OR public.is_admin())
    AND status = 'paid';

  RETURN FOUND;
END;
$$;

-- Role grants for Sprint 3 RPCs
GRANT EXECUTE ON FUNCTION public.create_ride_booking_atomic(uuid, int, numeric, numeric) TO authenticated;
GRANT EXECUTE ON FUNCTION public.confirm_sandbox_payment(text, uuid, text, numeric, numeric) TO authenticated;
GRANT EXECUTE ON FUNCTION public.confirm_ride_driver_sandbox(uuid) TO authenticated;
