'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ArrowRight, FileCheck2, Lock, PhoneCall, ShieldCheck, X } from 'lucide-react';

export default function WorkspaceGatewayPage() {
  const router = useRouter();
  const [auditUnlocked, setAuditUnlocked] = useState(false);
  const [callingRole, setCallingRole] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [digits, setDigits] = useState(['', '', '', '']);
  const [errorMsg, setErrorMsg] = useState('');
  const [shaking, setShaking] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    fetch('/api/auth/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { auditUnlocked?: boolean; callingRole?: string | null } | null) => {
        if (d) {
          setAuditUnlocked(Boolean(d.auditUnlocked));
          setCallingRole(d.callingRole || null);
        }
      })
      .catch(() => {});
  }, []);

  const openAuditPortal = () => {
    if (auditUnlocked) {
      router.push('/audit');
      return;
    }
    setDigits(['', '', '', '']);
    setErrorMsg('');
    setShaking(false);
    setModalOpen(true);
    setTimeout(() => inputRefs.current[0]?.focus(), 30);
  };

  const openCallingPortal = () => {
    window.location.assign('/calling');
  };

  const submitPasscode = async (code: string) => {
    if (submitting || code.length < 4) return;
    setSubmitting(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/auth/unlock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: code }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (res.ok && data.ok) {
        setModalOpen(false);
        router.push('/audit');
        router.refresh();
        return;
      }
      setShaking(false);
      requestAnimationFrame(() => setShaking(true));
      setErrorMsg(data.error || 'Wrong passcode. Try again.');
      setDigits(['', '', '', '']);
      setTimeout(() => inputRefs.current[0]?.focus(), 20);
    } catch {
      setErrorMsg('Connection error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDigitChange = (idx: number, raw: string) => {
    const clean = raw.replace(/\D/g, '').slice(-1);
    const next = [...digits];
    next[idx] = clean;
    setDigits(next);
    if (clean && idx < 3) {
      inputRefs.current[idx + 1]?.focus();
    }
    if (next.every((d) => d.length === 1)) {
      void submitPasscode(next.join(''));
    }
  };

  const handleDigitKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[idx] && idx > 0) {
      inputRefs.current[idx - 1]?.focus();
    } else if (e.key === 'Escape') {
      setModalOpen(false);
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 4);
    if (pasted.length === 4) {
      e.preventDefault();
      const next = pasted.split('');
      setDigits(next);
      inputRefs.current[3]?.focus();
      void submitPasscode(pasted);
    }
  };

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
            WORKSPACE GATEWAY • ACCESS CONTROL
          </span>

          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#072a5c] sm:text-4xl">
            Select Your{' '}
            <span className="bg-gradient-to-r from-[#1d4ed8] via-[#0ea5e9] to-[#17a34a] bg-clip-text text-transparent">
              Workspace Portal
            </span>
          </h1>

          <p className="mx-auto mt-3 max-w-xl text-sm text-slate-600 sm:text-base">
            Authorized personnel only. Choose your workspace and enter your passcode.
          </p>
        </div>

        {/* 2 Workspace Cards */}
        <div className="mt-10 grid w-full grid-cols-1 gap-6 md:grid-cols-2">
          {/* Card A: Auto Audit CRM */}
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

            <button
              type="button"
              onClick={openAuditPortal}
              className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-[#1d4ed8] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#1e40af]"
            >
              <span>{auditUnlocked ? 'Open Portal →' : 'Unlock Portal →'}</span>
            </button>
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

            <button
              type="button"
              onClick={openCallingPortal}
              className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-[#17a34a] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#12873c]"
            >
              <span>{callingRole ? 'Open Portal →' : 'Unlock Portal →'}</span>
            </button>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200/80 bg-white py-4 text-center text-xs font-medium text-slate-500">
        Victor Growth Digital Services • Internal Workspace
      </footer>

      {/* 4-Digit Passcode Modal for Auto Audit CRM */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#072a5c]/45 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submitPasscode(digits.join(''));
            }}
            className="relative w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-7 text-center shadow-xl"
            autoComplete="off"
          >
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="absolute top-4 right-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-[#1d4ed8]">
              <Lock className="h-6 w-6" />
            </div>

            <h3 className="mt-4 text-lg font-bold text-[#072a5c]">Auto Audit CRM</h3>
            <p className="mt-1 text-xs text-slate-500">Enter your 4-digit passcode</p>

            <div
              className={`mt-5 flex justify-center gap-3 ${shaking ? 'animate-pin-shake' : ''}`}
            >
              {digits.map((d, i) => (
                <input
                  key={i}
                  ref={(el) => {
                    inputRefs.current[i] = el;
                  }}
                  type="password"
                  inputMode="numeric"
                  maxLength={1}
                  value={d}
                  aria-label={`Passcode digit ${i + 1}`}
                  onChange={(e) => handleDigitChange(i, e.target.value)}
                  onKeyDown={(e) => handleDigitKeyDown(i, e)}
                  onPaste={handlePaste}
                  className="h-13 w-12 rounded-xl border border-slate-300 text-center text-xl font-bold text-[#072a5c] focus:border-[#1d4ed8] focus:ring-2 focus:ring-blue-100 focus:outline-none"
                />
              ))}
            </div>

            <div className="mt-3 min-h-[20px] text-xs font-medium text-rose-600">
              {errorMsg}
            </div>

            <div className="mt-4 flex gap-2.5">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || digits.some((d) => !d)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#1d4ed8] py-2.5 text-sm font-semibold text-white hover:bg-[#1e40af] disabled:opacity-60"
              >
                <span>{submitting ? 'Unlocking…' : 'Unlock'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
