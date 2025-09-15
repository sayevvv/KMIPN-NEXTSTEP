import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/auth.config';
import { prisma } from '@/lib/prisma';
import { assertSameOrigin } from '@/lib/security';

// POST /api/user/update { name: string }
export async function POST(req: Request) {
  try { assertSameOrigin(req as any); } catch (e: any) { return NextResponse.json({ error: 'Forbidden' }, { status: 403 }); }
  const session = await getServerSession(authOptions);
  const userId = (session as any)?.user?.id as string | undefined;
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body: any;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 }); }
  const rawName = (body?.name ?? '').toString();
  const name = rawName.trim();
  if (!name) return NextResponse.json({ error: 'Nama wajib diisi' }, { status: 400 });
  if (name.length > 100) return NextResponse.json({ error: 'Nama terlalu panjang (maks 100)' }, { status: 400 });

  try {
    const existing = await prisma.user.findUnique({ where: { id: userId }, select: { name: true } });
    if (!existing) return NextResponse.json({ error: 'User tidak ditemukan' }, { status: 404 });
    if (existing.name === name) return NextResponse.json({ ok: true, unchanged: true });
    await prisma.user.update({ where: { id: userId }, data: { name } });
    return NextResponse.json({ ok: true, name });
  } catch (e) {
    return NextResponse.json({ error: 'Gagal update user' }, { status: 500 });
  }
}
