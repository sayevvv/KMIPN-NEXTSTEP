/** Browse page loading skeleton (server-only, no client JS). */
// app/dashboard/browse/loading.tsx
export default function BrowseLoading() {
  return (
    <div className="h-full overflow-y-auto bg-white dark:bg-slate-900" aria-busy="true" aria-live="polite">
      <header className="p-6 sm:p-8 border-b border-slate-200 dark:border-slate-800 sticky top-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm z-10">
        <div className="h-7 w-60 rounded bg-slate-200 dark:bg-[#1e1e1e] animate-pulse" />
        <div className="mt-2 h-4 w-80 max-w-full rounded bg-slate-200 dark:bg-[#1e1e1e] hidden sm:block animate-pulse" />
        {/* Search / sort skeleton */}
        <div className="mt-5 flex flex-col md:flex-row gap-3 md:items-center">
          <div className="h-10 w-full md:w-80 rounded-lg bg-slate-200 dark:bg-[#1e1e1e] animate-pulse" />
          <div className="h-10 w-40 rounded-lg bg-slate-200 dark:bg-[#1e1e1e] animate-pulse" />
          <div className="h-10 w-28 rounded-lg bg-slate-200 dark:bg-[#1e1e1e] animate-pulse" />
        </div>
        {/* Topic chips skeleton */}
        <div className="mt-5 flex gap-2 overflow-hidden">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-8 w-24 rounded-full bg-slate-200 dark:bg-[#1e1e1e] animate-pulse" />
          ))}
        </div>
      </header>
      <main className="p-6 sm:p-8 grid gap-4 md:gap-5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" aria-label="Memuat daftar roadmap">
        {Array.from({ length: 12 }).map((_, i) => (
          <div key={i} className="h-40 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/40 animate-pulse" />
        ))}
      </main>
      <div className="px-6 sm:px-8 pb-10 flex items-center justify-between text-sm text-slate-600 dark:text-slate-500">
        <div className="h-4 w-40 rounded bg-slate-200 dark:bg-[#1e1e1e] animate-pulse" />
        <div className="flex items-center gap-2">
          <div className="h-8 w-20 rounded border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/40 animate-pulse" />
          <div className="h-8 w-20 rounded border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/40 animate-pulse" />
        </div>
      </div>
    </div>
  );
}
