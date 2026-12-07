'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowLeft, FileCheck2, PhoneCall, ShieldCheck } from 'lucide-react';

export default function WorkspaceGatewayPage() {
  const [callingRole, setCallingRole] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/auth/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { callingRole?: string | null } | null) => {
        if (d) {
          setCallingRole(d.callingRole || null);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-[#f4f7fb] text-slate-900">
      {/* Header */}
      <header className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3.5">
            <img
              src="/report-assets/agency-logo.png"
              alt="Victor Growth Digital Services"
              className="h-11 w-11 rounded-xl border border-slate-200 bg-white p-1 object-contain"
            />
            <div>
              <div className="text-sm font-bold tracking-tight text-[#072a5c] sm:text-base">
                Victor Growth Digital Services
              </div>
              <div className="text-[11px] font-semibold tracking-wider text-emerald-600 uppercase">
                Unified CRM Workspace
              </div>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <span>Systems Online</span>
          </div>
        </div>
      </header>

      {/* Main Gateway */}
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-4 py-12 sm:px-6">
        <div className="text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e8effa] px-4 py-1.5 text-[11px] font-bold tracking-widest text-[#072a5c] uppercase">
            <ShieldCheck className="h-3.5 w-3.5 text-[#1d4ed8]" />
            WORKSPACE GATEWAY • VICTOR GROWTH
          </span>

          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#072a5c] sm:text-4xl">
            Select Your{' '}
            <span className="bg-gradient-to-r from-[#1d4ed8] via-[#0ea5e9] to-[#17a34a] bg-clip-text text-transparent">
              Workspace Portal
            </span>
          </h1>

          <p className="mx-auto mt-3 max-w-xl text-sm text-slate-600 sm:text-base">
            Choose a workspace portal below to launch audits or manage live calling desks.
          </p>
        </div>

        {/* 2 Workspace Cards */}
        <div className="mt-10 grid w-full grid-cols-1 gap-6 md:grid-cols-2">
          {/* Card A: Auto Audit CRM (direct access) */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 border-t-4 border-t-[#1d4ed8] bg-white p-7 shadow-sm transition hover:shadow-md">
            <div>
              <div className="flex items-center justify-between gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-[#1d4ed8]">
                  <FileCheck2 className="h-6 w-6" />
                </div>
                <span className="rounded-full bg-blue-50 px-3 py-1 text-[11px] font-bold tracking-wider text-[#1d4ed8] uppercase">
                  AUDIT ENGINE
                </span>
              </div>

              <h2 className="mt-5 text-xl font-bold text-[#072a5c]">Auto Audit CRM</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Website &amp; SEO audits, 5-page PDF reports and client management.
              </p>

              <div className="mt-5 flex flex-wrap gap-2">
                {['SEO Audits', 'PDF Reports', 'Client CRM'].map((tag) => (
                  <span
                    key={tag}
                    className="rounded-lg border border-blue-100 bg-blue-50/60 px-2.5 py-1 text-xs font-medium text-[#1e40af]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <Link
              href="/audit"
              className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-[#1d4ed8] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#1e40af]"
            >
              <span>Open Portal →</span>
            </Link>
          </div>

          {/* Card B: Calling CRM */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 border-t-4 border-t-[#17a34a] bg-white p-7 shadow-sm transition hover:shadow-md">
            <div>
              <div className="flex items-center justify-between gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-[#17a34a]">
                  <PhoneCall className="h-6 w-6" />
                </div>
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold tracking-wider text-[#15803d] uppercase">
                  LIVE CALLING
                </span>
              </div>

              <h2 className="mt-5 text-xl font-bold text-[#072a5c]">Calling CRM</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Telecalling desks, live shift timers, call recordings and follow-ups.
              </p>

              <div className="mt-5 flex flex-wrap gap-2">
                {['Caller Desks', 'Shift Timers', 'Recordings'].map((tag) => (
                  <span
                    key={tag}
                    className="rounded-lg border border-emerald-100 bg-emerald-50/60 px-2.5 py-1 text-xs font-medium text-[#15803d]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <a
              href="/calling"
              className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-[#17a34a] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#12873c]"
            >
              <span>{callingRole ? 'Open Portal →' : 'Unlock Portal →'}</span>
            </a>
          </div>
        </div>

        <div className="mt-6 flex items-center gap-1.5 text-xs text-slate-400">
          <ArrowLeft className="h-3.5 w-3.5 opacity-0" />
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200/80 bg-white py-4 text-center text-xs font-medium text-slate-500">
        Victor Growth Digital Services • Internal Workspace
      </footer>
    </div>
  );
}
