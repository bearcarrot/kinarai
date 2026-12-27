import { RadixSelect } from "@/components/ui/radix-select";
import { Combobox } from "@/components/ui/combobox";
import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient, getCurrentUser } from "@/lib/supabase/server";

async function context() {
  const supabase = await createClient();
  const user = await getCurrentUser(supabase);
  if (!user) redirect("/login");
  const { data: membership } = await supabase.from("household_members")
    .select("household_id").eq("user_id", user.id).limit(1).maybeSingle();
  if (!membership) redirect("/account?message=กรุณาสร้างครัวเรือนก่อน");
  const { data: household } = await supabase.from("households")
    .select("id,name").eq("id", membership.household_id).maybeSingle();
  if (!household) redirect("/account");
  return { supabase, user, household };
}

export default async function PreferencesPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const params = await searchParams;
  const query = (params.q ?? "").trim().slice(0, 80);
  const page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);
  const pageSize = 30;
  const { supabase, user, household } = await context();
  let foodsQuery = supabase.from("foods").select("id,name,category", { count: "exact" }).eq("is_active", true).order("name");
  if (query) foodsQuery = foodsQuery.ilike("name", `%${query}%`);
  foodsQuery = foodsQuery.range((page - 1) * pageSize, page * pageSize - 1);
  const [foodsResult, prefsResult, restrictionsResult] = await Promise.all([
    foodsQuery,
    supabase.from("food_preferences").select("food_id,preference").eq("household_id", household.id).eq("user_id", user.id),
    supabase.from("food_restrictions").select("id,restriction_type,value,severity").eq("household_id", household.id).eq("user_id", user.id).order("created_at"),
  ]);
  const foods = foodsResult.data ?? [];
  const totalFoods = foodsResult.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalFoods / pageSize));
  const prefs = prefsResult.data ?? [];
  const restrictions = restrictionsResult.data ?? [];

  async function savePreference(formData: FormData) {
    "use server";
    const { supabase, user, household } = await context();
    const foodId = String(formData.get("food_id") ?? "");
    const preference = String(formData.get("preference") ?? "");
    if (!/^[0-9a-f-]{36}$/i.test(foodId) || !["love","like","neutral","dislike","never"].includes(preference)) redirect("/preferences?error=ข้อมูลไม่ถูกต้อง");
    const { error } = await supabase.from("food_preferences").upsert({
      household_id: household.id, user_id: user.id, food_id: foodId, preference, updated_at: new Date().toISOString(),
    }, { onConflict: "user_id,food_id" });
    if (error) redirect("/preferences?error=บันทึกความชอบไม่สำเร็จ");
    revalidatePath("/preferences");
    redirect("/preferences?saved=preference");
  }

  async function addRestriction(formData: FormData) {
    "use server";
    const { supabase, user, household } = await context();
    const type = String(formData.get("restriction_type") ?? "");
    const value = String(formData.get("value") ?? "").trim().slice(0, 100);
    const severity = String(formData.get("severity") ?? "strict");
    if (!["allergy","dietary"].includes(type) || !value || !["strict","moderate","preference"].includes(severity)) redirect("/preferences?error=ข้อมูลข้อจำกัดไม่ถูกต้อง");
    const { error } = await supabase.from("food_restrictions").insert({
      household_id: household.id, user_id: user.id, restriction_type: type, value, severity,
    });
    if (error) redirect("/preferences?error=บันทึกข้อจำกัดไม่สำเร็จ");
    revalidatePath("/preferences");
    redirect("/preferences?saved=restriction");
  }

  async function removeRestriction(formData: FormData) {
    "use server";
    const { supabase } = await context();
    const id = String(formData.get("id") ?? "");
    if (!/^[0-9a-f-]{36}$/i.test(id)) redirect("/preferences?error=ข้อมูลไม่ถูกต้อง");
    const { error } = await supabase.from("food_restrictions").delete().eq("id", id);
    if (error) redirect("/preferences?error=ลบข้อจำกัดไม่สำเร็จ");
    revalidatePath("/preferences");
    redirect("/preferences?saved=removed");
  }

  const labels: Record<string,string> = { love:"รักเลย",like:"ชอบ",neutral:"เฉยๆ",dislike:"ไม่ชอบ",never:"ไม่กินเด็ดขาด" };
  return <main className="min-h-screen bg-[#fff9f2] px-4 py-8 text-[#27231f] sm:px-6">
    <div className="mx-auto max-w-4xl space-y-7">
      <header><Link href="/workspace" className="text-sm text-[#b65b3f]">← Household Workspace</Link><h1 className="mt-2 text-3xl font-bold">Food Preferences</h1><p className="mt-1 text-sm text-[#756c64]">{household.name} · จัดการความชอบและข้อจำกัดอาหารของบัญชีนี้</p></header>
      <section className="rounded-2xl bg-white p-5 shadow-sm sm:p-6">
        <h2 className="text-xl font-bold">ความชอบอาหาร</h2><p className="mt-1 text-sm text-[#756c64]">ข้อมูลนี้บันทึกแยกตามสมาชิก ไม่เปลี่ยนความชอบของอีกคน</p>
        <form method="get" className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input type="search" name="q" defaultValue={query} maxLength={80} placeholder="ค้นหาชื่อเมนู..." aria-label="ค้นหาชื่อเมนู" className="min-h-11 min-w-0 flex-1 rounded-xl border border-[#eaded2] bg-white px-3 text-base"/>
          <button className="min-h-11 rounded-xl bg-[#64866b] px-5 text-sm font-bold text-white">ค้นหาเมนู</button>
          {query && <Link href="/preferences" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[#eaded2] px-4 text-sm font-semibold">ล้างคำค้น</Link>}
        </form>
        <p className="mt-3 text-xs text-[#81776c]">แสดง {foods.length} จาก {totalFoods} เมนู · หน้า {page} / {totalPages}</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {foods.map((food) => <form action={savePreference} key={food.id} className="flex min-w-0 items-center gap-2 rounded-xl bg-[#fff9f2] p-3">
            <input type="hidden" name="food_id" value={food.id}/><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{food.name}</p><p className="text-xs text-[#92877f]">{food.category}</p></div>
            <RadixSelect name="preference" defaultValue={prefs.find(p=>p.food_id===food.id)?.preference??"neutral"} ariaLabel={`ความชอบ ${food.name}`} className="min-h-11 max-w-32 rounded-lg border border-[#eaded2] bg-white px-2 text-base" options={Object.entries(labels).map(([value,label])=>({value,label}))}/>
            <button className="min-h-11 rounded-lg bg-[#e86f51] px-3 text-xs font-bold text-white">บันทึก</button>
          </form>)}
        </div>
        {foods.length===0 && <p className="mt-4 rounded-xl bg-[#fff9f2] p-4 text-sm text-[#756c64]">{query ? "ไม่พบเมนูที่ตรงกับคำค้น" : "ยังไม่มีรายการอาหารในฐานข้อมูล"}</p>}
        {totalPages > 1 && <nav aria-label="แบ่งหน้ารายการอาหาร" className="mt-5 flex items-center justify-between gap-3 border-t border-[#eee5d9] pt-4">
          {page > 1 ? <Link href={`/preferences?q=${encodeURIComponent(query)}&page=${page - 1}`} className="inline-flex min-h-11 items-center rounded-full border border-[#eaded2] px-4 text-sm font-semibold">หน้าก่อน</Link> : <span/>}
          <span className="text-xs text-[#81776c]">{page} / {totalPages}</span>
          {page < totalPages ? <Link href={`/preferences?q=${encodeURIComponent(query)}&page=${page + 1}`} className="inline-flex min-h-11 items-center rounded-full border border-[#eaded2] px-4 text-sm font-semibold">หน้าถัดไป</Link> : <span/>}
        </nav>}
      </section>
      <section className="rounded-2xl bg-white p-5 shadow-sm sm:p-6">
        <h2 className="text-xl font-bold">Allergies & Dietary Restrictions</h2>
        <p className="mt-1 text-sm text-[#756c64]">เพิ่มอาการแพ้และข้อจำกัดของคุณแยกจากความไม่ชอบอาหาร</p>
        <form action={addRestriction} className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_1fr_auto]">
          <RadixSelect name="restriction_type" className="min-h-11 rounded-xl border border-[#eaded2] px-3 text-base" options={[{value:"allergy",label:"แพ้อาหาร"},{value:"dietary",label:"ข้อจำกัดอาหาร"}]}/>
          <input name="value" required maxLength={100} placeholder="เช่น ถั่วลิสง / มังสวิรัติ" className="min-h-11 min-w-0 rounded-xl border border-[#eaded2] px-3 text-base"/>
          <RadixSelect name="severity" className="min-h-11 rounded-xl border border-[#eaded2] px-3 text-base" options={[{value:"strict",label:"เคร่งครัด / ห้ามมี"},{value:"moderate",label:"หลีกเลี่ยง"},{value:"preference",label:"ความต้องการ"}]}/>
          <button className="min-h-11 rounded-xl bg-[#64866b] px-4 font-bold text-white">เพิ่ม</button>
        </form>
        <div className="mt-5 space-y-2">{restrictions.map((restriction) => <div key={restriction.id} className="flex items-center justify-between gap-3 rounded-xl bg-[#fff9f2] p-3"><div><p className="font-semibold">{restriction.value}</p><p className="text-xs text-[#756c64]">{restriction.restriction_type==="allergy"?"แพ้อาหาร":"ข้อจำกัดอาหาร"} · {restriction.severity==="strict"?"ห้ามมี":restriction.severity==="moderate"?"หลีกเลี่ยง":"ความต้องการ"}</p></div><form action={removeRestriction}><input type="hidden" name="id" value={restriction.id}/><button className="min-h-10 rounded-lg border border-[#eaded2] bg-white px-3 text-sm">ลบ</button></form></div>)}{restrictions.length===0 && <p className="text-sm text-[#756c64]">ยังไม่มีข้อจำกัดที่บันทึกไว้</p>}</div>
        <p className="mt-4 rounded-xl bg-[#fff1e8] p-3 text-xs leading-5 text-[#87543e]">ข้อควรทราบ: การบันทึกข้อจำกัดในหน้านี้ยังไม่ใช่การรับรองความปลอดภัยของเมนู ระบบจะยังไม่ถือว่าข้อมูลวัตถุดิบหรือสารก่อภูมิแพ้ของอาหารตัวอย่างได้รับการตรวจสอบแล้ว</p>
      </section>
    </div>
  </main>;
}
