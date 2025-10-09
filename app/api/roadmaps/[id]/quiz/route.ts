/**
 * Endpoint: GET /api/roadmaps/:id/quiz
 * Purpose: Generate or retrieve milestone quiz as multiple-choice questions based on generated materials.
 * Logic: Reuses stored MCQs when high quality; regenerates otherwise and persists structured quiz data.
 */
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/auth.config';
import { prisma } from '@/lib/prisma';
import { assertSameOrigin } from '@/lib/security';
import { generateQuizFromMaterials, isLowQualityMcq, McqQuestion, QuizPayload } from '@/lib/quizServer';

// Ensure JSON saved to Prisma doesn't contain undefined or sparse array holes
function sanitizeForJson(value: any): any {
  if (value === undefined) return null;
  if (Array.isArray(value)) {
    const arr: any[] = new Array(value.length);
    for (let i = 0; i < value.length; i++) arr[i] = sanitizeForJson(value[i]);
    return arr;
  }
  if (value && typeof value === 'object') {
    const out: any = {};
    for (const k of Object.keys(value)) out[k] = sanitizeForJson(value[k]);
    return out;
  }
  return value;
}

export async function GET(req: NextRequest, ctx: any) {
  const { id } = await (ctx as any).params;
  const session = (await getServerSession(authOptions as any)) as any;
  const userId = (session as any)?.user?.id as string | undefined;
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const url = new URL(req.url);
  const m = Number(url.searchParams.get('m') || '0');
  const force = url.searchParams.get('force') === '1';

  const roadmap = await (prisma as any).roadmap.findFirst({ where: { id, userId } });
  if (!roadmap) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const content: any = (roadmap as any).content || {};
  const byMilestone: any[][] = Array.isArray(content.materialsByMilestone) ? content.materialsByMilestone : [];
  const materials = byMilestone[m] || [];
  
  const storedQuizzes: any[] = Array.isArray(content.quizzesByMilestone) ? content.quizzesByMilestone : [];
  const stored = storedQuizzes[m];

  const respondWithPayload = (payload: QuizPayload) => NextResponse.json({ type: 'mcq', questions: payload.data });

  async function persistQuiz(payload: QuizPayload) {
    const newQuizzes: any[] = Array.isArray(content.quizzesByMilestone) ? [...content.quizzesByMilestone] : [];
    newQuizzes[m] = payload;
    const safeQuizzes = Array.from(newQuizzes, (x: any) => (x === undefined ? null : x));
    await (prisma as any).roadmap.update({
      where: { id: roadmap.id },
      data: { content: sanitizeForJson({ ...(content || {}), quizzesByMilestone: safeQuizzes }) },
    });
  }

  let existingPayload: QuizPayload | null = null;
  if (Array.isArray(stored) && stored.length) {
    existingPayload = { type: 'mcq', data: stored as McqQuestion[] };
  } else if (stored && stored.type === 'mcq' && Array.isArray(stored.data)) {
    existingPayload = { type: 'mcq', data: stored.data as McqQuestion[] };
  }

  if (!force && existingPayload) {
    if (!isLowQualityMcq(existingPayload.data)) {
      if (Array.isArray(stored)) {
        await persistQuiz(existingPayload);
      }
      return respondWithPayload(existingPayload);
    }
  }

  if (!materials.length) {
    return NextResponse.json({ type: 'mcq', questions: [] });
  }

  try {
    const generated = await generateQuizFromMaterials(materials);
    if (generated) {
      await persistQuiz(generated);
      return respondWithPayload(generated);
    }
  } catch {}

  return NextResponse.json({ type: 'mcq', questions: [] });
}

export async function POST(req: NextRequest, ctx: any) {
  const { id } = await (ctx as any).params;
  const session = (await getServerSession(authOptions as any)) as any;
  const userId = (session as any)?.user?.id as string | undefined;
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try { assertSameOrigin(req as any); } catch (e: any) { return NextResponse.json({ error: 'Forbidden' }, { status: e?.status || 403 }); }
  const body = await req.json();
  const {
    milestoneIndex,
    score,
    passed,
    answers,
    attemptId,
  } = body as { milestoneIndex: number; score?: number; passed?: boolean; answers?: Record<string, any>; attemptId?: string };

  const roadmap = await (prisma as any).roadmap.findFirst({ where: { id, userId }, include: { progress: true } });
  if (!roadmap) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const safeMi = Math.max(0, Math.min(999, Number(milestoneIndex) || 0));
  const safeScore = Math.max(0, Math.min(100, Number(score) || 0));
  const key = `quiz-m-${safeMi}`;
  const map = (roadmap as any).progress?.completedTasks || {};
  // Store last score and last answers; don't enforce pass gating here
  map[key] = {
    passed: !!passed, // kept for backward compatibility; UI no longer gates
    score: safeScore,
    answers: answers || null,
    attemptId: attemptId || null,
    updatedAt: new Date().toISOString(),
  };

  const updated = await (prisma as any).roadmapProgress.upsert({
    where: { roadmapId: id },
    create: { roadmapId: id, completedTasks: map, percent: (roadmap as any).progress?.percent || 0 },
    update: { completedTasks: map },
  });
  return NextResponse.json(updated);
}
