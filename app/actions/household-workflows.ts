"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

type ActionResult<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };

async function householdContext(householdId: string) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { error: "กรุณาเข้าสู่ระบบก่อนใช้งาน" as const };
  const { data: membership, error } = await supabase
    .from("household_members")
    .select("household_id")
    .eq("household_id", householdId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (error || !membership) return { error: "ไม่พบสิทธิ์เข้าถึงครัวเรือนนี้" as const };
  return { supabase, user };
}

function validId(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function validDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
}

export async function createMealPlan(input: {
  householdId: string; title: string; startDate: string; endDate: string;
}): Promise<ActionResult<{ id: string }>> {
  if (!validId(input.householdId) || !validDate(input.startDate) || !validDate(input.endDate) ||
      input.endDate < input.startDate || !input.title.trim()) return { ok: false, error: "ข้อมูลแผนอาหารไม่ถูกต้อง" };
  const ctx = await householdContext(input.householdId);
  if ("error" in ctx) return { ok: false, error: ctx.error ?? "ไม่สามารถตรวจสอบสิทธิ์ครัวเรือนได้" };
  const { data, error } = await ctx.supabase.from("meal_plans").insert({
    household_id: input.householdId, created_by: ctx.user.id,
    title: input.title.trim().slice(0, 100), start_date: input.startDate, end_date: input.endDate,
  }).select("id").single();
  if (error || !data) return { ok: false, error: "บันทึกแผนอาหารไม่สำเร็จ" };
  revalidatePath("/planner");
  return { ok: true, data: { id: data.id } };
}

export async function addPlannedMeal(input: {
  householdId: string; planId: string; foodId: string; date: string;
  mealType: "breakfast" | "lunch" | "dinner" | "snack"; estimatedCost?: number;
}): Promise<ActionResult> {
  if (![input.householdId, input.planId, input.foodId].every(validId) || !validDate(input.date) ||
      (input.estimatedCost !== undefined && (!Number.isFinite(input.estimatedCost) || input.estimatedCost < 0))) {
    return { ok: false, error: "ข้อมูลมื้ออาหารไม่ถูกต้อง" };
  }
  const ctx = await householdContext(input.householdId);
  if ("error" in ctx) return { ok: false, error: ctx.error ?? "ไม่สามารถตรวจสอบสิทธิ์ครัวเรือนได้" };
  const { error } = await ctx.supabase.from("planned_meals").insert({
    household_id: input.householdId, plan_id: input.planId, food_id: input.foodId,
    meal_date: input.date, meal_type: input.mealType, estimated_cost: input.estimatedCost ?? null,
    created_by: ctx.user.id,
  });
  if (error) return { ok: false, error: error.code === "23505" ? "มื้อนี้มีเมนูอยู่แล้ว" : "เพิ่มเมนูไม่สำเร็จ" };
  revalidatePath("/planner");
  return { ok: true };
}

export async function createDecisionRoom(input: {
  householdId: string; title?: string; mode: "both_must_like" | "flexible" | "weighted_score";
  foodIds: string[];
}): Promise<ActionResult<{ id: string }>> {
  const foodIds = [...new Set(input.foodIds)].filter(validId).slice(0, 12);
  if (!validId(input.householdId) || foodIds.length < 2) return { ok: false, error: "เลือกอย่างน้อย 2 เมนู" };
  const ctx = await householdContext(input.householdId);
  if ("error" in ctx) return { ok: false, error: ctx.error ?? "ไม่สามารถตรวจสอบสิทธิ์ครัวเรือนได้" };
  const { data: room, error } = await ctx.supabase.from("decision_rooms").insert({
    household_id: input.householdId, created_by: ctx.user.id,
    title: (input.title?.trim() || "วันนี้กินอะไรดี?").slice(0, 100), mode: input.mode,
  }).select("id").single();
  if (error || !room) return { ok: false, error: "สร้างห้องตัดสินใจไม่สำเร็จ" };
  const { error: optionsError } = await ctx.supabase.from("decision_room_options").insert(
    foodIds.map((foodId) => ({ room_id: room.id, food_id: foodId, proposed_by: ctx.user.id })),
  );
  if (optionsError) {
    await ctx.supabase.from("decision_rooms").delete().eq("id", room.id);
    return { ok: false, error: "เพิ่มตัวเลือกไม่สำเร็จ" };
  }
  revalidatePath("/decision");
  return { ok: true, data: { id: room.id } };
}

export async function castDecisionVote(input: {
  householdId: string; roomId: string; foodId: string; vote: "yes" | "no" | "maybe";
}): Promise<ActionResult> {
  if (![input.householdId, input.roomId, input.foodId].every(validId)) return { ok: false, error: "ข้อมูลโหวตไม่ถูกต้อง" };
  const ctx = await householdContext(input.householdId);
  if ("error" in ctx) return { ok: false, error: ctx.error ?? "ไม่สามารถตรวจสอบสิทธิ์ครัวเรือนได้" };
  const { error } = await ctx.supabase.from("decision_votes").upsert({
    room_id: input.roomId, food_id: input.foodId, user_id: ctx.user.id, vote: input.vote,
    updated_at: new Date().toISOString(),
  }, { onConflict: "room_id,food_id,user_id" });
  if (error) return { ok: false, error: "บันทึกผลโหวตไม่สำเร็จ" };
  revalidatePath("/decision");
  return { ok: true };
}

export async function createHouseholdBudget(input: {
  householdId: string; periodType: "meal" | "day" | "week" | "month";
  amount: number; startsOn: string; endsOn: string;
}): Promise<ActionResult<{ id: string }>> {
  if (!validId(input.householdId) || !validDate(input.startsOn) || !validDate(input.endsOn) ||
      input.endsOn < input.startsOn || !Number.isFinite(input.amount) || input.amount <= 0) {
    return { ok: false, error: "ข้อมูลงบประมาณไม่ถูกต้อง" };
  }
  const ctx = await householdContext(input.householdId);
  if ("error" in ctx) return { ok: false, error: ctx.error ?? "ไม่สามารถตรวจสอบสิทธิ์ครัวเรือนได้" };
  const { data, error } = await ctx.supabase.from("household_budgets").insert({
    household_id: input.householdId, created_by: ctx.user.id, period_type: input.periodType,
    amount: input.amount, starts_on: input.startsOn, ends_on: input.endsOn,
  }).select("id").single();
  if (error || !data) return { ok: false, error: "บันทึกงบประมาณไม่สำเร็จ" };
  revalidatePath("/budget");
  return { ok: true, data: { id: data.id } };
}

export async function recordFoodExpense(input: {
  householdId: string; amount: number; description?: string; foodId?: string;
}): Promise<ActionResult> {
  if (!validId(input.householdId) || !Number.isFinite(input.amount) || input.amount < 0 ||
      (input.foodId && !validId(input.foodId))) return { ok: false, error: "ข้อมูลค่าใช้จ่ายไม่ถูกต้อง" };
  const ctx = await householdContext(input.householdId);
  if ("error" in ctx) return { ok: false, error: ctx.error ?? "ไม่สามารถตรวจสอบสิทธิ์ครัวเรือนได้" };
  const { error } = await ctx.supabase.from("food_expenses").insert({
    household_id: input.householdId, recorded_by: ctx.user.id, amount: input.amount,
    description: input.description?.trim().slice(0, 200) || null, food_id: input.foodId || null,
  });
  if (error) return { ok: false, error: "บันทึกค่าใช้จ่ายไม่สำเร็จ" };
  revalidatePath("/budget");
  return { ok: true };
}

export async function createShoppingList(input: {
  householdId: string; title?: string;
}): Promise<ActionResult<{ id: string }>> {
  if (!validId(input.householdId)) return { ok: false, error: "ไม่พบครัวเรือน" };
  const ctx = await householdContext(input.householdId);
  if ("error" in ctx) return { ok: false, error: ctx.error ?? "ไม่สามารถตรวจสอบสิทธิ์ครัวเรือนได้" };
  const { data, error } = await ctx.supabase.from("shopping_lists").insert({
    household_id: input.householdId, created_by: ctx.user.id,
    title: input.title?.trim().slice(0, 100) || "รายการซื้อของ",
  }).select("id").single();
  if (error || !data) return { ok: false, error: "สร้างรายการซื้อของไม่สำเร็จ" };
  revalidatePath("/shopping");
  return { ok: true, data: { id: data.id } };
}

export async function addShoppingItem(input: {
  householdId: string; listId: string; label: string; quantity?: number; unit?: string;
}): Promise<ActionResult> {
  if (!validId(input.householdId) || !validId(input.listId) || !input.label.trim() ||
      (input.quantity !== undefined && (!Number.isFinite(input.quantity) || input.quantity <= 0))) {
    return { ok: false, error: "ข้อมูลรายการซื้อของไม่ถูกต้อง" };
  }
  const ctx = await householdContext(input.householdId);
  if ("error" in ctx) return { ok: false, error: ctx.error ?? "ไม่สามารถตรวจสอบสิทธิ์ครัวเรือนได้" };
  const { error } = await ctx.supabase.from("shopping_items").insert({
    list_id: input.listId, label: input.label.trim().slice(0, 120),
    quantity: input.quantity ?? null, unit: input.unit?.trim().slice(0, 24) || null, added_by: ctx.user.id,
  });
  if (error) return { ok: false, error: "เพิ่มรายการไม่สำเร็จ" };
  revalidatePath("/shopping");
  return { ok: true };
}

export async function setShoppingItemChecked(input: {
  householdId: string; itemId: string; checked: boolean;
}): Promise<ActionResult> {
  if (!validId(input.householdId) || !validId(input.itemId)) return { ok: false, error: "ข้อมูลไม่ถูกต้อง" };
  const ctx = await householdContext(input.householdId);
  if ("error" in ctx) return { ok: false, error: ctx.error ?? "ไม่สามารถตรวจสอบสิทธิ์ครัวเรือนได้" };
  const { data: item, error: findError } = await ctx.supabase.from("shopping_items")
    .select("id,list_id").eq("id", input.itemId).maybeSingle();
  if (findError || !item) return { ok: false, error: "ไม่พบรายการนี้" };
  const { error } = await ctx.supabase.from("shopping_items").update({ is_checked: input.checked }).eq("id", item.id);
  if (error) return { ok: false, error: "อัปเดตรายการไม่สำเร็จ" };
  revalidatePath("/shopping");
  return { ok: true };
}
