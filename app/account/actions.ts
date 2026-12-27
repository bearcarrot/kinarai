"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { logout as signOut } from "@/app/login/actions";

export async function logout() {
  await signOut();
}

export async function createHousehold(formData: FormData): Promise<{ok:boolean;error?:string;message?:string}> {
  const name = String(formData.get("name") ?? "").trim().slice(0, 60);
  if (!name) return {ok:false,error:"กรุณาระบุชื่อครัวเรือน"};
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: existingMembership } = await supabase.from("household_members").select("household_id").eq("user_id", user.id).limit(1).maybeSingle();
  if (existingMembership) return {ok:false,error:"คุณมีครัวเรือนอยู่แล้ว"};
  const { error } = await supabase.from("households").insert({ name, created_by: user.id });
  if (error) return {ok:false,error:"สร้างครัวเรือนไม่สำเร็จ กรุณาลองใหม่"};
  revalidatePath("/account");
  return {ok:true,message:"สร้างครัวเรือนเรียบร้อย"};
}
