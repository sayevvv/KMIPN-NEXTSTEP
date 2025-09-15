// components/ui/Skeleton.tsx
"use client";
import React from 'react';
import { cn } from '@/lib/utils';

/**
 * Base skeleton block.
 * Usage: <Skeleton className="h-4 w-32" />
 */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div className={cn("animate-pulse rounded bg-slate-200 dark:bg-[#1e1e1e]", className)} />
  );
}

/**
 * Creates multiple line skeletons (e.g., paragraph) with optional widths.
 */
export function SkeletonLines({ lines = 3, widths }: { lines?: number; widths?: (string | number)[] }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} className={cn("h-3", typeof widths?.[i] !== 'undefined' ? `w-[${widths?.[i]}]` : 'w-full')} />
      ))}
    </div>
  );
}

/** Grid skeleton wrapper */
export function SkeletonGrid({ count, childrenPerItem }: { count: number; childrenPerItem: (index: number) => React.ReactNode }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 auto-rows-fr" aria-hidden>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i}>{childrenPerItem(i)}</div>
      ))}
    </div>
  );
}

export default Skeleton;
