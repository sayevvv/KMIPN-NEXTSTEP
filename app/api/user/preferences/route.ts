import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/auth.config';
import { prisma } from '@/lib/prisma';
import { assertSameOrigin } from '@/lib/security';

// Shape example: { themeMode: 'light' | 'dark' | 'system', notifications: { email: boolean, product: boolean, tips: boolean }, locale: 'en' | 'id' }

export async function GET(req: Request) {
  try { assertSameOrigin(req as any); } catch { return NextResponse.json({ error: 'Forbidden' }, { status: 403 }); }
  const session = await getServerSession(authOptions);
  const userId = (session as any)?.user?.id as string | undefined;
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const user = await (prisma as any).user.findUnique({ where: { id: userId }, select: { preferences: true } });
  return NextResponse.json({ preferences: user?.preferences || {} });
}

export async function POST(req: Request) {
  try { assertSameOrigin(req as any); } catch { return NextResponse.json({ error: 'Forbidden' }, { status: 403 }); }
  const session = await getServerSession(authOptions);
  const userId = (session as any)?.user?.id as string | undefined;
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  let body: any; try { body = await req.json(); } catch { return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 }); }

  const themeMode = body?.themeMode;
  if (themeMode && !['light','dark','system'].includes(themeMode)) return NextResponse.json({ error: 'Invalid themeMode' }, { status: 400 });
  const notifications = body?.notifications;
  if (notifications && typeof notifications !== 'object') return NextResponse.json({ error: 'Invalid notifications' }, { status: 400 });
  const locale = body?.locale;
  if (locale && !['en','id'].includes(locale)) return NextResponse.json({ error: 'Invalid locale' }, { status: 400 });

  const merged = { themeMode, notifications, locale };
  await (prisma as any).user.update({ where: { id: userId }, data: { preferences: merged } });
  return NextResponse.json({ ok: true, preferences: merged });
}
