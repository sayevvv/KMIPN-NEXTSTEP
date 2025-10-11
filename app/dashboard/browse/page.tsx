/** Browse published roadmaps with filtering, search, sorting, topic chips & pagination. */
// app/dashboard/browse/page.tsx
import Link from 'next/link';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/auth.config';
import { prisma } from '@/lib/prisma';
import BrowseTopicChips from '@/components/BrowseTopicChips';
import BrowseMainClient from '@/components/BrowseMainClient';
import { cache } from 'react';
// keep sidebar signup inside hydrator

type BrowseParams = { q?: string; sort?: string; page?: string; pageSize?: string; topic?: string };
const getData = cache(async function getData(params: BrowseParams) {
  const q = params.q?.toString() || '';
  const sort = (params.sort?.toString() || 'newest').toLowerCase();
  const page = Math.max(Number(params.page || 1), 1);
  const pageSize = Math.min(Math.max(Number(params.pageSize || 12), 1), 50);
  const topic = (params.topic?.toString() || '').trim();
  const skip = (page - 1) * pageSize;
  const take = pageSize;

  let orderBy: any = { publishedAt: 'desc' };
  if (sort === 'oldest') orderBy = { publishedAt: 'asc' };
  else if (sort === 'title_asc') orderBy = { title: 'asc' };
  else if (sort === 'title_desc') orderBy = { title: 'desc' };
  else if (sort === 'verified') orderBy = [{ verified: 'desc' }, { publishedAt: 'desc' }];

  const where: any = { published: true };
  if (q) where.title = { contains: q, mode: 'insensitive' as const };
  if (topic) {
    // Filter by topic via relation
    where.roadmapTopic = { some: { topic: { slug: topic } } };
  }

  try {
    const [items, total] = await Promise.all([
      (prisma as any).roadmap.findMany({
        where,
        orderBy,
        take,
        skip,
        select: {
          id: true,
          userId: true,
          title: true,
          slug: true,
          publishedAt: true,
          verified: true,
          user: { select: { name: true, image: true } },
        },
      }),
      (prisma as any).roadmap.count({ where }),
    ]);

    const ids = items.map((i: any) => i.id);
    const topicRows = ids.length
      ? await (prisma as any).roadmapTopic.findMany({ where: { roadmapId: { in: ids } }, include: { topic: true }, orderBy: [{ isPrimary: 'desc' }, { confidence: 'desc' }] })
      : [];
    const topicsByRoadmap: Record<string, Array<{ slug: string; name: string; isPrimary: boolean }>> = {};
    for (const r of topicRows) {
      const arr = (topicsByRoadmap[r.roadmapId] ||= []);
      if (r.topic) arr.push({ slug: r.topic.slug, name: r.topic.name, isPrimary: !!r.isPrimary });
    }

    const aggRows = ids.length
      ? await (prisma as any).roadmapAggregates.findMany({ where: { roadmapId: { in: ids } } })
      : [];
    const aggById: Record<string, { avgStars?: number; ratingsCount?: number }> = Object.fromEntries(
      aggRows.map((a: any) => [a.roadmapId, { avgStars: a.avgStars ?? 0, ratingsCount: a.ratingsCount ?? 0 }])
    );

    const itemsWithMeta = items.map((i: any) => ({
      ...i,
      topics: (topicsByRoadmap[i.id] || []).slice(0, 5),
      avgStars: aggById[i.id]?.avgStars ?? 0,
      ratingsCount: aggById[i.id]?.ratingsCount ?? 0,
    }));

    const totalPages = Math.max(Math.ceil(total / pageSize), 1);
    const startItem = total === 0 ? 0 : skip + 1;
    const endItem = Math.min(skip + take, total);
    return { items: itemsWithMeta, total, page, pageSize, totalPages, startItem, endItem };
  } catch {
    return { items: [], total: 0, page, pageSize, totalPages: 1, startItem: 0, endItem: 0 };
  }
});

async function getPopularTopics(limit = 12) {
  try {
    const rows = await (prisma as any).roadmapTopic.groupBy({
      by: ['topicId'],
      _count: { topicId: true },
      orderBy: { _count: { topicId: 'desc' } },
      take: limit,
      where: { roadmap: { published: true } },
    });
    const ids = rows.map((r: any) => r.topicId);
    if (!ids.length) return [];
    const topics = await (prisma as any).topic.findMany({
      where: { id: { in: ids } },
      select: { id: true, slug: true, name: true },
    });
    const byId: Record<string, any> = Object.fromEntries(topics.map((t: any) => [t.id, t]));
    return rows
      .map((r: any) => byId[r.topicId])
      .filter((t: any) => t && t.slug && t.name);
  } catch { return []; }
}

export default async function BrowsePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const q = (sp?.q as string) || '';
  const sort = (sp?.sort as string) || 'newest';
  const page = (sp?.page as string) || '1';
  const pageSize = (sp?.pageSize as string) || '12';
  const topic = (sp?.topic as string) || '';
  const [data, topics, session] = await Promise.all([
    getData({ q, sort, page, pageSize, topic }),
    getPopularTopics(14),
    getServerSession(authOptions as any),
  ]);
  const s: any = session || {};

  const isLoggedIn = !!s?.user?.id;
  return (
    <div className="h-full overflow-y-auto bg-white dark:bg-slate-900">
      <header className="p-6 sm:p-8 border-b border-slate-200 dark:border-slate-800 sticky top-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm z-10" role="banner" aria-labelledby="browse-heading">
        <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 id="browse-heading" className="text-xl sm:text-2xl md:text-3xl font-bold text-slate-900 dark:text-slate-100">Jelajahi Roadmap</h1>
            <p id="browse-desc" className="mt-1 text-slate-500 dark:text-slate-400 hidden sm:block">Koleksi roadmap yang dipublikasikan pengguna.</p>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 md:mt-0" aria-live="polite">
            {data.total > 0 ? (
              <span>Menampilkan {data.startItem}-{data.endItem} dari {data.total}</span>
            ) : 'Tidak ada hasil'}
          </div>
        </div>
        {/* Combined chips + search row */}
        <div className="mt-5 flex flex-col gap-4 md:flex-row md:items-center md:gap-6">
          <div className="md:w-1/2">
            {topics.length > 0 && (
              <BrowseTopicChips topics={topics} currentTopic={topic} q={q} sort={sort} pageSize={pageSize} />
            )}
          </div>
          <form method="GET" action="" className="md:w-1/2 flex items-center gap-3" role="search" aria-describedby="browse-desc">
            <div className="flex items-center gap-3 w-full">
              <div>
                <label htmlFor="browse-sort" className="sr-only">Urutkan</label>
                <select id="browse-sort" name="sort" defaultValue={sort} className="px-3 py-2 rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500">
                  <option value="newest">Terbaru</option>
                  <option value="oldest">Terlama</option>
                  <option value="title_asc">Judul A-Z</option>
                  <option value="title_desc">Judul Z-A</option>
                  <option value="verified">Diverifikasi</option>
                </select>
              </div>
              <div className="flex-1 relative">
                <label htmlFor="browse-q" className="sr-only">Cari Roadmap</label>
                <input
                  id="browse-q"
                  name="q"
                  defaultValue={q}
                  placeholder="Cari roadmap…"
                  className="w-full pl-4 pr-9 py-2.5 rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
                />
                <svg className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
              </div>
              <div className="shrink-0">
                <input type="hidden" name="pageSize" value={pageSize} />
                {topic && <input type="hidden" name="topic" value={topic} />}
                <button type="submit" className="px-6 h-11 leading-none rounded-full bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm transition-colors">Cari</button>
              </div>
            </div>
          </form>
        </div>
      </header>

      <main id="main-content" className="min-h-[60vh]" aria-live="polite">
        <BrowseMainClient items={data?.items || []} isLoggedIn={isLoggedIn} topicKey={topic} />
      </main>

      <div className="px-6 sm:px-8 pb-10 flex items-center justify-between text-sm text-slate-600 dark:text-slate-400">
        <div>Halaman {data?.page || page} dari {data?.totalPages || 1}</div>
        <div className="flex items-center gap-2">
          {Number(data?.page || page) > 1 ? (
            <Link href={{ pathname: '/dashboard/browse', query: { q, sort, page: String(Number(data?.page || page) - 1), pageSize, topic } }} className="px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800">Sebelumnya</Link>
          ) : <span className="px-3 py-1.5 rounded border border-transparent text-slate-400">Sebelumnya</span>}
          {Number(data?.page || page) < Number(data?.totalPages || 1) ? (
            <Link href={{ pathname: '/dashboard/browse', query: { q, sort, page: String(Number(data?.page || page) + 1), pageSize, topic } }} className="px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800">Berikutnya</Link>
          ) : <span className="px-3 py-1.5 rounded border border-transparent text-slate-400">Berikutnya</span>}
        </div>
      </div>
    </div>
  );
}
