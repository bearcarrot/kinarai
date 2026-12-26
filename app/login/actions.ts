"use server";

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
  redirect(`/login?message=${encodeURIComponent(message)}`);
}

export async function login(formData: FormData) {
  const credentials = readCredentials(formData);
  if (!credentials) redirectWithMessage("กรุณาตรวจสอบอีเมลและรหัสผ่าน");
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(credentials);
  if (error) redirectWithMessage("เข้าสู่ระบบไม่สำเร็จ กรุณาตรวจสอบข้อมูล");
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
    options: { data: { display_name: displayName } },
  });
  if (error) redirectWithMessage("สมัครสมาชิกไม่สำเร็จ กรุณาลองใหม่");
  if (!data.session) redirectWithMessage("สมัครสำเร็จ โปรดยืนยันอีเมลจากกล่องจดหมายก่อนเข้าสู่ระบบ");
  revalidatePath("/", "layout");
  redirect("/account");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  revalidatePath("/", "layout");
  redirect("/login");
}
