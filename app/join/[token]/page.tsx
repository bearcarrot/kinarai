import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { redeemHouseholdInvite } from "../actions";

export const dynamic = "force-dynamic";

const messages: Record<string, string> = {
  invalid: "ลิงก์เชิญไม่ถูกต้อง",
  full: "ครัวเรือนนี้มีสมาชิกครบ 2 คนแล้ว",
  member: "คุณเป็นสมาชิกครัวเรือนนี้อยู่แล้ว",
  other_household: "บัญชีนี้มีครัวเรือนอยู่แล้ว จึงไม่สามารถเข้าร่วมอีกครัวเรือนได้",
  expired: "ลิงก์เชิญหมดอายุหรือถูกใช้ไปแล้ว",
};

export default async function JoinHouseholdPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { token } = await params;
  const { error } = await searchParams;
  const validToken = /^[A-Za-z0-9_-]{43}$/.test(token);
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  return (
    <main className="grid min-h-screen place-items-center bg-[#fff9f2] px-4 py-10 text-[#27231f]">
      <section className="w-full max-w-md rounded-[28px] border border-[#eee5d9] bg-white p-7 text-center shadow-sm">
        <p className="text-xs font-bold tracking-[.16em] text-[#c17c61]">KINARAID HOUSEHOLD</p>
        <h1 className="mt-3 text-2xl font-extrabold">เข้าร่วมครัวเรือน</h1>
        <p className="mt-2 text-sm leading-6 text-[#81776c]">ร่วมแชร์ความชอบอาหาร วางแผนมื้ออาหาร และจัดการงบประมาณกับสมาชิกในบ้าน</p>
        {error && <p role="alert" className="mt-4 rounded-xl bg-[#fff0e8] p-3 text-sm text-[#bd5a40]">{messages[error] ?? "ไม่สามารถใช้ลิงก์เชิญนี้ได้"}</p>}
        {!validToken ? (
          <p className="mt-5 rounded-xl bg-[#fff0e8] p-3 text-sm text-[#bd5a40]">ลิงก์เชิญไม่ถูกต้อง</p>
        ) : user ? (
          <form action={redeemHouseholdInvite} className="mt-6">
            <input type="hidden" name="token" value={token}/>
            <p className="text-xs text-[#81776c]">เข้าสู่ระบบเป็น {user.email}</p>
            <button className="mt-4 min-h-12 w-full rounded-full bg-[#e86f51] px-5 font-bold text-white">เข้าร่วมครัวเรือน</button>
          </form>
        ) : (
          <div className="mt-6 rounded-xl bg-[#fff9f2] p-4">
            <p className="text-sm">กรุณาเข้าสู่ระบบก่อน แล้วเปิดลิงก์เชิญนี้อีกครั้ง</p>
            <Link href="/login" className="mt-3 inline-flex min-h-11 items-center rounded-full bg-[#e86f51] px-5 font-bold text-white">เข้าสู่ระบบ</Link>
          </div>
        )}
        <Link href="/" className="mt-6 inline-block text-sm font-semibold text-[#64866b]">กลับหน้าแรก</Link>
      </section>
    </main>
  );
}
