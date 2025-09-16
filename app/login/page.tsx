"use client";
import LoginCard from "@/components/LoginCard";
import AuthTemplate from "@/components/AuthTemplate";
import { Space_Mono } from 'next/font/google';

// Accent monospace font to match landing page Swiss design
const spaceMono = Space_Mono({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--font-space-mono',
});

export default function LoginPage() {
  return (
    <AuthTemplate mode="login" monoClassName={spaceMono.variable}>
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#0b0b0b]">
        <div className="mb-6">
          <span className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-neutral-400">Masuk</span>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-neutral-100">Selamat datang kembali</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-neutral-400">Masuk untuk melanjutkan belajar.</p>
        </div>
        <LoginCard />
      </div>
    </AuthTemplate>
  );
}
