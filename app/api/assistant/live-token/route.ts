import { GoogleGenAI, Modality } from "@google/genai";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isVerifiedFoodEligible, type FoodSafetyFood, type FoodSafetyRestriction } from "@/lib/food-safety";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type FoodRow = FoodSafetyFood & { id: string; name: string };

export async function POST() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "AI ยังไม่ได้ตั้งค่า GEMINI_API_KEY" }, { status: 503 });

  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "กรุณาเข้าสู่ระบบ" }, { status: 401 });

  const { data: membership, error: membershipError } = await supabase.from("household_members")
    .select("household_id").eq("user_id", user.id).limit(1).maybeSingle();
  if (membershipError || !membership) return NextResponse.json({ error: "ไม่พบครัวเรือน" }, { status: 403 });

  const [householdResult, restrictionsResult, preferencesResult] = await Promise.all([
    supabase.from("households").select("name").eq("id", membership.household_id).maybeSingle(),
    supabase.from("food_restrictions").select("restriction_type,value,severity").eq("household_id", membership.household_id),
    supabase.from("food_preferences").select("food_id,preference,user_id").eq("household_id", membership.household_id),
  ]);
  if (householdResult.error || restrictionsResult.error || preferencesResult.error || !householdResult.data) {
    return NextResponse.json({ error: "อ่านข้อมูลครัวเรือนไม่สำเร็จ" }, { status: 503 });
  }

  const restrictions = (restrictionsResult.data ?? []) as (FoodSafetyRestriction & { severity?: string })[];
  const preferenceRows = preferencesResult.data ?? [];
  const foodIds = [...new Set(preferenceRows.map((row) => row.food_id))];
  const { data: preferenceFoods } = foodIds.length
    ? await supabase.from("foods").select("id,name").in("id", foodIds)
    : { data: [] as { id: string; name: string }[] };
  const preferenceNames = new Map((preferenceFoods ?? []).map((food) => [food.id, food.name]));
  const [foodResult, membersResult] = await Promise.all([
    supabase.from("foods").select("id,name,is_active,data_status,source_url,verified_at,ingredients_verified,ingredients_verified_at,food_ingredients(source_url,ingredients(name,allergen_codes,dietary_tags,allergen_verified,allergen_verified_at,allergen_source_url,dietary_verified,dietary_verified_at,dietary_source_url))")
      .eq("is_active", true).eq("data_status", "verified").eq("ingredients_verified", true)
      .not("source_url", "is", null).not("verified_at", "is", null).not("ingredients_verified_at", "is", null).limit(200),
    supabase.from("household_members").select("user_id").eq("household_id", membership.household_id),
  ]);
  if (foodResult.error || membersResult.error) return NextResponse.json({ error: "อ่านข้อมูลเมนูไม่สำเร็จ" }, { status: 503 });
  const verifiedFoods = ((foodResult.data ?? []) as unknown as FoodRow[])
    .filter((food) => isVerifiedFoodEligible(food, restrictions))
    .map((food) => food.name);
  const preferenceContext = preferenceRows.map((row) =>
    `- ${preferenceNames.get(row.food_id) ?? "เมนูที่ไม่พบ"}: ${row.preference} (สมาชิก ${row.user_id === user.id ? "ผู้ใช้ปัจจุบัน" : "อีกคน"})`,
  ).join("\n");
  const restrictionContext = restrictions.map((item) => `- ${item.restriction_type}: ${item.value} (${item.severity ?? "strict"})`).join("\n");
  const systemInstruction = [
    "You are Kinaraid, a concise Thai-language meal decision assistant for a two-person household.",
    "Help with meal ideas, comparing preferences, planning, and explaining choices. The application, not the AI, is authoritative for data writes and safety filtering.",
    "Never claim a dish is safe for an allergy unless it appears in the verified menu context and its ingredients were checked. Never override, minimize, or reinterpret a listed allergy or hard dietary restriction.",
    "Never invent ingredients, nutrition values, prices, restaurant opening hours, ratings, or availability. State when information is missing.",
    "When suggesting a specific menu as verified, choose only from the verified menu list below. If that list is empty, say there are currently no verified menu records and do not pretend otherwise.",
    "Do not provide medical diagnosis or treatment advice. Ask the user to confirm restaurant preparation and cross-contact directly for severe allergies.",
    "Household: " + householdResult.data.name,
    "Members: " + (membersResult.data ?? []).length,
    "Hard restrictions and allergies:\n" + (restrictionContext || "- None recorded"),
    "Member preferences:\n" + (preferenceContext || "- No preferences recorded"),
    "Verified menu names:\n" + (verifiedFoods.length ? verifiedFoods.map((name) => "- " + name).join("\n") : "- No verified menus currently available"),
  ].join("\n\n");

  try {
    const ai = new GoogleGenAI({ apiKey, httpOptions: { apiVersion: "v1alpha" } });
    const token = await ai.authTokens.create({
      config: {
        uses: 1,
        expireTime: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
        newSessionExpireTime: new Date(Date.now() + 60 * 1000).toISOString(),
        liveConnectConstraints: {
          model: "models/gemini-3.8-live",
          config: {
            responseModalities: [Modality.TEXT],
            systemInstruction: { parts: [{ text: systemInstruction }] },
          },
        },
        httpOptions: { apiVersion: "v1alpha" },
      },
    });
    return NextResponse.json({ token: token.name, model: "models/gemini-3.8-live", apiVersion: "v1alpha" }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json({ error: "สร้าง AI session ไม่สำเร็จ ตรวจสอบสิทธิ์และสถานะ Gemini API" }, { status: 502 });
  }
}
