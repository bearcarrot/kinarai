"use server";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
type Result<T = undefined> = {ok:true;data?:T}|{ok:false;error:string};
async function context(){
 const supabase=await createClient();const user=await getCurrentUser(supabase);if(!user)return {error:"กรุณาเข้าสู่ระบบใหม่"};
 const {data:membership}=await supabase.from("household_members").select("household_id").eq("user_id",user.id).limit(1).maybeSingle();
 if(!membership)return {error:"ไม่พบครัวเรือนของบัญชีนี้"};return {supabase,user,householdId:membership.household_id};
}
export async function addInventoryItem(input:{ingredientId:string;label:string;quantity:number;unit:string;bestBefore:string}):Promise<Result<{id:string;label:string;quantity:number;unit:string|null;best_before:string|null}>>{
 const ingredientId=input.ingredientId, labelInput=input.label.trim().slice(0,120), quantity=Number(input.quantity), unit=input.unit.trim().slice(0,24), bestBefore=input.bestBefore;
 if((!labelInput&&!/^[0-9a-f-]{36}$/i.test(ingredientId))||!Number.isFinite(quantity)||quantity<0||(bestBefore&&!/^\d{4}-\d{2}-\d{2}$/.test(bestBefore)))return {ok:false,error:"ข้อมูลวัตถุดิบไม่ถูกต้อง"};
 const ctx=await context();if ("error" in ctx && typeof ctx.error === "string") return {ok:false,error:ctx.error};
 let label=labelInput,linkedId:string|null=null;
 if(ingredientId&&/^[0-9a-f-]{36}$/i.test(ingredientId)){const {data}=await ctx.supabase.from("ingredients").select("id,name").eq("id",ingredientId).maybeSingle();if(!data)return {ok:false,error:"ไม่พบวัตถุดิบ"};linkedId=data.id;label=label||data.name;}
 const {data,error}=await ctx.supabase.from("household_inventory").insert({household_id:ctx.householdId,ingredient_id:linkedId,label,quantity,unit:unit||null,best_before:bestBefore||null,created_by:ctx.user.id}).select("id,label,quantity,unit,best_before").single();
 return error||!data?{ok:false,error:"เพิ่มวัตถุดิบไม่สำเร็จ"}:{ok:true,data};
}
export async function updateInventoryQuantity(id:string,quantity:number):Promise<Result>{
 if(!/^[0-9a-f-]{36}$/i.test(id)||!Number.isFinite(quantity)||quantity<0)return {ok:false,error:"จำนวนไม่ถูกต้อง"};
 const ctx=await context();if ("error" in ctx && typeof ctx.error === "string") return {ok:false,error:ctx.error};
 const {error}=await ctx.supabase.from("household_inventory").update({quantity,updated_at:new Date().toISOString()}).eq("id",id).eq("household_id",ctx.householdId);
 return error?{ok:false,error:"อัปเดตจำนวนไม่สำเร็จ"}:{ok:true};
}
export async function removeInventoryItem(id:string):Promise<Result>{
 if(!/^[0-9a-f-]{36}$/i.test(id))return {ok:false,error:"ข้อมูลไม่ถูกต้อง"};
 const ctx=await context();if ("error" in ctx && typeof ctx.error === "string") return {ok:false,error:ctx.error};
 const {error}=await ctx.supabase.from("household_inventory").delete().eq("id",id).eq("household_id",ctx.householdId);
 return error?{ok:false,error:"ลบวัตถุดิบไม่สำเร็จ"}:{ok:true};
}
