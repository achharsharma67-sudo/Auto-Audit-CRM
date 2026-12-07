'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { LayoutDashboard, Lock, PlusCircle, Settings } from 'lucide-react';

export function NavBar() {
  const pathname = usePathname();
  const router = useRouter();
  const [locking, setLocking] = useState(false);

  const linkCls = (active: boolean) =>
    `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      active
        ? 'bg-[#072a5c] text-white'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  const handleLock = async () => {
    if (locking) return;
    setLocking(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    router.push('/');
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link href="/audit" className="flex items-center gap-3">
          <img
            src="/report-assets/agency-logo.png"
            alt="Victor Growth Digital Services"
            className="h-9 w-9 object-contain"
          />
          <div className="min-w-0 leading-tight">
            <div className="truncate text-xs font-bold tracking-tight text-[#072a5c] sm:text-sm">
              Victor Growth Digital Services
            </div>
            <div className="truncate text-[10px] font-medium text-slate-500 sm:text-[11px]">
              Search &amp; CRO <span className="font-semibold text-[#00a651]">· Audit CRM</span>
            </div>
          </div>
        </Link>

        <nav className="flex items-center gap-1.5">
          <Link href="/audit" className={linkCls(pathname === '/audit')}>
            <LayoutDashboard className="h-4 w-4" />
            <span className="hidden sm:inline">Dashboard</span>
          </Link>
          <Link href="/audit/new" className={linkCls(pathname === '/audit/new')}>
            <PlusCircle className="h-4 w-4" />
            <span className="hidden sm:inline">New Audit</span>
          </Link>
          <Link href="/audit/settings" className={linkCls(pathname === '/audit/settings')}>
            <Settings className="h-4 w-4" />
            <span className="hidden sm:inline">Branding</span>
          </Link>
          <button
            type="button"
            onClick={() => void handleLock()}
            disabled={locking}
            className="ml-1 flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 hover:text-[#072a5c] disabled:opacity-60"
            title="Lock Audit CRM and switch workspace portal"
          >
            <Lock className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Lock / Switch Portal</span>
          </button>
        </nav>
      </div>
    </header>
  );
}
