import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/auth.config';
import { prisma } from '@/lib/prisma';
import { assertSameOrigin } from '@/lib/security';

// GET /api/user/profile-stats
// Returns lightweight aggregate stats for the signed-in user
export async function GET(req: Request) {
  try { assertSameOrigin(req as any); } catch (e: any) { return NextResponse.json({ error: 'Forbidden' }, { status: e?.status || 403 }); }
  const session = await getServerSession(authOptions);
  const userId = (session as any)?.user?.id as string | undefined;
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const [created, published, inProgress] = await Promise.all([
      (prisma as any).roadmap.count({ where: { userId } }),
      (prisma as any).roadmap.count({ where: { userId, published: true } }),
      (prisma as any).roadmap.count({ where: { userId, progress: { is: { percent: { gt: 0, lt: 100 } } } } }),
    ]);
    // Placeholder minutesLearned: sum of (percent * milestoneCount * some factor) not yet tracked -> 0 for now
    return NextResponse.json({ created, published, inProgress, minutesLearned: 0 });
  } catch (e) {
    return NextResponse.json({ error: 'Failed to load stats' }, { status: 500 });
  }
}
