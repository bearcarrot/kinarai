import Link from "next/link";
import { RestaurantSearch } from "@/components/restaurant-search";
import { ArrowLeft, MapPin } from "lucide-react";

export default function RestaurantsPage() {
  return (
    <main className="min-h-screen bg-[#fff9f2] px-4 py-10 text-[#27231f] sm:px-6">
      <div className="mx-auto max-w-3xl">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-[#b65b3f]"><ArrowLeft size={16}/> กลับหน้าหลัก</Link>
        <section className="mt-7 rounded-[28px] border border-[#eee5d9] bg-white p-6 shadow-sm sm:p-9">
          <div className="grid size-12 place-items-center rounded-2xl bg-[#e9efe4] text-[#64866b]"><MapPin size={24}/></div>
          <p className="mt-6 text-xs font-bold tracking-[.16em] text-[#c17c61]">RESTAURANT FINDER</p>
          <h1 className="mt-2 text-3xl font-extrabold">อยากออกไปกินอะไร?</h1>
          <p className="mt-2 text-sm leading-6 text-[#81776c]">ค้นหาร้านอาหารหรือเมนูใน Google Maps โดยตรง ไม่ต้องใช้ Google Maps API หรือ API Key</p>
          <RestaurantSearch/>
          <p className="mt-5 text-xs leading-5 text-[#958a7f]">ผลลัพธ์ ระยะทาง เวลาเปิด-ปิด ราคา และข้อมูลร้านเป็นข้อมูลจาก Google Maps โปรดตรวจสอบรายละเอียดและสถานะร้านก่อนเดินทาง</p>
        </section>
      </div>
    </main>
  );
}
