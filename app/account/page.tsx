import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import { createHousehold, logout } from "./actions";
import { InviteForm } from "./invite-form";
import { BackgroundActionForm } from "@/components/background-action-form";

export const dynamic = "force-dynamic";

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ message?: string }> }) {
  const supabase = await createClient();
  const user = await getCurrentUser(supabase);
  if (!user) redirect("/login");
  const [{ data: profile }, { data: memberships }, { message }] = await Promise.all([
    supabase.from("profiles").select("display_name").eq("id", user.id).maybeSingle(),
    supabase.from("household_members").select("household_id, role, households(id, name)").eq("user_id", user.id),
    searchParams,
  ]);
  const householdRows = (memberships ?? []).map((row) => ({ ...row, household: Array.isArray(row.households) ? row.households[0] ?? null : row.households }));
  return (
    <main className="min-h-screen bg-[#fff9f2] px-4 py-10 text-[#27231f]">
      <div className="mx-auto max-w-2xl">
        <Link href="/" className="text-sm font-bold text-[#c55b42]">← Kinaraid</Link>
        <section className="mt-6 rounded-[28px] border border-[#eee5d9] bg-white p-7 sm:p-9">
          <p className="text-xs font-bold tracking-wider text-[#c17c61]">YOUR ACCOUNT</p>
          <h1 className="mt-2 text-2xl font-extrabold">สวัสดี {profile?.display_name || user.email}</h1>
          <p className="mt-2 text-sm text-[#81776c]">{user.email}</p>
          {message && <p role="status" className="mt-4 rounded-xl bg-[#fff4e8] p-3 text-sm text-[#8d5639]">{message}</p>}
          <div className="mt-7 border-t border-[#eee5d9] pt-6">
            <h2 className="font-extrabold">ครัวเรือนของคุณ</h2>
            {householdRows.length ? <ul className="mt-3 space-y-2">{householdRows.map(row => <li key={row.household_id} className="rounded-xl bg-[#fff9f2] p-4"><b>{row.household?.name ?? "My Household"}</b><span className="ml-2 text-xs text-[#81776c]">{row.role === "owner" ? "เจ้าของ" : "สมาชิก"}</span>{row.role === "owner" && <InviteForm />}</li>)}</ul> : <><p className="mt-2 text-sm text-[#81776c]">ยังไม่มีครัวเรือน สร้างพื้นที่สำหรับแชร์ความชอบและมื้ออาหารร่วมกัน</p><BackgroundActionForm action={createHousehold} className="mt-4 flex flex-col gap-3 sm:flex-row"><input name="name" required maxLength={60} defaultValue="โต๊ะอาหารของเรา" className="h-12 min-w-0 flex-1 rounded-xl border border-[#eee5d9] px-4"/><button className="h-12 rounded-full bg-[#e86f51] px-6 font-bold text-white">สร้างครัวเรือน</button></BackgroundActionForm></>}
          </div>
          <form action={logout} className="mt-8 border-t border-[#eee5d9] pt-5"><button className="text-sm font-bold text-[#bd5a40]">ออกจากระบบ</button></form>
        </section>
      </div>
    </main>
  );
}
