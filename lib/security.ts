/**
 * lib/security.ts
 * Kumpulan utilitas keamanan ringan tanpa dependency eksternal.
 * FOKUS: sanitasi input dasar, validasi origin, IP extraction, dan rate limiting in-memory.
 * Catatan: Rate limiter ini bersifat per‑instance (tidak terdistribusi). Untuk skala production multi-region,
 * gantikan dengan Redis / KV store.
 */

/**
 * Membersihkan string dari karakter kontrol, memangkas panjang, dan menghapus angle bracket.
 * Dipakai sebelum memasukkan input user ke prompt AI / log agar mencegah injection HTML sederhana.
 * @param input Nilai mentah (apa pun yang bisa dicasting ke string)
 * @param opts.maxLen Batas maksimum panjang (default 512)
 */
export function sanitizeString(input: string, opts?: { maxLen?: number }) {
  const maxLen = opts?.maxLen ?? 512;
  let s = String(input);
  // Trim and cap length
  s = s.trim().slice(0, maxLen);
  // Remove control chars
  s = s.replace(/[\u0000-\u001F\u007F]/g, "");
  // Drop angle brackets to avoid accidental HTML injection if rendered
  s = s.replace(/[<>]/g, "");
  // Collapse whitespace
  s = s.replace(/\s+/g, " ");
  return s;
}

/**
 * Mengambil IP klien dari header umum proxy (x-forwarded-for / x-real-ip).
 * Jatuh ke 'unknown' jika tidak tersedia.
 */
export function getClientIp(req: Request): string {
  // Works for Node/Edge; accepts common proxy headers
  const xff = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim();
  const xrip = req.headers.get("x-real-ip") || "";
  return xff || xrip || "unknown";
}

/**
 * Mengecek apakah origin request termasuk dalam daftar allowedOrigins.
 * Jika header Origin kosong (misal: request server-side), diasumsikan aman.
 */
export function isSameOrigin(req: Request, allowedOrigins: string[] = []): boolean {
  const origin = req.headers.get("origin") || "";
  if (!origin) return true; // likely same-origin or non-browser client
  if (allowedOrigins.length === 0) return true;
  return allowedOrigins.some((o) => origin.toLowerCase().startsWith(o.toLowerCase()));
}

// Build a simple allowlist based on env and request host; supports dev and prod
/**
 * Menyusun daftar origin yang diizinkan secara dinamis berdasarkan host saat ini dan APP_HOSTNAME.
 * Memudahkan dukungan dev (localhost) dan produksi.
 */
export function getAllowedOrigins(req: Request): string[] {
  const url = new URL(req.url);
  const hostHeader = req.headers.get('x-forwarded-host') || req.headers.get('host') || url.host;
  const proto = (req.headers.get('x-forwarded-proto') || url.protocol.replace(':','')) as 'http' | 'https';
  const hostOrigin = `${proto}://${hostHeader}`.toLowerCase();
  const list = new Set<string>([
    hostOrigin,
    'http://localhost:3000',
    'https://localhost:3000',
  ]);
  const appHost = process.env.APP_HOSTNAME; // e.g., myapp.com or myapp.vercel.app
  if (appHost) {
    list.add(`https://${appHost.toLowerCase()}`);
    list.add(`http://${appHost.toLowerCase()}`);
  }
  return Array.from(list);
}

/**
 * Lempar error 403 (melalui Error berstatus) jika origin tidak termasuk allowlist.
 * @throws Error dengan properti status = 403
 */
export function assertSameOrigin(req: Request, extraAllowed: string[] = []) {
  const allowed = [...getAllowedOrigins(req), ...extraAllowed];
  if (!isSameOrigin(req, allowed)) {
    const err = new Error('Invalid origin');
    (err as any).status = 403;
    throw err;
  }
}

// Very simple in-memory rate limiter (best-effort, per instance)
type BucketKey = string;
const rateBuckets = new Map<BucketKey, { count: number; resetAt: number }>();

/**
 * Rate limit sederhana in-memory berbasis key.
 * @param key Kombinasi unik (misal: userId|resource|windowBucket)
 * @param limit Jumlah maksimum aksi per window
 * @param windowMs Durasi jendela dalam ms (default 60s)
 * @returns Informasi sisa kuota dan apakah aksi diizinkan
 */
export function rateLimit(key: string, limit = 10, windowMs = 60_000) {
  const now = Date.now();
  const b = rateBuckets.get(key);
  if (!b || b.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: limit - 1, resetAt: now + windowMs };
  }
  if (b.count < limit) {
    b.count += 1;
    return { allowed: true, remaining: limit - b.count, resetAt: b.resetAt };
  }
  return { allowed: false, remaining: 0, resetAt: b.resetAt };
}
