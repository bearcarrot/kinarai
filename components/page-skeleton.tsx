type PageSkeletonProps = { variant?: "home" | "workspace" | "random" | "assistant" };

function Block({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`skeleton-shimmer rounded-xl bg-[#eee7df] ${className}`} />;
}

export function PageSkeleton({ variant = "home" }: PageSkeletonProps) {
  const cardCount = variant === "workspace" ? 4 : variant === "random" ? 2 : 3;
  return (
    <main aria-busy="true" aria-label="กำลังโหลดหน้า" className="min-h-screen bg-[#fff9f2] px-4 py-6 text-[#27231f] sm:px-6 sm:py-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="flex items-center justify-between gap-4">
          <div className="space-y-2"><Block className="h-4 w-24"/><Block className="h-8 w-52"/></div>
          <Block className="h-10 w-28 rounded-full"/>
        </header>
        {variant === "workspace" && <div className="flex gap-2 overflow-hidden"><Block className="h-11 w-24 shrink-0 rounded-full"/><Block className="h-11 w-24 shrink-0 rounded-full"/><Block className="h-11 w-24 shrink-0 rounded-full"/></div>}
        {variant === "home" && <Block className="h-44 w-full rounded-[28px]"/>}
        <div className={`grid gap-3 ${cardCount === 4 ? "sm:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-3"}`}>
          {Array.from({ length: cardCount }, (_, index) => <div key={index} className="space-y-3 rounded-2xl border border-[#eee5d9] bg-white p-5"><Block className="h-4 w-2/5"/><Block className="h-8 w-1/3"/><Block className="h-3 w-4/5"/></div>)}
        </div>
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="space-y-4 rounded-2xl border border-[#eee5d9] bg-white p-5"><Block className="h-6 w-2/5"/><Block className="h-12 w-full"/><Block className="h-12 w-full"/><Block className="h-28 w-full"/></div>
          <div className="space-y-4 rounded-2xl border border-[#eee5d9] bg-white p-5"><Block className="h-6 w-1/3"/><Block className="h-24 w-full"/><Block className="h-24 w-full"/></div>
        </div>
        <p role="status" className="text-center text-xs text-[#958a7f]">กำลังเตรียมข้อมูล…</p>
      </div>
    </main>
  );
}
