export type FoodSafetyRestriction = { restriction_type: string; value: string };
export type FoodSafetyIngredient = { name: string; allergen_codes: string[]; dietary_tags: string[] };
export type FoodSafetyFood = {
  id: string; is_active: boolean; data_status: string; source_url: string | null;
  verified_at: string | null; ingredients_verified: boolean; ingredients_verified_at: string | null;
  food_ingredients: { ingredients: FoodSafetyIngredient | null }[] | null;
};
const allergenAliases: Record<string, string> = {
  peanut:"peanut", peanuts:"peanut", "ถั่วลิสง":"peanut",
  shellfish:"shellfish", crustacean:"shellfish", shrimp:"shellfish", prawn:"shellfish", crab:"shellfish", lobster:"shellfish",
  "กุ้ง":"shellfish", "ปู":"shellfish", "หอย":"shellfish",
  milk:"milk", dairy:"milk", "นม":"milk", egg:"egg", eggs:"egg", "ไข่":"egg",
  fish:"fish", "ปลา":"fish", soy:"soy", soya:"soy", "ถั่วเหลือง":"soy",
  wheat:"wheat", gluten:"wheat", "แป้งสาลี":"wheat", "กลูเตน":"wheat",
  sesame:"sesame", "งา":"sesame", tree_nut:"tree_nut", "tree nut":"tree_nut",
  almond:"tree_nut", cashew:"tree_nut", walnut:"tree_nut", "อัลมอนด์":"tree_nut", "เม็ดมะม่วงหิมพานต์":"tree_nut",
};
export function canonicalAllergen(value: string): string | null {
  const normalized = value.trim().toLowerCase().replace(/^(แพ้|allergy to|allergic to)\s*/i, "").replace(/\s+/g, " ");
  return allergenAliases[normalized] ?? null;
}
export function getRestrictionBlockReason(restrictions: FoodSafetyRestriction[]): string | null {
  const unsupported = restrictions.find((r) => r.restriction_type !== "allergy" || !canonicalAllergen(r.value));
  if (!unsupported) return null;
  return unsupported.restriction_type !== "allergy"
    ? "มีข้อจำกัดด้านอาหารที่ระบบยังจับคู่กับข้อมูลส่วนผสมแบบตรวจสอบแล้วไม่ได้ จึงหยุดการแนะนำไว้ก่อน"
    : "มีรายการแพ้อาหารที่ยังไม่รู้จักรหัสสารก่อภูมิแพ้ ระบบจึงหยุดการแนะนำไว้ก่อน";
}
export function isVerifiedFoodEligible(food: FoodSafetyFood, restrictions: FoodSafetyRestriction[]): boolean {
  if (!food.is_active || food.data_status !== "verified" || !food.ingredients_verified ||
      !food.verified_at || !food.ingredients_verified_at || !food.source_url ||
      !(food.source_url.startsWith("https://") || food.source_url.startsWith("http://"))) return false;
  if (getRestrictionBlockReason(restrictions)) return false;
  const links = food.food_ingredients ?? [];
  if (!links.length || links.some((link) => !link.ingredients)) return false;
  const allergyCodes = new Set(restrictions.map((r) => canonicalAllergen(r.value)).filter((v): v is string => Boolean(v)));
  return links.every((link) => {
    const ingredient = link.ingredients;
    if (!ingredient) return false;
    const codes = ingredient.allergen_codes ?? [];
    if (allergyCodes.size > 0 && codes.some((code) => !canonicalAllergen(code))) return false;
    return !codes.some((code) => allergyCodes.has(canonicalAllergen(code) ?? code.trim().toLowerCase()));
  });
}
