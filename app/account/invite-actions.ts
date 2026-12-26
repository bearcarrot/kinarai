"use server";

import { createHash, randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";

type InviteResult = { ok: true; link: string } | { ok: false; error: string };

export async function createHouseholdInvite(): Promise<InviteResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "กรุณาเข้าสู่ระบบก่อนสร้างลิงก์เชิญ" };

  const { data: membership, error: membershipError } = await supabase
    .from("household_members")
    .select("household_id,role")
    .eq("user_id", user.id)
    .eq("role", "owner")
    .limit(1)
    .maybeSingle();

  if (membershipError || !membership) {
    return { ok: false, error: "เฉพาะเจ้าของครัวเรือนเท่านั้นที่สร้างลิงก์เชิญได้" };
  }

  const requestHeaders = await headers();
  const host = (requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host"))?.split(",")[0]?.trim();
  const forwardedProto = requestHeaders.get("x-forwarded-proto");
  const protocol = forwardedProto?.split(",")[0]?.trim() || (host?.includes("localhost") ? "http" : "https");
  const origin = host ? protocol + "://" + host : process.env.NEXT_PUBLIC_SITE_URL;
  if (!origin) return { ok: false, error: "ไม่สามารถระบุ URL ของเว็บไซต์เพื่อสร้างลิงก์ได้" };

  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

  const { error } = await supabase.from("household_invites").insert({
    household_id: membership.household_id,
    token_hash: tokenHash,
    created_by: user.id,
    expires_at: expiresAt,
  });

  if (error) {
    if (error.message.includes("household_full")) {
      return { ok: false, error: "ครัวเรือนนี้มีสมาชิกครบ 2 คนแล้ว" };
    }
    if (error.message.includes("household_owner_required")) {
      return { ok: false, error: "เฉพาะเจ้าของครัวเรือนเท่านั้นที่สร้างลิงก์เชิญได้" };
    }
    return { ok: false, error: "สร้างลิงก์เชิญไม่สำเร็จ กรุณาลองใหม่" };
  }

  return { ok: true, link: new URL("/join/" + token, origin).toString() };
}
