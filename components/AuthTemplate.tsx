"use client";
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import LoginRightPanel from '@/components/LoginRightPanel';
import { ReactNode, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';

interface AuthTemplateProps {
  children: ReactNode; // the auth card
  mode: 'login' | 'signup';
  monoClassName?: string; // optional font variable class
}

// Shared layout for login & signup pages.
// Uses the richer right panel design (mesh / slides) from existing login page.
export default function AuthTemplate({ children, mode, monoClassName }: AuthTemplateProps) {
  const { status } = useSession();
  const router = useRouter();

  // Client redirect if already authenticated (avoid flashing form)
  useEffect(() => {
    if (status === 'authenticated') router.replace('/dashboard');
  }, [status, router]);

  return (
    <div className={`h-screen w-full overflow-hidden bg-white dark:bg-black ${monoClassName || ''}`}>
      <div className="h-screen lg:grid lg:grid-cols-12">
        {/* Top Nav (fixed) - only over left panel */}
        <div className="fixed top-0 left-0 z-20 h-16 flex items-center px-8 bg-white/80 dark:bg-black/80 backdrop-blur-sm lg:w-[41.666667%]">
          {mode === 'login' ? (
            <Link href="/" className="inline-flex items-center gap-3 text-sm font-medium text-slate-800 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white transition-all duration-200 group">
              <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
              <span className="tracking-wide">Kembali ke Beranda</span>
            </Link>
          ) : (
            <Link href="/login" className="inline-flex items-center gap-3 text-sm font-medium text-slate-800 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white transition-all duration-200 group">
              <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
              <span className="tracking-wide">Kembali ke Masuk</span>
            </Link>
          )}
        </div>

        {/* Left: card container */}
        <div className="lg:col-span-5 flex flex-col justify-center p-6 pt-20 lg:p-10 xl:p-12 overflow-y-auto lg:overflow-hidden min-h-[calc(100vh-4rem)] bg-white dark:bg-black">
          <div className="max-w-md mx-auto w-full">{children}</div>
        </div>

        {/* Right: mesh / animated panel (full height, no gap) */}
        <div className="hidden lg:block lg:col-span-7 relative overflow-hidden bg-[#061326] dark:bg-[#030712] h-screen">
          <div className="absolute inset-0">
            <div className="absolute inset-0 [background:linear-gradient(115deg,#051021,#071c34_40%,#082a52_78%),radial-gradient(circle_at_18%_28%,rgba(59,130,246,0.55),transparent_62%),radial-gradient(circle_at_82%_32%,rgba(14,165,233,0.55),transparent_60%),radial-gradient(circle_at_45%_78%,rgba(29,78,216,0.55),transparent_65%),radial-gradient(circle_at_68%_70%,rgba(56,189,248,0.35),transparent_60%)] dark:[background:linear-gradient(115deg,#020617,#0f172a_40%,#1e293b_78%),radial-gradient(circle_at_18%_28%,rgba(59,130,246,0.35),transparent_62%),radial-gradient(circle_at_82%_32%,rgba(14,165,233,0.35),transparent_60%),radial-gradient(circle_at_45%_78%,rgba(29,78,216,0.35),transparent_65%),radial-gradient(circle_at_68%_70%,rgba(56,189,248,0.25),transparent_60%)]" />
            <div className="absolute inset-0 bg-gradient-to-b from-[#021226]/60 via-transparent to-[#01070d]/80 dark:from-[#020617]/60 dark:to-[#000000]/80" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#061326] via-transparent to-[#061326]/40 dark:from-[#030712] dark:to-[#030712]/40" />
          </div>
          <LoginRightPanel />
          <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent dark:via-white/15" />
        </div>
      </div>
    </div>
  );
}
