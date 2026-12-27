import Link from "next/link";
import { login, signup } from "./actions";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ message?: string }> }) {
  const { message } = await searchParams;
  return (
    <main className="grid min-h-screen place-items-center bg-[#fff9f2] px-4 py-10 text-[#27231f]">
      <section className="w-full max-w-md rounded-[28px] border border-[#eee5d9] bg-white p-7 shadow-sm sm:p-9">
        <Link href="/" className="text-sm font-bold text-[#c55b42]">← กลับหน้าหลัก</Link>
        <div className="mt-7 flex items-center gap-3"><span className="grid size-12 place-items-center rounded-2xl bg-[#e86f51] text-xl font-extrabold text-white">ก</span><div><p className="text-2xl font-extrabold">Kinaraid<span className="text-[#e86f51]">.</span></p><p className="text-xs text-[#81776c]">Less Thinking. More Eating.</p></div></div>
        <h1 className="mt-8 text-2xl font-extrabold">เข้าสู่พื้นที่ของเรา</h1>
        <p className="mt-2 text-sm leading-6 text-[#81776c]">สร้างบัญชีหรือเข้าสู่ระบบเพื่อเริ่มบันทึกความชอบและวางแผนอาหารร่วมกัน</p>
        {message && <p role="status" className="mt-4 rounded-xl bg-[#fff4e8] p-3 text-sm text-[#8d5639]">{message}</p>}
        <form className="mt-6 space-y-4">
          <label className="block text-sm font-semibold">ชื่อที่ใช้แสดง<input name="displayName" autoComplete="name" maxLength={60} className="mt-2 h-12 w-full rounded-xl border border-[#eee5d9] px-4 outline-none focus:border-[#e86f51]" placeholder="ชื่อของคุณ"/></label>
          <label className="block text-sm font-semibold">อีเมล<input name="email" type="email" required autoComplete="email" className="mt-2 h-12 w-full rounded-xl border border-[#eee5d9] px-4 outline-none focus:border-[#e86f51]" placeholder="you@example.com"/></label>
          <label className="block text-sm font-semibold">รหัสผ่าน<input name="password" type="password" required minLength={8} autoComplete="current-password" className="mt-2 h-12 w-full rounded-xl border border-[#eee5d9] px-4 outline-none focus:border-[#e86f51]" placeholder="อย่างน้อย 8 ตัวอักษร"/></label>
          <button formAction={login} className="h-12 w-full rounded-full bg-[#e86f51] font-bold text-white hover:bg-[#d85e43]">เข้าสู่ระบบ</button>
          <button formAction={signup} className="h-12 w-full rounded-full border border-[#e8ddd0] bg-[#fff9f2] font-bold text-[#6d5547]">สร้างบัญชีใหม่</button>
        </form>
        <p className="mt-5 text-xs leading-5 text-[#958a7f]">การสมัครสมาชิกอาจต้องยืนยันอีเมลก่อนเข้าใช้งาน ข้อมูลบัญชีจะถูกจัดการผ่าน Supabase Auth</p>
      </section>
    </main>
  );
}
