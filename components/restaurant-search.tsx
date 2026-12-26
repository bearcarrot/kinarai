"use client";

import { useState } from "react";
import { MapPin, Search } from "lucide-react";

export function RestaurantSearch() {
  const [query, setQuery] = useState("");
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = query.trim();
    if (!value) return;
    const url = new URL("https://www.google.com/maps/search/");
    url.searchParams.set("api", "1");
    url.searchParams.set("query", value);
    window.location.assign(url.toString());
  }
  return (
    <form onSubmit={submit} className="mt-7 space-y-3">
      <label htmlFor="restaurant-query" className="block text-sm font-bold">ค้นหาร้านหรือเมนู</label>
      <input id="restaurant-query" type="search" value={query} onChange={(event) => setQuery(event.target.value)} maxLength={160} required placeholder="เช่น ร้านอาหารตามสั่งใกล้ฉัน" className="min-h-12 w-full rounded-xl border border-[#eaded2] bg-[#fff9f2] px-4 text-base outline-none focus:border-[#e86f51]"/>
      <button type="submit" disabled={!query.trim()} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#e86f51] px-5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-40"><MapPin size={17}/> เปิดใน Google Maps <Search size={15}/></button>
    </form>
  );
}
