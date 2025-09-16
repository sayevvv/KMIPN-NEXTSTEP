"use client";
import { useState, useMemo } from 'react';
import RoadmapCard from './RoadmapCard';
import { Flame } from 'lucide-react';

type Item = { id: string; title: string; slug: string; avgStars?: number; ratingsCount?: number; verified?: boolean; topics?: Array<{ slug: string; name: string; isPrimary?: boolean }> };

export default function DashboardTabs({ forYou, popular }: { forYou: Item[]; popular: Item[] }) {
  const [activeTab, setActiveTab] = useState<'popular' | 'forYou'>('popular');
  const [pagePopular, setPagePopular] = useState(1);
  const [pageForYou, setPageForYou] = useState(1);
  const pageSize = 6; // adjustable

  const paginatedPopular = useMemo(() => {
    const start = (pagePopular - 1) * pageSize;
    return popular.slice(start, start + pageSize);
  }, [popular, pagePopular]);
  const paginatedForYou = useMemo(() => {
    const start = (pageForYou - 1) * pageSize;
    return forYou.slice(start, start + pageSize);
  }, [forYou, pageForYou]);
  const totalPopularPages = Math.max(1, Math.ceil(popular.length / pageSize));
  const totalForYouPages = Math.max(1, Math.ceil(forYou.length / pageSize));

  function changeTab(tab: 'popular' | 'forYou') {
    setActiveTab(tab);
    // reset to first page when switching
    if (tab === 'popular') setPagePopular(1); else setPageForYou(1);
  }

  return (
    <div className="mt-6">
      {/* Tabs header - underline style */}
      <div role="tablist" aria-label="Dashboard sections" className="flex items-center gap-6 border-b border-slate-200 dark:border-slate-700">
        <button
          role="tab"
          aria-selected={activeTab === 'popular'}
          aria-controls="popular-panel"
          id="popular-tab"
          onClick={() => changeTab('popular')}
          className={`-mb-px inline-flex items-center gap-2 border-b-2 px-1.5 pb-2 text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
            activeTab === 'popular'
              ? 'border-slate-900 font-semibold text-slate-900 dark:border-white dark:text-white'
              : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
          }`}
        >
          <Flame className="h-4 w-4" />
          Popular
        </button>
        <button
          role="tab"
          aria-selected={activeTab === 'forYou'}
          aria-controls="forYou-panel"
          id="forYou-tab"
          onClick={() => changeTab('forYou')}
          className={`-mb-px inline-flex items-center border-b-2 px-1.5 pb-2 text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
            activeTab === 'forYou'
              ? 'border-slate-900 font-semibold text-slate-900 dark:border-white dark:text-white'
              : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
          }`}
        >
          For You
        </button>
      </div>

      {/* Tab panels */}
      {activeTab === 'popular' ? (
        <div
          role="tabpanel"
          id="popular-panel"
          aria-labelledby="popular-tab"
          className="mt-4 flex flex-col gap-3"
          key="popular-panel"
        >
          {popular.length === 0 ? (
            <div className="text-sm text-slate-500">Belum ada konten populer.</div>
          ) : (
            paginatedPopular.map((i: any) => (
              <div key={`popular-${i.id}`} className="h-full">
                <RoadmapCard item={i} hideInlineTopics={false} bottomMetaAlign={false} showBottomChip={false} />
              </div>
            ))
          )}
          {popular.length > pageSize && (
            <PaginationControls
              page={pagePopular}
              totalPages={totalPopularPages}
              onChange={setPagePopular}
              label="Halaman Popular"
            />
          )}
        </div>
      ) : (
        <div
          role="tabpanel"
          id="forYou-panel"
          aria-labelledby="forYou-tab"
          className="mt-4 flex flex-col gap-3"
          key="forYou-panel"
        >
          {forYou.length === 0 ? (
            <div className="text-sm text-slate-500">Belum ada rekomendasi personal. Mulai buat atau pelajari roadmap untuk melihat rekomendasi.</div>
          ) : (
            paginatedForYou.map((i: any) => (
              <div key={`foryou-${i.id}`} className="h-full">
                <RoadmapCard item={i} hideInlineTopics={false} bottomMetaAlign={false} showBottomChip={false} />
              </div>
            ))
          )}
          {forYou.length > pageSize && (
            <PaginationControls
              page={pageForYou}
              totalPages={totalForYouPages}
              onChange={setPageForYou}
              label="Halaman For You"
            />
          )}
        </div>
      )}
    </div>
  );
}

function PaginationControls({ page, totalPages, onChange, label }: { page: number; totalPages: number; onChange: (p: number) => void; label: string }) {
  if (totalPages <= 1) return null;
  return (
    <div className="mt-4 flex items-center justify-between border-t border-slate-200 dark:border-slate-700 pt-4" aria-label={label}>
      <div className="text-xs text-slate-500">Halaman {page} dari {totalPages}</div>
      <div className="inline-flex items-center gap-2">
        <button
          type="button"
          onClick={() => onChange(Math.max(1, page - 1))}
          disabled={page === 1}
          className="px-3 py-1.5 rounded-md border text-xs font-medium disabled:opacity-40 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
        >Prev</button>
        <button
          type="button"
          onClick={() => onChange(Math.min(totalPages, page + 1))}
          disabled={page === totalPages}
          className="px-3 py-1.5 rounded-md border text-xs font-medium disabled:opacity-40 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
        >Next</button>
      </div>
    </div>
  );
}
