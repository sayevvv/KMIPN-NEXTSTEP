import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/auth.config';
import { prisma } from '@/lib/prisma';
import { assertSameOrigin } from '@/lib/security';

// GET /api/user/sessions - list current user sessions (limited fields)
export async function GET(req: Request) {
  try { assertSameOrigin(req as any); } catch { return NextResponse.json({ error: 'Forbidden' }, { status: 403 }); }
  const session = await getServerSession(authOptions);
  const userId = (session as any)?.user?.id as string | undefined;
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const sessions = await prisma.session.findMany({ where: { userId }, select: { id: true, sessionToken: true, expires: true }, orderBy: { expires: 'desc' }, take: 50 });
  const currentToken = (session as any).sessionToken; // may not be exposed depending on auth config
  return NextResponse.json({ sessions: sessions.map(s => ({ id: s.id, expires: s.expires, current: currentToken === s.sessionToken })) });
}
