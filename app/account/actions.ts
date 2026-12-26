"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { logout as signOut } from "@/app/login/actions";

export async function logout() {
  await signOut();
}

export async function createHousehold(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim().slice(0, 60);
  if (!name) redirect("/account?message=กรุณาระบุชื่อครัวเรือน");
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: existingMembership } = await supabase.from("household_members").select("household_id").eq("user_id", user.id).limit(1).maybeSingle();
  if (existingMembership) redirect("/account?message=คุณมีครัวเรือนอยู่แล้ว");
  const { error } = await supabase.from("households").insert({ name, created_by: user.id });
  if (error) redirect("/account?message=สร้างครัวเรือนไม่สำเร็จ%20กรุณาลองใหม่");
  revalidatePath("/account");
  redirect("/account?message=สร้างครัวเรือนเรียบร้อย");
}
