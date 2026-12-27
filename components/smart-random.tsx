"use client";

import { useMemo, useState } from "react";
import { ArrowRight, ChefHat, ExternalLink, LoaderCircle, RefreshCw, Sparkles } from "lucide-react";
import { recordFoodFeedback } from "@/app/actions/food-feedback";

type Food = {
  id: string;
  name: string;
  nameEn: string | null;
  category: string;
  cuisine: string;
  imageUrl: string | null;
  estimatedPrice: number | null;
  sourceName: string | null;
  sourceUrl: string;
  verifiedAt: string;
  ingredients: string[];
  preferenceScore: number;
  memberPreferences: string[];
};

type FeedbackType = "liked" | "skipped" | "rerolled" | "cooked";

export function SmartRandom({
  foods,
  blockedReason,
  recentFoodIds = [],
}: {
  foods: Food[];
  blockedReason: string | null;
  recentFoodIds?: string[];
}) {
  const [budget, setBudget] = useState(200);
  const [includeUnknownPrice, setIncludeUnknownPrice] = useState(false);
  const [matchMode, setMatchMode] = useState<"both_must_like" | "flexible" | "weighted_score">("weighted_score");
  const [selectedCuisine, setSelectedCuisine] = useState("all");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const cuisines = useMemo(() => [...new Set(foods.map((food) => food.cuisine).filter(Boolean))].sort(), [foods]);
  const categories = useMemo(() => [...new Set(foods.map((food) => food.category).filter(Boolean))].sort(), [foods]);
  const [history, setHistory] = useState<string[]>(recentFoodIds);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState("");
  const [feedbackPending, setFeedbackPending] = useState(false);

  const candidates = useMemo(
    () => foods.filter((food) => {
      const withinBudget = food.estimatedPrice === null ? includeUnknownPrice : food.estimatedPrice <= budget;
      const matchesCuisine = selectedCuisine === "all" || food.cuisine === selectedCuisine;
      const matchesCategory = selectedCategory === "all" || food.category === selectedCategory;
      const matchesMode = matchMode === "both_must_like"
        ? food.memberPreferences.length > 0 && food.memberPreferences.every((value) => value === "love" || value === "like")
        : matchMode === "flexible"
          ? food.memberPreferences.every((value) => value !== "dislike" && value !== "never")
          : true;
      return withinBudget && matchesCuisine && matchesCategory && matchesMode;
    }),
    [foods, budget, includeUnknownPrice, selectedCuisine, selectedCategory, matchMode],
  );
  const selected = candidates.find((food) => food.id === selectedId) ?? null;

  function roll() {
    const unseen = candidates.filter((food) => !history.slice(0, 5).includes(food.id));
    const pool = unseen.length ? unseen : candidates;
    if (!pool.length) {
      setSelectedId(null);
      return;
    }
    const maxScore = matchMode === "weighted_score" ? Math.max(...pool.map((food) => food.preferenceScore)) : 0;
    const weightedPool = matchMode === "weighted_score" ? pool.filter((food) => food.preferenceScore === maxScore) : pool;
    const next = weightedPool[Math.floor(Math.random() * weightedPool.length)];
    setSelectedId(next.id);
    setHistory((current) => [next.id, ...current.filter((id) => id !== next.id)].slice(0, 30));
    setFeedbackMessage("");
  }

  async function sendFeedback(eventType: FeedbackType) {
    if (!selected || feedbackPending) return;
    setFeedbackPending(true);
    setFeedbackMessage("");
    const result = await recordFoodFeedback(selected.id, eventType);
    setFeedbackPending(false);
    if (!result.ok) {
      setFeedbackMessage(result.error);
      return;
    }
    setFeedbackMessage(eventType === "liked" ? "บันทึกว่าชอบเมนูนี้แล้ว" : eventType === "cooked" ? "บันทึกมื้อนี้แล้ว" : "รับทราบ ระบบจะปรับการแนะนำครั้งถัดไป");
    if (eventType !== "liked") roll();
  }

  return (
    <section className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="overflow-hidden rounded-[28px] border border-[#eee5d9] bg-white shadow-sm">
        {selected ? (
          <>
            {selected.imageUrl ? <img src={selected.imageUrl} alt={selected.name} className="h-64 w-full object-cover sm:h-80" /> : <div className="grid h-64 place-items-center bg-[#e9efe4] text-[#64866b]"><ChefHat size={48}/></div>}
            <div className="p-6 sm:p-8">
              <p className="text-xs font-bold tracking-wider text-[#c17c61]">VERIFIED KINARAID PICK</p>
              <h2 className="mt-2 text-3xl font-extrabold">{selected.name}</h2>
              <p className="mt-1 text-sm text-[#81776c]">{selected.nameEn ?? selected.cuisine} · {selected.category}</p>
              <div className="mt-5 rounded-2xl bg-[#fff9f2] p-4">
                <p className="text-xs text-[#81776c]">ราคาอ้างอิง</p>
                <p className="mt-1 text-2xl font-extrabold">{selected.estimatedPrice === null ? "ไม่ระบุราคา" : "฿" + selected.estimatedPrice.toLocaleString("th-TH")}</p>
                {selected.estimatedPrice === null && <p className="mt-1 text-xs text-[#a34f38]">ไม่มีราคาอ้างอิง จึงยืนยันไม่ได้ว่าอยู่ในงบที่ตั้งไว้</p>}
              </div>
              <div className="mt-5">
                <p className="text-sm font-bold">ส่วนผสมที่ตรวจสอบแล้ว</p>
                <div className="mt-2 flex flex-wrap gap-2">{selected.ingredients.map((ingredient) => <span key={ingredient} className="rounded-full bg-[#f3eee8] px-3 py-1.5 text-xs text-[#675c52]">{ingredient}</span>)}</div>
              </div>
              <a href={selected.sourceUrl} target="_blank" rel="noreferrer" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#64866b]"><ExternalLink size={15}/> {selected.sourceName ?? "ดูแหล่งข้อมูลเมนู"}</a>
              <p className="mt-2 text-[11px] text-[#958a7f]">ตรวจสอบข้อมูลเมื่อ {new Date(selected.verifiedAt).toLocaleDateString("th-TH")}</p>
              <div className="mt-6 grid gap-2 sm:grid-cols-3">
                <button onClick={() => void sendFeedback("liked")} disabled={feedbackPending} aria-busy={feedbackPending} className="min-h-11 rounded-full border border-[#eaded2] px-3 text-xs font-bold disabled:opacity-50">{feedbackPending ? <><LoaderCircle size={14} className="mr-1 inline animate-spin"/>กำลังบันทึก…</> : "ชอบเมนูนี้"}</button>
                <button onClick={() => void sendFeedback("cooked")} disabled={feedbackPending} aria-busy={feedbackPending} className="min-h-11 rounded-full bg-[#e9efe4] px-3 text-xs font-bold text-[#526b53] disabled:opacity-50">{feedbackPending ? <><LoaderCircle size={14} className="mr-1 inline animate-spin"/>กำลังบันทึก…</> : "กินเมนูนี้แล้ว"}</button>
                <button onClick={() => void sendFeedback("skipped")} disabled={feedbackPending} aria-busy={feedbackPending} className="min-h-11 rounded-full bg-[#fff0e8] px-3 text-xs font-bold text-[#bd5a40] disabled:opacity-50">{feedbackPending ? <><LoaderCircle size={14} className="mr-1 inline animate-spin"/>กำลังบันทึก…</> : "ไม่เลือกเมนูนี้"}</button>
              </div>
              {feedbackMessage && <p role="status" className="mt-3 text-xs text-[#64866b]">{feedbackMessage}</p>}
            </div>
          </>
        ) : (
          <div className="grid min-h-[360px] place-items-center p-7 text-center sm:min-h-[440px]">
            <div className="max-w-md">
              <div className="mx-auto grid size-16 place-items-center rounded-2xl bg-[#e9efe4] text-[#64866b]"><ChefHat size={30}/></div>
              <h2 className="mt-5 text-xl font-extrabold">{blockedReason ? "ยังไม่สามารถสุ่มเมนูได้" : candidates.length === 0 ? "ยังไม่มีเมนูที่ผ่านการตรวจสอบ" : "พร้อมสุ่มเมนูแล้ว"}</h2>
              <p className="mt-2 text-sm leading-6 text-[#81776c]">{blockedReason ?? (foods.length === 0 ? "ฐานข้อมูลยังไม่มีเมนูที่ยืนยันแหล่งข้อมูลและส่วนผสมครบถ้วน เราจะไม่ใช้เมนูตัวอย่างแทนข้อมูลจริง" : "ไม่มีเมนูที่อยู่ในงบประมาณนี้ ลองเพิ่มงบต่อมื้อ")}</p>
              <a href="/preferences" className="mt-5 inline-flex min-h-11 items-center justify-center rounded-full bg-[#fff0e8] px-5 text-sm font-bold text-[#bd5a40]">ตรวจสอบข้อจำกัดอาหาร</a>
            </div>
          </div>
        )}
      </div>
      <aside className="space-y-4">
        <div className="rounded-[24px] border border-[#eee5d9] bg-white p-5">
          <h3 className="font-extrabold">ตั้งค่าการสุ่ม</h3>
          <details className="mt-3 rounded-xl bg-[#fff9f2] p-3">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-[#675c52] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c55b42]">ตัวกรองและงบประมาณ <span aria-hidden="true">⌄</span></summary>
            <div className="mt-3">
          <label className="mt-4 block text-sm font-semibold text-[#81776c]" htmlFor="food-category">ประเภทอาหาร</label>
          <select id="food-category" value={selectedCategory} onChange={(event) => setSelectedCategory(event.target.value)} className="mt-2 min-h-11 w-full rounded-xl border border-[#eaded2] bg-white px-3 text-sm"><option value="all">ทุกประเภท</option>{categories.map((value) => <option key={value} value={value}>{value}</option>)}</select>
          <label className="mt-3 block text-sm font-semibold text-[#81776c]" htmlFor="food-cuisine">สไตล์อาหาร</label>
          <select id="food-cuisine" value={selectedCuisine} onChange={(event) => setSelectedCuisine(event.target.value)} className="mt-2 min-h-11 w-full rounded-xl border border-[#eaded2] bg-white px-3 text-sm"><option value="all">ทุกสไตล์</option>{cuisines.map((value) => <option key={value} value={value}>{value}</option>)}</select>
          <label className="mt-4 block text-sm font-semibold text-[#81776c]" htmlFor="match-mode">โหมดจับคู่ความชอบ</label>
          <select id="match-mode" value={matchMode} onChange={(event) => setMatchMode(event.target.value as typeof matchMode)} className="mt-2 min-h-11 w-full rounded-xl border border-[#eaded2] bg-white px-3 text-sm">
            <option value="both_must_like">ทั้งคู่ต้องชอบ</option>
            <option value="flexible">ยืดหยุ่น (อนุญาตเฉยๆ)</option>
            <option value="weighted_score">ถ่วงน้ำหนักตามความชอบ</option>
          </select>
          <div className="mt-4 flex items-center justify-between text-sm"><label htmlFor="smart-budget" className="font-semibold text-[#81776c]">งบต่อมื้อ</label><b>฿{budget}</b></div>
          <input id="smart-budget" type="range" min="40" max="1000" step="10" value={budget} onChange={(event) => setBudget(Number(event.target.value))} className="mt-3 w-full accent-[#e86f51]"/>
          <label className="mt-3 flex items-start gap-2 text-xs leading-5 text-[#81776c]"><input type="checkbox" checked={includeUnknownPrice} onChange={(event) => setIncludeUnknownPrice(event.target.checked)} className="mt-1 accent-[#e86f51]"/> รวมเมนูที่ไม่มีราคาอ้างอิง (อาจเกินงบ)</label>
          </div>
          </details>
          <button onClick={roll} disabled={Boolean(blockedReason) || candidates.length === 0} className="mt-6 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#e86f51] text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-40"><Sparkles size={16}/> สุ่มเมนูที่เหมาะกับเรา</button>
          <button onClick={() => void sendFeedback("rerolled")} disabled={Boolean(blockedReason) || candidates.length === 0 || feedbackPending} className="mt-2 flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-[#eee5d9] text-sm font-bold disabled:opacity-40"><RefreshCw size={15}/> สุ่มอีกครั้ง</button>
        </div>
        <div className="rounded-[24px] bg-[#e9efe4] p-5">
          <p className="text-sm font-bold text-[#425a44]">เงื่อนไขความปลอดภัย</p>
          <p className="mt-2 text-xs leading-5 text-[#71866e]">กรองเมนูที่ยังไม่ผ่านการตรวจสอบแหล่งข้อมูลหรือส่วนผสมออก และตัดเมนูที่ตรงกับสารก่อภูมิแพ้ที่ระบุไว้</p>
          <p className="mt-3 text-xs font-semibold text-[#526b53]">เมนูที่ผ่านเงื่อนไข: {foods.length} รายการ</p>
        </div>
        <a href="/workspace" className="flex min-h-11 items-center justify-center gap-2 rounded-full border border-[#eee5d9] bg-white text-sm font-semibold">ไปยัง Household Workspace <ArrowRight size={15}/></a>
      </aside>
    </section>
  );
}
