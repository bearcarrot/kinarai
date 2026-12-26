import { type EmailOtpType } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const tokenHash = request.nextUrl.searchParams.get("token_hash");
  const type = request.nextUrl.searchParams.get("type") as EmailOtpType | null;
  const allowedTypes: EmailOtpType[] = ["signup", "email", "recovery", "invite", "magiclink", "email_change"];

  if (tokenHash && type && allowedTypes.includes(type)) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    if (!error) return NextResponse.redirect(new URL("/account", request.url));
  }

  return NextResponse.redirect(new URL("/login?message=ลิงก์ยืนยันไม่ถูกต้องหรือหมดอายุ", request.url));
}
