"use client";
import React, { useEffect, useRef, useState } from 'react';
import { BrowseGridSkeleton, BrowseSidebarSkeleton } from '@/components/skeletons/BrowseSkeleton';
import RoadmapCard from '@/components/RoadmapCard';
import BrowseSignupClient from '@/app/dashboard/browse/signup-client';

interface BrowseHydratorProps {
  items: any[];
  isLoggedIn: boolean;
}

export default function BrowseHydrator({ items, isLoggedIn }: BrowseHydratorProps) {
  const [ready, setReady] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (ready) return;
    const el = containerRef.current;
    if (!el) return;
    const reveal = () => {
      // Guarantee skeleton visible at least one frame + slight delay
      const start = performance.now();
      const MIN_DELAY = 120; // ms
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
  <div ref={containerRef} className={`flex gap-8 p-6 md:p-8 transition-opacity duration-300 ${ready ? 'opacity-100' : 'opacity-0'}`} aria-busy={!ready} aria-live="polite">
      {ready ? (
        <>
          <div className="flex-1 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 auto-rows-fr">
            {items.map((item: any) => {
              const own = false; // listing is public browse, ownership not emphasized
              return (
                <div key={item.id} className="h-full">
                  <RoadmapCard item={item} hideInlineTopics={false} hideRatings={own} own={own} showBottomChip bottomMetaAlign />
                </div>
              );
            })}
          </div>
          {!isLoggedIn && (
            <div className="hidden xl:block w-80 shrink-0 pt-2">
              <BrowseSignupClient />
            </div>
          )}
        </>
      ) : (
        <div role="status" className="flex gap-8 w-full" aria-label="Memuat daftar roadmap">
          <BrowseGridSkeleton />
          {!isLoggedIn && <BrowseSidebarSkeleton />}
        </div>
      )}
    </div>
  );
}
