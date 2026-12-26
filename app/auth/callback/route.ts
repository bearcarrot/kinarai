import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

function safeNextPath(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/account";
  return value;
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("next"));

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(new URL(next, origin));
    }
  }

  const errorCode = searchParams.get("error_code");
  const message =
    errorCode === "otp_expired"
      ? "ลิงก์ยืนยันอีเมลหมดอายุหรือถูกใช้แล้ว กรุณาขอลิงก์ยืนยันใหม่"
      : "ยืนยันอีเมลไม่สำเร็จ กรุณาลองขอลิงก์ใหม่อีกครั้ง";
  return NextResponse.redirect(new URL(`/login?message=${encodeURIComponent(message)}`, origin));
}
