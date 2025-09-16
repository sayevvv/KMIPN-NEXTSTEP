/**
 * Endpoint: POST /api/user/avatar
 * Purpose: Update the authenticated user's avatar via either an https URL or a small inline data URL (base64 image).
 * Auth: Requires NextAuth session. Returns 401 if absent.
 * Input (JSON): { url?: string; dataUrl?: string }
 *   - url: must be https.
 *   - dataUrl: data:image/*; size limited (~2MB raw base64) and optionally optimized to webp via dynamic sharp import.
 * Security: Same-origin check + per-IP rate limit (5 / 60s). Size and protocol validation.
 * Optional Optimization: If 'sharp' dependency present and AVATAR_TRANSFORM != 'disabled', image resized to max 256x256 and converted to webp.
 * Output: { success: true, image: string } or { error }.
 */
// app/api/user/avatar/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/auth.config';
import { prisma } from '@/lib/prisma';
import { isSameOrigin, rateLimit, getClientIp } from '@/lib/security';

// For demo, we accept a JSON body with an https URL (already uploaded) or base64 (data URL) limited size.
// In production, prefer direct upload to object storage (S3/GCS) with signed URLs.

const MAX_BASE64_SIZE = 1024 * 1024 * 2; // 2MB approx
const MAX_WIDTH = 256;
const MAX_HEIGHT = 256;

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const userId = (session as any)?.user?.id as string | undefined;
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!isSameOrigin(req as any)) {
    return NextResponse.json({ error: 'Invalid origin' }, { status: 403 });
  }
  const ip = getClientIp(req as any);
  const rl = rateLimit(`avatar:${ip}`, 5, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Terlalu banyak percobaan' }, { status: 429 });
  }

  let url: string | null = null;
  try {
    const body = await req.json();
    const inputUrl: string | undefined = body?.url;
    const dataUrl: string | undefined = body?.dataUrl;

    if (inputUrl) {
      // Only allow https
      try {
        const u = new URL(inputUrl);
        if (u.protocol !== 'https:') throw new Error('Only https allowed');
        url = u.toString().slice(0, 1024);
      } catch {
        return NextResponse.json({ error: 'URL tidak valid' }, { status: 400 });
      }
    } else if (dataUrl && dataUrl.startsWith('data:image/')) {
      if (dataUrl.length > MAX_BASE64_SIZE * 1.35) {
        return NextResponse.json({ error: 'Gambar terlalu besar' }, { status: 413 });
      }
      // Attempt optimize using sharp if available
      try {
        const commaIdx = dataUrl.indexOf(',');
  // meta header substring unused
        const base64 = dataUrl.substring(commaIdx + 1);
        const buff = Buffer.from(base64, 'base64');
        let optimized: Buffer | null = null;
        // Optional image optimization: if the 'sharp' package is NOT installed (e.g. smaller
        // deployment or edge build), we silently skip optimization and keep original dataUrl.
        // To enable: `npm i sharp` (node runtime only; not supported on edge runtimes).
        if (process.env.AVATAR_TRANSFORM !== 'disabled') {
          try {
            // Dynamic import kept inside block so build doesn't hard-require 'sharp'.
            // eslint-disable-next-line @typescript-eslint/ban-ts-comment
            // @ts-ignore - type only present when sharp is installed
            const sharpMod = await import('sharp').catch(() => null);
            const sharp = (sharpMod && 'default' in sharpMod ? sharpMod.default : sharpMod) as any;
            if (sharp) {
              let img = sharp(buff).rotate();
              const metaInfo = await img.metadata();
              const width = metaInfo.width || MAX_WIDTH;
              const height = metaInfo.height || MAX_HEIGHT;
              if (width > MAX_WIDTH || height > MAX_HEIGHT) {
                img = img.resize({ width: Math.min(width, MAX_WIDTH), height: Math.min(height, MAX_HEIGHT), fit: 'inside' });
              }
              optimized = await img.webp({ quality: 80 }).toBuffer();
            }
          } catch {
            optimized = null; // swallow optimization errors
          }
        }
        if (optimized) {
          url = `data:image/webp;base64,${optimized.toString('base64')}`;
        } else {
          // fallback: store original dataUrl (still small enough due to size check)
          url = dataUrl;
        }
      } catch {
        return NextResponse.json({ error: 'Gagal memproses gambar' }, { status: 400 });
      }
    } else {
      return NextResponse.json({ error: 'Masukkan url https atau dataUrl' }, { status: 400 });
    }
  } catch {
    return NextResponse.json({ error: 'Bad request' }, { status: 400 });
  }

  await prisma.user.update({ where: { id: userId }, data: { image: url! } });
  return NextResponse.json({ success: true, image: url }, { status: 200 });
}
