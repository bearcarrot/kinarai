import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import { SmartRandom } from "@/components/smart-random";
import { getRestrictionBlockReason, isVerifiedFoodEligible, type FoodSafetyFood, type FoodSafetyRestriction } from "@/lib/food-safety";

export const dynamic = "force-dynamic";

type IngredientLink = {
  ingredients: {
    name: string;
    allergen_codes: string[];
    dietary_tags: string[];
  } | null;
};

type FoodRow = FoodSafetyFood & {
  id: string;
  name: string;
  name_en: string | null;
  category: string;
  cuisine: string;
  image_url: string | null;
  estimated_price: number | null;
  source_name: string | null;
  source_url: string;
  verified_at: string;
  ingredients_verified_at: string;
  food_ingredients: IngredientLink[] | null;
};

export default async function SmartRandomPage() {
  const supabase = await createClient();
  const user = await getCurrentUser(supabase);
  if (!user) redirect("/login");

  const { data: membership } = await supabase.from("household_members")
    .select("household_id").eq("user_id", user.id).limit(1).maybeSingle();
  if (!membership) redirect("/account?message=กรุณาสร้างครัวเรือนก่อนใช้งาน");

  const recentCutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const historyCutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const [householdResult, restrictionsResult, preferencesResult, foodsResult, feedbackResult, membersResult] = await Promise.all([
    supabase.from("households").select("id,name").eq("id", membership.household_id).maybeSingle(),
    supabase.from("food_restrictions").select("restriction_type,value,severity").eq("household_id", membership.household_id),
    supabase.from("food_preferences").select("food_id,preference,user_id").eq("household_id", membership.household_id),
    supabase.from("foods")
      .select("id,is_active,data_status,ingredients_verified,name,name_en,category,cuisine,image_url,estimated_price,source_name,source_url,verified_at,ingredients_verified_at,food_ingredients(is_optional,source_url,ingredients(name,allergen_codes,dietary_tags,allergen_verified,allergen_verified_at,allergen_source_url,dietary_verified,dietary_verified_at,dietary_source_url))")
      .eq("is_active", true)
      .eq("data_status", "verified")
      .eq("ingredients_verified", true)
      .not("source_url", "is", null)
      .not("verified_at", "is", null)
      .not("ingredients_verified_at", "is", null)
      .order("name")
      .limit(200),
    supabase.from("food_feedback_events").select("food_id,event_type,created_at")
      .eq("household_id", membership.household_id).gte("created_at", historyCutoff)
      .order("created_at", { ascending: false }).limit(200),
    supabase.from("household_members").select("user_id").eq("household_id", membership.household_id),
  ]);

  const household = householdResult.data;
  if (!household) redirect("/account");

  const restrictions = (restrictionsResult.data ?? []) as FoodSafetyRestriction[];
  const preferences = preferencesResult.data ?? [];
  const memberIds = (membersResult.data ?? []).map((member) => member.user_id);
  const rawFoods = (foodsResult.data ?? []) as unknown as FoodRow[];

  const preferenceScore = new Map<string, number>();
  const neverFoods = new Set<string>();
  for (const preference of preferences) {
    if (preference.preference === "never") neverFoods.add(preference.food_id);
    const score = preference.preference === "love" ? 4
      : preference.preference === "like" ? 2
      : preference.preference === "dislike" ? -2 : 0;
    preferenceScore.set(preference.food_id, (preferenceScore.get(preference.food_id) ?? 0) + score);
  }

  const feedbackScore = new Map<string, number>();
  const recentlyEaten = new Set<string>();
  for (const event of feedbackResult.data ?? []) {
    const weight = event.event_type === "liked" ? 2
      : event.event_type === "confirmed" ? 2
      : event.event_type === "cooked" || event.event_type === "ordered" ? 4
      : event.event_type === "skipped" ? -1
      : event.event_type === "rerolled" ? -0.5
      : event.event_type === "not_now" ? -0.25 : 0;
    feedbackScore.set(event.food_id, (feedbackScore.get(event.food_id) ?? 0) + weight);
    if (event.created_at >= recentCutoff && ["confirmed", "cooked", "ordered"].includes(event.event_type)) {
      recentlyEaten.add(event.food_id);
    }
  }

  const eligibleFoods = restrictionsResult.error || foodsResult.error ? [] : rawFoods.filter((food) => isVerifiedFoodEligible(food, restrictions)).flatMap((food) => {
    const ingredients = (food.food_ingredients ?? []).map((link) => link.ingredients).filter(Boolean);
    if (neverFoods.has(food.id) || recentlyEaten.has(food.id)) return [];
    return [{
      id: food.id, name: food.name, nameEn: food.name_en, category: food.category,
      cuisine: food.cuisine, imageUrl: food.image_url,
      estimatedPrice: food.estimated_price === null ? null : Number(food.estimated_price),
      sourceName: food.source_name, sourceUrl: food.source_url, verifiedAt: food.verified_at,
      ingredients: ingredients.map((ingredient) => ingredient!.name),
      preferenceScore: (preferenceScore.get(food.id) ?? 0) + (feedbackScore.get(food.id) ?? 0),
      memberPreferences: memberIds.map((memberId) => preferences.find((preference) => preference.food_id === food.id && preference.user_id === memberId)?.preference ?? "neutral"),
    }];
  });

  const blockedReason = restrictionsResult.error || foodsResult.error || preferencesResult.error || membersResult.error
    ? "ไม่สามารถอ่านข้อมูลอาหารหรือข้อจำกัดได้ในขณะนี้ ระบบจึงหยุดการสุ่มไว้ก่อน"
    : getRestrictionBlockReason(restrictions) ??
      (rawFoods.length > 0 && eligibleFoods.length === 0 ? "ไม่มีเมนูที่ผ่านการตรวจสอบและตรงกับข้อจำกัดอาหารของครัวเรือนนี้" : null);

  return (
    <main className="min-h-screen bg-[#fff9f2] px-4 py-8 text-[#27231f] sm:px-6">
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <Link href="/" className="text-sm font-semibold text-[#c55b42]">← Kinaraid</Link>
            <p className="mt-4 text-xs font-bold tracking-[.16em] text-[#c17c61]">VERIFIED FOOD ONLY</p>
            <h1 className="mt-1 text-3xl font-extrabold">Smart Random</h1>
            <p className="mt-2 text-sm text-[#81776c]">{household.name} · สุ่มจากเมนูที่ผ่านการตรวจแหล่งข้อมูลและส่วนผสมแล้ว</p>
          </div>
          <Link href="/preferences" className="rounded-full border border-[#eee5d9] bg-white px-4 py-2.5 text-sm font-semibold">จัดการความชอบและข้อจำกัด</Link>
        </header>
        <SmartRandom foods={eligibleFoods} blockedReason={blockedReason} recentFoodIds={[...recentlyEaten]} />
        <p className="rounded-xl bg-white p-4 text-xs leading-5 text-[#81776c]">
          ระบบนี้คัดเฉพาะเมนูที่มีแหล่งอ้างอิงและส่วนผสมที่ผ่านการตรวจสอบแล้วเท่านั้น
          อย่างไรก็ตาม ข้อมูลสูตรอาหารไม่สามารถรับประกันการปนเปื้อนข้ามหรือวิธีปรุงจริงของร้านค้าได้
          โปรดยืนยันกับผู้ปรุงอาหารโดยตรงหากมีอาการแพ้รุนแรง
        </p>
      </div>
    </main>
  );
}
