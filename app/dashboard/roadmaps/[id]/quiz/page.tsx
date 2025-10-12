/** Roadmap milestone quiz page (unlock next milestone on pass). */
// app/dashboard/roadmaps/[id]/quiz/page.tsx
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/auth.config';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import QuizClient from '@/components/QuizClient';

async function getRoadmap(id: string) {
  return prisma.roadmap.findUnique({ where: { id } });
}

export default async function QuizPage(props: any) {
  const { id } = await (props as any).params;
  const sp = await (props as any).searchParams;
  const session = (await getServerSession(authOptions as any)) as any;
  if (!session?.user?.id) return notFound();
  const roadmap = await prisma.roadmap.findFirst({ where: { id, userId: session.user.id } });
  if (!roadmap) return notFound();
  const rawM = Number((sp?.m as any) ?? 0) || 0;
  const content0: any = (roadmap as any).content || {};
  const byM0: any[][] = Array.isArray(content0.materialsByMilestone) ? content0.materialsByMilestone : [];
  const m = Math.min(Math.max(0, rawM), Math.max(0, byM0.length - 1));
  const quizNumber = m + 1;
  const rawReturnTo = typeof sp?.returnTo === 'string' ? sp.returnTo : null;
  const decodedReturnTo = rawReturnTo ? decodeURIComponent(rawReturnTo) : null;
  const safePrefix = `/dashboard/roadmaps/${roadmap.id}`;
  const backHref = decodedReturnTo && decodedReturnTo.startsWith(safePrefix)
    ? decodedReturnTo
    : `/dashboard/roadmaps/${roadmap.id}`;
  const content: any = content0;
  const byMilestone: any[][] = content.materialsByMilestone || [];
  const milestones: any[] = Array.isArray(content.milestones) ? content.milestones : [];
  const milestone = milestones[m];
  const topic = milestone?.topic || roadmap.title;
  const hasNextMaterial = Array.isArray(byMilestone?.[m + 1]) && byMilestone[m + 1].length > 0;
  const nextTopic = milestones[m + 1]?.topic as string | undefined;
  const nextHref = hasNextMaterial ? `/dashboard/roadmaps/${roadmap.id}/read?m=${m + 1}&s=0` : undefined;

  return (
    <div className="h-full overflow-y-auto bg-white dark:bg-black">
      <header className="p-4 sm:p-6 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between gap-3">
          <Link
            href={backHref}
            className="inline-flex items-center gap-2 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
            aria-label="Kembali"
          >
            <ArrowLeft className="h-5 w-5" />
            <span className="hidden sm:inline font-medium">Kembali</span>
          </Link>
          <div className="flex-1 text-center">
            <div className="text-xs font-medium tracking-wide text-slate-500 dark:text-slate-400 uppercase">Kuis {quizNumber}</div>
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white truncate sm:whitespace-normal">{(roadmap as any).title}</h1>
          </div>
          <div className="w-8 sm:w-12" aria-hidden />
        </div>
      </header>
      <main className="max-w-3xl mx-auto p-6">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{topic}</h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Jawab pertanyaan pilihan ganda. Nilai minimal 60% untuk membuka tahap berikutnya.</p>
        <div className="mt-6">
          <QuizClient
            roadmapId={roadmap.id}
            milestoneIndex={m}
            topic={topic}
            nextHref={nextHref}
            nextTopic={nextTopic}
          />
        </div>
      </main>
    </div>
  );
}
