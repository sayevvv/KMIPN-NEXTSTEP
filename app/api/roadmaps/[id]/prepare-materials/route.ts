/**
 * Endpoint: POST /api/roadmaps/:id/prepare-materials
 * Purpose: Generate learning materials (body + points) per milestone/subbab; supports full, single milestone, or single sub generation.
 * Query Flags: force=1 (regenerate), reset=1 (clear materials + progress), m=<index> (milestone), s=<sub index> (legacy single sub).
 * Concurrency: Ensures only one active generation across user's roadmaps (45m stale window). Blocks if another in progress.
 * Guards: Reject if roadmap published. Marks _generation metadata (inProgress, startedAt, milestone).
 */
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/auth.config";
import { prisma } from "@/lib/prisma";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { PromptTemplate } from "@langchain/core/prompts";
import { HarmBlockThreshold, HarmCategory } from "@google/generative-ai";
import { assertSameOrigin } from "@/lib/security";
import { generateQuizFromMaterials, QuizPayload } from '@/lib/quizServer';

export type ReferenceSource = { title: string; url: string; snippet: string };

export function parseMaterialOutput(raw: string): { body: string; points: string[] } {
  const text = String(raw || '').trim();
  if (!text) return { body: '', points: [] };

  const bodyMatch = text.match(/Body:\s*([\s\S]*?)(?:\n\s*Poin:|$)/i);
  const pointsMatch = text.match(/Poin:\s*([\s\S]*)$/i);
  const bodySection = bodyMatch ? bodyMatch[1].trim() : text;
  const pointsSection = pointsMatch ? pointsMatch[1].trim() : '';

  const points: string[] = [];
  if (pointsSection) {
    pointsSection.split(/\r?\n/).forEach((line) => {
      const trimmed = line.replace(/^[-•\d\.\)\s]+/, '').trim();
      if (trimmed) points.push(trimmed);
    });
  }
  return { body: bodySection, points };
}

export function sanitizeReference(item: any): ReferenceSource | null {
  if (!item || typeof item !== 'object') return null;
  const title = String(item.title || item.name || '').trim().slice(0, 160);
  const url = String(item.url || item.link || '').trim();
  const snippet = String(item.snippet || item.summary || item.reason || '').trim().slice(0, 220);
  if (!title || !url || !/^https?:\/\//i.test(url)) return null;
  return { title, url, snippet };
}

async function fetchMaterialReferences(
  model: ChatGoogleGenerativeAI,
  args: { milestoneTopic: string; subTitle: string; body: string; points: string[] }
): Promise<ReferenceSource[]> {
  const { milestoneTopic, subTitle, body, points } = args;
  const pointLines = points.length ? `- ${points.join('\n- ')}` : '(tidak ada poin eksplisit)';
  const focusLabel = milestoneTopic && milestoneTopic.toLowerCase().includes('node')
    ? 'Node.js'
    : 'topik ini';
  const instructions = `Anda adalah asisten riset yang mencari sumber rujukan terpercaya untuk materi belajar ${focusLabel}.

Milestone: ${milestoneTopic}
Subbab: ${subTitle}

Ringkasan materi:
${body}

Poin penting:
${pointLines}

Kembalikan tepat 3-5 sumber dalam format JSON array. Gunakan skema:
[
  {"title": "nama sumber", "url": "https://...", "snippet": "alasan relevan"}
]

Aturan:
- Prioritaskan dokumentasi resmi, blog teknis tepercaya, artikel akademik, atau tutorial berkualitas tinggi.
- Pastikan URL valid dan dapat diakses publik.
- Ringkas "snippet" maksimal 200 karakter, jelaskan keterkaitan dengan materi.
- Jawab hanya dengan JSON valid tanpa teks tambahan.`;

  try {
    const response = await model.invoke([{ role: 'user', content: instructions }] as any);
    let text = (response as any)?.content?.[0]?.text || (response as any)?.content || '';
    text = String(text).trim();
    if (text.startsWith('```')) {
      const first = text.indexOf('\n');
      const last = text.lastIndexOf('```');
      if (first !== -1 && last !== -1) text = text.slice(first + 1, last).trim();
    }
    const start = text.indexOf('[');
    const end = text.lastIndexOf(']');
    if (start !== -1 && end !== -1 && end > start) text = text.slice(start, end + 1);
    const parsed = JSON.parse(text);
    const list = Array.isArray(parsed) ? parsed : [];
    const references = list
      .map((item: any) => sanitizeReference(item))
      .filter((item: ReferenceSource | null): item is ReferenceSource => Boolean(item));
    return references.slice(0, 5);
  } catch (error) {
    console.error('[prepare-materials] reference-generation-failed', {
      milestoneTopic,
      subTitle,
      error: error instanceof Error ? error.message : String(error),
    });
    return [];
  }
}

// Replace undefined values (including sparse array holes) with null so Prisma JSON is valid
function sanitizeForJson(value: any): any {
  if (value === undefined) return null;
  if (Array.isArray(value)) {
    const arr: any[] = new Array(value.length);
    for (let i = 0; i < value.length; i++) {
      arr[i] = sanitizeForJson(value[i]);
    }
    return arr;
  }
  if (value && typeof value === 'object') {
    const out: any = {};
    for (const k of Object.keys(value)) {
      out[k] = sanitizeForJson((value as any)[k]);
    }
    return out;
  }
  return value;
}

export async function POST(_req: NextRequest, ctx: any) {
  try { assertSameOrigin(_req as any); } catch (e: any) { return NextResponse.json({ error: 'Forbidden' }, { status: e?.status || 403 }); }
  const { id } = await (ctx as any).params;
  const session = (await getServerSession(authOptions as any)) as any;
  const userId = (session as any)?.user?.id as string | undefined;
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(_req.url);
  const force = url.searchParams.get('force') === '1';
  const reset = url.searchParams.get('reset') === '1';
  // Optional single-node generation params
  const mParam = url.searchParams.get('m'); // milestone index
  const sParam = url.searchParams.get('s'); // sub-index within milestone
  const singleMode = mParam !== null && sParam !== null; // legacy single sub
  const milestoneMode = mParam !== null && sParam === null; // new: generate whole milestone

  // Fetch roadmap owned by the user
  const roadmap = await (prisma as any).roadmap.findFirst({ where: { id, userId } });
  if (!roadmap) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const content = (roadmap as any).content || {};
  const milestones: any[] = Array.isArray(content?.milestones) ? content.milestones : [];
  if (milestones.length === 0) return NextResponse.json({ error: "No milestones" }, { status: 400 });

  // Block regeneration for published roadmaps entirely
  if ((roadmap as any).published) {
    return NextResponse.json({ error: 'Roadmap sudah dipublikasikan dan tidak dapat di-generate ulang.' }, { status: 400 });
  }

  function isMaterialsComplete(content0: any): boolean {
    try {
      const ms: any[] = Array.isArray(content0?.milestones) ? content0.milestones : [];
      const mats: any[][] = Array.isArray(content0?.materialsByMilestone) ? content0.materialsByMilestone : [];
      if (!ms.length) return false;
      for (let i = 0; i < ms.length; i++) {
        const m: any = ms[i] || {};
        const expected = Array.isArray(m.subbab)
          ? m.subbab.length
          : (Array.isArray(m.sub_tasks) ? m.sub_tasks.length : 0);
        if (expected > 0) {
          const got = Array.isArray(mats[i]) ? mats[i].length : 0;
          if (got < expected) return false;
        }
      }
      return true;
    } catch { return false; }
  }

  // Gate: only one generation per user at a time (stale after 45 minutes)
  const others = await (prisma as any).roadmap.findMany({ where: { userId }, select: { id: true, content: true } });
  const now = Date.now();
  const hasActiveOther = others.some((r: any) => {
    if (String(r.id) === String(id)) return false;
    const gen = (r?.content as any)?._generation || {};
    if (!gen?.inProgress) return false;
    const startedAt = gen?.startedAt ? Date.parse(gen.startedAt) : 0;
    // consider stale if older than 45 minutes
    return startedAt && (now - startedAt) < 45 * 60 * 1000;
  });
  if (hasActiveOther) {
    return NextResponse.json({ error: 'Terdapat proses generate materi lain yang masih berjalan. Selesaikan atau tunggu hingga selesai sebelum memulai yang baru.' }, { status: 409 });
  }

  // If already prepared and complete (only check for full generation mode), return unless forcing regeneration
  if (!singleMode && !milestoneMode && !force && isMaterialsComplete(content)) {
    return NextResponse.json({ ok: true, alreadyPrepared: true });
  }

  const model = new ChatGoogleGenerativeAI({
    model: "gemini-2.5-flash",
    apiKey: process.env.GOOGLE_API_KEY,
    temperature: 0.6,
    safetySettings: [
      { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_NONE },
      { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_NONE },
      { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_NONE },
      { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_NONE },
    ],
  });

  const referenceModel = new ChatGoogleGenerativeAI({
    model: "gemini-2.5-pro",
    apiKey: process.env.GOOGLE_API_KEY,
    temperature: 0.2,
    safetySettings: [
      { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_NONE },
      { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_NONE },
      { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_NONE },
      { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_NONE },
    ],
  });

  const prompt = new PromptTemplate({
    template: `Anda adalah mentor. Tulis materi belajar yang jelas dan ramah pemula untuk satu milestone.

Milestone: {topic}
Subbab:
{subbab}

Instruksi:
- Jelaskan konsep inti secara runtut dan praktis, gunakan bahasa Indonesia yang natural.
- Sertakan 2-3 paragraf narasi. Tambahkan 1-2 poin materi (bullet) yang menekankan inti konsep.
- Jangan menambahkan tugas/ujian/latihan/projek.
- Kembalikan hanya teks panjang untuk "body" dan bullet dalam format: Body:\n<paragraf>\n\nPoin:\n- <poin a>\n- <poin b>
`,
    inputVariables: ["topic", "subbab"],
  });

  // Optionally clear progress and materials when resetting (only for full mode)
  if (!singleMode) {
    try {
      if (reset) {
        try {
          await (prisma as any).roadmapProgress.upsert({
            where: { roadmapId: id },
            update: { completedTasks: {}, percent: 0 },
            create: { roadmapId: id, completedTasks: {}, percent: 0 },
          });
        } catch {}
      }
      const base = reset ? { ...(content || {}), materialsByMilestone: [] } : (content || {});
  const mark = { ...base, _generation: { inProgress: true, startedAt: new Date().toISOString() } };
  await (prisma as any).roadmap.update({ where: { id: (roadmap as any).id }, data: { content: sanitizeForJson(mark) } });
    } catch {}
  }

  // --- MILESTONE MODE (generate all subbab for a single milestone + quiz) ---
  if (milestoneMode) {
    const mi = Math.max(0, Math.min(milestones.length - 1, Number(mParam) || 0));
    const milestone = milestones[mi];
    if (!milestone) return NextResponse.json({ error: 'Milestone tidak ditemukan' }, { status: 404 });
    const subs: string[] = Array.isArray(milestone.subbab)
      ? milestone.subbab
      : Array.isArray(milestone.sub_tasks)
        ? (milestone.sub_tasks as any[]).map((t) => (typeof t === 'string' ? t : t?.task)).filter(Boolean)
        : [];
    if (!subs.length) return NextResponse.json({ error: 'Milestone belum punya subbab' }, { status: 400 });

    // Fetch existing content arrays
    const existingMaterials: any[][] = Array.isArray((content as any).materialsByMilestone) ? (content as any).materialsByMilestone : [];
  const existingQuizzes: any[] = Array.isArray((content as any).quizzesByMilestone) ? (content as any).quizzesByMilestone : [];

    // If already complete (all subs have materials & quiz exists) and not forcing, skip
  const alreadyMaterials = Array.isArray(existingMaterials[mi]) && existingMaterials[mi].length >= subs.length;
  const qStored = existingQuizzes[mi];
  const alreadyQuiz = Array.isArray(qStored) ? qStored.length > 0 : (qStored && Array.isArray(qStored.data) && qStored.data.length > 0);
    if (alreadyMaterials && alreadyQuiz && !force) {
      return NextResponse.json({ ok: true, skipped: true, milestoneIndex: mi });
    }

    // Mark generation
    try {
  const mark = { ...(content || {}), _generation: { inProgress: true, milestone: mi, startedAt: new Date().toISOString() } };
  await (prisma as any).roadmap.update({ where: { id: roadmap.id }, data: { content: sanitizeForJson(mark) } });
    } catch {}

    // If cancellation requested before starting, stop early
    try {
      const fresh = await (prisma as any).roadmap.findFirst({ where: { id: roadmap.id }, select: { content: true } });
      const gen = (fresh as any)?.content?._generation || {};
      const cancelMi = (gen?.cancelRequested?.milestone ?? gen?.cancelRequested?.milestone === 0 ? gen.cancelRequested.milestone : undefined);
      const cancelAny = !!gen?.cancelRequested && typeof gen.cancelRequested.milestone === 'undefined';
      if (gen?.cancelRequested && (cancelAny || cancelMi === mi)) {
        const cleared = { ...(fresh as any)?.content, _generation: { inProgress: false, canceled: true, milestone: mi, canceledAt: new Date().toISOString() } };
  try { await (prisma as any).roadmap.update({ where: { id: roadmap.id }, data: { content: sanitizeForJson(cleared) } }); } catch {}
        return NextResponse.json({ ok: false, canceled: true, milestoneIndex: mi });
      }
    } catch {}

    const materials: any[] = [];
    for (let j = 0; j < subs.length; j++) {
      // Check cancellation between items
      try {
        const fresh = await (prisma as any).roadmap.findFirst({ where: { id: roadmap.id }, select: { content: true } });
        const gen = (fresh as any)?.content?._generation || {};
        const cancelMi = (gen?.cancelRequested?.milestone ?? gen?.cancelRequested?.milestone === 0 ? gen.cancelRequested.milestone : undefined);
        const cancelAny = !!gen?.cancelRequested && typeof gen.cancelRequested.milestone === 'undefined';
        if (gen?.cancelRequested && (cancelAny || cancelMi === mi)) {
          const cleared = { ...(fresh as any)?.content, _generation: { inProgress: false, canceled: true, milestone: mi, canceledAt: new Date().toISOString() } };
          try { await (prisma as any).roadmap.update({ where: { id: roadmap.id }, data: { content: sanitizeForJson(cleared) } }); } catch {}
          return NextResponse.json({ ok: false, canceled: true, milestoneIndex: mi, count: materials.length });
        }
      } catch {}
      const sub = subs[j];
      // Skip if already present and not forcing
      if (alreadyMaterials && !force) {
        break; // all there
      }
      const p = await prompt.format({ topic: `${milestone.topic} — ${sub}`, subbab: `- ${sub}` });
      try {
        const res = await model.invoke([{ role: 'user', content: p }] as any);
        let text = (res as any)?.content?.[0]?.text || (res as any)?.content || '';
        text = String(text).slice(0, 5000);
        const { body, points } = parseMaterialOutput(text);
        const hero = `https://source.unsplash.com/1200x500/?${encodeURIComponent(sub)}`;
        const safeTitle = String(sub || '').slice(0, 200);
        const references = await fetchMaterialReferences(referenceModel, {
          milestoneTopic: String(milestone.topic || ''),
          subTitle: safeTitle,
          body,
          points,
        });
        materials.push({
          milestoneIndex: mi,
          subIndex: j,
          title: safeTitle,
          body,
          points,
          references,
          heroImage: hero,
        });
      } catch (e: any) {
        // Persist partial & return
        const newMats = [...existingMaterials];
        newMats[mi] = materials;
        const partial = { ...(content || {}), materialsByMilestone: newMats, _generation: { inProgress: false, milestone: mi, finishedAt: new Date().toISOString() } };
  try { await (prisma as any).roadmap.update({ where: { id: roadmap.id }, data: { content: sanitizeForJson(partial) } }); } catch {}
        const msg = String(e?.message || 'Gagal membuat materi milestone');
        return NextResponse.json({ ok: false, partial: true, error: msg, milestoneIndex: mi, count: materials.length }, { status: 503 });
      }
    }

    // Merge materials into matrix
    const newMaterialsMatrix = [...existingMaterials];
    newMaterialsMatrix[mi] = materials.length ? materials : (existingMaterials[mi] || []);

    let quizPayload: QuizPayload | null = null;
    try {
      quizPayload = await generateQuizFromMaterials(newMaterialsMatrix[mi] || []);
    } catch {}

    const newQuizzesMatrix: any[] = Array.isArray((content as any).quizzesByMilestone) ? [...(content as any).quizzesByMilestone] : [];
    if (quizPayload) {
      newQuizzesMatrix[mi] = quizPayload;
    } else if (typeof newQuizzesMatrix[mi] === 'undefined') {
      newQuizzesMatrix[mi] = null;
    }

    const safeMaterials = Array.from(newMaterialsMatrix || [], (x: any) => (x === undefined ? null : x));
    const safeQuizzes = Array.from(newQuizzesMatrix || [], (x: any) => (x === undefined ? null : x));
    const finalContent = {
      ...(content || {}),
      materialsByMilestone: safeMaterials,
      quizzesByMilestone: safeQuizzes,
      _generation: { inProgress: false, milestone: mi, finishedAt: new Date().toISOString() },
    };
    await (prisma as any).roadmap.update({ where: { id: roadmap.id }, data: { content: sanitizeForJson(finalContent) } });

  const finalQuizEntry = quizPayload ?? newQuizzesMatrix[mi];
  let quizCount = 0;
  const quizTypeReturned = 'mcq' as const;
    if (Array.isArray(finalQuizEntry)) {
      quizCount = finalQuizEntry.length;
    } else if (finalQuizEntry && typeof finalQuizEntry === 'object') {
      const data = Array.isArray((finalQuizEntry as any).data) ? (finalQuizEntry as any).data : [];
      quizCount = data.length;
    }

    return NextResponse.json({ ok: true, mode: 'milestone', milestoneIndex: mi, materials: (newMaterialsMatrix[mi] || []).length, quiz: quizCount, quizType: quizTypeReturned });
  }

  // SINGLE NODE MODE IMPLEMENTATION (legacy, retained for backward compatibility)
  if (singleMode) {
    const mi = Math.max(0, Math.min(milestones.length - 1, Number(mParam) || 0));
    const milestone = milestones[mi];
    if (!milestone) return NextResponse.json({ error: 'Milestone tidak ditemukan' }, { status: 404 });
    const subs: string[] = Array.isArray(milestone.subbab)
      ? milestone.subbab
      : Array.isArray(milestone.sub_tasks)
        ? (milestone.sub_tasks as any[]).map((t) => (typeof t === 'string' ? t : t?.task)).filter(Boolean)
        : [];
    if (!subs.length) return NextResponse.json({ error: 'Milestone belum punya subbab' }, { status: 400 });
    const si = Math.max(0, Math.min(subs.length - 1, Number(sParam) || 0));
    const subTitle = subs[si];
    if (!subTitle) return NextResponse.json({ error: 'Subbab tidak ditemukan' }, { status: 404 });

    const existingMats: any[][] = Array.isArray((content as any).materialsByMilestone) ? (content as any).materialsByMilestone : [];
    const currentList: any[] = Array.isArray(existingMats[mi]) ? existingMats[mi] : [];
    const already = currentList.find((it) => it?.subIndex === si);
    if (already && !force) {
      return NextResponse.json({ ok: true, skipped: true, milestoneIndex: mi, subIndex: si });
    }

    // Acquire short-term lock to avoid rapid duplicate calls
    try {
  const lockMark = { ...(content || {}), _generation: { inProgress: true, startedAt: new Date().toISOString(), single: true } };
  await (prisma as any).roadmap.update({ where: { id: roadmap.id }, data: { content: sanitizeForJson(lockMark) } });
    } catch {}

    const pTxt = await prompt.format({ topic: `${milestone.topic} — ${subTitle}`, subbab: `- ${subTitle}` });
    let item: any = null;
    try {
      const res = await model.invoke([{ role: 'user', content: pTxt }] as any);
      let text = (res as any)?.content?.[0]?.text || (res as any)?.content || '';
      text = String(text).slice(0, 5000);
      const { body, points } = parseMaterialOutput(text);
      const hero = `https://source.unsplash.com/1200x500/?${encodeURIComponent(subTitle)}`;
      const safeTitle = String(subTitle || '').slice(0, 200);
      const references = await fetchMaterialReferences(referenceModel, {
        milestoneTopic: String(milestone.topic || ''),
        subTitle: safeTitle,
        body,
        points,
      });
      item = {
        milestoneIndex: mi,
        subIndex: si,
        title: safeTitle,
        body,
        points,
        references,
        heroImage: hero,
      };
    } catch (e: any) {
      // release lock
      try {
        const release = { ...(content || {}), _generation: { inProgress: false, finishedAt: new Date().toISOString(), single: true } };
        await (prisma as any).roadmap.update({ where: { id: roadmap.id }, data: { content: sanitizeForJson(release) } });
      } catch {}
      const msg = String(e?.message || 'Gagal membuat materi');
      const is429 = /429|rate|quota|exhaust/i.test(msg);
      return NextResponse.json({ ok: false, error: is429 ? 'Server sibuk. Coba lagi.' : msg }, { status: is429 ? 429 : 500 });
    }

    // Persist item (replace or insert at correct index)
    const newMats = [...existingMats];
    const ml = Array.isArray(newMats[mi]) ? [...newMats[mi]] : [];
    const replacedIdx = ml.findIndex((x) => x?.subIndex === si);
    if (replacedIdx >= 0) ml[replacedIdx] = item; else {
      // keep order by subIndex
      ml.push(item);
      ml.sort((a, b) => (a.subIndex || 0) - (b.subIndex || 0));
    }
    newMats[mi] = ml;
  const newContent = { ...(content || {}), materialsByMilestone: newMats, _generation: { inProgress: false, finishedAt: new Date().toISOString(), single: true } };
  await (prisma as any).roadmap.update({ where: { id: roadmap.id }, data: { content: sanitizeForJson(newContent) } });
    return NextResponse.json({ ok: true, mode: 'single', milestoneIndex: mi, subIndex: si, item });
  }

  const materialsByMilestone: any[][] = [];
  const quizzesByMilestone: any[] = [];
  try {
    for (let i = 0; i < milestones.length; i++) {
      const m = milestones[i];
      const list: string[] = Array.isArray(m.subbab)
        ? m.subbab
        : Array.isArray(m.sub_tasks)
          ? (m.sub_tasks as any[]).map((t) => (typeof t === 'string' ? t : t?.task)).filter(Boolean)
          : [];
      const items: any[] = [];
      for (let j = 0; j < list.length; j++) {
        const sub = list[j];
        const details = `- ${sub}`;
        const p = await prompt.format({ topic: `${m.topic} — ${sub}`, subbab: details });
        try {
          const res = await model.invoke([{ role: 'user', content: p }] as any);
          let text = (res as any)?.content?.[0]?.text || (res as any)?.content || '';
          text = String(text).slice(0, 5000); // cap body length per subbab
          const { body, points } = parseMaterialOutput(text);
          const hero = `https://source.unsplash.com/1200x500/?${encodeURIComponent(sub)}`;
          const safeTitle = String(sub || '').slice(0, 200);
          const references = await fetchMaterialReferences(referenceModel, {
            milestoneTopic: String(m.topic || ''),
            subTitle: safeTitle,
            body,
            points,
          });
          items.push({ milestoneIndex: i, subIndex: j, title: safeTitle, body, points, references, heroImage: hero });
        } catch (e: any) {
          // Persist what we have so far and return a busy error
          materialsByMilestone.push(items);
          const partialContent = { ...(content || {}), materialsByMilestone };
          await (prisma as any).roadmap.update({ where: { id: roadmap.id }, data: { content: sanitizeForJson({ ...partialContent, _generation: { inProgress: false, finishedAt: new Date().toISOString() } }) } });
          const msg = String(e?.message || 'Gagal membuat materi');
          const is429 = e?.status === 429 || /rate|quota|exhaust/i.test(msg) || /429/.test(msg);
          return NextResponse.json(
            { ok: false, partial: true, error: is429 ? 'Server sedang sibuk. Coba lagi sebentar.' : 'Terjadi kesalahan saat membuat materi.', count: materialsByMilestone.reduce((a, b) => a + b.length, 0) },
            { status: is429 ? 429 : 503 }
          );
        }
      }
      materialsByMilestone.push(items);

      let quizPayload: QuizPayload | null = null;
      try {
        quizPayload = await generateQuizFromMaterials(items);
      } catch {}
      quizzesByMilestone[i] = quizPayload;
    }
  } catch (e: any) {
    const msg = String(e?.message || 'Gagal menyiapkan materi');
    const is429 = e?.status === 429 || /rate|quota|exhaust/i.test(msg) || /429/.test(msg);
    const partialContent = { ...(content || {}), materialsByMilestone, quizzesByMilestone };
    // Save partial progress if any
  try { await (prisma as any).roadmap.update({ where: { id: roadmap.id }, data: { content: sanitizeForJson({ ...partialContent, _generation: { inProgress: false, finishedAt: new Date().toISOString() } }) } }); } catch {}
    return NextResponse.json(
      { ok: false, partial: true, error: is429 ? 'Server sedang sibuk. Coba lagi sebentar.' : 'Terjadi kesalahan saat menyiapkan materi.', count: materialsByMilestone.reduce((a, b) => a + b.length, 0) },
      { status: is429 ? 429 : 503 }
    );
  }

  // Save back into content.materials
  const safeQuizzes = Array.from(quizzesByMilestone || [], (x: any) => (x === undefined ? null : x));
  const newContent = { ...(content || {}), materialsByMilestone, quizzesByMilestone: safeQuizzes, _generation: { inProgress: false, finishedAt: new Date().toISOString() } };
  await (prisma as any).roadmap.update({ where: { id: roadmap.id }, data: { content: sanitizeForJson(newContent) } });

  return NextResponse.json({ ok: true, count: materialsByMilestone.reduce((a, b) => a + b.length, 0) });
}

export async function DELETE(_req: NextRequest, ctx: any) {
  try { assertSameOrigin(_req as any); } catch (e: any) { return NextResponse.json({ error: 'Forbidden' }, { status: e?.status || 403 }); }
  const { id } = await (ctx as any).params;
  const session = (await getServerSession(authOptions as any)) as any;
  const userId = (session as any)?.user?.id as string | undefined;
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(_req.url);
  const mParam = url.searchParams.get('m');
  const mi = mParam !== null ? Number(mParam) : undefined;

  // Ensure ownership
  const roadmap = await (prisma as any).roadmap.findFirst({ where: { id, userId } });
  if (!roadmap) return NextResponse.json({ error: "Not found" }, { status: 404 });
  try {
    const content = (roadmap as any).content || {};
    const mark = {
      ...content,
      _generation: {
        ...(content?._generation || {}),
  // Immediately clear inProgress so client UI unlocks promptly
  inProgress: false,
  canceled: true,
  canceledAt: new Date().toISOString(),
  cancelRequested: { at: new Date().toISOString(), ...(typeof mi === 'number' && Number.isFinite(mi) ? { milestone: mi } : {}) },
      },
    };
    await (prisma as any).roadmap.update({ where: { id: (roadmap as any).id }, data: { content: mark } });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e?.message || 'Gagal membatalkan' }, { status: 500 });
  }
  return NextResponse.json({ ok: true, canceled: true, milestoneIndex: typeof mi === 'number' ? mi : undefined });
}
