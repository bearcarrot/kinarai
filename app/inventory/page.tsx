import { RadixSelect } from "@/components/ui/radix-select";
import { Combobox } from "@/components/ui/combobox";
import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import { ArrowLeft, Package, Plus, Trash2 } from "lucide-react";
export const dynamic = "force-dynamic";
async function context() {
 const supabase=await createClient(); const user = await getCurrentUser(supabase);
 if(!user) redirect("/login");
 const {data:membership}=await supabase.from("household_members").select("household_id").eq("user_id",user.id).limit(1).maybeSingle();
 if(!membership) redirect("/account?message=กรุณาสร้างครัวเรือนก่อน");
 const {data:household}=await supabase.from("households").select("id,name").eq("id",membership.household_id).maybeSingle();
 if(!household) redirect("/account"); return {supabase,user,household};
}
export default async function InventoryPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string; q?: string; page?: string }> }){
 const {supabase,household}=await context();
 const params=await searchParams;
 const query=(params.q??"").trim().slice(0,80);
 const page=Math.max(1,Number.parseInt(params.page??"1",10)||1);
 const pageSize=30;
 const savedMessages:Record<string,string>={added:"เพิ่มวัตถุดิบแล้ว",updated:"อัปเดตจำนวนคงเหลือแล้ว",removed:"ลบวัตถุดิบแล้ว"};
 const savedMessage=params.saved?savedMessages[params.saved]:null;
 let itemsQuery=supabase.from("household_inventory").select("id,label,quantity,unit,best_before",{count:"exact"}).eq("household_id",household.id).order("best_before",{ascending:true,nullsFirst:false});
 if(query) itemsQuery=itemsQuery.ilike("label",`%${query}%`);
 itemsQuery=itemsQuery.range((page-1)*pageSize,page*pageSize-1);
 const [itemsResult,ingredientsResult]=await Promise.all([
  itemsQuery,
  supabase.from("ingredients").select("id,name").eq("is_active",true).order("name").limit(300)
 ]);
 const items=itemsResult.data??[],ingredients=ingredientsResult.data??[];
 const totalItems=itemsResult.count??0,totalPages=Math.max(1,Math.ceil(totalItems/pageSize));
 async function addItem(formData:FormData){
  "use server"; const {supabase,user,household}=await context();
  const ingredientId=String(formData.get("ingredient_id")??""); const labelInput=String(formData.get("label")??"").trim().slice(0,120);
  const quantity=Number(formData.get("quantity")); const unit=String(formData.get("unit")??"").trim().slice(0,24);
  const bestBefore=String(formData.get("best_before")??"");
  if((!labelInput&&!/^[0-9a-f-]{36}$/i.test(ingredientId))||!Number.isFinite(quantity)||quantity<0||(bestBefore&&!/^\d{4}-\d{2}-\d{2}$/.test(bestBefore))) redirect("/inventory?error=ข้อมูลไม่ถูกต้อง");
  let label=labelInput, linkedId:string|null=null;
  if(ingredientId&&/^[0-9a-f-]{36}$/i.test(ingredientId)){const {data:ingredient}=await supabase.from("ingredients").select("id,name").eq("id",ingredientId).maybeSingle();if(!ingredient)redirect("/inventory?error=ไม่พบวัตถุดิบ");linkedId=ingredient.id;label=label||ingredient.name;}
  const {error}=await supabase.from("household_inventory").insert({household_id:household.id,ingredient_id:linkedId,label,quantity,unit:unit||null,best_before:bestBefore||null,created_by:user.id});
  if(error)redirect("/inventory?error=บันทึกไม่สำเร็จ"); revalidatePath("/inventory"); redirect("/inventory?saved=added");
 }
 async function updateQuantity(formData:FormData){
  "use server";const {supabase,household}=await context();const id=String(formData.get("id")??"");const quantity=Number(formData.get("quantity"));
  if(!/^[0-9a-f-]{36}$/i.test(id)||!Number.isFinite(quantity)||quantity<0)redirect("/inventory?error=จำนวนไม่ถูกต้อง");
  const {error}=await supabase.from("household_inventory").update({quantity,updated_at:new Date().toISOString()}).eq("id",id).eq("household_id",household.id);
  if(error)redirect("/inventory?error=อัปเดตไม่สำเร็จ");revalidatePath("/inventory");redirect("/inventory?saved=updated");
 }
 async function removeItem(formData:FormData){
  "use server";const {supabase,household}=await context();const id=String(formData.get("id")??"");
  if(!/^[0-9a-f-]{36}$/i.test(id))redirect("/inventory?error=ข้อมูลไม่ถูกต้อง");
  const {error}=await supabase.from("household_inventory").delete().eq("id",id).eq("household_id",household.id);
  if(error)redirect("/inventory?error=ลบไม่สำเร็จ");revalidatePath("/inventory");redirect("/inventory?saved=removed");
 }
 const today=new Date().toISOString().slice(0,10);
 return <main className="min-h-screen bg-[#fff9f2] px-4 py-8 text-[#27231f] sm:px-6"><div className="mx-auto max-w-4xl space-y-6">
  <header><Link href="/workspace" className="inline-flex items-center gap-2 text-sm font-semibold text-[#b65b3f]"><ArrowLeft size={16}/> กลับ Workspace</Link><p className="mt-5 text-xs font-bold tracking-[.16em] text-[#c17c61]">HOUSEHOLD INVENTORY</p><h1 className="mt-2 text-3xl font-extrabold">วัตถุดิบในบ้าน</h1><p className="mt-1 text-sm text-[#81776c]">{household.name} · แชร์สต็อกระหว่างสมาชิกทั้งสองคน</p></header>
  {params.error&&<p role="alert" className="rounded-xl bg-[#fff0e8] p-3 text-sm text-[#a34f38]">{params.error}</p>}{savedMessage&&<p role="status" className="rounded-xl bg-[#e9efe4] p-3 text-sm text-[#526b53]">{savedMessage}</p>}
  <section className="rounded-2xl border border-[#eee5d9] bg-white p-5"><h2 className="flex items-center gap-2 text-lg font-extrabold"><Plus size={18}/> เพิ่มวัตถุดิบ</h2><form action={addItem} className="mt-4 grid gap-3 sm:grid-cols-2">
   <label className="text-sm font-semibold">เลือกวัตถุดิบ<Combobox name="ingredient_id" defaultValue="" placeholder="ไม่เลือก / กรอกเอง" searchPlaceholder="ค้นหาวัตถุดิบ…" options={ingredients.map(i=>({value:i.id,label:i.name}))} className="mt-1 min-h-11 w-full rounded-xl border border-[#eaded2] bg-white px-3 text-base"/></label>
   <label className="text-sm font-semibold">ชื่อ (กรณีกรอกเอง)<input name="label" maxLength={120} className="mt-1 min-h-11 w-full rounded-xl border border-[#eaded2] px-3 text-base" placeholder="เช่น ผักสด"/></label>
   <label className="text-sm font-semibold">จำนวน<input name="quantity" type="number" min="0" step="0.01" required defaultValue="1" className="mt-1 min-h-11 w-full rounded-xl border border-[#eaded2] px-3 text-base"/></label>
   <label className="text-sm font-semibold">หน่วย<input name="unit" maxLength={24} className="mt-1 min-h-11 w-full rounded-xl border border-[#eaded2] px-3 text-base" placeholder="กรัม, ชิ้น, ขวด"/></label>
   <label className="text-sm font-semibold sm:col-span-2">วันหมดอายุ (ถ้ามี)<input name="best_before" type="date" className="mt-1 min-h-11 w-full rounded-xl border border-[#eaded2] px-3 text-base"/></label>
   <button className="min-h-12 rounded-full bg-[#e86f51] px-5 text-sm font-bold text-white sm:col-span-2">บันทึกสต็อก</button>
  </form></section>
  <section className="rounded-2xl border border-[#eee5d9] bg-white p-5"><div className="flex items-center justify-between"><h2 className="flex items-center gap-2 text-lg font-extrabold"><Package size={19}/> สต็อกครัวเรือน</h2><span className="text-xs text-[#81776c]">{totalItems} รายการ</span></div>
   <form method="get" className="mt-4 flex flex-col gap-2 sm:flex-row"><input type="search" name="q" defaultValue={query} maxLength={80} placeholder="ค้นหาวัตถุดิบในสต็อก..." aria-label="ค้นหาวัตถุดิบในสต็อก" className="min-h-11 min-w-0 flex-1 rounded-xl border border-[#eaded2] bg-white px-3 text-base"/><button className="min-h-11 rounded-xl bg-[#64866b] px-5 text-sm font-bold text-white">ค้นหา</button>{query&&<Link href="/inventory" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[#eaded2] px-4 text-sm font-semibold">ล้าง</Link>}</form>
   <p className="mt-2 text-xs text-[#81776c]">หน้า {page} / {totalPages}</p>
   <div className="mt-4 space-y-3">{items.map(item=><div key={item.id} className="grid gap-3 rounded-xl bg-[#fff9f2] p-4 sm:grid-cols-[1fr_auto] sm:items-center"><div><b>{item.label}</b><p className="mt-1 text-xs text-[#81776c]">{item.quantity} {item.unit??""}{item.best_before?" · หมดอายุ "+item.best_before:""}</p>{item.best_before&&item.best_before<today&&<p className="mt-1 text-xs font-semibold text-[#b65b3f]">เลยวันหมดอายุที่บันทึกไว้</p>}</div><div className="flex items-center gap-2"><form action={updateQuantity} className="flex items-center gap-2"><input type="hidden" name="id" value={item.id}/><input name="quantity" type="number" min="0" step="0.01" defaultValue={item.quantity} aria-label={"จำนวน "+item.label} className="min-h-10 w-24 rounded-lg border border-[#eaded2] bg-white px-2 text-base"/><button className="min-h-10 rounded-lg bg-[#64866b] px-3 text-xs font-bold text-white">อัปเดต</button></form><form action={removeItem}><input type="hidden" name="id" value={item.id}/><button aria-label={"ลบ "+item.label} className="grid size-10 place-items-center rounded-lg border border-[#eaded2] bg-white text-[#b65b3f]"><Trash2 size={16}/></button></form></div></div>)}{items.length===0&&<p className="rounded-xl bg-[#fff9f2] p-5 text-sm text-[#81776c]">{query ? "ไม่พบวัตถุดิบที่ตรงกับคำค้น" : "ยังไม่มีวัตถุดิบ เพิ่มสต็อกเพื่อให้ระบบหักของที่มีอยู่จาก Shopping List ได้"}</p>}</div>
   {totalPages>1&&<nav aria-label="แบ่งหน้าสต็อก" className="mt-5 flex items-center justify-between gap-3 border-t border-[#eee5d9] pt-4">{page>1?<Link href={`/inventory?q=${encodeURIComponent(query)}&page=${page-1}`} className="inline-flex min-h-11 items-center rounded-full border border-[#eaded2] px-4 text-sm font-semibold">หน้าก่อน</Link>:<span/>}<span className="text-xs text-[#81776c]">{page} / {totalPages}</span>{page<totalPages?<Link href={`/inventory?q=${encodeURIComponent(query)}&page=${page+1}`} className="inline-flex min-h-11 items-center rounded-full border border-[#eaded2] px-4 text-sm font-semibold">หน้าถัดไป</Link>:<span/>}</nav>}
  </section>
 </div></main>;
}
