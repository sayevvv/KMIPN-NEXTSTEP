// app/r/[slug]/loading.tsx
export default function PublicRoadmapLoading() {
  return (
    <div className="h-full overflow-y-auto bg-white dark:bg-black animate-fade-in">
      {/* Header skeleton */}
      <div className="hidden md:block p-8 border-b border-slate-200 dark:border-slate-800 sticky top-0 bg-white/80 dark:bg-black/80 backdrop-blur-sm z-10">
        <div className="flex items-start gap-4">
          <div className="h-9 w-9 rounded-full bg-slate-200 dark:bg-slate-800 animate-pulse" />
          <div className="flex-1 space-y-3">
            <div className="h-7 w-2/3 rounded-md bg-slate-200 dark:bg-slate-800 animate-pulse" />
            <div className="h-4 w-40 rounded-md bg-slate-200 dark:bg-slate-800 animate-pulse" />
          </div>
          <div className="flex items-center gap-3">
            <div className="h-8 w-24 rounded-md bg-slate-200 dark:bg-slate-800 animate-pulse" />
            <div className="h-8 w-24 rounded-md bg-slate-200 dark:bg-slate-800 animate-pulse" />
          </div>
        </div>
      </div>

      {/* Mobile top bar skeleton */}
      <div className="md:hidden px-4 pt-3 pb-2 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between">
          <div className="h-5 w-40 rounded-md bg-slate-200 dark:bg-slate-800 animate-pulse" />
          <div className="h-8 w-20 rounded-md bg-slate-200 dark:bg-slate-800 animate-pulse" />
        </div>
        <div className="mt-2 h-4 w-24 rounded-md bg-slate-200 dark:bg-slate-800 animate-pulse" />
      </div>

      {/* Graph skeleton (canvas full-width directly under header) */}
      <div className="h-[70vh] relative">
        <div className="absolute inset-0 grid grid-cols-3 gap-6 p-6 opacity-70 pointer-events-none select-none">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-40 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
        <div className="absolute inset-0 flex items-center justify-center text-xs text-slate-500 dark:text-slate-400 font-medium">
          Loading roadmap…
        </div>
      </div>
    </div>
  );
}
