-- ============================================================================
-- SaparGo — Phase 4 Marketplace Core Migration
-- 1. Listing lifecycle & test-listing isolation (prevents test data in prod)
-- 2. Cryptographic QR ticket check-in log (prevents duplicate check-ins)
-- 3. Multi-service Shopping Cart (cart_items)
-- 4. Favorites & Custom Wishlists (favorites, wishlists, wishlist_items)
-- 5. Real-Time Messaging (conversations, conversation_members, messages)
-- Backward-compatible: preserves all existing rows and policies.
-- ============================================================================

-- ── 1. Listing Lifecycle & Test Isolation on company_tours ──
ALTER TABLE public.company_tours
  ADD COLUMN IF NOT EXISTS is_test boolean NOT NULL DEFAULT false;

-- Expand status check constraint safely to support full lifecycle
ALTER TABLE public.company_tours
  DROP CONSTRAINT IF EXISTS company_tours_status_check;

ALTER TABLE public.company_tours
  ADD CONSTRAINT company_tours_status_check
  CHECK (status IN ('draft', 'pending_review', 'approved', 'published', 'full', 'rejected', 'archived', 'test'));

-- Isolate obvious test listings without deleting any business records
UPDATE public.company_tours
SET is_test = true, status = 'test'
WHERE is_test = false
  AND (
    lower(trim(title)) IN ('test', 'test tur', 'test tour', 'deneme', 'тест')
    OR lower(title) LIKE 'test %'
    OR lower(title) LIKE '% test'
    OR lower(description) LIKE '%bishkekten cikariz%'
  );

-- Public feed RPC strictly excludes test, draft, pending_review, rejected, and archived listings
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
    AND t.is_test = false
    AND c.status = 'approved';
$$;

GRANT EXECUTE ON FUNCTION public.get_public_tour_feed() TO anon, authenticated;

-- ── 2. QR Ticket Check-In Audit Table (prevents duplicate check-ins) ──
CREATE TABLE IF NOT EXISTS public.ticket_checkins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_ref text UNIQUE NOT NULL,
  checked_in_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  checked_in_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.ticket_checkins ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "ticket_checkins_partner_and_admin_select" ON public.ticket_checkins;
CREATE POLICY "ticket_checkins_partner_and_admin_select"
  ON public.ticket_checkins FOR SELECT
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.tour_companies tc
      WHERE tc.owner_user_id = auth.uid() AND tc.status = 'approved'
    )
  );

DROP POLICY IF EXISTS "ticket_checkins_partner_and_admin_insert" ON public.ticket_checkins;
CREATE POLICY "ticket_checkins_partner_and_admin_insert"
  ON public.ticket_checkins FOR INSERT
  WITH CHECK (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.tour_companies tc
      WHERE tc.owner_user_id = auth.uid() AND tc.status = 'approved'
    )
  );

GRANT SELECT, INSERT ON public.ticket_checkins TO authenticated;

-- ── 3. Multi-Service Shopping Cart (Authenticated Persistence) ──
CREATE TABLE IF NOT EXISTS public.cart_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  item_type text NOT NULL CHECK (item_type IN ('tour', 'hotel', 'yurt', 'taxi', 'shared_4x4', 'transfer')),
  item_id text NOT NULL,
  title text NOT NULL,
  company_name text NOT NULL DEFAULT '',
  destination_slug text NOT NULL DEFAULT '',
  service_date date,
  quantity int NOT NULL DEFAULT 1 CHECK (quantity BETWEEN 1 AND 30),
  unit_price_usd numeric(10,2) NOT NULL CHECK (unit_price_usd >= 0),
  deposit_rate numeric(5,4) NOT NULL DEFAULT 0.15,
  cover_image_url text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, item_type, item_id, service_date)
);

CREATE INDEX IF NOT EXISTS idx_cart_items_user ON public.cart_items (user_id, created_at DESC);
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "cart_items_owner_all" ON public.cart_items;
CREATE POLICY "cart_items_owner_all"
  ON public.cart_items FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

GRANT SELECT, INSERT, UPDATE, DELETE ON public.cart_items TO authenticated;

-- ── 4. Favorites & Custom Wishlists ──
CREATE TABLE IF NOT EXISTS public.favorites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  item_type text NOT NULL CHECK (item_type IN ('tour', 'hotel', 'yurt', 'taxi', 'destination', 'shared_4x4')),
  item_id text NOT NULL,
  title text NOT NULL,
  subtitle text NOT NULL DEFAULT '',
  cover_image_url text NOT NULL DEFAULT '',
  price_usd numeric(10,2),
  href text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, item_type, item_id)
);

CREATE INDEX IF NOT EXISTS idx_favorites_user ON public.favorites (user_id, created_at DESC);
ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "favorites_owner_all" ON public.favorites;
CREATE POLICY "favorites_owner_all"
  ON public.favorites FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE TABLE IF NOT EXISTS public.wishlists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 80),
  is_public boolean NOT NULL DEFAULT false,
  share_slug text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.wishlists ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "wishlists_owner_all" ON public.wishlists;
CREATE POLICY "wishlists_owner_all"
  ON public.wishlists FOR ALL
  USING (user_id = auth.uid() OR is_public = true)
  WITH CHECK (user_id = auth.uid());

CREATE TABLE IF NOT EXISTS public.wishlist_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wishlist_id uuid NOT NULL REFERENCES public.wishlists(id) ON DELETE CASCADE,
  favorite_id uuid NOT NULL REFERENCES public.favorites(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (wishlist_id, favorite_id)
);

ALTER TABLE public.wishlist_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "wishlist_items_owner_all" ON public.wishlist_items;
CREATE POLICY "wishlist_items_owner_all"
  ON public.wishlist_items FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.wishlists w
      WHERE w.id = wishlist_items.wishlist_id AND (w.user_id = auth.uid() OR w.is_public = true)
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.wishlists w
      WHERE w.id = wishlist_items.wishlist_id AND w.user_id = auth.uid()
    )
  );

GRANT SELECT, INSERT, UPDATE, DELETE ON public.favorites TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.wishlists TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.wishlist_items TO authenticated;

-- ── 5. Real-Time Messaging (Participant-Only RLS) ──
CREATE TABLE IF NOT EXISTS public.conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject text NOT NULL DEFAULT 'Trip Inquiry',
  booking_ref text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.conversation_members (
  conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT '',
  role text NOT NULL DEFAULT 'traveler' CHECK (role IN ('traveler', 'provider', 'support')),
  last_read_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (conversation_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (char_length(trim(body)) BETWEEN 1 AND 4000),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_messages_conversation_created
  ON public.messages (conversation_id, created_at ASC);

ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversation_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "conversations_member_read" ON public.conversations;
CREATE POLICY "conversations_member_read"
  ON public.conversations FOR SELECT
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.conversation_members cm
      WHERE cm.conversation_id = conversations.id AND cm.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "conversations_auth_insert" ON public.conversations;
CREATE POLICY "conversations_auth_insert"
  ON public.conversations FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "conversation_members_participant_select" ON public.conversation_members;
CREATE POLICY "conversation_members_participant_select"
  ON public.conversation_members FOR SELECT
  USING (
    public.is_admin()
    OR user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.conversation_members cm2
      WHERE cm2.conversation_id = conversation_members.conversation_id AND cm2.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "conversation_members_self_insert" ON public.conversation_members;
CREATE POLICY "conversation_members_self_insert"
  ON public.conversation_members FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "conversation_members_self_update" ON public.conversation_members;
CREATE POLICY "conversation_members_self_update"
  ON public.conversation_members FOR UPDATE
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "messages_participant_select" ON public.messages;
CREATE POLICY "messages_participant_select"
  ON public.messages FOR SELECT
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.conversation_members cm
      WHERE cm.conversation_id = messages.conversation_id AND cm.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "messages_participant_insert" ON public.messages;
CREATE POLICY "messages_participant_insert"
  ON public.messages FOR INSERT
  WITH CHECK (
    sender_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.conversation_members cm
      WHERE cm.conversation_id = messages.conversation_id AND cm.user_id = auth.uid()
    )
  );

GRANT SELECT, INSERT, UPDATE ON public.conversations TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.conversation_members TO authenticated;
GRANT SELECT, INSERT ON public.messages TO authenticated;
