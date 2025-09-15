// components/skeletons/BrowseSkeleton.tsx
"use client";
import React from 'react';
import { Skeleton, SkeletonGrid } from '@/components/ui/Skeleton';

export function BrowseGridSkeleton({ count = 12 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 auto-rows-fr" aria-hidden>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="h-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f0f0f] p-4 flex flex-col overflow-hidden">
          <Skeleton className="h-40 w-full rounded-lg" />
          <div className="mt-4 space-y-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
          <div className="mt-6 flex gap-2 flex-wrap">
            {Array.from({ length: 3 }).map((__, t) => (
              <Skeleton key={t} className="h-5 w-16 rounded-full" />
            ))}
          </div>
          <div className="mt-auto pt-4 flex items-center justify-between">
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-4 w-10" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function BrowseSidebarSkeleton() {
  return (
    <div className="w-80 shrink-0 hidden xl:block pt-2" aria-hidden>
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 bg-white dark:bg-[#0f0f0f]">
        <Skeleton className="h-4 w-1/2" />
        <div className="mt-4 space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-8" />
          ))}
        </div>
      </div>
    </div>
  );
}

export function BrowsePageSkeleton() {
  return (
    <div className="h-full overflow-y-auto bg-white dark:bg-slate-900" aria-busy="true" aria-live="polite">
      <header className="p-6 sm:p-8 border-b border-slate-200 dark:border-slate-800 sticky top-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm z-10">
        <Skeleton className="h-6 w-64" />
        <Skeleton className="mt-3 h-4 w-96 max-w-full hidden sm:block" />
        <div className="mt-6 flex items-center gap-3 max-w-md">
          <Skeleton className="h-10 flex-1 rounded-lg" />
          <Skeleton className="h-10 w-32 rounded-lg" />
        </div>
      </header>
      <div className="flex gap-8 p-6 md:p-8">
        <BrowseGridSkeleton />
        <BrowseSidebarSkeleton />
      </div>
      <div className="px-8 pb-10 flex items-center justify-between text-sm">
        <Skeleton className="h-4 w-40" />
        <div className="flex gap-2">
          <Skeleton className="h-8 w-24" />
          <Skeleton className="h-8 w-24" />
        </div>
      </div>
    </div>
  );
}

export default BrowsePageSkeleton;
