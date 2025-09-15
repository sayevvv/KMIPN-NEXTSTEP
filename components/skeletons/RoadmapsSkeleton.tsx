// components/skeletons/RoadmapsSkeleton.tsx
"use client";
import React from 'react';
import { Skeleton } from '@/components/ui/Skeleton';

export function RoadmapOwnedSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" aria-hidden>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 bg-white dark:bg-[#0f0f0f]">
          <Skeleton className="h-5 w-2/3" />
          <Skeleton className="mt-2 h-3 w-1/2" />
          <div className="mt-4 flex gap-2 flex-wrap">
            {Array.from({ length: 3 }).map((__, t) => (
              <Skeleton key={t} className="h-5 w-16 rounded-full" />
            ))}
          </div>
          <Skeleton className="mt-6 h-3 w-24" />
        </div>
      ))}
    </div>
  );
}

export function RoadmapsPageSkeleton() {
  return (
    <div className="h-full overflow-y-auto bg-white dark:bg-black" aria-busy="true" aria-live="polite">
      <header className="p-6 sm:p-8 border-b border-slate-200 dark:border-slate-800 sticky top-0 bg-white/80 dark:bg-black/80 backdrop-blur-sm z-10">
        <Skeleton className="h-6 w-72" />
        <Skeleton className="mt-2 h-4 w-full max-w-md hidden sm:block" />
        <Skeleton className="mt-6 h-10 w-40 md:ml-auto" />
      </header>
      <div className="p-8 space-y-12">
        <section>
          <div className="mb-4 flex items-center justify-between">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-10" />
          </div>
          <RoadmapOwnedSkeleton />
        </section>
        <section>
          <div className="mb-4 flex items-center justify-between">
            <Skeleton className="h-5 w-52" />
            <Skeleton className="h-4 w-10" />
          </div>
          <RoadmapOwnedSkeleton />
        </section>
      </div>
    </div>
  );
}

export default RoadmapsPageSkeleton;
