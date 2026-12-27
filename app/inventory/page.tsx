import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient,getCurrentUser} from "@/lib/supabase/server";
import {InventoryManager} from "@/components/inventory-manager";
import {ArrowLeft} from "lucide-react";
export const dynamic="force-dynamic";
export default async function InventoryPage({searchParams}:{searchParams:Promise<{q?:string;page?:string}>}){
 const params=await searchParams,query=(params.q??"").trim().slice(0,80),page=Math.max(1,Number.parseInt(params.page??"1",10)||1),pageSize=30;
 const supabase=await createClient(),user=await getCurrentUser(supabase);if(!user)redirect("/login");
 const {data:membership}=await supabase.from("household_members").select("household_id").eq("user_id",user.id).limit(1).maybeSingle();if(!membership)redirect("/account?message=กรุณาสร้างครัวเรือนก่อน");
 const {data:household}=await supabase.from("households").select("id,name").eq("id",membership.household_id).maybeSingle();if(!household)redirect("/account");
 let iq=supabase.from("household_inventory").select("id,label,quantity,unit,best_before",{count:"exact"}).eq("household_id",household.id).order("best_before",{ascending:true,nullsFirst:false});if(query)iq=iq.ilike("label",`%${query}%`);iq=iq.range((page-1)*pageSize,page*pageSize-1);
 const [ir,gr]=await Promise.all([iq,supabase.from("ingredients").select("id,name").eq("is_active",true).order("name").limit(300)]);
 const total=ir.count??0,totalPages=Math.max(1,Math.ceil(total/pageSize));
 return <main className="min-h-screen bg-[#fff9f2] px-4 py-8 text-[#27231f] sm:px-6"><div className="mx-auto max-w-4xl space-y-6"><header><Link href="/workspace" className="inline-flex items-center gap-2 text-sm font-semibold text-[#b65b3f]"><ArrowLeft size={16}/> กลับ Workspace</Link><p className="mt-5 text-xs font-bold tracking-[.16em] text-[#c17c61]">HOUSEHOLD INVENTORY</p><h1 className="mt-2 text-3xl font-extrabold">วัตถุดิบในบ้าน</h1><p className="mt-1 text-sm text-[#81776c]">{household.name} · แชร์สต็อกระหว่างสมาชิกทั้งสองคน</p></header><InventoryManager initialItems={ir.data??[]} ingredients={gr.data??[]} query={query} page={page} totalPages={totalPages} totalItems={total}/></div></main>;
}
