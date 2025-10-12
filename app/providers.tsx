// app/providers.tsx
"use client";

import { SessionProvider } from "next-auth/react";
import { useEffect } from "react";
import ToastProvider from "@/components/ui/ToastProvider";

export function Providers({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // Force light mode only
    try {
      document.documentElement.classList.remove('dark');
      document.documentElement.style.colorScheme = 'light';
      localStorage.setItem("theme", "light");
    } catch {}
  }, []);

  return (
    <SessionProvider>
      <ToastProvider>
        {children}
      </ToastProvider>
    </SessionProvider>
  );
}