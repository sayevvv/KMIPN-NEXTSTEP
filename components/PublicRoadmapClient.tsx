"use client";
import { Fragment, useState } from 'react';
import { Transition } from '@headlessui/react';
import RoadmapGraph from '@/components/RoadmapGraph';

export default function PublicRoadmapClient({ content }: { content: any }) {
  const [selectedMilestone, setSelectedMilestone] = useState<any | null>(null);
  const [nodeSummary, setNodeSummary] = useState<string | null>(null);

  const openMilestoneModal = (m: any) => {
    setSelectedMilestone(m);
    try {
      const details = Array.isArray((m as any).subbab)
        ? (m as any).subbab.join(' | ')
        : (Array.isArray((m as any).sub_tasks) ? (m as any).sub_tasks.map((t: any) => (typeof t === 'string' ? t : t?.task)).join(' | ') : '');
      const cacheKey = `nodeSummary:${m.topic}:${details}`;
      const cached = typeof window !== 'undefined' ? localStorage.getItem(cacheKey) : null;
      if (cached) {
        setNodeSummary(cached);
      } else {
        setNodeSummary(null);
        fetch('/api/generate-explanation-short', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ topic: m.topic, details })
        })
          .then(async (r) => (r.ok ? r.json() : Promise.reject(new Error('Gagal generate ringkasan'))))
          .then((j) => {
            const summary = (j?.explanation || '').toString();
            if (summary) {
              setNodeSummary(summary);
              try { localStorage.setItem(cacheKey, summary); } catch {}
            }
          })
          .catch(() => {});
      }
    } catch {}
  };

  return (
    <>
      <div className="h-[70vh]">
        <RoadmapGraph 
          data={{ milestones: content?.milestones || [] }} 
          onNodeClick={openMilestoneModal} 
          promptMode={'advanced'}
          startButtonLabel="Detail"
        />
      </div>

      {/* Node Detail Modal */}
      {selectedMilestone && (
        <Transition as={Fragment} show={true} appear>
          <div className="fixed inset-0 z-50 flex items-center justify-center" role="dialog" aria-modal="true">
            <Transition.Child as={Fragment} enter="ease-out duration-300" enterFrom="opacity-0" enterTo="opacity-100" leave="ease-in duration-200" leaveFrom="opacity-100" leaveTo="opacity-0">
              <div className="fixed inset-0 transition-opacity bg-black/60 backdrop-blur-sm" onClick={() => setSelectedMilestone(null)} />
            </Transition.Child>
            <Transition.Child as={Fragment} enter="ease-out duration-300" enterFrom="opacity-0 scale-95" enterTo="opacity-100 scale-100" leave="ease-in duration-200" leaveFrom="opacity-100 scale-100" leaveTo="opacity-0 scale-95">
              <div className="relative bg-white dark:bg-[#0f0f0f] rounded-2xl shadow-2xl w-[min(92vw,720px)] max-h-[80vh] flex flex-col overflow-hidden">
                <header className="flex items-center justify-between flex-shrink-0 p-4 border-b border-slate-200 dark:border-[#1f1f1f]">
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold tracking-widest uppercase text-blue-600 dark:text-blue-400">{selectedMilestone.timeframe || 'Tahap'}</div>
                    <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white">{selectedMilestone.topic}</h2>
                    <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-slate-600 dark:text-neutral-400">
                      {selectedMilestone.estimated_dates ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 dark:bg-[#121212] px-2 py-1">{selectedMilestone.estimated_dates}</span>
                      ) : null}
                      {selectedMilestone.daily_duration ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 dark:bg-[#121212] px-2 py-1">{selectedMilestone.daily_duration}/hari</span>
                      ) : null}
                    </div>
                  </div>
                  <button onClick={() => setSelectedMilestone(null)} className="p-1 transition-colors rounded-full text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1a1a1a]" aria-label="Tutup modal">
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                  </button>
                </header>
                <div className="flex-1 overflow-y-auto p-5">
                  <div className="mb-4">
                    <div className="text-xs font-semibold tracking-wider text-slate-500 dark:text-slate-400 mb-1">Ringkasan Singkat</div>
                    {nodeSummary ? (
                      <p className="text-sm leading-relaxed text-slate-700 dark:text-neutral-300 whitespace-pre-wrap">{nodeSummary}</p>
                    ) : (
                      <div className="space-y-2">
                        <div className="h-3.5 bg-slate-200 dark:bg-slate-700 rounded w-5/6 animate-pulse"></div>
                        <div className="h-3.5 bg-slate-200 dark:bg-slate-700 rounded w-full animate-pulse"></div>
                        <div className="h-3.5 bg-slate-200 dark:bg-slate-700 rounded w-4/6 animate-pulse"></div>
                      </div>
                    )}
                  </div>
                  <h3 className="font-semibold text-slate-800 dark:text-neutral-200 text-sm">Subbab</h3>
                  {Array.isArray((selectedMilestone as any).subbab) && (selectedMilestone as any).subbab.length ? (
                    <ol className="mt-2 space-y-2 text-sm list-decimal list-inside text-slate-700 dark:text-neutral-300">
                      {(selectedMilestone as any).subbab.map((title: string, ti: number) => (
                        <li key={ti} className="leading-relaxed">{title}</li>
                      ))}
                    </ol>
                  ) : Array.isArray((selectedMilestone as any).sub_tasks) && (selectedMilestone as any).sub_tasks.length ? (
                    <ol className="mt-2 space-y-2 text-sm list-decimal list-inside text-slate-700 dark:text-neutral-300">
                      {(selectedMilestone as any).sub_tasks.map((t: any, ti: number) => {
                        const title = typeof t === 'string' ? t : (t?.task || '');
                        return <li key={ti} className="leading-relaxed">{title}</li>;
                      })}
                    </ol>
                  ) : (
                    <p className="mt-2 text-sm text-slate-500 dark:text-neutral-500">Belum ada detail subbab.</p>
                  )}
                </div>
              </div>
            </Transition.Child>
          </div>
        </Transition>
      )}
    </>
  );
}
