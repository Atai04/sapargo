-- ============================================================================
-- SaparGo AI — Persistent Memory, Usage Accounting & Cost Governance Migration
-- Tables:
--   1. ai_conversations (cross-device history, temporary mode, memory toggle)
--   2. ai_messages (user/assistant messages, vision flag, token accounting)
--   3. ai_user_preferences (approved traveler preferences)
--   4. ai_usage_events (real token/audio/cost telemetry for Admin AI dashboard)
--   5. ai_settings (admin-configurable models, quotas, caps & emergency switches)
-- Backward-compatible; strict Row Level Security enforced on all tables.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.ai_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT 'New Trip Chat',
  locale text NOT NULL DEFAULT 'en',
  is_temporary boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ai_conversations_user_updated
  ON public.ai_conversations (user_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS public.ai_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.ai_conversations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('user', 'assistant')),
  content text NOT NULL CHECK (char_length(content) BETWEEN 1 AND 12000),
  has_image boolean NOT NULL DEFAULT false,
  model_used text,
  input_tokens int NOT NULL DEFAULT 0,
  output_tokens int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ai_messages_conv_created
  ON public.ai_messages (conversation_id, created_at ASC);

CREATE TABLE IF NOT EXISTS public.ai_user_preferences (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  memory_enabled boolean NOT NULL DEFAULT true,
  preferred_language text,
  preferred_currency text,
  travel_style text,
  budget_tier text,
  interests text[] NOT NULL DEFAULT '{}',
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ai_usage_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ip_hash text,
  feature text NOT NULL CHECK (feature IN ('chat', 'planner', 'voice', 'vision')),
  model text NOT NULL,
  input_tokens int NOT NULL DEFAULT 0,
  output_tokens int NOT NULL DEFAULT 0,
  audio_seconds int NOT NULL DEFAULT 0,
  estimated_cost_usd numeric(10,6) NOT NULL DEFAULT 0,
  latency_ms int NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'ok' CHECK (status IN ('ok', 'error', 'rate_limited', 'cap_blocked')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ai_usage_events_created
  ON public.ai_usage_events (created_at DESC);

CREATE TABLE IF NOT EXISTS public.ai_settings (
  id text PRIMARY KEY DEFAULT 'default',
  ai_enabled boolean NOT NULL DEFAULT true,
  voice_enabled boolean NOT NULL DEFAULT true,
  vision_enabled boolean NOT NULL DEFAULT true,
  guest_ai_enabled boolean NOT NULL DEFAULT true,
  default_text_model text NOT NULL DEFAULT 'gpt-4o-mini',
  voice_model text NOT NULL DEFAULT 'gpt-4o-realtime-preview',
  default_voice text NOT NULL DEFAULT 'coral',
  guest_daily_limit int NOT NULL DEFAULT 20,
  user_daily_limit int NOT NULL DEFAULT 60,
  max_voice_seconds int NOT NULL DEFAULT 300,
  daily_spend_cap_usd numeric(10,2) NOT NULL DEFAULT 15.00,
  monthly_spend_cap_usd numeric(10,2) NOT NULL DEFAULT 250.00,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.ai_settings (id) VALUES ('default') ON CONFLICT (id) DO NOTHING;

-- Enable RLS
ALTER TABLE public.ai_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_usage_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_settings ENABLE ROW LEVEL SECURITY;

-- Owner-only policies for user memory tables
DROP POLICY IF EXISTS "ai_conversations_owner_all" ON public.ai_conversations;
CREATE POLICY "ai_conversations_owner_all"
  ON public.ai_conversations FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "ai_messages_owner_all" ON public.ai_messages;
CREATE POLICY "ai_messages_owner_all"
  ON public.ai_messages FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "ai_user_preferences_owner_all" ON public.ai_user_preferences;
CREATE POLICY "ai_user_preferences_owner_all"
  ON public.ai_user_preferences FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Admin-only policies for telemetry & governance settings
DROP POLICY IF EXISTS "ai_usage_events_admin_select" ON public.ai_usage_events;
CREATE POLICY "ai_usage_events_admin_select"
  ON public.ai_usage_events FOR SELECT
  USING (public.is_admin());

DROP POLICY IF EXISTS "ai_settings_admin_all" ON public.ai_settings;
CREATE POLICY "ai_settings_admin_all"
  ON public.ai_settings FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_conversations TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_messages TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_user_preferences TO authenticated;
GRANT SELECT ON public.ai_usage_events TO authenticated;
GRANT SELECT, UPDATE ON public.ai_settings TO authenticated;
