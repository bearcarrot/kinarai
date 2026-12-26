"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const eventTypes = ["liked", "skipped", "rerolled", "confirmed", "cooked", "ordered", "not_now"] as const;
type FoodFeedbackType = typeof eventTypes[number];

export async function recordFoodFeedback(
  foodId: string,
  eventType: FoodFeedbackType,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(foodId) ||
      !eventTypes.includes(eventType)) {
    return { ok: false, error: "ข้อมูลความเห็นเมนูไม่ถูกต้อง" };
  }

  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { ok: false, error: "กรุณาเข้าสู่ระบบก่อนบันทึกความเห็น" };

  const { data: membership, error: membershipError } = await supabase
    .from("household_members").select("household_id").eq("user_id", user.id).limit(1).maybeSingle();
  if (membershipError || !membership) return { ok: false, error: "ไม่พบครัวเรือนของบัญชีนี้" };

  const { data: food, error: foodError } = await supabase.from("foods")
    .select("id").eq("id", foodId).eq("is_active", true).eq("data_status", "verified")
    .eq("ingredients_verified", true).not("source_url", "is", null)
    .not("verified_at", "is", null).not("ingredients_verified_at", "is", null).maybeSingle();
  if (foodError || !food) return { ok: false, error: "ไม่พบเมนูที่ผ่านการตรวจสอบ" };

  const { error } = await supabase.from("food_feedback_events").insert({
    household_id: membership.household_id,
    user_id: user.id,
    food_id: foodId,
    event_type: eventType,
    context: "smart_random",
  });
  if (error) return { ok: false, error: "บันทึกความเห็นไม่สำเร็จ กรุณาลองอีกครั้ง" };

  revalidatePath("/smart-random");
  return { ok: true };
}
