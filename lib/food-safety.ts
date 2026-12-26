export type FoodSafetyRestriction = { restriction_type: string; value: string; severity?: string };
export type FoodSafetyIngredient = { name: string; allergen_codes: string[]; dietary_tags: string[]; allergen_verified: boolean; allergen_verified_at: string | null; allergen_source_url: string | null; dietary_verified: boolean; dietary_verified_at: string | null; dietary_source_url: string | null };
export type FoodSafetyFood = {
  id: string; is_active: boolean; data_status: string; source_url: string | null;
  verified_at: string | null; ingredients_verified: boolean; ingredients_verified_at: string | null;
  food_ingredients: { source_url: string | null; ingredients: FoodSafetyIngredient | null }[] | null;
};
const allergenAliases: Record<string, string> = {
  peanut:"peanut", peanuts:"peanut", "ถั่วลิสง":"peanut",
  shellfish:"shellfish", crustacean:"shellfish", crustaceans:"shellfish", shrimp:"shellfish", prawn:"shellfish", crab:"shellfish", lobster:"shellfish", mollusc:"shellfish", molluscs:"shellfish", mussel:"shellfish", oyster:"shellfish", clam:"shellfish",
  "กุ้ง":"shellfish", "ปู":"shellfish", "หอย":"shellfish", "หอยแมลงภู่":"shellfish", "หอยนางรม":"shellfish",
  milk:"milk", dairy:"milk", "นม":"milk", egg:"egg", eggs:"egg", "ไข่":"egg",
  fish:"fish", "ปลา":"fish", soy:"soy", soya:"soy", "ถั่วเหลือง":"soy",
  wheat:"wheat", gluten:"wheat", "แป้งสาลี":"wheat", "กลูเตน":"wheat",
  sesame:"sesame", "งา":"sesame", tree_nut:"tree_nut", "tree nut":"tree_nut", nuts:"tree_nut",
  almond:"tree_nut", cashew:"tree_nut", walnut:"tree_nut", "อัลมอนด์":"tree_nut", "เม็ดมะม่วงหิมพานต์":"tree_nut",
  mustard:"mustard", "มัสตาร์ด":"mustard", celery:"celery", "ขึ้นฉ่าย":"celery",
  sulphite:"sulphite", sulphites:"sulphite", sulfite:"sulphite", sulfites:"sulphite", "ซัลไฟต์":"sulphite",
  lupin:"lupin", "ลูปิน":"lupin",
};
const dietaryAliases: Record<string, string> = {
  vegetarian:"vegetarian", "มังสวิรัติ":"vegetarian",
  vegan:"vegan", "วีแกน":"vegan", "อาหารเจ":"vegan", "เจ":"vegan",
  gluten_free:"gluten_free", "gluten-free":"gluten_free", "gluten free":"gluten_free", "ปราศจากกลูเตน":"gluten_free",
  dairy_free:"dairy_free", "dairy-free":"dairy_free", "dairy free":"dairy_free", "ปราศจากนม":"dairy_free",
};
export function canonicalAllergen(value: string): string | null {
  const normalized = value.trim().toLowerCase().replace(/^(แพ้|allergy to|allergic to)\s*/i, "").replace(/\s+/g, " ");
  return allergenAliases[normalized] ?? null;
}
export function canonicalDietary(value: string): string | null {
  const normalized = value.trim().toLowerCase().replace(/^(dietary|อาหาร)\s*/i, "").replace(/\s+/g, " ");
  return dietaryAliases[normalized] ?? null;
}
export function getRestrictionBlockReason(restrictions: FoodSafetyRestriction[]): string | null {
  const unsupported = restrictions.find((r) =>
    r.restriction_type === "allergy" ? !canonicalAllergen(r.value)
      : r.restriction_type === "dietary" ? !canonicalDietary(r.value)
      : true,
  );
  if (!unsupported) return null;
  return unsupported.restriction_type === "allergy"
    ? "มีรายการแพ้อาหารที่ระบบยังไม่รู้จักรหัสสารก่อภูมิแพ้ จึงหยุดการแนะนำไว้ก่อน"
    : unsupported.restriction_type === "dietary"
      ? "มีข้อจำกัดอาหารที่ระบบยังไม่มีมาตรฐานตรวจสอบ จึงหยุดการแนะนำไว้ก่อน"
      : "มีข้อจำกัดอาหารที่ระบบยังไม่รองรับ จึงหยุดการแนะนำไว้ก่อน";
}
export function isVerifiedFoodEligible(food: FoodSafetyFood, restrictions: FoodSafetyRestriction[]): boolean {
  if (!food.is_active || food.data_status !== "verified" || !food.ingredients_verified ||
      !food.verified_at || !food.ingredients_verified_at || !food.source_url ||
      !food.source_url.startsWith("https://")) return false;
  if (getRestrictionBlockReason(restrictions)) return false;
  const links = food.food_ingredients ?? [];
  if (!links.length || links.some((link) => !link.ingredients || !link.source_url?.startsWith("https://"))) return false;
  const allergyCodes = new Set(restrictions.filter((r) => r.restriction_type === "allergy")
    .map((r) => canonicalAllergen(r.value)).filter((v): v is string => Boolean(v)));
  const requiredDietaryTags = restrictions.filter((r) => r.restriction_type === "dietary")
    .map((r) => canonicalDietary(r.value)).filter((v): v is string => Boolean(v));
  return links.every((link) => {
    const ingredient = link.ingredients;
    if (!ingredient) return false;
    const codes = ingredient.allergen_codes ?? [];
    if (allergyCodes.size > 0) {
      if (!ingredient.allergen_verified || !ingredient.allergen_verified_at ||
          !ingredient.allergen_source_url?.startsWith("https://") ||
          codes.some((code) => !canonicalAllergen(code))) return false;
      if (codes.some((code) => allergyCodes.has(canonicalAllergen(code) ?? code.trim().toLowerCase()))) return false;
    }
    const tags = ingredient.dietary_tags ?? [];
    if (requiredDietaryTags.length > 0 &&
        (!ingredient.dietary_verified || !ingredient.dietary_verified_at ||
          !ingredient.dietary_source_url?.startsWith("https://") ||
          !requiredDietaryTags.every((required) => tags.some((tag) => canonicalDietary(tag) === required)))) return false;
    return true;
  });
}
