"use client";

import { useState } from "react";
import { CheckCircle2, Printer, Share2 } from "lucide-react";

export function VerificationResultActions({ code }: { code: string }) {
  const [message, setMessage] = useState("");

  async function shareVerification() {
    const url = `${window.location.origin}/verify/${encodeURIComponent(code)}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "CohortFlow Credential Verification", url });
      } else {
        await navigator.clipboard.writeText(url);
        setMessage("Verification link copied.");
      }
    } catch {
      setMessage("");
    }
  }

  return (
    <div>
      <div className="mt-5 flex flex-wrap justify-center gap-2 print:hidden">
        <button type="button" onClick={() => void shareVerification()} className="inline-flex items-center gap-2 rounded-xl border border-border bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50">
          <Share2 size={15} /> Share
        </button>
        <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-xl bg-indigo px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-hover">
          <Printer size={15} /> Print
        </button>
      </div>
      {message && <p role="status" className="mt-3 flex items-center justify-center gap-1.5 text-xs font-bold text-emerald-700"><CheckCircle2 size={14} /> {message}</p>}
    </div>
  );
}
