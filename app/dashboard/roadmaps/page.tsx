/** User roadmaps list: owned + saved (with topics & sorting). */
// app/dashboard/roadmaps/page.tsx
import { getServerSession } from 'next-auth';
import { authOptions } from '@/auth.config';
import { prisma } from '@/lib/prisma';
import Link from 'next/link';
import RoadmapSortSelect from '@/components/RoadmapSortSelect';
import RoadmapsHydrator from '@/components/RoadmapsHydrator';

export default async function RoadmapIndexPage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const session = (await getServerSession(authOptions as any)) as any;
  if (!session?.user?.id) {
    return (
      <div className="flex h-full flex-col items-center justify-center text-center p-8 bg-white">
        <h1 className="text-2xl font-bold text-slate-800">Akses Ditolak</h1>
        <p className="mt-2 text-slate-600 max-w-md">Login untuk melihat koleksi roadmap Anda.</p>
        <Link href="/login?callbackUrl=/dashboard/roadmaps" className="mt-6 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700">Login</Link>
      </div>
    );
  }

  const sp = await searchParams;
  const sort = (typeof sp?.sort === 'string' ? sp?.sort : 'updated_desc') as string;
  const orderBy: any = (() => {
    switch (sort) {
      case 'updated_asc':
        return { updatedAt: 'asc' };
      case 'created_desc':
        return { createdAt: 'desc' };
      case 'created_asc':
        return { createdAt: 'asc' };
      case 'title_asc':
        return { title: 'asc' };
      case 'title_desc':
        return { title: 'desc' };
      case 'access_desc':
        return [{ progress: { updatedAt: 'desc' } }, { updatedAt: 'desc' }];
      case 'access_asc':
        return [{ progress: { updatedAt: 'asc' } }, { updatedAt: 'asc' }];
      default:
        return { updatedAt: 'desc' };
    }
  })();

  const items = await prisma.roadmap.findMany({ where: { userId: session.user.id }, orderBy });
  const own = items.filter((i: any) => !i.sourceId);
  // Attach topics for own roadmaps
  const ownTopicRows = own.length ? await (prisma as any).roadmapTopic.findMany({ where: { roadmapId: { in: own.map((i: any) => i.id) } }, include: { topic: true }, orderBy: [{ isPrimary: 'desc' }, { confidence: 'desc' }] }) : [];
  const topicsByOwn: Record<string, Array<{ slug: string; name: string; isPrimary: boolean }>> = {};
  for (const r of ownTopicRows) {
    const arr = (topicsByOwn[r.roadmapId] ||= []);
    if (r.topic) arr.push({ slug: r.topic.slug, name: r.topic.name, isPrimary: !!r.isPrimary });
  }
  const ownWithTopics = own.map((i: any) => ({ ...i, topics: (topicsByOwn[i.id] || []).slice(0, 5) }));
  // Saved from public: join via RoadmapSave -> Roadmap
  const saves = await prisma.roadmapSave.findMany({ where: { userId: session.user.id }, orderBy: { createdAt: 'desc' } });
  const savedIds = saves.map((s: any) => s.roadmapId);
  const savedItemsRaw = savedIds.length ? await prisma.roadmap.findMany({ where: { id: { in: savedIds } }, select: { id: true, title: true, slug: true, updatedAt: true, user: { select: { name: true, image: true } } } }) : [];
  // Find private clones for these saved sources (created when user saved from public)
  const clones = savedIds.length ? await prisma.roadmap.findMany({ where: { userId: session.user.id, sourceId: { in: savedIds } }, select: { id: true, sourceId: true } }) : [];
  const cloneBySource: Record<string, string> = Object.fromEntries((clones as any).map((c: any) => [c.sourceId as string, c.id as string]));
  // Attach topics to saved items
  const savedIdsUnique = savedItemsRaw.map((i: any) => i.id);
  const savedTopicRows = savedItemsRaw.length ? await (prisma as any).roadmapTopic.findMany({ where: { roadmapId: { in: savedIdsUnique } }, include: { topic: true }, orderBy: [{ isPrimary: 'desc' }, { confidence: 'desc' }] }) : [];
  const topicsBySaved: Record<string, Array<{ slug: string; name: string; isPrimary: boolean }>> = {};
  for (const r of savedTopicRows) {
    const arr = (topicsBySaved[r.roadmapId] ||= []);
    if (r.topic) arr.push({ slug: r.topic.slug, name: r.topic.name, isPrimary: !!r.isPrimary });
  }
  const savedAggRows = savedItemsRaw.length ? await (prisma as any).roadmapAggregates.findMany({ where: { roadmapId: { in: savedIdsUnique } }, select: { roadmapId: true, avgStars: true, ratingsCount: true } }) : [];
  const aggBySaved: Record<string, { avgStars?: number | null; ratingsCount?: number | null }> = Object.fromEntries(
    savedAggRows.map((agg: any) => [agg.roadmapId, { avgStars: agg.avgStars ?? 0, ratingsCount: agg.ratingsCount ?? 0 }])
  );

  const savedWithTopics = savedItemsRaw.map((i: any) => ({
    ...i,
    topics: (topicsBySaved[i.id] || []).slice(0, 5),
    avgStars: aggBySaved[i.id]?.avgStars ?? 0,
    ratingsCount: aggBySaved[i.id]?.ratingsCount ?? 0,
    _cloneId: cloneBySource[i.id] || null,
  }));
  const saveOrder = Object.fromEntries(savedIds.map((id, idx) => [id, idx]));
  const savedItems = savedWithTopics.sort((a: any, b: any) => (saveOrder[a.id] ?? 0) - (saveOrder[b.id] ?? 0));

  return (
    <div className="h-full overflow-y-auto bg-white dark:bg-black">
      <header className="p-6 sm:p-8 border-b border-slate-200 dark:border-slate-800 sticky top-0 bg-white/80 dark:bg-black/80 backdrop-blur-sm z-10">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-slate-900 dark:text-slate-100">Roadmap Saya</h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 truncate hidden sm:block">Kelola roadmap yang kamu buat dan salinan dari publik. Klik kartu untuk membuka, gunakan sortir di kanan.</p>
          </div>
          <div className="hidden md:block">
            <RoadmapSortSelect current={typeof sp?.sort === 'string' ? (sp?.sort as string) : 'updated_desc'} />
          </div>
        </div>
      </header>
      <div className="px-6 pt-3 md:hidden">
        <RoadmapSortSelect current={typeof sp?.sort === 'string' ? (sp?.sort as string) : 'updated_desc'} />
      </div>
      <RoadmapsHydrator own={ownWithTopics as any} saved={savedItems as any} />
    </div>
  );
}
