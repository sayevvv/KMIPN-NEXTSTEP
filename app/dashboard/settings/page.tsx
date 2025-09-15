// app/dashboard/settings/page.tsx
"use client";

import { useSession } from "next-auth/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, Save, Shield, Trash2 } from "lucide-react";

export default function SettingsPage() {
  const { status, data: session } = useSession();
  const user = session?.user as any;
  const [isDark, setIsDark] = useState(false);
  const [displayName, setDisplayName] = useState(user?.name || '');
  const [pendingName, setPendingName] = useState(displayName);
  const [savingName, setSavingName] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);
  const [themePref, setThemePref] = useState<'light' | 'dark' | 'system'>('light');
  const [notifEmail, setNotifEmail] = useState(true);
  const [notifProduct, setNotifProduct] = useState(false);
  const [notifTips, setNotifTips] = useState(true);

  useEffect(() => {
    const el = document.documentElement;
    const dark = el.classList.contains('dark');
    setIsDark(dark);
    try {
      const stored = localStorage.getItem('theme');
      if (stored === 'dark' || stored === 'light') setThemePref(stored);
      else setThemePref('system');
    } catch {}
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

  const submitName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingName) return;
    const trimmed = pendingName.trim();
    if (!trimmed) { setNameError('Nama wajib diisi'); return; }
    if (trimmed.length > 100) { setNameError('Maks 100 karakter'); return; }
    if (trimmed === displayName) return;
    setSavingName(true);
    setNameError(null);
    const prev = displayName;
    setDisplayName(trimmed);
    try {
      const res = await fetch('/api/user/update', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: trimmed }) });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error || 'Gagal menyimpan');
      }
    } catch (err: any) {
      setDisplayName(prev);
      setNameError(err.message);
    } finally { setSavingName(false); }
  };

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

        {/* Account & Profile */}
        <section aria-labelledby="account-heading" className="mt-6 bg-white dark:bg-[#0f0f0f] border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
          <div className="flex items-start justify-between flex-wrap gap-4">
            <div>
              <h2 id="account-heading" className="text-lg font-semibold text-slate-900 dark:text-white">Akun & Profil</h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-neutral-400">Kelola informasi dasar akun Anda.</p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 dark:bg-[#1a1a1a] px-2 py-1 text-[11px] font-medium text-slate-600 dark:text-neutral-300">Terbaru</span>
          </div>
          <form onSubmit={submitName} className="mt-6 space-y-6 max-w-lg">
            <div>
              <label htmlFor="displayName" className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Nama Tampilan</label>
              <input
                id="displayName"
                name="displayName"
                value={pendingName}
                onChange={(e) => setPendingName(e.target.value)}
                maxLength={120}
                className="mt-1 h-11 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#121212] px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Nama tampilan publik"
              />
              {nameError && <div className="mt-1 text-xs text-red-500">{nameError}</div>}
              <p className="mt-1 text-[11px] text-slate-400 dark:text-neutral-500">Akan terlihat di roadmap publik Anda.</p>
            </div>
            <div>
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Email</label>
              <div className="mt-1 h-11 w-full rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#1a1a1a] px-3 flex items-center text-sm text-slate-600 dark:text-neutral-300">{user?.email || '-'}</div>
              <p className="mt-1 text-[11px] text-slate-400 dark:text-neutral-500">Tidak dapat diubah saat ini.</p>
            </div>
            <div className="flex gap-3">
              <button type="submit" disabled={savingName || pendingName.trim() === displayName} className="inline-flex items-center gap-2 rounded-md bg-blue-600 hover:bg-blue-700 text-white h-11 px-5 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed">
                <Save className="h-4 w-4" /> Simpan Perubahan
              </button>
              <button type="button" disabled={savingName || pendingName === displayName} onClick={() => { setPendingName(displayName); setNameError(null); }} className="h-11 px-5 rounded-md border border-slate-300 dark:border-slate-600 text-sm font-medium text-slate-700 dark:text-neutral-200 hover:bg-slate-50 dark:hover:bg-[#1d1d1d] disabled:opacity-40">Reset</button>
            </div>
          </form>
        </section>

        {/* Preferences */}
        <section aria-labelledby="prefs-heading" className="mt-6 bg-white dark:bg-[#0f0f0f] border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
          <h2 id="prefs-heading" className="text-lg font-semibold text-slate-900 dark:text-white">Preferensi</h2>
          <div className="mt-5 grid gap-8 md:grid-cols-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-800 dark:text-neutral-200">Tema</h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-neutral-500">Pilih mode tampilan.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {(['light','dark','system'] as const).map(opt => (
                  <button key={opt} type="button" onClick={() => handleThemePref(opt)} className={`px-3 py-1.5 rounded-md text-xs font-medium border ${themePref === opt ? 'bg-blue-600 text-white border-blue-600' : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-neutral-300 hover:bg-slate-50 dark:hover:bg-[#1d1d1d]'}`}>{opt === 'light' ? 'Terang' : opt === 'dark' ? 'Gelap' : 'Sistem'}</button>
                ))}
              </div>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-800 dark:text-neutral-200">Bahasa (Coming Soon)</h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-neutral-500">Aplikasi akan mendukung multi-bahasa.</p>
              <div className="mt-2 h-10 w-40 rounded-md border border-dashed border-slate-300 dark:border-slate-700 flex items-center justify-center text-[11px] text-slate-500 dark:text-neutral-500">Placeholder</div>
            </div>
          </div>
        </section>

        {/* Notifications */}
        <section aria-labelledby="notif-heading" className="mt-6 bg-white dark:bg-[#0f0f0f] border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
          <h2 id="notif-heading" className="text-lg font-semibold text-slate-900 dark:text-white">Notifikasi</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-neutral-400">Preferensi disimpan lokal (sementara).</p>
            <div className="mt-5 space-y-5 max-w-lg">
              <ToggleRow label="Email Update" desc="Terima ringkasan perkembangan." value={notifEmail} onChange={setNotifEmail} />
              <ToggleRow label="Produk & Fitur" desc="Info fitur baru & perbaikan." value={notifProduct} onChange={setNotifProduct} />
              <ToggleRow label="Tips Belajar" desc="Kiat mingguan pembelajaran." value={notifTips} onChange={setNotifTips} />
            </div>
        </section>

        {/* Security */}
        <section aria-labelledby="security-heading" className="mt-6 bg-white dark:bg-[#0f0f0f] border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
          <h2 id="security-heading" className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2"><Shield className="h-5 w-5 text-blue-600" /> Keamanan & Privasi</h2>
          <div className="mt-4 grid gap-8 md:grid-cols-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-800 dark:text-neutral-200">Praktik Baik</h3>
              <ul className="mt-3 space-y-2 text-xs text-slate-600 dark:text-neutral-400 list-disc pl-4">
                <li>Gunakan kata sandi unik & kuat.</li>
                <li>Keluar dari perangkat publik.</li>
                <li>Hindari membagikan token sesi.</li>
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-800 dark:text-neutral-200">Sesi Aktif (Coming Soon)</h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-neutral-500">Akan menampilkan daftar perangkat & opsi revoke.</p>
              <div className="mt-3 rounded-md border border-dashed border-slate-300 dark:border-slate-700 p-4 text-[11px] text-slate-500 dark:text-neutral-500">Placeholder sesi.</div>
            </div>
          </div>
        </section>

        {/* Danger Zone */}
        <section aria-labelledby="danger-heading" className="mt-6 bg-white dark:bg-[#0f0f0f] border border-red-300 dark:border-red-700/60 rounded-2xl p-6">
          <h2 id="danger-heading" className="text-lg font-semibold text-red-600 dark:text-red-400">Danger Zone</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-neutral-400">Aksi permanen terkait akun Anda.</p>
          <div className="mt-5 flex flex-col gap-4 max-w-xl">
            <div className="flex items-start justify-between gap-4 p-4 rounded-lg border border-slate-200 dark:border-slate-700">
              <div>
                <div className="text-sm font-semibold text-slate-800 dark:text-neutral-200">Hapus Akun (Coming Soon)</div>
                <div className="mt-1 text-xs text-slate-500 dark:text-neutral-500">Akan menghapus semua roadmap & data profil secara permanen.</div>
              </div>
              <button disabled className="inline-flex items-center gap-1 rounded-md bg-red-600/60 text-white h-9 px-3 text-xs font-medium cursor-not-allowed">
                <Trash2 className="h-4 w-4" /> Hapus
              </button>
            </div>
          </div>
        </section>

      </div>
    </div>
  );
}

function ToggleRow({ label, desc, value, onChange }: { label: string; desc: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-start justify-between gap-6">
      <div>
        <div className="text-sm font-medium text-slate-800 dark:text-neutral-200">{label}</div>
        <div className="mt-1 text-xs text-slate-500 dark:text-neutral-500 max-w-sm">{desc}</div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={value}
        onClick={() => onChange(!value)}
        className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 ${value ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'}`}
      >
        <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${value ? 'translate-x-6' : 'translate-x-1'}`} />
      </button>
    </div>
  );
}
