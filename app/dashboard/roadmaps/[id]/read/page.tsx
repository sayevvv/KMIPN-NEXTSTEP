/** Roadmap reading view: gated sequential milestone/sub access with progress + assistant tools. */
// app/dashboard/roadmaps/[id]/read/page.tsx
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/auth.config';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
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
import OpenOwiButton from '@/components/OpenOwiButton';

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
  const hasNextMilestone = m < totalMilestones - 1;
  const nextSubHref = atLastSubInMilestone
    ? (hasNextMilestone ? `/dashboard/roadmaps/${roadmap.id}/read?m=${m + 1}&s=0` : null)
    : `/dashboard/roadmaps/${roadmap.id}/read?m=${m}&s=${s + 1}`;
  const prevSubHref = s > 0
    ? `/dashboard/roadmaps/${roadmap.id}/read?m=${m}&s=${s - 1}`
    : (m > 0
        ? (() => {
            const prevLen = Array.isArray(byMilestone?.[m - 1]) ? byMilestone[m - 1].length : 0;
            return prevLen ? `/dashboard/roadmaps/${roadmap.id}/read?m=${m - 1}&s=${Math.max(0, prevLen - 1)}` : `/dashboard/roadmaps/${roadmap.id}/read?m=${m - 1}&s=0`;
          })()
        : null);
  const quizHref = `/dashboard/roadmaps/${roadmap.id}/quiz?m=${m}`;

  const thisMilestone: any[] = Array.isArray(byMilestone?.[m]) ? byMilestone[m] : [];
  const totalCurrentMilestone = thisMilestone.length;
  const indicator = totalCurrentMilestone > 0 ? `Subbab ${s + 1} dari ${totalCurrentMilestone}` : '';
  // Removed hasNextInSameMilestone (unused)
  // Removed quizPassed and prefetch image logic (not used downstream after simplification).

  // Milestone-access gating: to open milestone m (>0), ensure previous milestone (m-1)
  // has all nodes completed AND the quiz recorded (no minimum score required).
  if (m > 0) {
    const prevM = m - 1;
    const prevMilestoneExpected = (Array.isArray(content?.milestones) && content.milestones[prevM])
      ? (Array.isArray(content.milestones[prevM]?.subbab)
          ? content.milestones[prevM].subbab.length
          : (Array.isArray(content.milestones[prevM]?.sub_tasks)
              ? content.milestones[prevM].sub_tasks.length
              : 0))
      : 0;
    const tasks = ((roadmap as any).progress?.completedTasks || {}) as Record<string, any>;
    let firstIncompleteIndex: number | null = null;
    for (let i = 0; i < prevMilestoneExpected; i++) {
      const k = `m-${prevM}-t-${i}`;
      if (!tasks[k]) { firstIncompleteIndex = i; break; }
    }
    const prevQuizKey = `quiz-m-${prevM}`;
    const hasPrevQuiz = !!tasks[prevQuizKey];

    if (firstIncompleteIndex !== null) {
      // Redirect to the first incomplete node of previous milestone
      redirect(`/dashboard/roadmaps/${roadmap.id}/read?m=${prevM}&s=${firstIncompleteIndex}`);
    } else if (!hasPrevQuiz) {
      // All nodes done, but quiz not completed yet
      redirect(`/dashboard/roadmaps/${roadmap.id}/quiz?m=${prevM}`);
    }
  }

  return (
  <div id="reader-scroller" className="h-full overflow-y-auto bg-white">
      <header className="relative p-6 border-b border-slate-200">
        <Link href={`/dashboard/roadmaps/${roadmap.id}`} className="absolute left-6 top-1/2 -translate-y-1/2 inline-flex items-center gap-2 text-slate-700 hover:text-slate-900">
          <ArrowLeft className="h-5 w-5" />
          <span className="font-medium">Kembali</span>
        </Link>
        <div className="text-center">
          <div className="text-sm text-slate-500">{roadmap.title}</div>
          <h1 className="text-xl font-bold text-slate-900">Materi Belajar</h1>
          {indicator ? <div className="text-xs text-slate-500 mt-1">{indicator}</div> : null}
        </div>
        {/* Optional right-side slot
        <div className="hidden sm:block absolute right-6 top-1/2 -translate-y-1/2 text-sm text-slate-600">Progress</div>
        */}
      </header>
  <div className="p-6 xl:flex xl:items-start xl:gap-6">
        {/* Hero image (restored) */}
        <div className="mb-6 w-full xl:hidden">
          <ReaderHeroImage seed={String(roadmap.slug || roadmap.title || roadmap.id)} priority preloadId="reader" />
        </div>
        {/* Left: TOC (smallest) */}
  <div className="hidden xl:block xl:w-[22rem] xl:flex-none">
          <ReaderRightTOC
            title={(() => {
              const milestone = Array.isArray(content?.milestones) ? content.milestones[m] : null;
              const timeframe = (milestone?.timeframe || '').toString().trim();
              if (timeframe) return timeframe; // e.g., "Minggu 3"
              // Fallback: derive from index if timeframe missing
              return `Minggu ${m + 1}`;
            })()}
            items={(Array.isArray(byMilestone?.[m]) ? byMilestone[m] : []).map((it: any, idx: number) => ({
              label: String(it?.title || `Subbab ${idx + 1}`),
              href: `/dashboard/roadmaps/${roadmap.id}/read?m=${m}&s=${idx}`
            }))}
            currentIndex={s}
            variant="fixed"
          />
        </div>

        {/* Center: Main content (widest) */}
        <main className="min-w-0 xl:max-w-none xl:flex-1">
        {/* Desktop hero image */}
        <div className="hidden xl:block mb-6">
          <ReaderHeroImage seed={String(roadmap.slug || roadmap.title || roadmap.id)} priority preloadId="reader-desktop" />
        </div>
        {(
          <IncrementalMaterial
            key={`mat-${roadmap.id}-${m}-${s}`}
            roadmapId={roadmap.id}
            m={m}
            s={s}
            initialMaterial={current || null}
          />
        )}
        {/* Bottom navigation (restored) */}
        <div className="mt-10 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div>
              {prevSubHref && (
                <NextMaterialLink
                  href={prevSubHref}
                  roadmapId={roadmap.id}
                  m={m}
                  s={s}
                  className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
                >
                  ← Sebelumnya
                </NextMaterialLink>
              )}
            </div>
            <div className="flex-1 text-center text-xs text-slate-500">
              {atLastSubInMilestone ? `Akhir tahap ${m + 1}` : `Bagian ${s + 1} dari ${totalSubs}`}
            </div>
            <div>
              {nextSubHref && (
                <NextMaterialLink
                  href={nextSubHref}
                  roadmapId={roadmap.id}
                  m={m}
                  s={s}
                  className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
                >
                  Selanjutnya →
                </NextMaterialLink>
              )}
            </div>
          </div>
          {/* Quiz CTA appears when last sub in milestone */}
          {atLastSubInMilestone && (
            <div className="text-center">
              <NextMaterialLink
                href={quizHref}
                roadmapId={roadmap.id}
                m={m}
                s={s}
                className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 shadow"
              >
                Mulai Kuis Tahap Ini
              </NextMaterialLink>
            </div>
          )}
        </div>
        </main>

  {/* Right rail reserved spacing only (assistant opened via floating button) */}
  <div className="hidden xl:block xl:w-[22rem] xl:flex-none" />
      </div>
    <ReaderProgressClient roadmapId={roadmap.id} m={m} s={s} />
  {/* Ensure scroll resets to top on subbab change */}
  <ReaderScrollReset deps={[m, s]} behavior="smooth" />
  {/* Suppress noisy errors from browser extensions like QuillBot */}
  <ThirdPartyNoiseGuard />
  {/* Assistant bubble mounted globally so mobile gets floating launcher and overlay */}
  <ReaderAssistantBubble />
  {/* Encourage rating only when this roadmap comes from a public source (hide for self-generated) */}
  { (roadmap as any).sourceId ? (
    <PostStudyRatePrompt sourceRoadmapId={(roadmap as any).sourceId} sourceSlug={(roadmap as any).slug} />
  ) : null }
    </div>
  );
}
