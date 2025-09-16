import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/auth.config';
import { prisma } from '@/lib/prisma';
import { assertSameOrigin } from '@/lib/security';

// POST /api/user/sessions/revoke { id }
export async function POST(req: Request) {
  try { assertSameOrigin(req as any); } catch { return NextResponse.json({ error: 'Forbidden' }, { status: 403 }); }
  const session = await getServerSession(authOptions);
  const userId = (session as any)?.user?.id as string | undefined;
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  let body: any; try { body = await req.json(); } catch { return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 }); }
  const id = body?.id as string | undefined;
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });
  try {
    const record = await prisma.session.findUnique({ where: { id } });
    if (!record || record.userId !== userId) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    await prisma.session.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Failed revoke' }, { status: 500 });
  }
}
