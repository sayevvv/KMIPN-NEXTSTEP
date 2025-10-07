// components/DashboardSidebar.tsx
"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { PlusSquare, ListChecks, Settings as SettingsIcon, Search, User as UserIcon, ChevronLeft, ChevronRight, Home as HomeIcon } from 'lucide-react';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import ThemeToggle from './ui/ThemeToggle';
import LoginGateModal from './LoginGateModal';

// Central nav config ensures consistency & single source of truth
interface NavItem { key: string; href: string; label: string; icon: React.ElementType; exact?: boolean; auth?: 'required' | 'guest-ok'; }

const NAV_ITEMS: NavItem[] = [
  { key: 'home', href: '/dashboard', label: 'Beranda', icon: HomeIcon, exact: true },
  { key: 'new', href: '/dashboard/new', label: 'Buat Roadmap', icon: PlusSquare, auth: 'guest-ok' },
  { key: 'browse', href: '/dashboard/browse', label: 'Jelajahi', icon: Search },
  { key: 'mine', href: '/dashboard/roadmaps', label: 'Roadmap Saya', icon: ListChecks, auth: 'guest-ok' },
  { key: 'profile', href: '/dashboard/profile', label: 'Profil', icon: UserIcon, auth: 'guest-ok' },
  { key: 'settings', href: '/dashboard/settings', label: 'Settings', icon: SettingsIcon }
];

const IconWrapper = ({ Icon, active }: { Icon: React.ElementType; active: boolean }) => (
  <Icon
    className={`h-5 w-5 transition-colors ${active ? 'text-slate-900 dark:text-white' : 'text-slate-500 dark:text-neutral-400 group-hover:text-slate-700 dark:group-hover:text-neutral-200'}`}
    strokeWidth={2}
    aria-hidden="true"
  />
);

const SidebarLink = ({ item, expanded, isActive, onGate }: { item: NavItem; expanded: boolean; isActive: boolean; onGate?: () => void }) => {
  const commonClasses = `${expanded ? 'flex h-10 w-full items-center gap-3 rounded-lg px-3' : 'flex h-12 w-12 items-center justify-center rounded-lg'} group relative focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-black transition-colors`;
  const palette = isActive
    ? 'bg-slate-100 text-slate-900 dark:bg-[#0f0f0f] dark:text-white'
    : 'text-slate-500 hover:bg-slate-100 dark:text-neutral-400 dark:hover:bg-[#0f0f0f]';
  const content = (<>
    <IconWrapper Icon={item.icon} active={isActive} />
    {expanded && <span className="text-sm font-medium truncate">{item.label}</span>}
  </>);
  if (onGate) {
    return (
      <button
        type="button"
        onClick={onGate}
        title={item.label}
        className={`${commonClasses} ${palette}`}
        aria-label={item.label}
      >
        {content}
      </button>
    );
  }
  return (
    <Link
      href={item.href}
      title={item.label}
      aria-label={item.label}
      aria-current={isActive ? 'page' : undefined}
      className={`${commonClasses} ${palette}`}
    >
      {content}
    </Link>
  );
};

export default function DashboardSidebar() {
  const { data: session } = useSession();
  const pathname = usePathname();
  const [expanded, setExpanded] = useState(false);
  // Removed unused isDark tracking
  const [gateOpen, setGateOpen] = useState<null | string>(null);

  // Load persisted state and set sensible default based on viewport
  useEffect(() => {
    try {
      const saved = typeof window !== 'undefined' ? localStorage.getItem('sidebarExpanded') : null;
      if (saved !== null) {
        setExpanded(saved === '1');
      } else if (typeof window !== 'undefined') {
        setExpanded(window.innerWidth >= 1024); // default expanded on large screens
      }
    } catch {}
    // observe theme changes
    try {
  // Removed theme observer (no longer needed here)
    } catch {}
  }, []);

  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('sidebarExpanded', expanded ? '1' : '0');
      }
    } catch {}
  }, [expanded]);

  return (
  <aside id="dashboard-sidebar" className={`${expanded ? 'w-64' : 'w-20'} shrink-0 relative bg-white dark:bg-black border-r border-slate-200 dark:border-[#1f1f1f] p-4 flex flex-col ${expanded ? 'items-start' : 'items-center'} h-full transition-[width] duration-200 ease-in-out`}>
      <div className={`flex w-full ${expanded ? 'items-center' : 'items-center'} justify-between`}>
        <Link href="/" title="Beranda" className={`${expanded ? 'flex items-center gap-2' : ''}`}>
          <Image
            src={'/logo/logonextstep.png?v=4'}
            alt='Next Step'
            width={120}
            height={24}
            priority
            className="dark:hidden"
          />
          <Image
            src={'/logo/logonextstep_white.png?v=4'}
            alt='Next Step'
            width={120}
            height={24}
            priority
            className="hidden dark:block"
          />
        </Link>
      </div>
      <nav className={`flex flex-col gap-2 mt-4 w-full ${expanded ? 'items-stretch' : 'items-center'}`}>
        {NAV_ITEMS.filter(i => i.key !== 'profile' && i.key !== 'settings').map(item => {
          const isActive = item.exact ? pathname === item.href : pathname.startsWith(item.href);
          const requiresAuth = item.auth === 'required';
          const showGate = !session && item.href.startsWith('/dashboard') && item.key !== 'home' && item.auth === 'guest-ok';
          if (showGate) {
            return (
              <SidebarLink
                key={item.key}
                item={item}
                expanded={expanded}
                isActive={isActive}
                onGate={() => setGateOpen(item.href)}
              />
            );
          }
          if (requiresAuth && !session) return null;
          return (
            <SidebarLink
              key={item.key}
              item={item}
              expanded={expanded}
              isActive={isActive}
            />
          );
        })}
      </nav>
      <nav className={`mt-auto flex flex-col ${expanded ? 'items-stretch' : 'items-center'} gap-2 w-full`}>
        {NAV_ITEMS.filter(i => i.key === 'profile').map(item => {
          const isActive = item.exact ? pathname === item.href : pathname.startsWith(item.href);
          const showGate = !session && item.auth === 'guest-ok';
          if (showGate) {
            return (
              <SidebarLink
                key={item.key}
                item={item}
                expanded={expanded}
                isActive={isActive}
                onGate={() => setGateOpen(item.href)}
              />
            );
          }
          return (
            <SidebarLink key={item.key} item={item} expanded={expanded} isActive={isActive} />
          );
        })}
        <div className="hidden lg:block w-full">
          {NAV_ITEMS.filter(i => i.key === 'settings').map(item => {
            const isActive = item.exact ? pathname === item.href : pathname.startsWith(item.href);
            return (
              <SidebarLink key={item.key} item={item} expanded={expanded} isActive={isActive} />
            );
          })}
          <div className={`${expanded ? 'flex justify-between items-center px-1 mt-1' : 'mt-1 flex justify-center'} `}>
            <ThemeToggle className={expanded ? '' : ''} expanded={expanded} />
          </div>
        </div>
      </nav>

      {/* Centered toggle on the divider between sidebar and content */}
      <button
        type="button"
        aria-label={expanded ? 'Collapse sidebar' : 'Expand sidebar'}
        aria-controls="dashboard-sidebar"
        onClick={() => setExpanded(v => !v)}
        className="absolute right-[-18px] top-1/2 z-30 -translate-y-1/2 inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white shadow-md text-slate-600 hover:bg-slate-50 hover:text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-[#1f1f1f] dark:bg-black dark:text-neutral-300 dark:hover:bg-[#0f0f0f]"
      >
        {expanded ? <ChevronLeft className="h-5 w-5" /> : <ChevronRight className="h-5 w-5" />}
      </button>
  <LoginGateModal open={!!gateOpen} onClose={() => setGateOpen(null)} target={gateOpen || '/dashboard'} />
    </aside>
  );
}
