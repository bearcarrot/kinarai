import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import { AIAssistant } from "@/components/ai-assistant";
import { ArrowLeft, ShieldCheck } from "lucide-react";
export const dynamic = "force-dynamic";
export default async function AssistantPage(){
 const supabase=await createClient();const user = await getCurrentUser(supabase);if(!user)redirect("/login");
 const {data:membership}=await supabase.from("household_members").select("household_id").eq("user_id",user.id).limit(1).maybeSingle();
 if(!membership)redirect("/account?message=กรุณาสร้างครัวเรือนก่อน");
 const {data:household}=await supabase.from("households").select("name").eq("id",membership.household_id).maybeSingle();
 return <main className="min-h-screen bg-[#fff9f2] px-4 py-8 text-[#27231f] sm:px-6"><div className="mx-auto max-w-4xl space-y-5">
  <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-[#b65b3f]"><ArrowLeft size={16}/> กลับหน้าหลัก</Link>
  <header><p className="text-xs font-bold tracking-[.16em] text-[#c17c61]">AI MEAL ASSISTANT</p><h1 className="mt-2 text-3xl font-extrabold">Kinaraid AI</h1><p className="mt-1 text-sm text-[#81776c]">{household?.name??"ครัวเรือน"} · Gemini Live</p></header>
  <AIAssistant/>
  <p className="flex items-start gap-2 rounded-xl bg-white p-4 text-xs leading-5 text-[#81776c]"><ShieldCheck size={16} className="mt-0.5 shrink-0 text-[#64866b]"/> AI ใช้ข้อมูลข้อจำกัดและเมนูที่ผ่านการตรวจสอบจากครัวเรือนนี้เท่านั้น ไม่สามารถยืนยันการปนเปื้อนข้ามหรือส่วนผสมจริงจากร้านอาหารได้ ระบบสุ่มและการกรองสารก่อภูมิแพ้ยังทำงานได้แม้ไม่มี AI</p>
 </div></main>;
}
