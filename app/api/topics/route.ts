/**
 * Endpoint: GET /api/topics
 * Purpose: Provide a list of reference topics (id, slug, name) used to categorize roadmaps/material.
 * Behavior: Attempts to read from DB; if empty, triggers a lazy seed (best-effort) then re-queries.
 * Output: { topics: Array<{ id: string; slug: string; name: string }> } (empty array on failure).
 * Notes: Silent failure fallback keeps UX functional even if seeding or table access fails.
 */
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
