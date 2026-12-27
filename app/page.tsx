import Link from "next/link";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import { ArrowRight, CalendarDays, ChefHat, Compass, Heart, MapPin, MessageCircle, Package, ShieldCheck, Wallet } from "lucide-react";

export const dynamic = "force-dynamic";

const primaryLink = "inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#e86f51] px-6 text-sm font-bold text-white transition hover:bg-[#d85e43]";
const secondaryLink = "inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-[#eaded2] bg-white px-5 text-sm font-semibold text-[#675c52] transition hover:border-[#e86f51]";

export default async function HomePage() {
  const supabase = await createClient();
  const user = await getCurrentUser(supabase);

  if (!user) {
    return (
      <main className="min-h-screen bg-[#fff9f2] px-4 py-8 text-[#27231f] sm:px-6">
        <div className="mx-auto flex min-h-[85vh] max-w-5xl flex-col justify-center">
          <Link href="/" className="flex w-fit items-center gap-3">
            <span className="grid size-12 place-items-center rounded-2xl bg-[#e86f51] text-white"><ChefHat size={26}/></span>
            <span className="text-2xl font-extrabold">Kinaraid<span className="text-[#e86f51]">.</span></span>
          </Link>
          <p className="mt-12 text-xs font-bold tracking-[.18em] text-[#c17c61]">LESS THINKING. MORE EATING.</p>
          <h1 className="mt-3 max-w-3xl text-4xl font-extrabold leading-tight sm:text-6xl">กินอะไรดี<br/><span className="text-[#e86f51]">เลือกด้วยกันได้ง่ายขึ้น</span></h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-[#81776c]">พื้นที่สำหรับสองคนในการจัดการความชอบอาหาร วางแผนมื้อ ตัดสินใจร่วมกัน และติดตามงบประมาณ โดยใช้ข้อมูลอาหารที่ผ่านการตรวจสอบเท่านั้น</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/login" className={primaryLink}>เริ่มใช้งาน <ArrowRight size={16}/></Link>
            <Link href="/restaurants" className={secondaryLink}>ค้นหาร้านอาหาร <MapPin size={16}/></Link>
          </div>
          <div className="mt-14 grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-[#eee5d9] bg-white p-5"><Heart className="text-[#e86f51]"/><b className="mt-3 block">ความชอบของทั้งคู่</b><p className="mt-1 text-sm text-[#81776c]">แยกความชอบส่วนตัวและข้อจำกัดอาหาร</p></div>
            <div className="rounded-2xl border border-[#eee5d9] bg-white p-5"><CalendarDays className="text-[#64866b]"/><b className="mt-3 block">วางแผนมื้ออาหาร</b><p className="mt-1 text-sm text-[#81776c]">จัดตารางและติดตามค่าใช้จ่ายร่วมกัน</p></div>
            <div className="rounded-2xl border border-[#eee5d9] bg-white p-5"><ShieldCheck className="text-[#c17c61]"/><b className="mt-3 block">ข้อมูลที่ตรวจสอบได้</b><p className="mt-1 text-sm text-[#81776c]">ไม่สุ่มใช้ข้อมูลเมนูที่ยังไม่ผ่านการตรวจสอบ</p></div>
          </div>
        </div>
      </main>
    );
  }

  const { data: membership } = await supabase.from("household_members")
    .select("household_id,role").eq("user_id", user.id).limit(1).maybeSingle();

  if (!membership) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#fff9f2] px-4 py-10 text-[#27231f]">
        <section className="w-full max-w-xl rounded-[28px] border border-[#eee5d9] bg-white p-7 sm:p-9">
          <p className="text-xs font-bold tracking-[.16em] text-[#c17c61]">WELCOME TO KINARAID</p>
          <h1 className="mt-3 text-3xl font-extrabold">สร้างโต๊ะอาหารของคุณ</h1>
          <p className="mt-3 text-sm leading-6 text-[#81776c]">สร้างครัวเรือนเพื่อบันทึกความชอบอาหารและแชร์การตัดสินใจกับอีกคน</p>
          <div className="mt-6 flex flex-wrap gap-3"><Link href="/account" className={primaryLink}>ตั้งค่าครัวเรือน <ArrowRight size={16}/></Link><Link href="/restaurants" className={secondaryLink}>ค้นหาร้านอาหาร <MapPin size={16}/></Link></div>
        </section>
      </main>
    );
  }

  const [householdResult, memberCountResult, foodCountResult, plansResult, roomsResult] = await Promise.all([
    supabase.from("households").select("id,name").eq("id", membership.household_id).maybeSingle(),
    supabase.from("household_members").select("user_id", { count: "exact", head: true }).eq("household_id", membership.household_id),
    supabase.from("foods").select("id", { count: "exact", head: true }).eq("is_active", true).eq("data_status", "verified").eq("ingredients_verified", true).not("source_url", "is", null).not("verified_at", "is", null).not("ingredients_verified_at", "is", null),
    supabase.from("meal_plans").select("id,title,start_date,end_date,status").eq("household_id", membership.household_id).in("status", ["draft","active"]).order("start_date").limit(3),
    supabase.from("decision_rooms").select("id", { count: "exact", head: true }).eq("household_id", membership.household_id).eq("status", "open"),
  ]);
  const household = householdResult.data;
  const memberCount = memberCountResult.count ?? 0;
  const verifiedFoodCount = foodCountResult.count ?? 0;
  const plans = plansResult.data ?? [];
  const openRooms = roomsResult.count ?? 0;

  if (!household) {
    return <main className="min-h-screen bg-[#fff9f2] p-8 text-[#27231f]"><p>ไม่พบข้อมูลครัวเรือน</p><Link href="/account" className="text-[#c55b42] underline">กลับไปตั้งค่าบัญชี</Link></main>;
  }

  return (
    <main className="min-h-screen bg-[#fff9f2] px-4 py-8 text-[#27231f] sm:px-6">
      <div className="mx-auto max-w-6xl space-y-8">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3"><span className="grid size-11 place-items-center rounded-2xl bg-[#e86f51] text-white"><ChefHat size={24}/></span><span className="text-2xl font-extrabold">Kinaraid<span className="text-[#e86f51]">.</span></span></Link>
          <div className="flex flex-wrap gap-2"><Link href="/preferences" className={secondaryLink}>ความชอบ</Link><Link href="/account" className={secondaryLink}>บัญชี</Link></div>
        </header>
        <section className="rounded-[28px] bg-[#302820] p-7 text-white sm:p-10">
          <p className="text-xs font-bold tracking-[.16em] text-[#f0b08c]">YOUR TABLE</p>
          <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">{household.name}</h1>
          <p className="mt-2 text-sm text-white/70">โต๊ะอาหารร่วมกัน · {memberCount} / 2 สมาชิก</p>
          <div className="mt-7 flex flex-wrap gap-3"><Link href="/smart-random" className={primaryLink}>สุ่มเมนูที่ตรวจสอบแล้ว <ArrowRight size={16}/></Link><Link href="/workspace" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/25 px-5 text-sm font-semibold text-white">เปิด Workspace <CalendarDays size={16}/></Link></div>
        </section>
        <section className="grid gap-3 sm:grid-cols-3">
          <article className="rounded-2xl border border-[#eee5d9] bg-white p-5"><ShieldCheck className="text-[#64866b]"/><p className="mt-3 text-sm text-[#81776c]">เมนูที่ผ่านการตรวจข้อมูล</p><p className="mt-1 text-3xl font-extrabold">{foodCountResult.error ? "—" : verifiedFoodCount}</p><p className="mt-1 text-xs text-[#958a7f]">ต้องผ่านการตรวจแหล่งที่มาและส่วนผสม</p></article>
          <article className="rounded-2xl border border-[#eee5d9] bg-white p-5"><Compass className="text-[#e86f51]"/><p className="mt-3 text-sm text-[#81776c]">ห้องตัดสินใจที่เปิดอยู่</p><p className="mt-1 text-3xl font-extrabold">{roomsResult.error ? "—" : openRooms}</p><Link href="/workspace" className="mt-1 inline-block text-xs font-semibold text-[#c55b42]">ไปที่ Decision Room</Link></article>
          <article className="rounded-2xl border border-[#eee5d9] bg-white p-5"><Wallet className="text-[#c17c61]"/><p className="mt-3 text-sm text-[#81776c]">สมาชิกในครัวเรือน</p><p className="mt-1 text-3xl font-extrabold">{memberCount} / 2</p><Link href="/account" className="mt-1 inline-block text-xs font-semibold text-[#c55b42]">จัดการสมาชิก</Link></article>
        </section>
        <section className="grid gap-6 lg:grid-cols-[1fr_300px]">
          <article className="rounded-2xl border border-[#eee5d9] bg-white p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3"><div><h2 className="text-xl font-extrabold">แผนอาหารของเรา</h2><p className="mt-1 text-sm text-[#81776c]">แผนที่กำลังใช้งานและกำลังร่าง</p></div><Link href="/workspace" className="text-sm font-bold text-[#c55b42]">ดูทั้งหมด</Link></div>
            <div className="mt-4 space-y-3">{plans.map((plan) => <div key={plan.id} className="rounded-xl bg-[#fff9f2] p-4"><b>{plan.title}</b><p className="mt-1 text-xs text-[#81776c]">{plan.start_date} – {plan.end_date} · {plan.status}</p></div>)}{plans.length===0 && <p className="rounded-xl bg-[#fff9f2] p-4 text-sm text-[#81776c]">ยังไม่มีแผนอาหาร เริ่มวางแผนมื้อแรกได้ใน Workspace</p>}</div>
          </article>
          <aside className="space-y-3">
            <Link href="/preferences" className="flex min-h-16 items-center gap-3 rounded-2xl border border-[#eee5d9] bg-white p-4"><Heart className="text-[#e86f51]"/><span><b className="block text-sm">ความชอบและข้อจำกัด</b><small className="text-xs text-[#81776c]">แยกข้อมูลตามสมาชิก</small></span></Link>
            <Link href="/restaurants" className="flex min-h-16 items-center gap-3 rounded-2xl border border-[#eee5d9] bg-white p-4"><MapPin className="text-[#64866b]"/><span><b className="block text-sm">ค้นหาร้านอาหาร</b><small className="text-xs text-[#81776c]">เปิดผลค้นหาจาก Google Maps</small></span></Link><Link href="/assistant" className="flex min-h-16 items-center gap-3 rounded-2xl border border-[#eee5d9] bg-white p-4"><MessageCircle className="text-[#c17c61]"/><span><b className="block text-sm">Kinaraid AI</b><small className="text-xs text-[#81776c]">ผู้ช่วยสนทนาเรื่องอาหาร</small></span></Link><Link href="/inventory" className="flex min-h-16 items-center gap-3 rounded-2xl border border-[#eee5d9] bg-white p-4"><Package className="text-[#64866b]"/><span><b className="block text-sm">วัตถุดิบในบ้าน</b><small className="text-xs text-[#81776c]">จัดการสต็อกครัวเรือน</small></span></Link>
            <Link href="/workspace" className="flex min-h-16 items-center gap-3 rounded-2xl border border-[#eee5d9] bg-white p-4"><CalendarDays className="text-[#c17c61]"/><span><b className="block text-sm">งบและรายการซื้อของ</b><small className="text-xs text-[#81776c]">จัดการใน Workspace</small></span></Link>
          </aside>
        </section>
      </div>
    </main>
  );
}
