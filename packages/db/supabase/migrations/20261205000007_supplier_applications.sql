-- ============================================================================
-- SaparGo — Supplier Onboarding Applications (4x4 Drivers & Yurt Camp Hosts)
-- Public form submits (INSERT only); ONLY role = 'admin' can read/approve/reject.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.supplier_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role text NOT NULL CHECK (role IN ('driver_4x4', 'yurt_host')),
  full_name text NOT NULL CHECK (char_length(trim(full_name)) BETWEEN 2 AND 120),
  phone text NOT NULL CHECK (char_length(trim(phone)) BETWEEN 6 AND 40),
  asset_name text NOT NULL DEFAULT '',
  region text NOT NULL DEFAULT 'Kyrgyzstan',
  locale text NOT NULL DEFAULT 'ru',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  admin_notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_supplier_applications_status_created
  ON public.supplier_applications (status, created_at DESC);

ALTER TABLE public.supplier_applications ENABLE ROW LEVEL SECURITY;

-- Anyone (even logged-out drivers/hosts from WhatsApp links) can submit an application
DROP POLICY IF EXISTS "supplier_applications_insert_public" ON public.supplier_applications;
CREATE POLICY "supplier_applications_insert_public"
  ON public.supplier_applications FOR INSERT
  WITH CHECK (status = 'pending');

-- Strict privacy: ONLY admins can read, approve, reject, or delete supplier phone numbers
DROP POLICY IF EXISTS "supplier_applications_admin_select" ON public.supplier_applications;
CREATE POLICY "supplier_applications_admin_select"
  ON public.supplier_applications FOR SELECT
  USING (public.is_admin());

DROP POLICY IF EXISTS "supplier_applications_admin_update" ON public.supplier_applications;
CREATE POLICY "supplier_applications_admin_update"
  ON public.supplier_applications FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "supplier_applications_admin_delete" ON public.supplier_applications;
CREATE POLICY "supplier_applications_admin_delete"
  ON public.supplier_applications FOR DELETE
  USING (public.is_admin());

GRANT INSERT ON public.supplier_applications TO anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON public.supplier_applications TO authenticated;
