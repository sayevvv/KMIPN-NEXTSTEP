"use client";
import React, { useEffect, useState } from 'react';
import { BrowseGridSkeleton, BrowseSidebarSkeleton } from '@/components/skeletons/BrowseSkeleton';
import RoadmapCard from '@/components/RoadmapCard';
import BrowseSignupClient from '@/app/dashboard/browse/signup-client';

import BrowseGridMiniSkeleton from '@/components/BrowseGridMiniSkeleton';

interface BrowseHydratorProps {
  items: any[];
  isLoggedIn: boolean;
  topicKey?: string; // current topic filter identifier
}

export default function BrowseHydrator({ items, isLoggedIn, topicKey }: BrowseHydratorProps) {
  const [initialReady, setInitialReady] = useState(false);
  const [reloadActive, setReloadActive] = useState(false);
  const prevTopicRef = React.useRef<string | undefined>(topicKey);
  const clearTimerRef = React.useRef<any>(null);
  const hardFailSafeRef = React.useRef<any>(null);

  // Initial skeleton control
  useEffect(() => {
    if (initialReady) return;
    const t = setTimeout(() => setInitialReady(true), 140);
    return () => clearTimeout(t);
  }, [initialReady]);

  // Detect topic changes AFTER initial ready.
  useEffect(() => {
    if (!initialReady) return; // ignore until first paint done
    if (prevTopicRef.current !== topicKey) {
      prevTopicRef.current = topicKey;
      setReloadActive(true);
      // Soft clear after 260ms (enough for visual feedback)
      if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
      clearTimerRef.current = setTimeout(() => setReloadActive(false), 260);
      // Hard fail-safe (never stick) 1.5s
      if (hardFailSafeRef.current) clearTimeout(hardFailSafeRef.current);
      hardFailSafeRef.current = setTimeout(() => setReloadActive(false), 1500);
    }
  }, [topicKey, initialReady]);

  // If new items arrive while reloading, we can end sooner.
  useEffect(() => {
    if (!reloadActive) return;
    if (items && items.length >= 0) {
      // Next animation frame for smoother transition
      requestAnimationFrame(() => setReloadActive(false));
    }
  }, [items, reloadActive]);

  useEffect(() => () => {
    if (clearTimerRef.current) clearTimeout(clearTimerRef.current);
    if (hardFailSafeRef.current) clearTimeout(hardFailSafeRef.current);
  }, []);

  // Derived flags for rendering phases
  const showInitialSkeleton = !initialReady; // First mount only
  const showReloadSkeleton = initialReady && reloadActive; // Topic change mini skeleton

  return (
  <div className={`flex gap-8 p-6 md:p-8 ${showInitialSkeleton ? 'opacity-0' : 'opacity-100'} transition-opacity duration-300`} aria-busy={showInitialSkeleton || showReloadSkeleton} aria-live="polite" data-topic={topicKey}>
      {showInitialSkeleton ? (
        <div role="status" className="flex gap-8 w-full" aria-label="Memuat daftar roadmap">
          <BrowseGridSkeleton />
          {!isLoggedIn && <BrowseSidebarSkeleton />}
        </div>
      ) : showReloadSkeleton ? (
        <BrowseGridMiniSkeleton sidebar={!isLoggedIn} />
      ) : (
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
      )}
    </div>
  );
}
