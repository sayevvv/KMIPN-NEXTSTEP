"use client";
import React from 'react';
import { Skeleton } from '@/components/ui/Skeleton';

function shimmer(base: string = 'after:animate-pulse') {
  return `${base}`;
}

export function InProgressSkeleton() {
  return (
    <div className="mt-2">
      <div className="h-4 w-40 rounded bg-slate-200 dark:bg-slate-700" />
      <div className="mt-3 flex gap-3 overflow-hidden">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="w-[300px] shrink-0">
            <div className="h-40 rounded-xl bg-slate-200/70 dark:bg-slate-700/60" />
            <div className="mt-2 h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-700" />
            <div className="mt-1 h-3 w-16 rounded bg-slate-200 dark:bg-slate-700" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function TabsGridSkeleton() {
  return (
    <div className="mt-6" aria-hidden>
      <div className="flex items-center gap-6 border-b border-slate-200 dark:border-slate-700">
        <div className="h-8 w-20 rounded bg-slate-200 dark:bg-slate-700" />
        <div className="h-8 w-20 rounded bg-slate-200/80 dark:bg-slate-700/60" />
      </div>
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 auto-rows-fr">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-48 rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/40" />
        ))}
      </div>
    </div>
  );
}

export default function DashboardSkeleton() {
  return (
    <div role="status" aria-busy="true" aria-live="polite">
      <InProgressSkeleton />
      <TabsGridSkeleton />
    </div>
  );
}

export function HeroSkeleton() {
  return (
    <section className="relative overflow-hidden">
      <div aria-hidden className="absolute inset-0 bg-gradient-to-br from-slate-200 via-slate-100 to-white dark:from-[#121212] dark:via-[#1a1a1a] dark:to-[#0d0d0d]" />
      <div className="relative mx-auto max-w-5xl px-6 py-14 sm:py-16 text-center">
        <Skeleton className="h-8 w-[60%] max-w-xl mx-auto" />
        <Skeleton className="mt-4 h-4 w-[70%] max-w-md mx-auto" />
        <div className="mt-6 flex flex-col sm:flex-row justify-center gap-3">
          <Skeleton className="h-12 w-48 rounded-xl" />
          <Skeleton className="h-12 w-48 rounded-xl" />
        </div>
      </div>
    </section>
  );
}
