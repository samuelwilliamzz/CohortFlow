"use client";

import { QRCodeSVG } from "qrcode.react";
import { CheckCircle2, Copy, MonitorUp, X } from "lucide-react";
import { useEffect, useState } from "react";
import type { CohortSession } from "@/data/types";

export function PresentCodeModal({
  session,
  trackName,
  onClose,
}: {
  session: CohortSession;
  trackName: string;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const [qrUrl, setQrUrl] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setQrUrl(`${window.location.origin}/dashboard?checkin=${encodeURIComponent(session.sessionCode ?? "")}&session=${encodeURIComponent(session.id)}`);
    }
  }, [session.id, session.sessionCode]);

  async function copyCode() {
    if (!session.sessionCode) return;
    try {
      await navigator.clipboard.writeText(session.sessionCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-navy/95 p-3 text-white backdrop-blur-sm sm:p-4"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section role="dialog" aria-modal="true" aria-labelledby="present-code-title" className="relative box-border min-w-0 max-h-[88dvh] w-full max-w-[calc(100vw-1.5rem)] overflow-x-hidden overflow-y-auto rounded-[28px] border border-white/10 bg-navy-elevated shadow-2xl sm:max-w-4xl">
        <button type="button" onClick={onClose} aria-label="Close presentation" className="absolute right-5 top-5 z-10 grid h-10 w-10 place-items-center rounded-full border border-white/10 text-slate-300 transition hover:bg-white/10 hover:text-white">
          <X size={20} />
        </button>
        <div className="grid items-center gap-8 p-6 sm:p-10 lg:grid-cols-[1fr_280px]">
          <div className="text-center lg:text-left">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-200">
              <MonitorUp size={13} /> Live check-in code
            </span>
            <h2 id="present-code-title" className="mt-5 text-xl font-extrabold sm:text-2xl">{session.title}</h2>
            <p className="mt-2 text-sm text-slate-400">{trackName}</p>
            <div className="mt-8">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-400">Code</p>
              <button
                type="button"
                onClick={() => void copyCode()}
                className="mt-3 inline-flex max-w-full items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.06] px-5 py-5 font-mono text-5xl font-black tracking-[0.16em] text-white transition hover:border-indigo/60 hover:bg-white/[0.09] sm:text-6xl"
                aria-label="Copy live check-in code"
              >
                <span className="truncate">{session.sessionCode}</span>
                {copied ? <CheckCircle2 size={24} className="shrink-0 text-emerald-300" /> : <Copy size={22} className="shrink-0 text-indigo-200" />}
              </button>
              {copied && <p role="status" className="mt-3 text-xs font-bold text-emerald-300">Code copied</p>}
            </div>
          </div>
          <div className="mx-auto text-center">
            <div className="rounded-3xl bg-white p-5 shadow-2xl">
              {qrUrl ? (
                <QRCodeSVG value={qrUrl} size={240} level="M" marginSize={1} fgColor="#0B102E" bgColor="#FFFFFF" className="mx-auto h-auto w-full max-w-[240px]" />
              ) : (
                <div className="grid aspect-square w-[240px] max-w-full place-items-center text-xs text-slate-400">Preparing QR…</div>
              )}
            </div>
            <p className="mt-4 text-xs font-semibold text-slate-400">Scan to open attendance check-in</p>
          </div>
        </div>
      </section>
    </div>
  );
}
