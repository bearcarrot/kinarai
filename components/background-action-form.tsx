"use client";
import {useState,useTransition,type FormEvent, type ReactNode} from "react";
type ActionResult={ok:boolean;error?:string;message?:string};
type Props={action:(formData:FormData)=>Promise<ActionResult>;className?:string;children:ReactNode};
const messages:Record<string,string>={plan:"สร้างแผนอาหารแล้ว",meal:"เพิ่มมื้ออาหารแล้ว",room:"สร้าง Decision Room แล้ว",vote:"บันทึกผลโหวตแล้ว",budget:"บันทึกงบประมาณแล้ว",expense:"บันทึกค่าใช้จ่ายแล้ว",list:"สร้าง Shopping List แล้ว",item:"อัปเดตรายการซื้อของแล้ว","meal-status":"อัปเดตสถานะมื้ออาหารแล้ว",generated:"เติมมื้อที่ว่างในแผนแล้ว",decision:"ยืนยันเมนูร่วมกันแล้ว","shopping-list":"สร้าง Shopping List แล้ว","inventory-covers-plan":"วัตถุดิบในสต็อกเพียงพอ ไม่ต้องซื้อเพิ่ม","plan-already-filled":"แผนนี้มีมื้ออาหารครบแล้ว"};
export function BackgroundActionForm({action,className="",children}:Props){
 const [pending,startTransition]=useTransition();const [message,setMessage]=useState("");
 function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();const form=event.currentTarget;const data=new FormData(form);const submitter=(event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement|null;
  if(submitter?.name)data.set(submitter.name,submitter.value);
  setMessage("กำลังบันทึก…");
  startTransition(async()=>{try{const result=await action(data);setMessage(result.ok?(messages[result.message??""]??"บันทึกแล้ว"):(result.error??"บันทึกไม่สำเร็จ"));}catch{setMessage("บันทึกไม่สำเร็จ กรุณาลองอีกครั้ง");}});
 }
 return <div className="min-w-0"><form onSubmit={submit} className={className}><fieldset disabled={pending} className="contents">{children}</fieldset></form>{message&&<p role="status" aria-live="polite" className={`mt-2 text-xs ${message.startsWith("บันทึกไม่สำเร็จ")||message.includes("ไม่ถูกต้อง")||message.includes("ไม่สำเร็จ")?"text-[#a34f38]":"text-[#64866b]"}`}>{message}</p>}</div>;
}
