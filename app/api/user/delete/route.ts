import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/auth.config';
import { prisma } from '@/lib/prisma';
import { assertSameOrigin } from '@/lib/security';

// POST /api/user/delete { confirm: string }
// Client should send confirm = 'DELETE' after user reauth (not implemented here)
export async function POST(req: Request) {
  try { assertSameOrigin(req as any); } catch { return NextResponse.json({ error: 'Forbidden' }, { status: 403 }); }
  const session = await getServerSession(authOptions);
  const userId = (session as any)?.user?.id as string | undefined;
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  let body: any; try { body = await req.json(); } catch { return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 }); }
  if (body?.confirm !== 'DELETE') return NextResponse.json({ error: 'Konfirmasi diperlukan' }, { status: 400 });

  try {
    // Cascade deletes rely on Prisma relations (onDelete: Cascade) for accounts, sessions, roadmaps, etc.
    await prisma.user.delete({ where: { id: userId } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: 'Gagal menghapus akun' }, { status: 500 });
  }
}
