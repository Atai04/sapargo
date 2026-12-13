import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { hasSupabaseEnv } from "@/lib/supabase";

const schema = z.object({
  service: z.string().uuid(),
  start: z
    .string()
    .datetime({ offset: true })
    .refine((s) => Date.parse(s) > Date.now()),
  unit: z.enum(["day", "hour"]),
  qty: z.number().int().min(1).max(30),
  contact: z
    .string()
    .trim()
    .regex(/^\+?[\d ()-]{6,24}$/)
    .refine((s) => s.replace(/\D/g, "").length >= 6),
  expected: z.number().int().positive(),
});
export async function POST(req: Request) {
  const result = schema.safeParse(await req.json().catch(() => null));
  if (!result.success) return Response.json({}, { status: 400 });
  const authorization = req.headers.get("authorization");
  if (!authorization?.startsWith("Bearer "))
    return Response.json({}, { status: 401 });
  if (!hasSupabaseEnv()) return Response.json({}, { status: 503 });
  const db = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { global: { headers: { Authorization: authorization } } },
  );
  const { service, start, unit, qty, contact, expected } = result.data;
  const { data, error } = await db.rpc("request_service", {
    p_service: service,
    p_start: start,
    p_unit: unit,
    p_qty: qty,
    p_contact: contact,
    p_expected: expected,
  });
  if (error || !data) return Response.json({}, { status: 409 });
  return Response.json({ reference: data, status: "pending" }, { status: 201 });
}
