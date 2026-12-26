"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

function readCredentials(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email) || password.length < 8 || password.length > 128) {
    return null;
  }
  return { email, password };
}

export async function login(formData: FormData) {
  const credentials = readCredentials(formData);
  if (!credentials) redirect("/login?message=กรุณาตรวจสอบอีเมลและรหัสผ่าน");
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(credentials);
  if (error) redirect("/login?message=เข้าสู่ระบบไม่สำเร็จ%20กรุณาตรวจสอบข้อมูล");
  revalidatePath("/", "layout");
  redirect("/account");
}

export async function signup(formData: FormData) {
  const credentials = readCredentials(formData);
  if (!credentials) redirect("/login?message=กรุณาใช้อีเมลที่ถูกต้องและรหัสผ่านอย่างน้อย%208%20ตัว");
  const displayName = String(formData.get("displayName") ?? "").trim().slice(0, 60);
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    ...credentials,
    options: { data: { display_name: displayName } },
  });
  if (error) redirect("/login?message=สมัครสมาชิกไม่สำเร็จ%20กรุณาลองใหม่");
  if (!data.session) redirect("/login?message=สมัครสำเร็จ%20โปรดยืนยันอีเมลจากกล่องจดหมายก่อนเข้าสู่ระบบ");
  revalidatePath("/", "layout");
  redirect("/account");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  revalidatePath("/", "layout");
  redirect("/login");
}
