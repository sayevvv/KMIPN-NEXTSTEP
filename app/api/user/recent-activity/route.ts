import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/auth.config';
import { prisma } from '@/lib/prisma';
import { assertSameOrigin } from '@/lib/security';

// GET /api/user/recent-activity?limit=10
// Returns recent roadmap creation & publication activities (merged, sorted desc by timestamp)
export async function GET(req: Request) {
  try { assertSameOrigin(req as any); } catch (e: any) { return NextResponse.json({ error: 'Forbidden' }, { status: 403 }); }
  const session = await getServerSession(authOptions);
  const userId = (session as any)?.user?.id as string | undefined;
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const url = new URL(req.url);
  const limitRaw = url.searchParams.get('limit');
  const limit = Math.min(50, Math.max(1, parseInt(limitRaw || '10', 10) || 10));

  try {
    const roadmaps = await prisma.roadmap.findMany({
      where: { userId },
      select: { id: true, title: true, createdAt: true, publishedAt: true, published: true, progress: { select: { percent: true } } },
      orderBy: { updatedAt: 'desc' },
      take: 100, // fetch more to extract publication + creation events
    });

    type Activity = { id: string; type: 'created' | 'published'; title: string; at: string; percent?: number };
    const activities: Activity[] = [];

    for (const r of roadmaps) {
      activities.push({ id: r.id + ':c', type: 'created', title: r.title, at: r.createdAt.toISOString(), percent: r.progress?.percent });
      if (r.published && r.publishedAt) {
        activities.push({ id: r.id + ':p', type: 'published', title: r.title, at: r.publishedAt.toISOString(), percent: r.progress?.percent });
      }
    }

    activities.sort((a,b)=> a.at < b.at ? 1 : -1);

    return NextResponse.json({ activities: activities.slice(0, limit) });
  } catch (e) {
    return NextResponse.json({ error: 'Failed to load activity' }, { status: 500 });
  }
}
