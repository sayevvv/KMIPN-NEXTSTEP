"use client";
import React from 'react';

export function FormSkeleton() {
  return (
    <div className="flex flex-col h-full animate-pulse select-none">
      <div className="h-6 w-48 rounded bg-slate-200 dark:bg-slate-700" />
      <div className="mt-2 h-4 w-64 rounded bg-slate-200 dark:bg-slate-700" />
      <div className="mt-6 space-y-4 overflow-y-auto pr-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="space-y-2">
            <div className="h-3 w-28 rounded bg-slate-200 dark:bg-slate-700" />
            <div className="h-10 rounded-lg bg-slate-200/80 dark:bg-slate-700/60" />
          </div>
        ))}
      </div>
      <div className="mt-auto pt-6 space-y-3">
        <div className="h-3 w-20 rounded bg-slate-200 dark:bg-slate-700" />
        <div className="h-11 rounded-lg bg-slate-300 dark:bg-slate-600" />
      </div>
    </div>
  );
}

export function GraphSkeleton() {
  return (
    <div className="flex flex-col h-full animate-pulse select-none">
      <div className="sticky top-0 z-10 bg-white/70 dark:bg-black/70 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-4 py-3">
        <div className="h-3 w-28 rounded bg-slate-200 dark:bg-slate-700" />
        <div className="mt-2 h-5 w-60 rounded bg-slate-200 dark:bg-slate-700" />
      </div>
      <div className="flex-1 p-6 grid place-items-center">
        <div className="w-72 h-72 rounded-full bg-gradient-to-tr from-slate-200 to-slate-100 dark:from-slate-800 dark:to-slate-700" />
      </div>
    </div>
  );
}

export default function NewRoadmapSkeleton() {
  return (
    <div className="flex h-full flex-col lg:flex-row" role="status" aria-busy="true">
      <div className="w-full lg:w-[400px] p-6 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-black">
        <FormSkeleton />
      </div>
      <div className="flex-1 bg-slate-50 dark:bg-black">
        <GraphSkeleton />
      </div>
    </div>
  );
}
