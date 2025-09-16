// app/signup/page.tsx
import SignupCard from "@/components/SignupCard";
import AuthTemplate from "@/components/AuthTemplate";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/auth.config";
import { redirect } from "next/navigation";

export default async function SignupPage() {
  const session = await getServerSession(authOptions);
  if (session) redirect("/dashboard");
  return (
    <AuthTemplate mode="signup">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#0b0b0b]">
        <div className="mb-6">
          <span className="text-xs font-mono uppercase tracking-wider text-slate-500">Daftar</span>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-neutral-100">Buat akun baru</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-neutral-400">Mulai perjalanan belajarmu.</p>
        </div>
        <SignupCard />
        <p className="mt-6 text-sm text-slate-600">Sudah punya akun? <a href="/login" className="text-slate-900 underline underline-offset-4">Masuk</a></p>
      </div>
    </AuthTemplate>
  );
}
