"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

function readCredentials(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8 || password.length > 128) {
    return null;
  }
  return { email, password };
}

function redirectWithMessage(message: string): never {
  redirect(\`/login?message=\${encodeURIComponent(message)}\`);
}

async function getAuthCallbackUrl() {
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  const forwardedProto = requestHeaders.get("x-forwarded-proto");
  const protocol = forwardedProto?.split(",")[0]?.trim() || (host?.includes("localhost") ? "http" : "https");
  const origin = host ? \`\${protocol}://\${host}\` : process.env.NEXT_PUBLIC_SITE_URL;
  if (!origin) throw new Error("Unable to determine the public app URL for email confirmation.");
  return new URL("/auth/callback?next=%2Faccount", origin).toString();
}

export async function login(formData: FormData) {
  const credentials = readCredentials(formData);
  if (!credentials) redirectWithMessage("กรุณาตรวจสอบอีเมลและรหัสผ่าน");
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(credentials);
  if (error) {
    if (error.code === "email_not_confirmed") {
      redirectWithMessage("บัญชียังไม่ได้ยืนยันอีเมล กรุณาเปิดอีเมลยืนยันก่อนเข้าสู่ระบบ");
    }
    redirectWithMessage("เข้าสู่ระบบไม่สำเร็จ กรุณาตรวจสอบอีเมลและรหัสผ่าน");
  }
  revalidatePath("/", "layout");
  redirect("/account");
}

export async function signup(formData: FormData) {
  const credentials = readCredentials(formData);
  if (!credentials) redirectWithMessage("กรุณาใช้อีเมลที่ถูกต้องและรหัสผ่านอย่างน้อย 8 ตัว");
  const displayName = String(formData.get("displayName") ?? "").trim().slice(0, 60);
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    ...credentials,
    options: {
      data: { display_name: displayName },
      emailRedirectTo: await getAuthCallbackUrl(),
    },
  });
  if (error) {
    switch (error.code) {
      case "over_email_send_rate_limit":
        redirectWithMessage("ส่งอีเมลยืนยันถี่เกินไป กรุณารอสักครู่ก่อนลองอีกครั้ง และตรวจสอบกล่องจดหมายกับ Spam");
      case "email_exists":
        redirectWithMessage("อีเมลนี้มีบัญชีอยู่แล้ว กรุณาเข้าสู่ระบบแทน");
      case "weak_password":
        redirectWithMessage("รหัสผ่านไม่ปลอดภัยพอ กรุณาตั้งรหัสผ่านที่คาดเดายากขึ้น");
      default:
        redirectWithMessage("สมัครสมาชิกไม่สำเร็จ กรุณาตรวจสอบข้อมูลแล้วลองใหม่ภายหลัง");
    }
  }
  if (!data.session) redirectWithMessage("สมัครสำเร็จแล้ว โปรดยืนยันอีเมลจากกล่องจดหมายหรือ Spam ก่อนเข้าสู่ระบบ");
  revalidatePath("/", "layout");
  redirect("/account");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  revalidatePath("/", "layout");
  redirect("/login");
}
