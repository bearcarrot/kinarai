"use client";

import { useRef, useState } from "react";
import { GoogleGenAI, Modality } from "@google/genai";
import { MessageCircle, Send, Square, Wifi, WifiOff } from "lucide-react";

type Message = { role: "user" | "assistant"; text: string };
type LiveSession = Awaited<ReturnType<GoogleGenAI["live"]["connect"]>>;

export function AIAssistant() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [status, setStatus] = useState<"idle" | "connecting" | "connected" | "error">("idle");
  const [error, setError] = useState("");
  const sessionRef = useRef<LiveSession | null>(null);

  async function connect() {
    if (status === "connecting" || status === "connected") return;
    setStatus("connecting");
    setError("");
    try {
      const response = await fetch("/api/assistant/live-token", { method: "POST" });
      const data = await response.json() as { token?: string; model?: string; apiVersion?: string; error?: string };
      if (!response.ok || !data.token || !data.model) throw new Error(data.error || "ไม่สามารถเริ่ม AI session ได้");
      const ai = new GoogleGenAI({ apiKey: data.token, httpOptions: { apiVersion: "v1alpha" } });
      const session = await ai.live.connect({
        model: data.model,
        config: { responseModalities: [Modality.TEXT] },
        callbacks: {
          onmessage: (message) => {
            const parts = message.serverContent?.modelTurn?.parts ?? [];
            const text = parts.map((part) => part.text ?? "").join("");
            if (text) setMessages((current) => {
              const last = current[current.length - 1];
              if (last?.role === "assistant") return [...current.slice(0, -1), { role: "assistant", text: last.text + text }];
              return [...current, { role: "assistant", text }];
            });
          },
          onerror: (event) => {
            setError(event.message || "การเชื่อมต่อ AI ขัดข้อง");
            setStatus("error");
          },
          onclose: () => {
            sessionRef.current = null;
            setStatus((current) => current === "error" ? "error" : "idle");
          },
        },
      });
      sessionRef.current = session;
      setStatus("connected");
    } catch (cause) {
      setStatus("error");
      setError(cause instanceof Error ? cause.message : "ไม่สามารถเชื่อมต่อ AI ได้");
    }
  }

  function disconnect() {
    sessionRef.current?.close();
    sessionRef.current = null;
    setStatus("idle");
  }

  function send(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = input.trim();
    if (!text || !sessionRef.current || status !== "connected") return;
    setMessages((current) => [...current, { role: "user", text }]);
    setInput("");
    sessionRef.current.sendClientContent({ turns: [{ role: "user", parts: [{ text }] }], turnComplete: true });
  }

  return (
    <section className="overflow-hidden rounded-[26px] border border-[#eee5d9] bg-white">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eee5d9] p-4 sm:p-5">
        <div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-[#e9efe4] text-[#64866b]"><MessageCircle size={20}/></span><div><h2 className="font-extrabold">Kinaraid AI</h2><p className="text-xs text-[#81776c]">Gemini Live · Text conversation</p></div></div>
        <div className="flex gap-2">
          {status === "connected" ? <button onClick={disconnect} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#eaded2] px-4 text-xs font-bold"><Square size={14}/> จบการสนทนา</button> : <button onClick={() => void connect()} disabled={status === "connecting"} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#e86f51] px-4 text-xs font-bold text-white disabled:opacity-50">{status === "connecting" ? "กำลังเชื่อมต่อ…" : "เริ่มสนทนา"} <Wifi size={14}/></button>}
        </div>
      </header>
      <div role="log" aria-label="ประวัติการสนทนา" className="max-h-[60vh] min-h-[320px] space-y-3 overflow-y-auto overscroll-contain bg-[#fffdf9] p-4 sm:max-h-[65vh] sm:p-5">
        {messages.length === 0 && <div className="grid min-h-[280px] place-items-center text-center"><div className="max-w-sm"><MessageCircle size={30} className="mx-auto text-[#c17c61]"/><p className="mt-3 font-bold">ถาม Kinaraid ได้เลย</p><p className="mt-1 text-sm leading-6 text-[#81776c]">ช่วยคิดเมนู เปรียบเทียบความชอบ และวางแผนมื้ออาหาร โดยยึดข้อจำกัดอาหารและข้อมูลที่ตรวจสอบแล้ว</p></div></div>}
        {messages.map((message,index)=><div key={index} className={message.role==="user"?"ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-[#e86f51] p-3 text-sm text-white":"mr-auto max-w-[90%] rounded-2xl rounded-bl-sm bg-white p-3 text-sm leading-6 text-[#27231f] shadow-sm"}>{message.text}</div>)}
        {status==="connecting"&&<p className="text-xs text-[#81776c]">กำลังเริ่ม session…</p>}
        {error&&<p role="alert" className="rounded-xl bg-[#fff0e8] p-3 text-xs text-[#a34f38]">{error}</p>}
      </div>
      <form onSubmit={send} className="flex gap-2 border-t border-[#eee5d9] p-3 sm:p-4">
        <input value={input} onChange={(event)=>setInput(event.target.value)} disabled={status!=="connected"} maxLength={1000} placeholder={status==="connected"?"พิมพ์ข้อความถึง Kinaraid…":"เริ่มสนทนาก่อน"} className="min-h-12 min-w-0 flex-1 rounded-full border border-[#eaded2] bg-[#fff9f2] px-4 text-base outline-none focus:border-[#e86f51] disabled:opacity-50"/>
        <button type="submit" disabled={status!=="connected"||!input.trim()} aria-label="ส่งข้อความ" className="grid size-12 shrink-0 place-items-center rounded-full bg-[#e86f51] text-white disabled:opacity-40"><Send size={17}/></button>
      </form>
      <footer className="flex items-center gap-2 px-4 pb-4 text-[11px] text-[#958a7f]">{status==="connected"?<Wifi size={13}/>:<WifiOff size={13}/>} {status==="connected"?"เชื่อมต่อแล้ว · session ใช้ token ชั่วคราว":"AI จะเริ่มทำงานเมื่อเชื่อมต่อและตั้งค่า API Key แล้ว"}</footer>
    </section>
  );
}
