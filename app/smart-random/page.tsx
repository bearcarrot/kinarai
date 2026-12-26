import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { SmartRandom } from "@/components/smart-random";

export const dynamic = "force-dynamic";

type IngredientLink = {
  ingredients: {
    name: string;
    allergen_codes: string[];
    dietary_tags: string[];
  } | null;
};

type FoodRow = {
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

const allergenAliases: Record<string, string> = {
  peanut: "peanut", peanuts: "peanut", "ถั่วลิสง": "peanut",
  shellfish: "shellfish", crustacean: "shellfish", shrimp: "shellfish",
  prawn: "shellfish", crab: "shellfish", lobster: "shellfish",
  "กุ้ง": "shellfish", "ปู": "shellfish", "หอย": "shellfish",
  milk: "milk", dairy: "milk", "นม": "milk",
  egg: "egg", eggs: "egg", "ไข่": "egg",
  fish: "fish", "ปลา": "fish",
  soy: "soy", soya: "soy", "ถั่วเหลือง": "soy",
  wheat: "wheat", gluten: "wheat", "แป้งสาลี": "wheat", "กลูเตน": "wheat",
  sesame: "sesame", "งา": "sesame",
  tree_nut: "tree_nut", "tree nut": "tree_nut", almond: "tree_nut",
  cashew: "tree_nut", walnut: "tree_nut", "อัลมอนด์": "tree_nut",
  "เม็ดมะม่วงหิมพานต์": "tree_nut",
};

function canonicalAllergen(value: string) {
  const normalized = value.trim().toLowerCase()
    .replace(/^(แพ้|allergy to|allergic to)\s*/i, "")
    .replace(/\s+/g, " ");
  return allergenAliases[normalized] ?? null;
}

export default async function SmartRandomPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: membership } = await supabase.from("household_members")
    .select("household_id").eq("user_id", user.id).limit(1).maybeSingle();
  if (!membership) redirect("/account?message=กรุณาสร้างครัวเรือนก่อนใช้งาน");

  const [householdResult, restrictionsResult, preferencesResult, foodsResult] = await Promise.all([
    supabase.from("households").select("id,name").eq("id", membership.household_id).maybeSingle(),
    supabase.from("food_restrictions").select("restriction_type,value,severity").eq("household_id", membership.household_id),
    supabase.from("food_preferences").select("food_id,preference").eq("household_id", membership.household_id),
    supabase.from("foods")
      .select("id,name,name_en,category,cuisine,image_url,estimated_price,source_name,source_url,verified_at,ingredients_verified_at,food_ingredients(is_optional,ingredients(name,allergen_codes,dietary_tags))")
      .eq("is_active", true)
      .eq("data_status", "verified")
      .eq("ingredients_verified", true)
      .not("source_url", "is", null)
      .not("verified_at", "is", null)
      .not("ingredients_verified_at", "is", null)
      .order("name")
      .limit(200),
  ]);

  const household = householdResult.data;
  if (!household) redirect("/account");

  const restrictions = restrictionsResult.data ?? [];
  const preferences = preferencesResult.data ?? [];
  const rawFoods = (foodsResult.data ?? []) as unknown as FoodRow[];

  const unsupportedRestriction = restrictions.find((restriction) => {
    if (restriction.restriction_type !== "allergy") return true;
    return !canonicalAllergen(restriction.value);
  });

  const allergyCodes = new Set(
    restrictions
      .filter((restriction) => restriction.restriction_type === "allergy")
      .map((restriction) => canonicalAllergen(restriction.value))
      .filter((value): value is string => Boolean(value)),
  );

  const preferenceScore = new Map<string, number>();
  const neverFoods = new Set<string>();
  for (const preference of preferences) {
    if (preference.preference === "never") neverFoods.add(preference.food_id);
    const score = preference.preference === "love" ? 4
      : preference.preference === "like" ? 2
      : preference.preference === "dislike" ? -2 : 0;
    preferenceScore.set(preference.food_id, (preferenceScore.get(preference.food_id) ?? 0) + score);
  }

  const eligibleFoods = unsupportedRestriction ? [] : rawFoods.flatMap((food) => {
    if (!(food.source_url.startsWith("https://") || food.source_url.startsWith("http://"))) return [];
    const ingredients = (food.food_ingredients ?? [])
      .map((link) => link.ingredients)
      .filter((ingredient): ingredient is NonNullable<IngredientLink["ingredients"]> => Boolean(ingredient));
    if (!ingredients.length || ingredients.length !== (food.food_ingredients ?? []).length || neverFoods.has(food.id)) return [];
    const hasAllergen = ingredients.some((ingredient) =>
      (ingredient.allergen_codes ?? []).some((code) => {
        const canonical = canonicalAllergen(code) ?? code.trim().toLowerCase();
        return allergyCodes.has(canonical);
      }),
    );
    if (hasAllergen) return [];
    return [{
      id: food.id,
      name: food.name,
      nameEn: food.name_en,
      category: food.category,
      cuisine: food.cuisine,
      imageUrl: food.image_url,
      estimatedPrice: food.estimated_price === null ? null : Number(food.estimated_price),
      sourceName: food.source_name,
      sourceUrl: food.source_url,
      verifiedAt: food.verified_at,
      ingredients: ingredients.map((ingredient) => ingredient.name),
      preferenceScore: preferenceScore.get(food.id) ?? 0,
    }];
  });

  const blockedReason = restrictionsResult.error || foodsResult.error
    ? "ไม่สามารถอ่านข้อมูลอาหารหรือข้อจำกัดได้ในขณะนี้ ระบบจึงหยุดการสุ่มไว้ก่อน"
    : unsupportedRestriction
    ? unsupportedRestriction.restriction_type !== "allergy"
      ? "มีข้อจำกัดด้านอาหารที่ระบบยังจับคู่กับข้อมูลส่วนผสมแบบตรวจสอบแล้วไม่ได้ จึงหยุดการแนะนำไว้ก่อน"
      : "มีรายการแพ้อาหารที่ยังไม่รู้จักรหัสสารก่อภูมิแพ้ ระบบจึงหยุดการแนะนำไว้ก่อน"
    : null;

  return (
    <main className="min-h-screen bg-[#fff9f2] px-4 py-8 text-[#27231f] sm:px-6">
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <Link href="/" className="text-sm font-semibold text-[#c55b42]">← Kinrai</Link>
            <p className="mt-4 text-xs font-bold tracking-[.16em] text-[#c17c61]">VERIFIED FOOD ONLY</p>
            <h1 className="mt-1 text-3xl font-extrabold">Smart Random</h1>
            <p className="mt-2 text-sm text-[#81776c]">{household.name} · สุ่มจากเมนูที่ผ่านการตรวจแหล่งข้อมูลและส่วนผสมแล้ว</p>
          </div>
          <Link href="/preferences" className="rounded-full border border-[#eee5d9] bg-white px-4 py-2.5 text-sm font-semibold">จัดการความชอบและข้อจำกัด</Link>
        </header>
        <SmartRandom foods={eligibleFoods} blockedReason={blockedReason} />
        <p className="rounded-xl bg-white p-4 text-xs leading-5 text-[#81776c]">
          ระบบนี้คัดเฉพาะเมนูที่มีแหล่งอ้างอิงและส่วนผสมที่ผ่านการตรวจสอบแล้วเท่านั้น
          อย่างไรก็ตาม ข้อมูลสูตรอาหารไม่สามารถรับประกันการปนเปื้อนข้ามหรือวิธีปรุงจริงของร้านค้าได้
          โปรดยืนยันกับผู้ปรุงอาหารโดยตรงหากมีอาการแพ้รุนแรง
        </p>
      </div>
    </main>
  );
}
