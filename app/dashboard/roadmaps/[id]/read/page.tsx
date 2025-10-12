/** Roadmap reading view: gated sequential milestone/sub access with progress + assistant tools. */
// app/dashboard/roadmaps/[id]/read/page.tsx
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/auth.config';
import { notFound, redirect } from 'next/navigation';
import ReaderProgressClient from '@/components/ReaderProgressClient';
import ReaderAssistantBubble from '@/components/ReaderAssistantBubble';
import ReaderScrollReset from '@/components/ReaderScrollReset';
import ThirdPartyNoiseGuard from '@/components/ThirdPartyNoiseGuard';
import ReaderRightTOC from '@/components/ReaderRightTOC';
// Removed direct FlashcardsInline usage; handled inside IncrementalMaterial.
// Direct import of client component; dynamic with ssr:false is disallowed in Server Components.
import IncrementalMaterial from '@/components/IncrementalMaterial';
import PostStudyRatePrompt from '@/components/PostStudyRatePrompt';
import ReaderHeroImage from '@/components/ReaderHeroImage';
import NextMaterialLink from '@/components/NextMaterialLink';

export default async function ReadMaterialPage(props: any) {
  const { id } = await (props as any).params;
  const sp = await (props as any).searchParams;
  // Auth: require session
  const session = (await getServerSession(authOptions as any)) as any;
  const mParam = Number((sp?.m as any) ?? 0) || 0;
  const sParam = Number((sp?.s as any) ?? 0) || 0;
  if (!session?.user?.id) {
    const qs = `?m=${encodeURIComponent(mParam)}&s=${encodeURIComponent(sParam)}`;
    return redirect(`/login?callbackUrl=${encodeURIComponent(`/dashboard/roadmaps/${id}/read${qs}`)}`);
  }
  // Ownership: only allow owner to access
  const roadmap = await prisma.roadmap.findFirst({ where: { id, userId: session.user.id }, include: { progress: true } });
  if (!roadmap) return notFound();
  const content: any = (roadmap as any).content || {};
  const byMilestone: any[][] = Array.isArray((content as any).materialsByMilestone) ? (content as any).materialsByMilestone : [];
  const tasks = ((roadmap as any).progress?.completedTasks || {}) as Record<string, any>;
  // Clamp m/s to valid bounds
  const m = Math.min(Math.max(0, mParam), Math.max(0, byMilestone.length - 1));
  const s = Math.min(
    Math.max(0, sParam),
    Math.max(0, ((byMilestone?.[m] as any[])?.length || 1) - 1)
  );
  const current = byMilestone?.[m]?.[s];

  // Reintroduce next/prev calculation for explicit navigation + quiz link.
  const totalMilestones = byMilestone.length;
  const currentMilestoneArray: any[] = Array.isArray(byMilestone?.[m]) ? byMilestone[m] : [];
  const totalSubs = currentMilestoneArray.length;
  const atLastSubInMilestone = totalSubs > 0 && s === totalSubs - 1;
  const currentReaderPath = `/dashboard/roadmaps/${roadmap.id}/read?m=${m}&s=${s}`;
  const quizHref = `/dashboard/roadmaps/${roadmap.id}/quiz?m=${m}&returnTo=${encodeURIComponent(currentReaderPath)}`;
  const nextSubHref = atLastSubInMilestone
    ? quizHref
    : `/dashboard/roadmaps/${roadmap.id}/read?m=${m}&s=${s + 1}`;
  const prevSubHref = s > 0
    ? `/dashboard/roadmaps/${roadmap.id}/read?m=${m}&s=${s - 1}`
    : (m > 0
        ? (() => {
            const prevLen = Array.isArray(byMilestone?.[m - 1]) ? byMilestone[m - 1].length : 0;
            return prevLen ? `/dashboard/roadmaps/${roadmap.id}/read?m=${m - 1}&s=${Math.max(0, prevLen - 1)}` : `/dashboard/roadmaps/${roadmap.id}/read?m=${m - 1}&s=0`;
          })()
        : null);

  const thisMilestone: any[] = Array.isArray(byMilestone?.[m]) ? byMilestone[m] : [];
  const totalCurrentMilestone = thisMilestone.length;
  const indicator = totalCurrentMilestone > 0 ? `Subbab ${s + 1} dari ${totalCurrentMilestone}` : '';
  const rawMilestones = Array.isArray(content?.milestones) ? content.milestones : [];
  const milestoneCount = Math.max(rawMilestones.length, byMilestone.length);
  const outlineSections = Array.from({ length: milestoneCount }).map((_, milestoneIdx) => {
    const milestoneData = rawMilestones[milestoneIdx] || {};
    const timeframeLabel = typeof milestoneData?.timeframe === 'string' ? milestoneData.timeframe.trim() : '';
    const milestoneLabelSource = (() => {
      const title = typeof milestoneData?.title === 'string' ? milestoneData.title.trim() : '';
      if (title) return title;
      const name = typeof milestoneData?.name === 'string' ? milestoneData.name.trim() : '';
      if (name) return name;
      return timeframeLabel;
    })();
    const milestoneLabel = milestoneLabelSource || `Tahap ${milestoneIdx + 1}`;
    const rawNodes = Array.isArray(milestoneData?.subbab)
      ? milestoneData.subbab
      : Array.isArray(milestoneData?.sub_tasks)
        ? milestoneData.sub_tasks
        : [];
    const generatedNodes = Array.isArray(byMilestone?.[milestoneIdx]) ? byMilestone[milestoneIdx] : [];
    const nodeCount = Math.max(rawNodes.length, generatedNodes.length);
    const nodes: Array<{ label: string; href: string; generated: boolean; isActive: boolean; isQuiz?: boolean }> = Array.from({ length: nodeCount }).map((__, subIdx) => {
      const rawNode = rawNodes[subIdx];
      const generatedNode = generatedNodes[subIdx];
      const rawLabel =
        typeof rawNode === 'string'
          ? rawNode
          : (rawNode?.title || rawNode?.name || rawNode?.heading || '');
      const generatedLabel =
        generatedNode?.title || generatedNode?.front || generatedNode?.name || '';
      const label = (rawLabel || generatedLabel || `Subbab ${subIdx + 1}`).toString().trim();
      const generated = Boolean(
        generatedNode && typeof generatedNode.body === 'string' && generatedNode.body.trim().length > 0
      );
      return {
        label,
        href: `/dashboard/roadmaps/${roadmap.id}/read?m=${milestoneIdx}&s=${subIdx}`,
        generated,
        isActive: milestoneIdx === m && subIdx === s
      };
    });
    const backTarget = nodes.length
      ? nodes[0].href
      : `/dashboard/roadmaps/${roadmap.id}/read?m=${milestoneIdx}&s=0`;
    const quizHrefForMilestone = `/dashboard/roadmaps/${roadmap.id}/quiz?m=${milestoneIdx}&returnTo=${encodeURIComponent(backTarget)}`;
    const quizUnlocked = true;
    nodes.push({
      label: 'Kuis',
      href: quizHrefForMilestone,
      generated: quizUnlocked,
      isActive: false,
      isQuiz: true,
    });
    return {
      label: milestoneLabel,
      generated: nodes.some((node) => node.generated),
      nodes
    };
  });
  // Removed hasNextInSameMilestone (unused)
  // Removed quizPassed and prefetch image logic (not used downstream after simplification).

  return (
    <div className="relative flex h-full min-h-0 flex-col bg-white dark:bg-black">
      <div className="flex flex-1 min-h-0 flex-col xl:flex-row">
        <ReaderRightTOC
          header={{
            backHref: `/dashboard/roadmaps/${roadmap.id}`,
            roadmapTitle: String(roadmap.title || 'Materi Belajar'),
            indicator,
          }}
          sections={outlineSections}
        />
        <div className="flex-1 min-h-0">
          <div id="reader-scroller" className="h-full overflow-y-auto">
            <div className="px-4 pb-12 pt-6 sm:px-6 xl:px-10">
              <div className="mx-auto w-full max-w-3xl">
                <div className="mb-6 xl:hidden">
                  <ReaderHeroImage
                    seed={String(roadmap.slug || roadmap.title || roadmap.id)}
                    priority
                    preloadId="reader"
                  />
                </div>
                <div className="mb-6 hidden xl:block">
                  <ReaderHeroImage
                    seed={String(roadmap.slug || roadmap.title || roadmap.id)}
                    priority
                    preloadId="reader-desktop"
                  />
                </div>
                <IncrementalMaterial
                  key={`mat-${roadmap.id}-${m}-${s}`}
                  roadmapId={roadmap.id}
                  m={m}
                  s={s}
                  initialMaterial={current || null}
                />
                <div className="mt-10 flex flex-col gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      {prevSubHref && (
                        <NextMaterialLink
                          href={prevSubHref}
                          roadmapId={roadmap.id}
                          m={m}
                          s={s}
                          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                        >
                          ← Sebelumnya
                        </NextMaterialLink>
                      )}
                    </div>
                    <div className="flex-1 text-center text-xs text-slate-500 dark:text-slate-400">
                      {atLastSubInMilestone ? `Akhir tahap ${m + 1}` : `Bagian ${s + 1} dari ${totalSubs}`}
                    </div>
                    <div>
                      {nextSubHref && (
                        <NextMaterialLink
                          href={nextSubHref}
                          roadmapId={roadmap.id}
                          m={m}
                          s={s}
                          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                        >
                          {atLastSubInMilestone ? 'Mulai Kuis →' : 'Selanjutnya →'}
                        </NextMaterialLink>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <ReaderProgressClient roadmapId={roadmap.id} m={m} s={s} />
      <ReaderScrollReset deps={[m, s]} behavior="smooth" />
      <ThirdPartyNoiseGuard />
      <ReaderAssistantBubble />
      {(roadmap as any).sourceId ? (
        <PostStudyRatePrompt sourceRoadmapId={(roadmap as any).sourceId} sourceSlug={(roadmap as any).slug} />
      ) : null}
    </div>
  );
}
