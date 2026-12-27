import { RadixSelect } from "@/components/ui/radix-select";
import { Combobox } from "@/components/ui/combobox";
import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import { isVerifiedFoodEligible, type FoodSafetyFood, type FoodSafetyRestriction } from "@/lib/food-safety";

type WorkspaceFood = FoodSafetyFood & { name: string; name_en: string | null; category: string; estimated_price: number | null };

const money = new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB", maximumFractionDigits: 0 });

async function getHouseholdContext() {
  const supabase = await createClient();
  const user = await getCurrentUser(supabase);
  if (!user) redirect("/login");
  const { data: membership } = await supabase.from("household_members")
    .select("household_id").eq("user_id", user.id).limit(1).maybeSingle();
  if (!membership) redirect("/account?message=กรุณาสร้างครัวเรือนก่อนใช้งาน");
  const { data: household } = await supabase.from("households")
    .select("id,name").eq("id", membership.household_id).maybeSingle();
  if (!household) redirect("/account");
  return { supabase, user, household };
}

export default async function WorkspacePage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string; section?: string }> }) {
  const { supabase, household } = await getHouseholdContext();
  const params = await searchParams;
  const sections = ["overview", "planner", "decision", "budget", "shopping"] as const;
  const activeSection = sections.find((section) => section === params.section) ?? "overview";
  const savedMessages: Record<string, string> = { plan: "สร้างแผนอาหารแล้ว", meal: "เพิ่มมื้ออาหารแล้ว", room: "สร้าง Decision Room แล้ว", budget: "บันทึกงบประมาณแล้ว", expense: "บันทึกค่าใช้จ่ายแล้ว", list: "สร้าง Shopping List แล้ว", item: "อัปเดตรายการซื้อของแล้ว", "meal-status": "อัปเดตสถานะมื้ออาหารแล้ว", generated: "เติมมื้อที่ว่างในแผนแล้ว", decision: "ยืนยันเมนูร่วมกันแล้ว", "shopping-list": "สร้าง Shopping List จากเมนูที่ตรวจสอบแล้ว", "inventory-covers-plan": "วัตถุดิบในสต็อกเพียงพอสำหรับแผนนี้ ไม่ต้องซื้อเพิ่ม", "plan-already-filled": "แผนนี้มีมื้ออาหารครบแล้ว ระบบไม่ได้เปลี่ยนมื้อเดิม" };
  const savedMessage = params.saved ? savedMessages[params.saved] : null;
  const emptyResult = { data: [] as never[], error: null };
  const needsPlanner = activeSection === "planner";
  const needsDecision = activeSection === "decision";
  const needsBudget = activeSection === "budget";
  const needsShopping = activeSection === "shopping";
  const needsOverview = activeSection === "overview";
  const needsFoodSafety = needsPlanner || needsDecision;
  const [plansResult, mealsResult, roomsResult, optionsResult, votesResult, budgetsResult,
    expensesResult, listsResult, itemsResult, foodsResult, restrictionsResult, membersResult] = await Promise.all([
    needsOverview || needsPlanner ? supabase.from("meal_plans").select("id,title,start_date,end_date,status").eq("household_id", household.id).order("start_date", { ascending: false }).limit(10) : Promise.resolve(emptyResult),
    needsPlanner ? supabase.from("planned_meals").select("id,plan_id,food_id,meal_date,meal_type,status,estimated_cost").eq("household_id", household.id).order("meal_date").limit(40) : Promise.resolve(emptyResult),
    needsOverview || needsDecision ? supabase.from("decision_rooms").select("id,title,mode,status,decided_food_id,created_at").eq("household_id", household.id).order("created_at", { ascending: false }).limit(10) : Promise.resolve(emptyResult),
    needsDecision ? supabase.from("decision_room_options").select("room_id,food_id") : Promise.resolve(emptyResult),
    needsDecision ? supabase.from("decision_votes").select("room_id,food_id,user_id,vote") : Promise.resolve(emptyResult),
    needsBudget ? supabase.from("household_budgets").select("id,period_type,amount,starts_on,ends_on").eq("household_id", household.id).order("starts_on", { ascending: false }).limit(10) : Promise.resolve(emptyResult),
    needsOverview || needsBudget ? supabase.from("food_expenses").select("id,budget_id,amount,description,spent_at").eq("household_id", household.id).order("spent_at", { ascending: false }).limit(100) : Promise.resolve(emptyResult),
    needsShopping ? supabase.from("shopping_lists").select("id,title,status").eq("household_id", household.id).order("created_at", { ascending: false }).limit(10) : Promise.resolve(emptyResult),
    needsShopping ? supabase.from("shopping_items").select("id,list_id,label,quantity,unit,is_checked").order("created_at").limit(100) : Promise.resolve(emptyResult),
    needsFoodSafety ? supabase.from("foods").select("id,name,name_en,category,estimated_price,is_active,data_status,source_url,verified_at,ingredients_verified,ingredients_verified_at,food_ingredients(source_url,ingredients(name,allergen_codes,dietary_tags,allergen_verified,allergen_verified_at,allergen_source_url,dietary_verified,dietary_verified_at,dietary_source_url))").eq("is_active", true).eq("data_status", "verified").eq("ingredients_verified", true).not("source_url", "is", null).order("name").limit(100) : Promise.resolve(emptyResult),
    needsFoodSafety ? supabase.from("food_restrictions").select("restriction_type,value").eq("household_id", household.id) : Promise.resolve(emptyResult),
    needsDecision ? supabase.from("household_members").select("user_id,role").eq("household_id", household.id) : Promise.resolve(emptyResult),
  ]);
  const plans = plansResult.data ?? [];
  const meals = mealsResult.data ?? [];
  const rooms = roomsResult.data ?? [];
  const options = optionsResult.data ?? [];
  const votes = votesResult.data ?? [];
  const budgets = budgetsResult.data ?? [];
  const expenses = expensesResult.data ?? [];
  const lists = listsResult.data ?? [];
  const items = itemsResult.data ?? [];
  const restrictions = (restrictionsResult.data ?? []) as FoodSafetyRestriction[];
  const members = membersResult.data ?? [];
  const rawFoods = (foodsResult.data ?? []) as unknown as WorkspaceFood[];
  const foods = restrictionsResult.error ? [] : rawFoods.filter((food) => isVerifiedFoodEligible(food, restrictions));
  const foodName = (id: string | null) => foods.find((food) => food.id === id)?.name ?? "เมนูที่ไม่พบ";
  const totalSpent = expenses.reduce((sum, expense) => sum + Number(expense.amount), 0);

  async function createPlan(formData: FormData) {
    "use server";
    const { supabase, user, household } = await getHouseholdContext();
    const title = String(formData.get("title") ?? "").trim().slice(0, 100);
    const startDate = String(formData.get("start_date") ?? "");
    const endDate = String(formData.get("end_date") ?? "");
    if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(endDate) || endDate < startDate) {
      redirect("/workspace?error=ข้อมูลแผนอาหารไม่ถูกต้อง");
    }
    const { error } = await supabase.from("meal_plans").insert({
      household_id: household.id, created_by: user.id, title, start_date: startDate, end_date: endDate,
    });
    if (error) redirect("/workspace?error=บันทึกแผนอาหารไม่สำเร็จ");
    revalidatePath("/workspace");
    redirect("/workspace?saved=plan");
  }

  async function addMealToPlan(formData: FormData) {
    "use server";
    const { supabase, user, household } = await getHouseholdContext();
    const planId = String(formData.get("plan_id") ?? "");
    const foodId = String(formData.get("food_id") ?? "");
    const mealDate = String(formData.get("meal_date") ?? "");
    const mealType = String(formData.get("meal_type") ?? "");
    const parsedDate = new Date(mealDate + "T00:00:00.000Z");
    if (!/^[0-9a-f-]{36}$/i.test(planId) || !/^[0-9a-f-]{36}$/i.test(foodId) ||
        Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== mealDate ||
        !["breakfast", "lunch", "dinner", "snack"].includes(mealType)) {
      redirect("/workspace?error=ข้อมูลมื้ออาหารไม่ถูกต้อง");
    }
    const [planResult, restrictionResult, foodResult] = await Promise.all([
      supabase.from("meal_plans").select("id,start_date,end_date").eq("id", planId).eq("household_id", household.id).maybeSingle(),
      supabase.from("food_restrictions").select("restriction_type,value").eq("household_id", household.id),
      supabase.from("foods")
        .select("id,is_active,data_status,source_url,verified_at,ingredients_verified,ingredients_verified_at,estimated_price,food_ingredients(source_url,ingredients(name,allergen_codes,dietary_tags,allergen_verified,allergen_verified_at,allergen_source_url,dietary_verified,dietary_verified_at,dietary_source_url))")
        .eq("id", foodId).maybeSingle(),
    ]);
    const food = foodResult.data as unknown as (FoodSafetyFood & { estimated_price: number | null }) | null;
    if (planResult.error || restrictionResult.error || foodResult.error || !planResult.data ||
        mealDate < planResult.data.start_date || mealDate > planResult.data.end_date ||
        !food || !isVerifiedFoodEligible(food, (restrictionResult.data ?? []) as FoodSafetyRestriction[])) {
      redirect("/workspace?error=เมนูนี้ยังไม่ผ่านการตรวจสอบหรือไม่ตรงกับข้อจำกัดอาหาร");
    }
    const { error } = await supabase.from("planned_meals").insert({
      household_id: household.id, plan_id: planId, food_id: foodId, meal_date: mealDate,
      meal_type: mealType, estimated_cost: food.estimated_price, created_by: user.id,
    });
    if (error) redirect("/workspace?error=เพิ่มเมนูไม่สำเร็จ%20อาจมีมื้อนี้อยู่แล้ว");
    revalidatePath("/workspace");
    redirect("/workspace?saved=meal");
  }

  async function createRoom(formData: FormData) {
    "use server";
    const { supabase, user, household } = await getHouseholdContext();
    const foodIds = [...new Set(formData.getAll("food_id").map(String))].filter((id) => /^[0-9a-f-]{36}$/i.test(id)).slice(0, 12);
    if (foodIds.length < 2) redirect("/workspace?error=เลือกอย่างน้อยสองเมนู");
    const mode = String(formData.get("mode") ?? "both_must_like");
    if (!["both_must_like", "flexible", "weighted_score"].includes(mode)) redirect("/workspace?error=โหมดไม่ถูกต้อง");
    const [restrictionCheck, foodCheck, membersCheck, preferencesCheck] = await Promise.all([
      supabase.from("food_restrictions").select("restriction_type,value").eq("household_id", household.id),
      supabase.from("foods")
        .select("id,is_active,data_status,source_url,verified_at,ingredients_verified,ingredients_verified_at,food_ingredients(source_url,ingredients(name,allergen_codes,dietary_tags,allergen_verified,allergen_verified_at,allergen_source_url,dietary_verified,dietary_verified_at,dietary_source_url))")
        .in("id", foodIds)
        .eq("is_active", true)
        .eq("data_status", "verified")
        .eq("ingredients_verified", true),
      supabase.from("household_members").select("user_id").eq("household_id", household.id),
      supabase.from("food_preferences").select("user_id,food_id,preference").eq("household_id", household.id).in("food_id", foodIds),
    ]);
    const selectedFoods = (foodCheck.data ?? []) as unknown as FoodSafetyFood[];
    const safeFoodIds = selectedFoods
      .filter((food) => isVerifiedFoodEligible(food, (restrictionCheck.data ?? []) as FoodSafetyRestriction[]))
      .map((food) => food.id);
    const memberIds = (membersCheck.data ?? []).map((member) => member.user_id);
    const preferenceRows = preferencesCheck.data ?? [];
    const neverFoodIds = new Set(preferenceRows.filter((row) => row.preference === "never").map((row) => row.food_id));
    let eligibleFoodIds = safeFoodIds.filter((foodId) => !neverFoodIds.has(foodId));
    if (mode === "both_must_like") {
      eligibleFoodIds = eligibleFoodIds.filter((foodId) => memberIds.length > 0 && memberIds.every((memberId) =>
        preferenceRows.some((row) => row.food_id === foodId && row.user_id === memberId && ["love", "like"].includes(row.preference)),
      ));
    } else if (mode === "flexible") {
      eligibleFoodIds = eligibleFoodIds.filter((foodId) => !preferenceRows.some((row) =>
        row.food_id === foodId && ["dislike", "never"].includes(row.preference),
      ));
    } else {
      const score = (foodId: string) => preferenceRows
        .filter((row) => row.food_id === foodId)
        .reduce((sum, row) => sum + (row.preference === "love" ? 4 : row.preference === "like" ? 2 : row.preference === "dislike" ? -2 : 0), 0);
      eligibleFoodIds.sort((a, b) => score(b) - score(a));
    }
    if (restrictionCheck.error || foodCheck.error || membersCheck.error || preferencesCheck.error || (membersCheck.data ?? []).length !== 2 || eligibleFoodIds.length !== foodIds.length) {
      redirect("/workspace?error=มีเมนูที่ไม่ผ่านความปลอดภัยหรือไม่ตรงกับโหมดความชอบของสมาชิกทุกคน");
    }
    const { data: room, error } = await supabase.from("decision_rooms").insert({
      household_id: household.id, created_by: user.id, title: "วันนี้กินอะไรดี?", mode,
    }).select("id").single();
    if (error || !room) redirect("/workspace?error=สร้างห้องตัดสินใจไม่สำเร็จ");
    const { error: optionError } = await supabase.from("decision_room_options").insert(
      eligibleFoodIds.map((foodId) => ({ room_id: room.id, food_id: foodId, proposed_by: user.id })),
    );
    if (optionError) redirect("/workspace?error=เพิ่มตัวเลือกไม่สำเร็จ");
    revalidatePath("/workspace");
    redirect("/workspace?saved=room");
  }

  async function vote(formData: FormData) {
    "use server";
    const { supabase, user } = await getHouseholdContext();
    const roomId = String(formData.get("room_id") ?? "");
    const foodId = String(formData.get("food_id") ?? "");
    const voteValue = String(formData.get("vote") ?? "");
    if (!/^[0-9a-f-]{36}$/i.test(roomId) || !/^[0-9a-f-]{36}$/i.test(foodId) || !["yes", "no", "maybe"].includes(voteValue)) {
      redirect("/workspace?error=ข้อมูลโหวตไม่ถูกต้อง");
    }
    const { error } = await supabase.from("decision_votes").upsert({
      room_id: roomId, food_id: foodId, user_id: user.id, vote: voteValue, updated_at: new Date().toISOString(),
    }, { onConflict: "room_id,food_id,user_id" });
    if (error) redirect("/workspace?error=บันทึกผลโหวตไม่สำเร็จ");
    revalidatePath("/workspace");
    redirect("/workspace?saved=vote");
  }

  async function generatePlan(formData: FormData) {
    "use server";
    const { supabase, user, household } = await getHouseholdContext();
    const planId = String(formData.get("plan_id") ?? "");
    const mode = String(formData.get("mode") ?? "weighted_score");
    if (!/^[0-9a-f-]{36}$/i.test(planId) || !["both_must_like", "flexible", "weighted_score"].includes(mode)) redirect("/workspace?error=ข้อมูลแผนอาหารไม่ถูกต้อง");
    const [planResult, restrictionsResult, preferencesResult, existingResult, foodsResult, membersResult] = await Promise.all([
      supabase.from("meal_plans").select("id,start_date,end_date").eq("id", planId).eq("household_id", household.id).maybeSingle(),
      supabase.from("food_restrictions").select("restriction_type,value").eq("household_id", household.id),
      supabase.from("food_preferences").select("food_id,preference,user_id").eq("household_id", household.id),
      supabase.from("planned_meals").select("meal_date,meal_type,food_id,status,estimated_cost").eq("plan_id", planId).eq("household_id", household.id),
      supabase.from("foods").select("id,is_active,data_status,source_url,verified_at,ingredients_verified,ingredients_verified_at,estimated_price,food_ingredients(source_url,ingredients(name,allergen_codes,dietary_tags,allergen_verified,allergen_verified_at,allergen_source_url,dietary_verified,dietary_verified_at,dietary_source_url))")
        .eq("is_active", true).eq("data_status", "verified").eq("ingredients_verified", true)
        .not("source_url", "is", null).not("verified_at", "is", null).not("ingredients_verified_at", "is", null).limit(200),
      supabase.from("household_members").select("user_id").eq("household_id", household.id),
    ]);
    if (planResult.error || restrictionsResult.error || preferencesResult.error || existingResult.error || foodsResult.error || membersResult.error || !planResult.data) {
      redirect("/workspace?error=อ่านข้อมูลเพื่อสร้างแผนอาหารไม่สำเร็จ");
    }
    const start = new Date(planResult.data.start_date + "T00:00:00.000Z");
    const end = new Date(planResult.data.end_date + "T00:00:00.000Z");
    const dayCount = Math.floor((end.getTime() - start.getTime()) / 86400000) + 1;
    if (dayCount < 1 || dayCount > 31) redirect("/workspace?error=สร้างแผนอัตโนมัติได้ครั้งละไม่เกิน 31 วัน");
    const restrictions = (restrictionsResult.data ?? []) as FoodSafetyRestriction[];
    const rawFoods = (foodsResult.data ?? []) as unknown as WorkspaceFood[];
    const preferences = preferencesResult.data ?? [];
    const memberIds = (membersResult.data ?? []).map((member) => member.user_id);
    const neverIds = new Set(preferences.filter((row) => row.preference === "never").map((row) => row.food_id));
    let candidates = rawFoods.filter((food) => !neverIds.has(food.id) && isVerifiedFoodEligible(food, restrictions));
    if (mode === "both_must_like") {
      candidates = candidates.filter((food) => memberIds.length === 2 && memberIds.every((memberId) =>
        preferences.some((row) => row.food_id === food.id && row.user_id === memberId && ["love", "like"].includes(row.preference)),
      ));
    } else if (mode === "flexible") {
      candidates = candidates.filter((food) => !preferences.some((row) => row.food_id === food.id && ["dislike", "never"].includes(row.preference)));
    }
    if (!candidates.length) redirect("/workspace?error=ไม่มีเมนูที่ผ่านความปลอดภัยและตรงกับโหมดความชอบสำหรับสร้างแผน");
    const score = (foodId: string) => preferences.filter((row) => row.food_id === foodId)
      .reduce((sum, row) => sum + (row.preference === "love" ? 4 : row.preference === "like" ? 2 : row.preference === "dislike" ? -2 : 0), 0);
    const occupied = new Set((existingResult.data ?? []).map((meal) => meal.meal_date + ":" + meal.meal_type));
    const usedFoods = new Set((existingResult.data ?? []).map((meal) => meal.food_id).filter(Boolean) as string[]);
    const slots = ["breakfast", "lunch", "dinner"] as const;
    const inserts: { household_id: string; plan_id: string; food_id: string; meal_date: string; meal_type: string; estimated_cost: number | null; created_by: string }[] = [];
    for (let day = 0; day < dayCount; day += 1) {
      const date = new Date(start.getTime() + day * 86400000).toISOString().slice(0, 10);
      for (const mealType of slots) {
        if (occupied.has(date + ":" + mealType)) continue;
        const fresh = candidates.filter((food) => !usedFoods.has(food.id));
        const pool = fresh.length ? fresh : candidates;
        const bestScore = Math.max(...pool.map((food) => score(food.id)));
        const best = mode === "weighted_score" ? pool.filter((food) => score(food.id) === bestScore) : pool;
        const chosen = best[Math.floor(Math.random() * best.length)];
        inserts.push({
          household_id: household.id, plan_id: planId, food_id: chosen.id, meal_date: date,
          meal_type: mealType, estimated_cost: chosen.estimated_price === null ? null : Number(chosen.estimated_price), created_by: user.id,
        });
        usedFoods.add(chosen.id);
      }
    }
    if (!inserts.length) redirect("/workspace?saved=plan-already-filled");
    const { error } = await supabase.from("planned_meals").insert(inserts);
    if (error) redirect("/workspace?error=สร้างมื้ออาหารอัตโนมัติไม่สำเร็จ");
    revalidatePath("/workspace");
    redirect("/workspace?saved=generated");
  }

  async function createShoppingListFromPlan(formData: FormData) {
    "use server";
    const { supabase, user, household } = await getHouseholdContext();
    const planId = String(formData.get("plan_id") ?? "");
    if (!/^[0-9a-f-]{36}$/i.test(planId)) redirect("/workspace?error=ไม่พบแผนอาหาร");
    const [planResult, mealsResult, restrictionsResult, inventoryResult] = await Promise.all([
      supabase.from("meal_plans").select("id,title").eq("id", planId).eq("household_id", household.id).maybeSingle(),
      supabase.from("planned_meals").select("food_id").eq("plan_id", planId).eq("household_id", household.id).not("food_id", "is", null),
      supabase.from("food_restrictions").select("restriction_type,value").eq("household_id", household.id),
      supabase.from("household_inventory").select("ingredient_id,quantity,unit").eq("household_id", household.id).gt("quantity", 0),
    ]);
    const foodIds = [...new Set((mealsResult.data ?? []).map((meal) => meal.food_id).filter(Boolean) as string[])];
    if (planResult.error || mealsResult.error || restrictionsResult.error || !planResult.data || !foodIds.length) {
      redirect("/workspace?error=ไม่พบเมนูในแผนหรืออ่านข้อมูลไม่สำเร็จ");
    }
    const { data: rawFoods, error: foodsError } = await supabase.from("foods")
      .select("id,is_active,data_status,source_url,verified_at,ingredients_verified,ingredients_verified_at,food_ingredients(ingredient_id,quantity,unit,is_optional,source_url,ingredients(name,allergen_codes,dietary_tags,allergen_verified,allergen_verified_at,allergen_source_url,dietary_verified,dietary_verified_at,dietary_source_url))")
      .in("id", foodIds).eq("is_active", true).eq("data_status", "verified").eq("ingredients_verified", true);
    const foodRows = (rawFoods ?? []) as unknown as (FoodSafetyFood & { id: string; food_ingredients: { ingredient_id: string; quantity: number | null; unit: string | null; is_optional: boolean; ingredients: { name: string; allergen_codes: string[]; dietary_tags: string[] } | null }[] })[];
    const safeFoods = foodRows.filter((food) => isVerifiedFoodEligible(food, (restrictionsResult.data ?? []) as FoodSafetyRestriction[]));
    if (foodsError || safeFoods.length !== foodIds.length) {
      redirect("/workspace?error=มีเมนูในแผนที่ยังไม่ผ่านการตรวจสอบ จึงสร้างรายการซื้อของไม่ได้");
    }
    const grouped = new Map<string, { ingredient_id: string; label: string; quantity: number | null; unit: string | null }>();
    for (const food of safeFoods) {
      for (const link of food.food_ingredients ?? []) {
        if (link.is_optional || !link.ingredients) continue;
        const key = link.ingredient_id + ":" + (link.unit ?? "");
        const existing = grouped.get(key);
        if (!existing) grouped.set(key, { ingredient_id: link.ingredient_id, label: link.ingredients.name, quantity: link.quantity === null ? null : Number(link.quantity), unit: link.unit });
        else existing.quantity = existing.quantity === null || link.quantity === null ? null : existing.quantity + Number(link.quantity);
      }
    }
    if (inventoryResult.error) redirect("/workspace?error=อ่านสต็อกวัตถุดิบไม่สำเร็จ");
    const stock = new Map<string, number>();
    for (const row of inventoryResult.data ?? []) {
      if (!row.ingredient_id) continue;
      const key = row.ingredient_id + ":" + (row.unit ?? "");
      stock.set(key, (stock.get(key) ?? 0) + Number(row.quantity));
    }
    const itemsToInsert: { ingredient_id: string; label: string; quantity: number | null; unit: string | null }[] = [];
    for (const [key, item] of grouped.entries()) {
      if (item.quantity === null) {
        itemsToInsert.push({ ...item, quantity: null });
        continue;
      }
      const remaining = Math.max(0, item.quantity - (stock.get(key) ?? 0));
      if (remaining > 0) itemsToInsert.push({ ...item, quantity: remaining });
    }
    if (!itemsToInsert.length) redirect("/workspace?saved=inventory-covers-plan");
    const { data: list, error: listError } = await supabase.from("shopping_lists")
      .insert({ household_id: household.id, created_by: user.id, title: "ซื้อของสำหรับ " + planResult.data.title })
      .select("id").single();
    if (listError || !list) redirect("/workspace?error=สร้าง Shopping List ไม่สำเร็จ");
    const { error: itemsError } = await supabase.from("shopping_items").insert(itemsToInsert.map((item) => ({
      list_id: list.id, ingredient_id: item.ingredient_id, label: item.label,
      quantity: item.quantity, unit: item.unit, added_by: user.id,
    })));
    if (itemsError) redirect("/workspace?error=สร้างรายการวัตถุดิบไม่สำเร็จ");
    revalidatePath("/workspace");
    redirect("/workspace?saved=shopping-list");
  }

  async function finalizeRoom(formData: FormData) {
    "use server";
    const { supabase, household } = await getHouseholdContext();
    const roomId = String(formData.get("room_id") ?? "");
    const foodId = String(formData.get("food_id") ?? "");
    if (!/^[0-9a-f-]{36}$/i.test(roomId) || !/^[0-9a-f-]{36}$/i.test(foodId)) {
      redirect("/workspace?error=ข้อมูลยืนยันมื้ออาหารไม่ถูกต้อง");
    }
    const [roomResult, membersResult, optionResult, votesResult] = await Promise.all([
      supabase.from("decision_rooms").select("id,status").eq("id", roomId).eq("household_id", household.id).maybeSingle(),
      supabase.from("household_members").select("user_id").eq("household_id", household.id),
      supabase.from("decision_room_options").select("food_id").eq("room_id", roomId).eq("food_id", foodId).maybeSingle(),
      supabase.from("decision_votes").select("user_id").eq("room_id", roomId).eq("food_id", foodId).eq("vote", "yes"),
    ]);
    const memberIds = (membersResult.data ?? []).map((member) => member.user_id);
    const yesVoters = new Set((votesResult.data ?? []).map((vote) => vote.user_id));
    if (roomResult.error || membersResult.error || optionResult.error || votesResult.error ||
        !roomResult.data || roomResult.data.status !== "open" || memberIds.length !== 2 ||
        !optionResult.data || !memberIds.every((memberId) => yesVoters.has(memberId))) {
      redirect("/workspace?error=ต้องให้สมาชิกทั้งสองคนเลือกเมนูเดียวกันก่อนยืนยัน");
    }
    const { error } = await supabase.from("decision_rooms")
      .update({ status: "decided", decided_food_id: foodId, updated_at: new Date().toISOString() })
      .eq("id", roomId).eq("household_id", household.id).eq("status", "open");
    if (error) redirect("/workspace?error=ยืนยันมื้ออาหารไม่สำเร็จ");
    revalidatePath("/workspace");
    redirect("/workspace?saved=decision");
  }

  async function setMealStatus(formData: FormData) {
    "use server";
    const { supabase, household } = await getHouseholdContext();
    const mealId = String(formData.get("meal_id") ?? "");
    const status = String(formData.get("status") ?? "");
    if (!/^[0-9a-f-]{36}$/i.test(mealId) || !["proposed", "locked", "cooked", "skipped"].includes(status)) {
      redirect("/workspace?error=สถานะมื้ออาหารไม่ถูกต้อง");
    }
    const { error } = await supabase.from("planned_meals").update({ status })
      .eq("id", mealId).eq("household_id", household.id);
    if (error) redirect("/workspace?error=อัปเดตสถานะมื้ออาหารไม่สำเร็จ");
    revalidatePath("/workspace");
    redirect("/workspace?saved=meal-status");
  }

  async function createBudget(formData: FormData) {
    "use server";
    const { supabase, user, household } = await getHouseholdContext();
    const amount = Number(formData.get("amount"));
    const periodType = String(formData.get("period_type") ?? "month");
    const startsOn = String(formData.get("starts_on") ?? "");
    const endsOn = String(formData.get("ends_on") ?? "");
    if (!Number.isFinite(amount) || amount <= 0 || !["meal", "day", "week", "month"].includes(periodType) ||
        !/^\d{4}-\d{2}-\d{2}$/.test(startsOn) || !/^\d{4}-\d{2}-\d{2}$/.test(endsOn) || endsOn < startsOn) {
      redirect("/workspace?error=ข้อมูลงบประมาณไม่ถูกต้อง");
    }
    const { error } = await supabase.from("household_budgets").insert({
      household_id: household.id, created_by: user.id, amount, period_type: periodType, starts_on: startsOn, ends_on: endsOn,
    });
    if (error) redirect("/workspace?error=บันทึกงบประมาณไม่สำเร็จ");
    revalidatePath("/workspace");
    redirect("/workspace?saved=budget");
  }

  async function addExpense(formData: FormData) {
    "use server";
    const { supabase, user, household } = await getHouseholdContext();
    const amount = Number(formData.get("amount"));
    const description = String(formData.get("description") ?? "").trim().slice(0, 200);
    const budgetId = String(formData.get("budget_id") ?? "");
    const spentDate = String(formData.get("spent_at") ?? "");
    if (!Number.isFinite(amount) || amount < 0 || !/^\d{4}-\d{2}-\d{2}$/.test(spentDate) ||
        (budgetId && !/^[0-9a-f-]{36}$/i.test(budgetId))) redirect("/workspace?error=จำนวนเงินหรือวันที่ไม่ถูกต้อง");
    const parsedSpentDate = new Date(spentDate + "T00:00:00.000Z");
    if (Number.isNaN(parsedSpentDate.getTime()) || parsedSpentDate.toISOString().slice(0, 10) !== spentDate) redirect("/workspace?error=วันที่ค่าใช้จ่ายไม่ถูกต้อง");
    let safeBudgetId: string | null = null;
    if (budgetId) {
      const { data: budget, error: budgetError } = await supabase.from("household_budgets").select("id,starts_on,ends_on").eq("id", budgetId).eq("household_id", household.id).maybeSingle();
      if (budgetError || !budget) redirect("/workspace?error=ไม่พบงบประมาณของครัวเรือนนี้");
      if (spentDate < budget.starts_on || spentDate > budget.ends_on) redirect("/workspace?error=วันที่ค่าใช้จ่ายอยู่นอกช่วงงบประมาณ");
      safeBudgetId = budget.id;
    }
    const { error } = await supabase.from("food_expenses").insert({
      household_id: household.id, budget_id: safeBudgetId, recorded_by: user.id, amount,
      description: description || null, spent_at: spentDate + "T12:00:00.000Z",
    });
    if (error) redirect("/workspace?error=บันทึกค่าใช้จ่ายไม่สำเร็จ");
    revalidatePath("/workspace");
    redirect("/workspace?saved=expense");
  }

  async function createList(formData: FormData) {
    "use server";
    const { supabase, user, household } = await getHouseholdContext();
    const title = String(formData.get("title") ?? "รายการซื้อของ").trim().slice(0, 100) || "รายการซื้อของ";
    const { error } = await supabase.from("shopping_lists").insert({ household_id: household.id, created_by: user.id, title });
    if (error) redirect("/workspace?error=สร้างรายการซื้อของไม่สำเร็จ");
    revalidatePath("/workspace");
    redirect("/workspace?saved=list");
  }

  async function addItem(formData: FormData) {
    "use server";
    const { supabase, user } = await getHouseholdContext();
    const listId = String(formData.get("list_id") ?? "");
    const label = String(formData.get("label") ?? "").trim().slice(0, 120);
    if (!/^[0-9a-f-]{36}$/i.test(listId) || !label) redirect("/workspace?error=ข้อมูลรายการไม่ถูกต้อง");
    const { error } = await supabase.from("shopping_items").insert({ list_id: listId, label, added_by: user.id });
    if (error) redirect("/workspace?error=เพิ่มรายการไม่สำเร็จ");
    revalidatePath("/workspace");
    redirect("/workspace?saved=item");
  }

  async function toggleItem(formData: FormData) {
    "use server";
    const { supabase } = await getHouseholdContext();
    const itemId = String(formData.get("item_id") ?? "");
    const checked = String(formData.get("checked") ?? "") === "true";
    if (!/^[0-9a-f-]{36}$/i.test(itemId)) redirect("/workspace?error=ข้อมูลรายการไม่ถูกต้อง");
    const { error } = await supabase.from("shopping_items").update({ is_checked: checked }).eq("id", itemId);
    if (error) redirect("/workspace?error=อัปเดตรายการไม่สำเร็จ");
    revalidatePath("/workspace");
    redirect("/workspace?saved=item");
  }

  return (
    <main className="min-h-screen bg-[#fff9f2] px-4 py-6 pb-10 text-[#27231f] sm:px-6 sm:py-8">
      <div className="mx-auto max-w-6xl space-y-6 sm:space-y-8">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div><Link href="/" className="text-sm text-[#b65b3f]">← Kinaraid</Link><h1 className="mt-2 text-3xl font-bold">Household Workspace</h1><p className="text-sm text-[#756c64]">{household.name} · ข้อมูลซิงก์ผ่าน Supabase</p></div>
          <div className="flex flex-wrap gap-2"><Link href="/preferences" className="rounded-full border border-[#eaded2] bg-white px-4 py-2 text-sm">ความชอบและข้อจำกัด</Link><Link href="/inventory" className="rounded-full border border-[#eaded2] bg-white px-4 py-2 text-sm">วัตถุดิบในบ้าน</Link><Link href="/account" className="rounded-full border border-[#eaded2] bg-white px-4 py-2 text-sm">บัญชีและครัวเรือน</Link></div>
        </header>

        <nav aria-label="ส่วนต่าง ๆ ของ Workspace" className="sticky top-0 z-30 -mx-4 flex gap-2 overflow-x-auto border-y border-[#eee5d9] bg-[#fff9f2]/95 px-4 py-3 backdrop-blur sm:static sm:mx-0 sm:flex-wrap sm:overflow-visible sm:border-0 sm:bg-transparent sm:p-0">
          {([{id:"overview",label:"ภาพรวม"},{id:"planner",label:"แผนอาหาร"},{id:"decision",label:"ตัดสินใจ"},{id:"budget",label:"งบประมาณ"},{id:"shopping",label:"รายการซื้อของ"}] as const).map((item) => <Link key={item.id} href={`/workspace?section=${item.id}`} aria-current={activeSection === item.id ? "page" : undefined} className={`inline-flex min-h-11 shrink-0 items-center justify-center rounded-full px-4 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c55b42] ${activeSection === item.id ? "bg-[#e86f51] text-white" : "border border-[#eaded2] bg-white text-[#675c52] hover:border-[#e86f51]"}`}>{item.label}</Link>)}
        </nav>

        {params.error && <p role="alert" className="rounded-xl bg-[#fff0e8] p-3 text-sm text-[#a34f38]">{params.error}</p>}
        {savedMessage && <p role="status" className="rounded-xl bg-[#e9efe4] p-3 text-sm text-[#526b53]">{savedMessage}</p>}
        <section className={`grid gap-3 sm:grid-cols-3 ${activeSection !== "overview" ? "hidden" : ""}`}>
          <article className="rounded-2xl bg-white p-5 shadow-sm"><p className="text-sm text-[#756c64]">แผนอาหาร</p><p className="mt-2 text-3xl font-bold">{plans.length}</p><p className="text-xs text-[#756c64]">แผนที่บันทึกไว้</p></article>
          <article className="rounded-2xl bg-white p-5 shadow-sm"><p className="text-sm text-[#756c64]">ห้องตัดสินใจ</p><p className="mt-2 text-3xl font-bold">{rooms.length}</p><p className="text-xs text-[#756c64]">ห้องล่าสุด</p></article>
          <article className="rounded-2xl bg-white p-5 shadow-sm"><p className="text-sm text-[#756c64]">ค่าใช้จ่ายที่บันทึก</p><p className="mt-2 text-3xl font-bold">{money.format(totalSpent)}</p><p className="text-xs text-[#756c64]">500 รายการล่าสุด</p></article>
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <article className={`space-y-4 rounded-2xl bg-white p-5 shadow-sm ${activeSection !== "planner" ? "hidden" : ""}`}>
            <div><h2 className="text-xl font-bold">Meal Planner</h2><p className="text-sm text-[#756c64]">สร้างแผนล่วงหน้าและดูเมนูที่บันทึก</p></div>
            <form action={createPlan} className="grid gap-2 sm:grid-cols-2">
              <input name="title" required maxLength={100} placeholder="ชื่อแผน เช่น สัปดาห์นี้" className="min-h-11 rounded-xl border border-[#eaded2] px-3 text-base"/>
              <div className="grid grid-cols-2 gap-2"><input type="date" name="start_date" required className="min-h-11 min-w-0 rounded-xl border border-[#eaded2] px-2 text-base"/><input type="date" name="end_date" required className="min-h-11 min-w-0 rounded-xl border border-[#eaded2] px-2 text-base"/></div>
              <button className="min-h-11 rounded-xl bg-[#e86f51] px-4 font-semibold text-white sm:col-span-2">สร้างแผนอาหาร</button>
            </form>
            <div className="space-y-2">{plans.map((plan) => <div key={plan.id} className="rounded-xl bg-[#fff9f2] p-3"><div className="font-semibold">{plan.title}</div><div className="text-xs text-[#756c64]">{plan.start_date} – {plan.end_date} · {plan.status}</div><div className="mt-2 flex flex-wrap gap-2"><form action={generatePlan} className="flex flex-wrap gap-2"><input type="hidden" name="plan_id" value={plan.id}/><RadixSelect name="mode" defaultValue="weighted_score" className="min-h-9 rounded-full border border-[#eaded2] bg-white px-3 text-xs" options={[{value:"both_must_like",label:"ทั้งคู่ต้องชอบ"},{value:"flexible",label:"ยืดหยุ่น"},{value:"weighted_score",label:"ถ่วงน้ำหนัก"}]}/><button className="min-h-9 rounded-full bg-[#e9efe4] px-3 text-xs font-bold text-[#526b53]">เติมมื้อว่างอัตโนมัติ</button></form><form action={createShoppingListFromPlan}><input type="hidden" name="plan_id" value={plan.id}/><button className="min-h-9 rounded-full border border-[#eaded2] bg-white px-3 text-xs font-bold">สร้าง Shopping List จากแผน</button></form></div><form action={addMealToPlan} className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_1.2fr_auto]"><input type="hidden" name="plan_id" value={plan.id}/><input type="date" name="meal_date" required min={plan.start_date} max={plan.end_date} className="min-h-10 min-w-0 rounded-lg border border-[#eaded2] bg-white px-2 text-base"/><RadixSelect name="meal_type" className="min-h-10 rounded-lg border border-[#eaded2] bg-white px-2 text-base" options={[{value:"breakfast",label:"เช้า"},{value:"lunch",label:"กลางวัน"},{value:"dinner",label:"เย็น"},{value:"snack",label:"ของว่าง"}]}/><Combobox name="food_id" required disabled={foods.length===0} placeholder="ค้นหาเมนูอาหาร…" options={foods.map(food=>({value:food.id,label:food.name}))} className="min-h-10 min-w-0 rounded-lg border border-[#eaded2] bg-white px-3 text-base"/><button disabled={foods.length===0} className="min-h-10 rounded-lg bg-[#64866b] px-3 text-sm font-semibold text-white disabled:opacity-40">เพิ่มมื้อ</button></form>{foods.length===0 && <p className="mt-2 text-xs text-[#956f58]">ยังไม่มีเมนูที่ผ่านการตรวจสอบและตรงกับข้อจำกัดอาหาร</p>}</div>)}{meals.map((meal) => <div key={meal.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f0e7df] py-2 text-sm"><span>{meal.meal_date} · {meal.meal_type} · {foodName(meal.food_id)} · {meal.status}</span><div className="flex items-center gap-2"><span>{meal.estimated_cost ? money.format(Number(meal.estimated_cost)) : "—"}</span><form action={setMealStatus} className="flex gap-1"><input type="hidden" name="meal_id" value={meal.id}/><button name="status" value={meal.status === "locked" ? "proposed" : "locked"} className="rounded-full border border-[#eaded2] bg-white px-2 py-1 text-xs">{meal.status === "locked" ? "ปลดล็อก" : "ล็อกมื้อ"}</button><button name="status" value="cooked" className="rounded-full bg-[#e9efe4] px-2 py-1 text-xs text-[#526b53]">กินแล้ว</button></form></div></div>)}{plans.length===0 && meals.length===0 && <p className="text-sm text-[#756c64]">ยังไม่มีแผนอาหาร</p>}</div>
          </article>

          <article className={`space-y-4 rounded-2xl bg-white p-5 shadow-sm ${activeSection !== "decision" ? "hidden" : ""}`}>
            <div><h2 className="text-xl font-bold">Decision Room</h2><p className="text-sm text-[#756c64]">เลือกได้เฉพาะเมนูที่ผ่านการตรวจสอบวัตถุดิบและสารก่อภูมิแพ้แล้ว</p></div>
            <form action={createRoom} className="space-y-3">
              <RadixSelect name="mode" className="min-h-11 w-full rounded-xl border border-[#eaded2] px-3 text-base" options={[{value:"both_must_like",label:"ทั้งคู่ต้องชอบ"},{value:"flexible",label:"ยืดหยุ่น"},{value:"weighted_score",label:"คิดคะแนนถ่วงน้ำหนัก"}]}/>
              <div className="grid max-h-44 grid-cols-2 gap-2 overflow-auto">{foods.map((food) => <label key={food.id} className="flex items-center gap-2 rounded-lg bg-[#fff9f2] p-2 text-sm"><input type="checkbox" name="food_id" value={food.id}/><span>{food.name}</span></label>)}</div>
              <button disabled={members.length !== 2 || foods.length < 2} className="min-h-11 w-full rounded-xl bg-[#e86f51] px-4 font-semibold text-white disabled:opacity-40">สร้างห้องโหวต (เลือกอย่างน้อย 2 เมนู)</button>{members.length !== 2 && <p className="text-xs text-[#956f58]">Decision Room ต้องมีสมาชิกในครัวเรือนครบ 2 คนก่อน</p>}
            </form>
            <div className="space-y-3">{rooms.map((room) => <div key={room.id} className="rounded-xl border border-[#eaded2] p-3"><div className="flex justify-between gap-2"><strong>{room.title}</strong><span className="text-xs text-[#756c64]">{room.status === "decided" ? `เลือกแล้ว: ${foodName(room.decided_food_id)}` : room.status}</span></div>{options.filter((o) => o.room_id===room.id).map((option) => { const yesVotes = votes.filter((v) => v.room_id===room.id && v.food_id===option.food_id && v.vote==="yes"); return <div key={option.food_id} className="mt-2 rounded-lg bg-[#fff9f2] p-2"><form action={vote} className="flex flex-wrap items-center justify-between gap-2 text-sm"><input type="hidden" name="room_id" value={room.id}/><span>{foodName(option.food_id)} · {yesVotes.length} / 2 คนเห็นด้วย</span><input type="hidden" name="food_id" value={option.food_id}/><div className="flex gap-1"><button name="vote" value="yes" disabled={room.status!=="open"} className="rounded-full bg-[#64866b] px-3 py-1 text-white disabled:opacity-40">ชอบ</button><button name="vote" value="no" disabled={room.status!=="open"} className="rounded-full bg-[#f2e7e1] px-3 py-1 disabled:opacity-40">ไม่ชอบ</button><button name="vote" value="maybe" disabled={room.status!=="open"} className="rounded-full bg-[#f2e7e1] px-3 py-1 disabled:opacity-40">เฉยๆ</button></div></form>{room.status==="open" && yesVotes.length===2 && <form action={finalizeRoom} className="mt-2"><input type="hidden" name="room_id" value={room.id}/><input type="hidden" name="food_id" value={option.food_id}/><button className="min-h-9 w-full rounded-full bg-[#e86f51] px-3 text-xs font-bold text-white">ยืนยันเมนูนี้ร่วมกัน</button></form>}</div> })}</div>)}{rooms.length===0 && <p className="text-sm text-[#756c64]">ยังไม่มีห้องตัดสินใจ · เมนูจะปรากฏเมื่อผ่านการตรวจสอบวัตถุดิบและสารก่อภูมิแพ้</p>}</div>
          </article>

          <article className={`space-y-4 rounded-2xl bg-white p-5 shadow-sm ${activeSection !== "budget" ? "hidden" : ""}`}>
            <div><h2 className="text-xl font-bold">Budget & Expenses</h2><p className="text-sm text-[#756c64]">ติดตามงบและบันทึกค่าอาหารของครัวเรือน</p></div>
            <form action={createBudget} className="grid gap-2 sm:grid-cols-2">
              <RadixSelect name="period_type" className="min-h-11 rounded-xl border border-[#eaded2] px-3 text-base" options={[{value:"month",label:"รายเดือน"},{value:"week",label:"รายสัปดาห์"},{value:"day",label:"รายวัน"},{value:"meal",label:"ต่อมื้อ"}]}/>
              <input name="amount" type="number" min="1" step="1" required placeholder="งบประมาณ (บาท)" className="min-h-11 rounded-xl border border-[#eaded2] px-3 text-base"/>
              <input name="starts_on" type="date" required className="min-h-11 rounded-xl border border-[#eaded2] px-3 text-base"/><input name="ends_on" type="date" required className="min-h-11 rounded-xl border border-[#eaded2] px-3 text-base"/>
              <button className="min-h-11 rounded-xl bg-[#e86f51] px-4 font-semibold text-white sm:col-span-2">บันทึกงบประมาณ</button>
            </form>
            <form action={addExpense} className="grid gap-2 sm:grid-cols-2"><input name="amount" type="number" min="0" step="0.01" required placeholder="ค่าใช้จ่าย (บาท)" className="min-h-11 min-w-0 rounded-xl border border-[#eaded2] px-3 text-base"/><input name="spent_at" type="date" required defaultValue={new Date().toISOString().slice(0,10)} className="min-h-11 min-w-0 rounded-xl border border-[#eaded2] px-3 text-base"/><input name="description" maxLength={200} placeholder="รายละเอียด เช่น ข้าวเย็น" className="min-h-11 min-w-0 rounded-xl border border-[#eaded2] px-3 text-base"/><Combobox name="budget_id" defaultValue="" placeholder="ไม่ผูกกับงบประมาณ" options={budgets.map(budget=>({value:budget.id,label:`${budget.period_type} · ${budget.starts_on} – ${budget.ends_on}`}))} className="min-h-11 rounded-xl border border-[#eaded2] bg-white px-3 text-base"/><button className="min-h-11 rounded-xl bg-[#64866b] px-4 font-semibold text-white sm:col-span-2">เพิ่มค่าใช้จ่าย</button></form>
            <div className="space-y-2">{budgets.map((budget) => { const spent = expenses.filter((expense) => expense.budget_id === budget.id).reduce((sum, expense) => sum + Number(expense.amount), 0); const amount = Number(budget.amount); const percent = Math.min(100, amount > 0 ? spent / amount * 100 : 0); return <div key={budget.id} className="rounded-lg bg-[#fff9f2] p-3 text-sm"><div className="flex justify-between gap-2"><span>{budget.period_type} · {budget.starts_on} – {budget.ends_on}</span><strong>{money.format(amount)}</strong></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-[#eaded2]"><div className="h-full rounded-full bg-[#64866b]" style={{ width: percent + "%" }}/></div><p className="mt-1 text-xs text-[#756c64]">บันทึกแล้ว {money.format(spent)} · เหลือ {money.format(amount-spent)} · คำนวณจากรายการที่ผูกกับงบ</p></div>; })}{expenses.slice(0,5).map((expense) => <div key={expense.id} className="flex justify-between gap-2 border-b border-[#f0e7df] py-2 text-sm"><span>{expense.description || "ค่าอาหาร"} · {new Date(expense.spent_at).toLocaleDateString("th-TH")}</span><strong>{money.format(Number(expense.amount))}</strong></div>)}</div>
          </article>

          <article className={`space-y-4 rounded-2xl bg-white p-5 shadow-sm ${activeSection !== "shopping" ? "hidden" : ""}`}>
            <div><h2 className="text-xl font-bold">Shopping List</h2><p className="text-sm text-[#756c64]">รายการซื้อของที่แชร์ในครัวเรือน</p></div>
            <form action={createList} className="flex gap-2"><input name="title" maxLength={100} placeholder="ชื่อรายการซื้อของ" className="min-h-11 min-w-0 flex-1 rounded-xl border border-[#eaded2] px-3 text-base"/><button className="min-h-11 rounded-xl bg-[#e86f51] px-4 font-semibold text-white">สร้างรายการ</button></form>
            <div className="space-y-3">{lists.map((list) => <div key={list.id} className="rounded-xl bg-[#fff9f2] p-3"><strong>{list.title}</strong><form action={addItem} className="mt-2 flex gap-2"><input type="hidden" name="list_id" value={list.id}/><input name="label" required maxLength={120} placeholder="เพิ่มวัตถุดิบหรือของใช้" className="min-h-10 min-w-0 flex-1 rounded-lg border border-[#eaded2] bg-white px-3 text-base"/><button className="rounded-lg bg-[#64866b] px-3 text-sm font-semibold text-white">เพิ่ม</button></form><div className="mt-2 space-y-1">{items.filter((item) => item.list_id===list.id).map((item) => <form action={toggleItem} key={item.id} className="flex items-center gap-2 text-sm"><input type="hidden" name="item_id" value={item.id}/><input type="hidden" name="checked" value={String(!item.is_checked)}/><button aria-label={item.is_checked ? "ทำเครื่องหมายว่ายังไม่ซื้อ" : "ทำเครื่องหมายว่าซื้อแล้ว"} className="grid size-6 place-items-center rounded border border-[#d8cabe] bg-white">{item.is_checked ? "✓" : ""}</button><span className={item.is_checked ? "text-[#92877f] line-through" : ""}>{item.label}{item.quantity ? ` · ${item.quantity} ${item.unit ?? ""}` : ""}</span></form>)}</div></div>)}{lists.length===0 && <p className="text-sm text-[#756c64]">ยังไม่มีรายการซื้อของ</p>}</div>
          </article>
        </section>
      </div>
    </main>
  );
}
