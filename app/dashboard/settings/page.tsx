/** User preferences & account danger zone (theme + delete account). */
// app/dashboard/settings/page.tsx
"use client";

import { useSession } from "next-auth/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, Trash2, X } from "lucide-react"; // removed unused Shield

export default function SettingsPage() {
  const { status, data: session } = useSession();
  const [isDark, setIsDark] = useState(false); // track theme state only
  const [themePref, setThemePref] = useState<'light' | 'dark' | 'system'>('light');
  // Notifications & locale removed per new requirements
  const [loadingPrefs, setLoadingPrefs] = useState(true);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [autoSavePending, setAutoSavePending] = useState(false);
  const [prefsError, setPrefsError] = useState<string | null>(null);

  // Removed sessions management state per updated requirements

  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleteInput, setDeleteInput] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleteSuccess, setDeleteSuccess] = useState(false);

  useEffect(() => {
    const el = document.documentElement;
    const dark = el.classList.contains('dark');
    setIsDark(dark);
    let media: MediaQueryList | null = null;
    try {
      const stored = localStorage.getItem('theme');
      if (stored === 'dark' || stored === 'light') setThemePref(stored);
      else setThemePref('system');
      if (stored === 'system' || !stored) {
        media = window.matchMedia('(prefers-color-scheme: dark)');
        const listener = (e: MediaQueryListEvent) => { if (themePref === 'system') applyTheme(e.matches ? 'dark' : 'light'); };
        media.addEventListener('change', listener);
      }
    } catch {}
    return () => { media?.removeEventListener('change', () => {}); };
  }, []);

  const applyTheme = (mode: 'light' | 'dark') => {
    const el = document.documentElement;
    el.classList.toggle('dark', mode === 'dark');
    try { localStorage.setItem('theme', mode); } catch {}
    setIsDark(mode === 'dark');
  };

  const handleThemePref = (pref: 'light' | 'dark' | 'system') => {
    setThemePref(pref);
    if (pref === 'system') {
      const m = window.matchMedia('(prefers-color-scheme: dark)').matches;
      applyTheme(m ? 'dark' : 'light');
    } else {
      applyTheme(pref);
    }
  };

  // Load preferences
  useEffect(() => {
    if (!session) return;
    let cancelled = false;
    (async () => {
      try {
        setLoadingPrefs(true);
        const res = await fetch('/api/user/preferences', { cache: 'no-store' });
        if (!res.ok) throw new Error('' + res.status);
        const data = await res.json();
        if (cancelled) return;
        const prefs = data.preferences || {};
        if (prefs.themeMode) setThemePref(prefs.themeMode);
        // Ignore notifications & locale (feature removed)
      } catch (e) {
        if (!cancelled) setPrefsError('Gagal memuat preferensi');
      } finally { if (!cancelled) setLoadingPrefs(false); }
    })();
    return () => { cancelled = true; };
  }, [session]);

  const persistPreferences = async () => {
    setSavingPrefs(true); setPrefsError(null); setAutoSavePending(false);
    try {
  const body = { themeMode: themePref };
      const res = await fetch('/api/user/preferences', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (!res.ok) throw new Error('Fail');
    } catch (e) { setPrefsError('Gagal menyimpan'); } finally { setSavingPrefs(false); }
  };

  // Debounced autosave
  useEffect(() => {
    if (loadingPrefs) return; // avoid saving initial load
    setAutoSavePending(true);
    const t = setTimeout(() => { persistPreferences(); }, 600);
    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [themePref]);

  // Removed sessions fetch & revoke logic

  const submitDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (deleting) return;
    if (deleteInput !== 'DELETE') { setDeleteError('Ketik DELETE untuk konfirmasi'); return; }
    setDeleting(true); setDeleteError(null);
    try {
      const res = await fetch('/api/user/delete', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ confirm: 'DELETE' }) });
      if (!res.ok) {
        const data = await res.json().catch(()=>({}));
        throw new Error(data?.error || 'Gagal menghapus');
      }
      setDeleteSuccess(true);
      // Optionally redirect can be triggered client-side after short delay
    } catch (e:any) { setDeleteError(e.message); } finally { setDeleting(false); }
  };

  // Removed display name editing logic per new requirements

  if (status === 'loading') {
    return <div className="flex h-full items-center justify-center">Memuat pengaturan…</div>;
  }

  if (!session) {
    return (
      <div className="h-full flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-6 text-center">
          <h1 className="text-xl font-semibold text-slate-900">Settings</h1>
          <p className="mt-2 text-slate-600">Anda belum masuk.</p>
          <Link href="/login?callbackUrl=/dashboard/settings" className="inline-flex mt-4 rounded-lg bg-blue-600 px-4 py-2 text-white font-semibold hover:bg-blue-700">Masuk</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6 flex justify-center">
      <div className="w-full max-w-5xl">
        <div className="flex items-center gap-3">
          <Link href="/dashboard/profile" aria-label="Kembali" className="inline-flex lg:hidden h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-[#151515]">
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Settings</h1>
        </div>

        {/* Account & Profile section removed as per updated requirements */}

        {/* Preferences (simplified) */}
        <section aria-labelledby="prefs-heading" className="mt-6 bg-white dark:bg-[#0f0f0f] border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
          <h2 id="prefs-heading" className="text-lg font-semibold text-slate-900 dark:text-white">Preferensi</h2>
          {prefsError && <div className="mt-2 text-xs text-red-500">{prefsError}</div>}
          <div className="mt-2 text-[11px] text-slate-500 dark:text-neutral-500">Perubahan tersimpan otomatis {savingPrefs ? '· Menyimpan…' : autoSavePending ? '· Menunggu…' : '· Tersimpan'}.</div>
          <div className="mt-5">
            <h3 className="text-sm font-semibold text-slate-800 dark:text-neutral-200">Tema</h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-neutral-500">Pilih mode tampilan.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {(['light','dark','system'] as const).map(opt => (
                <button key={opt} type="button" onClick={() => handleThemePref(opt)} className={`px-3 py-1.5 rounded-md text-xs font-medium border ${themePref === opt ? 'bg-blue-600 text-white border-blue-600' : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-neutral-300 hover:bg-slate-50 dark:hover:bg-[#1d1d1d]'}`}>{opt === 'light' ? 'Terang' : opt === 'dark' ? 'Gelap' : 'Sistem'}</button>
              ))}
            </div>
          </div>
          {/* Manual save buttons removed */}
        </section>

        {/* Notifications section removed */}

        {/* Security section sessions removed per updated requirements */}

        {/* Danger Zone */}
        <section aria-labelledby="danger-heading" className="mt-6 bg-white dark:bg-[#0f0f0f] border border-red-300 dark:border-red-700/60 rounded-2xl p-6">
          <h2 id="danger-heading" className="text-lg font-semibold text-red-600 dark:text-red-400">Danger Zone</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-neutral-400">Aksi permanen terkait akun Anda.</p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-700 flex flex-col justify-between">
              <div className="mb-4">
                <div className="text-sm font-semibold text-slate-800 dark:text-neutral-200">Hapus Akun</div>
                <div className="mt-1 text-xs text-slate-500 dark:text-neutral-500 leading-relaxed">Menghapus semua roadmap & data. Tidak dapat dibatalkan.</div>
              </div>
              <div>
                <button onClick={() => { setDeleteConfirmOpen(true); setDeleteError(null); setDeleteInput(''); }} className="inline-flex items-center gap-1 rounded-md bg-red-600 text-white h-9 px-3 text-xs font-medium hover:bg-red-700 w-full justify-center">
                  <Trash2 className="h-4 w-4" /> Hapus
                </button>
              </div>
            </div>
          </div>
        </section>

        {deleteConfirmOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="absolute inset-0 bg-black/50" onClick={() => !deleting && setDeleteConfirmOpen(false)} />
            <div className="relative z-10 w-full max-w-md rounded-2xl bg-white dark:bg-[#1a1a1a] p-6 shadow-xl">
              <div className="flex items-start justify-between gap-4">
                <h3 className="text-lg font-semibold text-red-600">Konfirmasi Hapus Akun</h3>
                <button onClick={() => !deleting && setDeleteConfirmOpen(false)} className="h-8 w-8 inline-flex items-center justify-center rounded-full hover:bg-slate-100 dark:hover:bg-[#222]" aria-label="Tutup">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-3 text-sm text-slate-600 dark:text-neutral-300">Tindakan ini permanen. Ketik <span className="font-mono bg-slate-100 dark:bg-[#222] px-1.5 py-0.5 rounded">DELETE</span> lalu tekan Hapus.</p>
              {deleteError && <div className="mt-3 text-xs text-red-500">{deleteError}</div>}
              {deleteSuccess && <div className="mt-3 text-xs text-emerald-600">Akun berhasil dihapus. Anda akan keluar.</div>}
              <form onSubmit={submitDelete} className="mt-4 space-y-4">
                <input value={deleteInput} onChange={(e) => setDeleteInput(e.target.value)} className="h-10 w-full rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#121212] px-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-500" placeholder="Ketik DELETE" />
                <div className="flex justify-end gap-3">
                  <button type="button" disabled={deleting} onClick={() => setDeleteConfirmOpen(false)} className="h-10 px-4 rounded-md border border-slate-300 dark:border-slate-600 text-sm">Batal</button>
                  <button type="submit" disabled={deleting} className="h-10 px-4 rounded-md bg-red-600 hover:bg-red-700 text-white text-sm font-medium disabled:opacity-50">{deleting ? 'Memproses…' : 'Hapus Permanen'}</button>
                </div>
              </form>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}

// ToggleRow removed (notifications feature deprecated)
