"use client";

import { useEffect, useState } from 'react';

// Component disabled - always light mode
export default function ThemeToggle({ className = "", expanded = false }: { className?: string; expanded?: boolean }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    // Force light mode
    try {
      localStorage.setItem('theme', 'light');
      const root = document.documentElement;
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
    } catch {}
  }, []);

  if (!mounted) {
    return null;
  }

  // Return null to hide the toggle completely
  return null;
}
