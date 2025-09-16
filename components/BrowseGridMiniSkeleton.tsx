"use client";
export default function BrowseGridMiniSkeleton({ sidebar }: { sidebar: boolean }) {
  return (
    <div className="flex gap-8 w-full" role="status" aria-label="Memuat daftar roadmap">
      <div className="flex-1 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {Array.from({ length: 9 }).map((_, i) => (
          <div key={i} className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 h-48 flex flex-col gap-3 animate-pulse bg-white dark:bg-slate-800/50">
            <div className="h-4 w-2/3 bg-slate-200 dark:bg-slate-700 rounded" />
            <div className="h-3 w-1/2 bg-slate-200 dark:bg-slate-700 rounded" />
            <div className="mt-auto flex gap-2">
              <div className="h-6 w-16 bg-slate-200 dark:bg-slate-700 rounded-full" />
              <div className="h-6 w-12 bg-slate-200 dark:bg-slate-700 rounded-full" />
            </div>
          </div>
        ))}
      </div>
      {sidebar && (
        <div className="hidden xl:block w-80 shrink-0">
          <div className="space-y-4">
            <div className="h-24 rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse" />
            <div className="h-24 rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse" />
          </div>
        </div>
      )}
    </div>
  );
}
