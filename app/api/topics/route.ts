import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { seedTopics } from '@/lib/topics/seed';

export async function GET() {
  // Prefer DB topics; fall back to empty list if table missing
  try {
    let rows = await (prisma as any).topic.findMany({ orderBy: [{ name: 'asc' }] });
    if (!rows || rows.length === 0) {
      // Seed from catalog lazily
      try { await seedTopics(); } catch {}
      rows = await (prisma as any).topic.findMany({ orderBy: [{ name: 'asc' }] });
    }
    return NextResponse.json({ topics: rows.map((t: any) => ({ id: t.id, slug: t.slug, name: t.name })) });
  } catch {
    return NextResponse.json({ topics: [] });
  }
}
