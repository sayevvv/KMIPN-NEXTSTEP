"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, ChevronLeft, List, X, Trophy } from "lucide-react";

type ReaderOutlineNode = {
  label: string;
  href: string;
  generated: boolean;
  isActive: boolean;
  isQuiz?: boolean;
};

type ReaderOutlineSection = {
  label: string;
  generated: boolean;
  nodes: ReaderOutlineNode[];
};

type ReaderOutlineHeader = {
  backHref: string;
  roadmapTitle: string;
  indicator?: string;
};

interface ReaderRightTOCProps {
  header: ReaderOutlineHeader;
  sections: ReaderOutlineSection[];
}

export default function ReaderRightTOC({ header, sections }: ReaderRightTOCProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const hasSections = Array.isArray(sections) && sections.length > 0;

  useEffect(() => {
    try {
      const event = new CustomEvent('reader:outline-toggle', { detail: { open: mobileOpen } });
      window.dispatchEvent(event);
    } catch {}
  }, [mobileOpen]);

  return (
    <>
      <div className="w-full flex-none border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-black xl:w-[22rem] xl:border-b-0 xl:border-r xl:bg-slate-50 dark:xl:bg-[#0b0b0b]">
        {/* Mobile header */}
        <div className="xl:hidden">
          <div className="flex items-center justify-between gap-3 px-4 py-4">
            <Link
              href={header.backHref}
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-sm font-medium text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600 hover:text-slate-900 dark:hover:text-white"
              aria-label="Kembali ke roadmap"
            >
              <ChevronLeft className="h-4 w-4" />
              <span className="sr-only">Kembali</span>
            </Link>
            <div className="min-w-0 flex-1 text-center">
              <div className="text-[11px] uppercase tracking-wide text-slate-400 dark:text-slate-500">Materi Belajar</div>
              <div className="truncate text-base font-semibold text-slate-900 dark:text-white" title={header.roadmapTitle}>
                {header.roadmapTitle}
              </div>
              {header.indicator ? (
                <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">{header.indicator}</div>
              ) : null}
            </div>
            {hasSections ? (
              <button
                type="button"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600 hover:text-slate-900 dark:hover:text-white"
                onClick={() => setMobileOpen(true)}
                aria-label="Buka daftar materi"
              >
                <List className="h-5 w-5" />
              </button>
            ) : (
              <span className="h-10 w-10" aria-hidden />
            )}
          </div>
        </div>

        {/* Desktop outline */}
        <div className="hidden xl:flex">
          <div className="sticky top-0 flex h-screen w-full flex-col overflow-hidden border-r border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0b0b0b]/80 backdrop-blur-sm">
            <header className="border-b border-slate-200 dark:border-slate-800 px-6 pb-6 pt-10">
              <Link
                href={header.backHref}
                className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                aria-label="Kembali ke roadmap"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Kembali</span>
              </Link>
              <div className="mt-8 space-y-1">
                <div className="text-[11px] uppercase tracking-[0.15em] text-slate-400 dark:text-slate-500">Materi Belajar</div>
                <h1 className="text-lg font-semibold leading-snug text-slate-900 dark:text-white" title={header.roadmapTitle}>
                  <span className="line-clamp-2">{header.roadmapTitle}</span>
                </h1>
                {header.indicator ? (
                  <div className="text-xs text-slate-500 dark:text-slate-400">{header.indicator}</div>
                ) : null}
              </div>
            </header>

            {hasSections ? (
              <nav className="flex-1 overflow-y-auto px-4 pb-10 pt-6">
                <ul className="space-y-6">
                  {sections.map((section, idx) => {
                    const sectionActive = section.nodes.some((node) => node.isActive);
                    const sectionLabelBase = "px-3 text-[11px] font-semibold uppercase tracking-wide transition-colors";
                    let sectionLabelClass = "text-slate-300 dark:text-slate-600";
                    if (sectionActive) {
                      sectionLabelClass = "text-blue-900 dark:text-blue-400";
                    } else if (section.generated) {
                      sectionLabelClass = "text-slate-500 dark:text-slate-400";
                    }
                    return (
                      <li key={`${section.label}-${idx}`} className="space-y-2">
                        <div
                          className={`${sectionLabelBase} ${sectionLabelClass}`}
                          title={section.label}
                        >
                          <span className="truncate">{section.label}</span>
                        </div>
                        <ul className="space-y-1">
                          {section.nodes.map((node, subIdx) => {
                            const baseClass =
                              "block rounded-lg pl-3 pr-6 py-2 text-sm transition-colors truncate";
                            let stateClass = "text-slate-600 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:text-blue-900 dark:hover:text-blue-300";
                            if (node.isActive) {
                              stateClass = "bg-blue-100/70 dark:bg-blue-900/30 text-blue-900 dark:text-blue-300 font-semibold";
                            } else if (!node.generated) {
                              stateClass = "text-slate-300 dark:text-slate-600";
                            }
                            return (
                              <li key={`${section.label}-${subIdx}`}>
                                <Link
                                  href={node.href}
                                  className={`${baseClass} ${stateClass}`}
                                  title={node.label}
                                  aria-current={node.isActive ? "page" : undefined}
                                >
                                  <span className="flex items-center gap-2 truncate">
                                    {node.isQuiz ? (
                                      <Trophy className="h-3.5 w-3.5 text-amber-500" aria-hidden />
                                    ) : null}
                                    <span className="truncate">{node.label}</span>
                                  </span>
                                </Link>
                              </li>
                            );
                          })}
                        </ul>
                      </li>
                    );
                  })}
                </ul>
              </nav>
            ) : (
              <div className="flex flex-1 items-center justify-center px-6 text-center text-sm text-slate-400 dark:text-slate-500">
                Belum ada konten untuk roadmap ini.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile sheet */}
      {hasSections && mobileOpen && (
        <div className="fixed inset-0 z-40 xl:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMobileOpen(false)} aria-hidden="true" />
          <div className="absolute inset-x-0 bottom-0 max-h-[75vh] rounded-t-3xl bg-white dark:bg-[#0f0f0f] shadow-xl flex flex-col">
            <div className="flex items-center justify-between px-4 pt-4 pb-2">
              <div className="text-sm font-semibold text-slate-700 dark:text-slate-200">Daftar Materi</div>
              <button
                type="button"
                className="rounded-full p-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                onClick={() => setMobileOpen(false)}
                aria-label="Tutup daftar materi"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-2 pb-6">
              <ul className="space-y-5">
                {sections.map((section, idx) => {
                  const sectionActive = section.nodes.some((node) => node.isActive);
                  const sectionLabelBase = "px-3 text-[11px] font-semibold uppercase tracking-wide transition-colors";
                  let sectionLabelClass = "text-slate-300 dark:text-slate-600";
                  if (sectionActive) {
                    sectionLabelClass = "text-blue-900 dark:text-blue-400";
                  } else if (section.generated) {
                    sectionLabelClass = "text-slate-500 dark:text-slate-400";
                  }
                  return (
                    <li key={`mobile-${section.label}-${idx}`} className="space-y-2">
                      <div
                        className={`${sectionLabelBase} ${sectionLabelClass}`}
                        title={section.label}
                      >
                        <span className="truncate">{section.label}</span>
                      </div>
                      <ul className="space-y-1">
                        {section.nodes.map((node, subIdx) => {
                          const baseClass =
                            "block rounded-lg pl-3 pr-6 py-3 text-sm transition-colors truncate";
                          let stateClass = "text-slate-600 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:text-blue-900 dark:hover:text-blue-300";
                          if (node.isActive) {
                            stateClass = "bg-blue-100/80 dark:bg-blue-900/30 text-blue-900 dark:text-blue-300 font-semibold";
                          } else if (!node.generated) {
                            stateClass = "text-slate-300 dark:text-slate-600";
                          }
                          return (
                            <li key={`mobile-${section.label}-${subIdx}`}>
                              <Link
                                href={node.href}
                                className={`${baseClass} ${stateClass}`}
                                title={node.label}
                                aria-current={node.isActive ? "page" : undefined}
                                onClick={() => setMobileOpen(false)}
                              >
                                <span className="flex items-center gap-2 truncate">
                                  {node.isQuiz ? (
                                    <Trophy className="h-3.5 w-3.5 text-amber-500" aria-hidden />
                                  ) : null}
                                  <span className="truncate">{node.label}</span>
                                </span>
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </div>
        </div>
      )}
    </>
  );
}
