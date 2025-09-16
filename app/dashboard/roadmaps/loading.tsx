/** Roadmaps index loading skeleton. */
// app/dashboard/roadmaps/loading.tsx
export default function RoadmapsLoading() {
  return (
    <div className="h-full overflow-y-auto bg-white dark:bg-black" aria-busy="true" aria-live="polite">
      <header className="p-6 sm:p-8 border-b border-slate-200 dark:border-slate-800 sticky top-0 bg-white/80 dark:bg-black/80 backdrop-blur-sm z-10">
        <div className="h-7 w-72 rounded bg-slate-200 dark:bg-[#1e1e1e]" />
        <div className="mt-2 h-4 w-full max-w-md rounded bg-slate-200 dark:bg-[#1e1e1e] hidden sm:block" />
        <div className="mt-6 h-10 w-40 rounded bg-slate-200 dark:bg-[#1e1e1e] md:ml-auto" />
      </header>
      <div className="p-8 space-y-12">
        {Array.from({ length: 2 }).map((_, section) => (
          <section key={section}>
            <div className="mb-4 flex items-center justify-between animate-pulse">
              <div className="h-5 w-52 rounded bg-slate-200 dark:bg-[#1e1e1e]" />
              <div className="h-4 w-10 rounded bg-slate-200 dark:bg-[#1e1e1e]" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((__, i) => (
                <div key={i} className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 bg-white dark:bg-[#0f0f0f] animate-pulse">
                  <div className="h-5 w-2/3 rounded bg-slate-200 dark:bg-[#1e1e1e]" />
                  <div className="mt-2 h-3 w-1/2 rounded bg-slate-200 dark:bg-[#1e1e1e]" />
                  <div className="mt-4 flex gap-2 flex-wrap">
                    {Array.from({ length: 3 }).map((___, t) => (
                      <span key={t} className="h-5 w-16 rounded-full bg-slate-200 dark:bg-[#1e1e1e]" />
                    ))}
                  </div>
                  <div className="mt-6 h-3 w-24 rounded bg-slate-200 dark:bg-[#1e1e1e]" />
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
