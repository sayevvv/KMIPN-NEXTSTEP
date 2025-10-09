/** User profile overview: stats, activity, basic info, avatar & theme controls. */
// app/dashboard/profile/page.tsx
"use client";

import { useSession, signOut } from "next-auth/react";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { Pencil, Settings as SettingsIcon, Moon, Sun, BookOpen, CheckCircle2, Compass, Clock, Shield, User as UserIcon, X, Save } from "lucide-react";

function StatCard({ icon: Icon, label, value, hint }: { icon: any; label: string; value: string | number; hint?: string }) {
  return (
    <div className="flex items-start gap-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0f0f0f] p-4">
      <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center">
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0">
        <div className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</div>
        <div className="mt-1 text-xl font-semibold text-slate-900 dark:text-white tabular-nums">{value}</div>
        {hint && <div className="mt-1 text-[11px] text-slate-400 dark:text-neutral-500 leading-snug line-clamp-2">{hint}</div>}
      </div>
    </div>
  );
}

function InfoRow({ label, value, actionLabel, onAction }: { label: string; value: string | null | undefined; actionLabel?: string; onAction?: () => void }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-2 py-3">
      <div className="sm:w-48">
        <div className="text-xs font-semibold tracking-wide uppercase text-slate-500 dark:text-slate-400">{label}</div>
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm text-slate-800 dark:text-neutral-200 truncate">{value || '-'}</div>
      </div>
      {actionLabel && (
        <div className="flex-shrink-0">
          <button type="button" onClick={onAction} className="text-xs font-medium text-blue-600 hover:underline focus:outline-none focus:ring-2 focus:ring-blue-500 rounded">
            {actionLabel}
          </button>
        </div>
      )}
    </div>
  );
}

export default function ProfilePage() {
  const { data: session, status } = useSession();
  // Derive a stable user snapshot (may be undefined initially)
  const user = session?.user as any;

  // Primary profile state (must be declared unconditionally before any early returns)
  const [displayName, setDisplayName] = useState("");
  const [editNameMode, setEditNameMode] = useState(false);
  const [pendingName, setPendingName] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);
  const [avatarUrl, setAvatarUrl] = useState("");
  const [isOAuth, setIsOAuth] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [urlInput, setUrlInput] = useState("");
  const [fileName, setFileName] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isDark, setIsDark] = useState<boolean>(false);

  // Stats & activity state (placed before conditional returns)
  const [stats, setStats] = useState<{ created: number; published: number; inProgress: number; minutesLearned: number } | null>({ created: 0, published: 0, inProgress: 0, minutesLearned: 0 });
  const [loadingStats, setLoadingStats] = useState(true);
  const [statsError, setStatsError] = useState<string | null>(null);
  const [activity, setActivity] = useState<Array<{ id: string; type: 'created' | 'published'; title: string; at: string; percent?: number }>>([]);
  const [loadingActivity, setLoadingActivity] = useState(true);
  const [activityError, setActivityError] = useState<string | null>(null);

  // On initial session load sync initial user-dependent state exactly once
  useEffect(() => {
    if (user) {
      setDisplayName(user.name || "");
      setPendingName(user.name || "");
      setAvatarUrl(user.image || "");
    }
  }, [user?.id]);

  useEffect(() => {
    fetch('/api/user/accounts')
      .then(r => (r.ok ? r.json() : null))
      .then(data => { if (data && data.hasOAuth) setIsOAuth(true); })
      .catch(() => {});
    try {
      const el = document.documentElement;
      setIsDark(el.classList.contains('dark'));
    } catch {/* noop */}
  }, []);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle('dark', next);
    try { localStorage.setItem('theme', next ? 'dark' : 'light'); } catch {}
  };

  // Fetch stats
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoadingStats(true);
        setStatsError(null);
        const res = await fetch('/api/user/profile-stats', { cache: 'no-store' });
        if (!res.ok) throw new Error('' + res.status);
        const data = await res.json();
        if (!cancelled) setStats(data);
      } catch (e: any) {
        if (!cancelled) {
          setStats(null);
          setStatsError('Gagal memuat statistik');
        }
      } finally {
        if (!cancelled) setLoadingStats(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // Fetch recent activity
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoadingActivity(true);
        setActivityError(null);
        const res = await fetch('/api/user/recent-activity?limit=12', { cache: 'no-store' });
        if (!res.ok) throw new Error('' + res.status);
        const data = await res.json();
        if (!cancelled) setActivity(data.activities || []);
      } catch (e) {
        if (!cancelled) {
          setActivityError('Gagal memuat aktivitas');
        }
      } finally {
        if (!cancelled) setLoadingActivity(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // Early UI branches (after all hooks declared including data loads)
  if (status === "loading") {
    return <div className="flex h-full items-center justify-center">Memuat profil…</div>;
  }

  if (!session) {
    return (
      <div className="h-full flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-6 text-center">
          <h1 className="text-xl font-semibold text-slate-900">Profil</h1>
          <p className="mt-2 text-slate-600">Fitur ini baru tersedia untuk akun yang login dengan Google.</p>
          <Link href="/login?callbackUrl=/dashboard/profile" className="inline-flex mt-4 rounded-lg bg-blue-600 px-4 py-2 text-white font-semibold hover:bg-blue-700">Masuk</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6 flex justify-center">
      <div className="w-full max-w-5xl">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Profil</h1>

        {/* Mobile top actions: full-bleed across screen width */}
        {session && (
          <div className="mt-4 lg:hidden -mx-4 sm:-mx-6">
            <div className="w-full px-4 sm:px-6">
              <div className="flex flex-wrap items-center gap-2">
                <Link href="/dashboard/settings" className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">
                  <SettingsIcon className="h-4 w-4" /> Settings
                </Link>
                <button onClick={() => toggleTheme()} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">
                  {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />} {isDark ? 'Light' : 'Dark'}
                </button>
                <button onClick={() => signOut({ callbackUrl: '/' })} className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-3 py-2 text-sm text-white font-semibold hover:bg-red-700">Keluar</button>
              </div>
            </div>
          </div>
        )}

        {/* Overview */}
        <section className="mt-4 sm:mt-6 bg-white border border-slate-200 dark:border-slate-800 dark:bg-[#0f0f0f] rounded-2xl p-4 sm:p-6 flex items-center gap-4" aria-labelledby="profile-overview-title">
          <div className="relative group h-[72px] w-[72px]">
            {avatarUrl ? (
              <Image
                src={avatarUrl}
                alt={user?.name || "User"}
                width={72}
                height={72}
                className="h-[72px] w-[72px] rounded-full object-cover"
                unoptimized={avatarUrl.startsWith('data:')}
                priority
              />
            ) : (
              <div className="h-[72px] w-[72px] rounded-full bg-slate-200 flex items-center justify-center text-slate-500 dark:bg-slate-800"><UserIcon className="h-8 w-8" /></div>
            )}
            <button
              type="button"
              onClick={() => { setModalOpen(true); setErrorMsg(null); setUrlInput(""); setFileName(""); }}
              className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40 opacity-0 group-hover:opacity-100 transition"
              title="Ubah foto profil"
            >
              <Pencil className="h-5 w-5 text-white" />
            </button>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 id="profile-overview-title" className="text-lg font-semibold text-slate-900 dark:text-white truncate">{user?.name || "Pengguna"}</h2>
              <span className="inline-flex items-center rounded-full bg-slate-100 dark:bg-[#1a1a1a] px-2 py-0.5 text-[11px] text-slate-600 dark:text-neutral-300">User</span>
            </div>
            <div className="text-slate-600 dark:text-neutral-300 text-sm truncate">{user?.email}</div>
            <div className="mt-1 text-[11px] text-slate-500 dark:text-neutral-500">ID: {user?.id}</div>
            {isOAuth && (
              <div className="mt-2 text-xs text-emerald-700">Foto profil Google digunakan secara default.</div>
            )}
          </div>
          <div className="ml-auto hidden lg:flex items-center gap-2">
            <Link href="/dashboard/settings" className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">
              <SettingsIcon className="h-4 w-4" /> Settings
            </Link>
            <button onClick={() => toggleTheme()} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />} {isDark ? 'Light' : 'Dark'}
            </button>
            <button onClick={() => signOut({ callbackUrl: '/' })} className="rounded-lg bg-red-600 px-4 py-2 text-white font-semibold hover:bg-red-700">Keluar</button>
          </div>
        </section>

        {/* Stats */}
        <section className="mt-6" aria-labelledby="profile-stats-heading">
          <h2 id="profile-stats-heading" className="sr-only">Statistik Akun</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {statsError && (
              <div className="text-sm text-red-500 mb-2">{statsError}</div>
            )}
            <StatCard icon={BookOpen} label="Roadmap Dibuat" value={loadingStats ? '…' : stats?.created ?? 0} hint="Total roadmap tersimpan." />
            <StatCard icon={CheckCircle2} label="Dipublikasikan" value={loadingStats ? '…' : stats?.published ?? 0} hint="Roadmap publik Anda." />
            <StatCard icon={Clock} label="Sedang Berjalan" value={loadingStats ? '…' : stats?.inProgress ?? 0} hint="Progres 1–99%." />
            {/* Removed Menit Belajar stat per request */}
          </div>
        </section>

        {/* Basic Info (read-only now) */}
        <section className="mt-6 bg-white dark:bg-[#0f0f0f] border border-slate-200 dark:border-slate-800 rounded-2xl p-6" aria-labelledby="basic-info-heading">
          <div className="flex items-start justify-between flex-wrap gap-4">
            <div>
              <h2 id="basic-info-heading" className="text-lg font-semibold text-slate-900 dark:text-white">Informasi Dasar</h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-neutral-400">Saat ini hanya bisa dilihat. Fitur edit segera hadir.</p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 dark:bg-[#1a1a1a] px-2 py-1 text-[11px] font-medium text-slate-600 dark:text-neutral-300">Beta</span>
          </div>
          <div className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 py-3">
              <div className="sm:w-48">
                <div className="text-xs font-semibold tracking-wide uppercase text-slate-500 dark:text-slate-400">Nama Tampilan</div>
              </div>
              <div className="flex-1 min-w-0">
                {!editNameMode && (
                  <div className="flex items-center gap-3">
                    <div className="text-sm text-slate-800 dark:text-neutral-200 truncate">{displayName || '-'}</div>
                    <button
                      type="button"
                      onClick={() => { setEditNameMode(true); setPendingName(displayName); setNameError(null); }}
                      className="text-xs font-medium text-blue-600 hover:underline"
                    >Edit</button>
                  </div>
                )}
                {editNameMode && (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (savingName) return;
                      const trimmed = pendingName.trim();
                      if (!trimmed) { setNameError('Nama wajib diisi'); return; }
                      if (trimmed.length > 100) { setNameError('Maks 100 karakter'); return; }
                      if (trimmed === displayName) { setEditNameMode(false); return; }
                      setSavingName(true);
                      setNameError(null);
                      const prev = displayName;
                      setDisplayName(trimmed); // optimistic
                      try {
                        const res = await fetch('/api/user/update', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: trimmed }) });
                        if (!res.ok) {
                          const data = await res.json().catch(() => ({}));
                          throw new Error(data?.error || 'Gagal menyimpan');
                        }
                        setEditNameMode(false);
                      } catch (err: any) {
                        setDisplayName(prev);
                        setNameError(err.message);
                      } finally {
                        setSavingName(false);
                      }
                    }}
                    className="space-y-2"
                  >
                    <div className="flex items-center gap-2 max-w-xs">
                      <input
                        autoFocus
                        value={pendingName}
                        onChange={(e) => setPendingName(e.target.value)}
                        className="h-9 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#121212] px-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        maxLength={120}
                        disabled={savingName}
                      />
                      <button
                        type="submit"
                        disabled={savingName}
                        className="inline-flex items-center gap-1 rounded-md bg-blue-600 hover:bg-blue-700 text-white h-9 px-3 text-xs font-medium disabled:opacity-60"
                      >
                        <Save className="h-4 w-4" /> Simpan
                      </button>
                      <button
                        type="button"
                        onClick={() => { if (!savingName) { setEditNameMode(false); setPendingName(displayName); setNameError(null); } }}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-300 dark:border-slate-600 h-9 px-3 text-xs font-medium text-slate-700 dark:text-neutral-200 hover:bg-slate-50 dark:hover:bg-[#1d1d1d]"
                        disabled={savingName}
                      >
                        <X className="h-4 w-4" /> Batal
                      </button>
                    </div>
                    {nameError && <div className="text-xs text-red-500">{nameError}</div>}
                  </form>
                )}
              </div>
            </div>
            <InfoRow label="Email" value={user?.email} />
            <InfoRow label="ID Pengguna" value={user?.id} />
            <InfoRow label="Autentikasi" value={isOAuth ? 'OAuth (Google)' : 'Credentials'} />
          </div>
          <p className="mt-4 text-[11px] text-slate-400 dark:text-neutral-500">Perubahan profil (nama / bio / avatar lanjutan) akan tersedia kemudian.</p>
        </section>

        {/* Recent Activity */}
        <section className="mt-6 bg-white dark:bg-[#0f0f0f] border border-slate-200 dark:border-slate-800 rounded-2xl p-6" aria-labelledby="recent-activity-heading">
          <h2 id="recent-activity-heading" className="text-lg font-semibold text-slate-900 dark:text-white">Aktivitas Terbaru</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-neutral-400">Riwayat creation & publish roadmap terbaru.</p>
          {activityError && <div className="mt-3 text-sm text-red-500">{activityError}</div>}
          <div className="mt-4">
            {loadingActivity && (
              <div className="text-sm text-slate-500">Memuat…</div>
            )}
            {!loadingActivity && activity.length === 0 && !activityError && (
              <div className="border border-dashed rounded-lg p-6 text-center text-sm text-slate-500 dark:text-neutral-400">
                Belum ada aktivitas.
              </div>
            )}
            {!loadingActivity && activity.length > 0 && (
              <ul className="space-y-4">
                {activity.map(a => {
                  const date = new Date(a.at);
                  const ds = date.toLocaleDateString(undefined, { day: '2-digit', month: 'short' });
                  const time = date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
                  return (
                    <li key={a.id} className="flex items-start gap-4">
                      <div className="flex flex-col items-center">
                        <div className={`h-8 w-8 rounded-full flex items-center justify-center text-white text-xs font-semibold ${a.type === 'published' ? 'bg-emerald-600' : 'bg-blue-600'}`}>{a.type === 'published' ? 'P' : 'C'}</div>
                        <div className="flex-1 w-px bg-slate-200 dark:bg-slate-700 grow" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-slate-800 dark:text-neutral-200 truncate">{a.title}</div>
                        <div className="mt-0.5 text-[11px] uppercase tracking-wide text-slate-500 dark:text-neutral-500">{a.type === 'published' ? 'Dipublikasikan' : 'Dibuat'} • {ds} {time}</div>
                        {typeof a.percent === 'number' && a.percent > 0 && (
                          <div className="mt-1 inline-flex items-center rounded-full bg-slate-100 dark:bg-[#1a1a1a] px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:text-neutral-300">Progres {Math.round(a.percent)}%</div>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>

        {/* Account & Security */}
        <section className="mt-6 bg-white dark:bg-[#0f0f0f] border border-slate-200 dark:border-slate-800 rounded-2xl p-6" aria-labelledby="security-heading">
          <h2 id="security-heading" className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2"><Shield className="h-5 w-5 text-blue-600" /> Keamanan Akun</h2>
          <ul className="mt-4 space-y-3 text-sm text-slate-700 dark:text-neutral-300">
            <li className="flex gap-3"><span className="mt-1 h-2 w-2 rounded-full bg-blue-600" aria-hidden /><span>Gunakan kata sandi yang kuat dan unik untuk akun ini.</span></li>
            <li className="flex gap-3"><span className="mt-1 h-2 w-2 rounded-full bg-blue-600" aria-hidden /><span>Jangan bagikan kredensial. Kami tidak akan pernah meminta kata sandi Anda.</span></li>
            <li className="flex gap-3"><span className="mt-1 h-2 w-2 rounded-full bg-blue-600" aria-hidden /><span>Keluar dari perangkat yang tidak digunakan secara berkala.</span></li>
          </ul>
        </section>

        {/* Avatar uploader */}
        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="absolute inset-0 bg-black/40" onClick={() => !uploading && setModalOpen(false)} />
            <div className="relative z-10 w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
              <h3 className="text-lg font-semibold text-slate-900">Edit Foto Profil</h3>
              <p className="mt-1 text-sm text-slate-600">Pilih salah satu metode di bawah ini.</p>
              {errorMsg && <div className="mt-3 text-sm text-red-600">{errorMsg}</div>}
              <div className="mt-4 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700">URL Gambar (https)</label>
                  <input
                    type="url"
                    placeholder="https://..."
                    className="mt-1 w-full h-11 rounded-md border border-slate-300 px-3 focus:outline-none focus:ring-2 focus:ring-slate-400"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">Atau upload file (max ~2MB)</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={async (e) => {
                      setErrorMsg(null);
                      const f = e.target.files?.[0];
                      if (!f) { setFileName(""); return; }
                      setFileName(f.name);
                      if (f.size > 2 * 1024 * 1024) {
                        setErrorMsg('Ukuran file terlalu besar (>2MB).');
                        return;
                      }
                      const reader = new FileReader();
                      reader.onload = () => {
                        const result = reader.result as string;
                        setUrlInput(""); // prefer file over URL
                        // Store temporarily in fileName state only; we will send directly on Save
                        setFileName(result);
                      };
                      reader.readAsDataURL(f);
                    }}
                    className="mt-1"
                  />
                  {fileName && !fileName.startsWith('data:') && (
                    <div className="mt-1 text-xs text-slate-500">{fileName}</div>
                  )}
                </div>
              </div>
              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => !uploading && setModalOpen(false)}
                  className="h-10 px-4 rounded-md border border-slate-300"
                  disabled={uploading}
                >
                  Batal
                </button>
                <button
                  type="button"
                  className="h-10 px-4 rounded-md bg-slate-900 text-white disabled:opacity-60"
                  disabled={uploading}
                  onClick={async () => {
                    setErrorMsg(null);
                    const hasDataUrl = fileName.startsWith('data:');
                    const hasUrl = urlInput.trim().length > 0;
                    if (!hasDataUrl && !hasUrl) {
                      setErrorMsg('Masukkan URL atau pilih file.');
                      return;
                    }
                    setUploading(true);
                    try {
                      const body = hasDataUrl ? { dataUrl: fileName } : { url: urlInput.trim() };
                      const res = await fetch('/api/user/avatar', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(body),
                      });
                      if (res.ok) {
                        const data = await res.json();
                        setAvatarUrl(data.image);
                        setModalOpen(false);
                      } else {
                        const err = await res.json().catch(() => ({}));
                        setErrorMsg(err?.error || 'Gagal menyimpan gambar.');
                      }
                    } finally {
                      setUploading(false);
                    }
                  }}
                >
                  {uploading ? 'Menyimpan…' : 'Simpan'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Quick Links */}
        <section className="mt-6 bg-white dark:bg-[#0f0f0f] border border-slate-200 dark:border-slate-800 rounded-2xl p-6" aria-labelledby="quick-links-heading">
          <h2 id="quick-links-heading" className="text-lg font-semibold text-slate-900 dark:text-white">Tautan Cepat</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <Link href="/dashboard/roadmaps" className="group rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121212] p-4 hover:border-blue-500 transition-colors">
              <div className="flex items-center gap-3">
                <BookOpen className="h-5 w-5 text-blue-600" />
                <span className="text-sm font-medium text-slate-800 dark:text-neutral-200 group-hover:text-blue-600">Roadmap Saya</span>
              </div>
            </Link>
            <Link href="/dashboard/browse" className="group rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121212] p-4 hover:border-blue-500 transition-colors">
              <div className="flex items-center gap-3">
                <Compass className="h-5 w-5 text-blue-600" />
                <span className="text-sm font-medium text-slate-800 dark:text-neutral-200 group-hover:text-blue-600">Jelajah</span>
              </div>
            </Link>
            <Link href="/dashboard/new" className="group rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#121212] p-4 hover:border-blue-500 transition-colors">
              <div className="flex items-center gap-3">
                <Pencil className="h-5 w-5 text-blue-600" />
                <span className="text-sm font-medium text-slate-800 dark:text-neutral-200 group-hover:text-blue-600">Buat Roadmap</span>
              </div>
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
