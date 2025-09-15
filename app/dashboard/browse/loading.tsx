// app/dashboard/browse/loading.tsx
// Server skeleton (no client JS) for fast perceived navigation.
export default function BrowseLoading() {
  return (
    <div className="h-full overflow-y-auto bg-white dark:bg-slate-900" aria-busy="true" aria-live="polite">
      {/* Header Skeleton */}
      <header className="p-6 sm:p-8 border-b border-slate-200 dark:border-slate-800 sticky top-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm z-10">
        <div className="h-7 w-64 rounded bg-slate-200 dark:bg-[#1e1e1e]" />
        <div className="mt-3 h-4 w-80 max-w-full rounded bg-slate-200 dark:bg-[#1e1e1e] hidden sm:block" />
        <div className="mt-6 flex items-center gap-3 max-w-md">
          <div className="h-10 flex-1 rounded-lg bg-slate-200 dark:bg-[#1e1e1e]" />
          <div className="h-10 w-32 rounded-lg bg-slate-200 dark:bg-[#1e1e1e]" />
        </div>
      </header>
      {/* Body Skeleton */}
      <div className="flex gap-8 p-6 md:p-8">
        <div className="flex-1 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 auto-rows-fr">
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className="h-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f0f0f] p-4 flex flex-col animate-pulse overflow-hidden">
              <div className="h-40 w-full rounded-lg bg-gradient-to-br from-slate-100 to-slate-200 dark:from-[#1a1a1a] dark:to-[#151515]" />
              <div className="mt-4 space-y-2">
                <div className="h-4 w-3/4 rounded bg-slate-200 dark:bg-[#1e1e1e]" />
                <div className="h-3 w-1/2 rounded bg-slate-200 dark:bg-[#1e1e1e]" />
              </div>
              <div className="mt-6 flex gap-2 flex-wrap">
                {Array.from({ length: 3 }).map((__, t) => (
                  <span key={t} className="h-5 w-16 rounded-full bg-slate-200 dark:bg-[#1e1e1e]" />
                ))}
              </div>
              <div className="mt-auto pt-4 flex items-center justify-between">
                <span className="h-4 w-16 rounded bg-slate-200 dark:bg-[#1e1e1e]" />
                <span className="h-4 w-10 rounded bg-slate-200 dark:bg-[#1e1e1e]" />
              </div>
            </div>
          ))}
        </div>
        <div className="hidden xl:block w-80 shrink-0 pt-2" aria-hidden>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 bg-white dark:bg-[#0f0f0f] animate-pulse">
            <div className="h-4 w-1/2 rounded bg-slate-200 dark:bg-[#1e1e1e]" />
            <div className="mt-4 space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-8 rounded-md bg-slate-200 dark:bg-[#1e1e1e]" />
              ))}
            </div>
          </div>
        </div>
      </div>
      {/* Pagination Skeleton */}
      <div className="px-8 pb-10 flex items-center justify-between text-sm">
        <div className="h-4 w-48 rounded bg-slate-200 dark:bg-[#1e1e1e]" />
        <div className="flex gap-2">
          <div className="h-8 w-24 rounded bg-slate-200 dark:bg-[#1e1e1e]" />
          <div className="h-8 w-24 rounded bg-slate-200 dark:bg-[#1e1e1e]" />
        </div>
      </div>
    </div>
  );
}
