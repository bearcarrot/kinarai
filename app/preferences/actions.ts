"use server";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
type Result<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };
async function context() {
 const supabase=await createClient(); const user=await getCurrentUser(supabase);
 if(!user) return {error:"กรุณาเข้าสู่ระบบใหม่"};
 const {data:membership}=await supabase.from("household_members").select("household_id").eq("user_id",user.id).limit(1).maybeSingle();
 if(!membership) return {error:"ไม่พบครัวเรือนของบัญชีนี้"};
 return {supabase,user,householdId:membership.household_id};
}
export async function savePreference(foodId:string, preference:string):Promise<Result> {
 if(!/^[0-9a-f-]{36}$/i.test(foodId)||!["love","like","neutral","dislike","never"].includes(preference)) return {ok:false,error:"ข้อมูลไม่ถูกต้อง"};
 const ctx=await context(); if ("error" in ctx && typeof ctx.error === "string") return {ok:false,error:ctx.error};
 const {error}=await ctx.supabase.from("food_preferences").upsert({household_id:ctx.householdId,user_id:ctx.user.id,food_id:foodId,preference,updated_at:new Date().toISOString()},{onConflict:"user_id,food_id"});
 return error?{ok:false,error:"บันทึกความชอบไม่สำเร็จ"}:{ok:true};
}
export async function addRestriction(input:{type:string;value:string;severity:string}):Promise<Result<{id:string;type:string;value:string;severity:string}>> {
 const type=input.type, value=input.value.trim().slice(0,100), severity=input.severity;
 if(!["allergy","dietary"].includes(type)||!value||!["strict","moderate","preference"].includes(severity)) return {ok:false,error:"ข้อมูลข้อจำกัดไม่ถูกต้อง"};
 const ctx=await context(); if ("error" in ctx && typeof ctx.error === "string") return {ok:false,error:ctx.error};
 const {data,error}=await ctx.supabase.from("food_restrictions").insert({household_id:ctx.householdId,user_id:ctx.user.id,restriction_type:type,value,severity}).select("id").single();
 return error||!data?{ok:false,error:"บันทึกข้อจำกัดไม่สำเร็จ"}:{ok:true,data:{id:data.id,type,value,severity}};
}
export async function removeRestriction(id:string):Promise<Result> {
 if(!/^[0-9a-f-]{36}$/i.test(id)) return {ok:false,error:"ข้อมูลไม่ถูกต้อง"};
 const ctx=await context(); if ("error" in ctx && typeof ctx.error === "string") return {ok:false,error:ctx.error};
 const {error}=await ctx.supabase.from("food_restrictions").delete().eq("id",id).eq("household_id",ctx.householdId).eq("user_id",ctx.user.id);
 return error?{ok:false,error:"ลบข้อจำกัดไม่สำเร็จ"}:{ok:true};
}
