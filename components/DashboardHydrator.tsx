"use client";
import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import DashboardTabs from './DashboardTabs';
import InProgressScroller from './InProgressScroller';
import { InProgressSkeleton, TabsGridSkeleton } from './skeletons/DashboardSkeleton';

type Item = any;

export default function DashboardHydrator({ initialPopular = [], initialTopics = [] }: { initialPopular: Item[]; initialTopics: Item[] }) {
  const [loading, setLoading] = useState(true);
  const [popular, setPopular] = useState<Item[]>(initialPopular);
  const [forYou, setForYou] = useState<Item[]>([]);
  const [inProgress, setInProgress] = useState<Item[]>([]);
  const [topics, setTopics] = useState<Item[]>(initialTopics);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    const el = rootRef.current;
    if (!el) return;
    let abort = false;

    const runFetch = () => {
      if (startedRef.current) return;
      startedRef.current = true;
      (async () => {
        try {
          const res = await fetch('/api/dashboard/summary', { cache: 'no-store' });
          if (!res.ok) return;
          const json = await res.json();
          if (abort) return;
          setPopular(json.popular || []);
          setTopics(json.topics || []);
          setInProgress(json.inProgress || []);
          setForYou(json.forYou || []);
        } finally {
          if (!abort) setLoading(false);
        }
      })();
    };

    // Idle hint
    const requestIdle = (cb: () => void) => {
      if (typeof (window as any).requestIdleCallback === 'function') {
        (window as any).requestIdleCallback(cb, { timeout: 1500 });
      } else {
        setTimeout(cb, 250);
      }
    };

    // If in viewport already, trigger soon, otherwise observe
    if (typeof IntersectionObserver !== 'undefined') {
      const io = new IntersectionObserver((entries) => {
        entries.forEach(e => {
          if (e.isIntersecting) {
            requestIdle(runFetch);
            io.disconnect();
          }
        });
      }, { rootMargin: '120px' });
      io.observe(el);
      return () => { abort = true; io.disconnect(); };
    } else {
      requestIdle(runFetch);
      return () => { abort = true; };
    }
  }, []);

  return (
    <div ref={rootRef} aria-busy={loading} aria-live="polite">
      {loading ? (
        <div className="animate-pulse select-none" aria-hidden>
          <InProgressSkeleton />
          <TabsGridSkeleton />
        </div>
      ) : (
        <>
          {inProgress.length > 0 && (
            <div className="mt-4">
              <InProgressScroller items={inProgress} />
            </div>
          )}
          <div className="mt-6">
            <DashboardTabs popular={popular} forYou={forYou} />
          </div>
        </>
      )}
    </div>
  );
}
