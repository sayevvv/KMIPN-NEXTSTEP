"use client";
import React, { useEffect, useRef, useState } from 'react';
import { RoadmapOwnedSkeleton } from '@/components/skeletons/RoadmapsSkeleton';
import RoadmapGridClient from '@/components/RoadmapGridClient';
import RoadmapCard from '@/components/RoadmapCard';

interface RoadmapsHydratorProps {
  own: any[];
  saved: any[];
}

export default function RoadmapsHydrator({ own, saved }: RoadmapsHydratorProps) {
  const [ready, setReady] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (ready) return;
    const el = ref.current;
    if (!el) return;
    const reveal = () => {
      const start = performance.now();
      const MIN_DELAY = 120;
      const finalize = () => {
        const elapsed = performance.now() - start;
        const remain = Math.max(0, MIN_DELAY - elapsed);
        setTimeout(() => setReady(true), remain);
      };
      if (typeof (window as any).requestIdleCallback === 'function') {
        (window as any).requestIdleCallback(finalize, { timeout: 300 });
      } else {
        setTimeout(finalize, 0);
      }
    };
    if (typeof IntersectionObserver === 'undefined') {
      reveal();
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => { if (e.isIntersecting) { reveal(); io.disconnect(); } });
    }, { rootMargin: '160px' });
    io.observe(el);
    return () => io.disconnect();
  }, [ready]);

  return (
  <div ref={ref} className={`p-8 transition-opacity duration-300 ${ready ? 'opacity-100' : 'opacity-0'}`} aria-busy={!ready} aria-live="polite">
      {(!own.length && !saved.length) && ready && (
        <div className="flex flex-col items-center justify-center text-center p-12 border-2 border-dashed border-slate-200 rounded-xl dark:border-slate-800">
          <h2 className="text-xl font-semibold text-slate-700 dark:text-slate-200">Belum Ada Roadmap</h2>
          <p className="mt-2 text-slate-500 dark:text-slate-400">Mulai dengan membuat atau mencari roadmap publik.</p>
          <div className="mt-6 flex flex-col sm:flex-row items-center gap-3">
            <a href="/dashboard/new" className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-white dark:text-black dark:hover:bg-slate-200">Buat Rencana Baru</a>
            <a href="/dashboard/browse" className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-[#151515]">Cari Roadmap</a>
          </div>
        </div>
      )}
      {!ready && (
        <div className="space-y-12" aria-hidden>
          <section>
            <div className="mb-4 flex items-center justify-between animate-pulse">
              <div className="h-5 w-40 rounded bg-slate-200 dark:bg-[#1e1e1e]" />
              <div className="h-4 w-10 rounded bg-slate-200 dark:bg-[#1e1e1e]" />
            </div>
            <RoadmapOwnedSkeleton />
          </section>
          <section>
            <div className="mb-4 flex items-center justify-between animate-pulse">
              <div className="h-5 w-52 rounded bg-slate-200 dark:bg-[#1e1e1e]" />
              <div className="h-4 w-10 rounded bg-slate-200 dark:bg-[#1e1e1e]" />
            </div>
            <RoadmapOwnedSkeleton />
          </section>
        </div>
      )}
      {ready && (own.length + saved.length > 0) && (
        <div className="space-y-10">
          {own.length > 0 && (
            <section>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Dibuat oleh Saya</h2>
                <div className="text-sm text-slate-500">{own.length} item</div>
              </div>
              <RoadmapGridClient items={own as any} />
            </section>
          )}
          {saved.length > 0 && (
            <section>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Disimpan dari Luar</h2>
                <div className="text-sm text-slate-500">{saved.length} item</div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {saved.map((i: any) => {
                  const hrefOverride = i._cloneId ? `/dashboard/roadmaps/${i._cloneId}` : `/dashboard/roadmaps/open/${i.id}`;
                  return <RoadmapCard key={i.id} item={i} hideInlineTopics hrefOverride={hrefOverride} />;
                })}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
