"use client";

import { useState, useTransition } from "react";
import { createHouseholdInvite } from "./invite-actions";

export function InviteForm() {
  const [pending, startTransition] = useTransition();
  const [link, setLink] = useState("");
  const [error, setError] = useState("");

  function createInvite() {
    setError("");
    setLink("");
    startTransition(async () => {
      const result = await createHouseholdInvite();
      if (result.ok) setLink(result.link);
      else setError(result.error);
    });
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      setError("คัดลอกอัตโนมัติไม่ได้ กรุณาคัดลอกลิงก์จากช่องข้อความ");
    }
  }

  return (
    <div className="mt-3 rounded-xl border border-[#eee5d9] bg-white p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-bold">เชิญสมาชิกอีก 1 คน</p>
          <p className="mt-1 text-xs text-[#81776c]">ลิงก์ใช้ได้ครั้งเดียวและหมดอายุใน 24 ชั่วโมง</p>
        </div>
        <button type="button" onClick={createInvite} disabled={pending} className="min-h-10 rounded-full bg-[#64866b] px-4 text-sm font-bold text-white disabled:opacity-50">
          {pending ? "กำลังสร้าง..." : "สร้างลิงก์เชิญ"}
        </button>
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-[#bd5a40]">{error}</p>}
      {link && (
        <div className="mt-3 space-y-2">
          <label htmlFor="household-invite-link" className="text-xs font-semibold text-[#81776c]">ลิงก์สำหรับส่งให้สมาชิก</label>
          <input id="household-invite-link" readOnly value={link} onFocus={(event) => event.currentTarget.select()} className="min-h-11 w-full rounded-lg border border-[#eee5d9] px-3 text-sm"/>
          <button type="button" onClick={copyLink} className="min-h-10 rounded-full border border-[#eee5d9] px-4 text-sm font-bold">คัดลอกลิงก์</button>
        </div>
      )}
    </div>
  );
}
