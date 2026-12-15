"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Award, CheckCircle2, Copy, Printer, Search, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

interface PublicCertificate {
  participant_name: string;
  cohort_title: string;
  track_name: string;
  certificate_code: string;
  completion_date: string;
}

export default function CertificatePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [certificate, setCertificate] = useState<PublicCertificate | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState("");

  useEffect(() => {
    void params.then(async ({ code: routeCode }) => {
      const normalized = decodeURIComponent(routeCode).trim().toUpperCase();
      setCode(normalized);
      if (isSupabaseConfigured()) {
        const supabase = createClient();
        const { data, error } = await supabase.rpc("get_public_certificate", { p_code: normalized });
        if (!error && data?.length) setCertificate(data[0] as PublicCertificate);
      } else {
        setCertificate(null);
      }
      setLoading(false);
    });
  }, [params]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  async function copyVerificationUrl() {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/verify/${encodeURIComponent(code)}`);
      setToast("Verification URL copied");
    } catch {
      setToast("Could not copy the verification URL");
    }
  }

  function goBack() {
    const referrerOrigin = document.referrer ? new URL(document.referrer).origin : "";
    if (document.referrer && referrerOrigin === window.location.origin) {
      router.back();
      return;
    }
    router.push("/dashboard");
  }

  if (loading) {
    return <main className="grid min-h-screen place-items-center bg-canvas text-sm font-bold text-slate-500">Loading credential…</main>;
  }

  if (!certificate) {
    return (
      <main className="grid min-h-screen place-items-center bg-canvas px-5">
        <section className="w-full max-w-lg rounded-3xl border border-border bg-white p-8 text-center shadow-soft">
          <h1 className="text-2xl font-extrabold text-navy">Certificate not found</h1>
          <p className="mt-3 text-sm text-slate-500">This credential ID does not match an issued certificate.</p>
          <Link href="/verify" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo px-5 py-3 text-sm font-bold text-white hover:bg-indigo-hover"><Search size={16} /> Verify another credential</Link>
        </section>
      </main>
    );
  }

  const completionDate = new Date(certificate.completion_date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <main className="min-h-screen bg-canvas print:bg-white">
      <header className="border-b border-border bg-white px-4 py-4 print:hidden sm:px-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <button type="button" onClick={goBack} className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-border px-3 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50">
              <ArrowLeft size={15} /> Back
            </button>
            <Link href="/dashboard" className="flex min-w-0 items-center gap-2 text-navy">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-indigo text-sm font-extrabold text-white">C</span>
              <span className="hidden text-lg font-bold tracking-tight sm:inline">Cohort<span className="text-indigo">Flow</span></span>
            </Link>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => void copyVerificationUrl()} className="inline-flex items-center gap-2 rounded-xl border border-border px-3 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50"><Copy size={15} /> <span className="hidden sm:inline">Copy Verification URL</span></button>
            <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-xl bg-indigo px-3 py-2.5 text-xs font-bold text-white hover:bg-indigo-hover"><Printer size={15} /> <span className="hidden sm:inline">Download / Print</span></button>
          </div>
        </div>
      </header>
      <section className="px-3 py-6 print:p-0 sm:px-8 sm:py-12">
        <article className="certificate relative mx-auto min-h-[480px] w-full max-w-5xl overflow-hidden border-[6px] border-navy bg-white p-5 text-navy shadow-soft sm:aspect-[1.414/1] sm:min-h-0 sm:border-[8px] sm:p-10 print:aspect-[1.414/1] print:h-auto print:min-h-0 print:w-full print:max-w-none print:border-[5px] print:shadow-none">
          <div className="absolute inset-[14px] border border-indigo/30 sm:inset-5" />
          <div className="absolute left-1/2 top-0 h-32 w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-indigo/10 blur-2xl" />
          <div className="relative flex h-full flex-col items-center justify-between text-center">
            <div>
              <div className="flex items-center justify-center gap-2">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-indigo text-sm font-extrabold text-white">C</span>
                <span className="text-lg font-extrabold">CohortFlow</span>
              </div>
              <p className="mt-5 text-[9px] font-bold uppercase tracking-[0.32em] text-indigo sm:mt-7 sm:text-xs">Certificate of Completion</p>
              <p className="mt-3 text-xs text-slate-500 sm:mt-5 sm:text-sm">This certifies that</p>
            </div>
            <div className="w-full">
              <h1 className="border-b border-slate-200 pb-2 text-2xl font-extrabold tracking-tight sm:pb-4 sm:text-5xl">{certificate.participant_name}</h1>
              <p className="mt-3 text-xs text-slate-500 sm:mt-5 sm:text-sm">has successfully completed</p>
              <h2 className="mt-1 text-lg font-extrabold text-indigo sm:mt-2 sm:text-3xl">{certificate.track_name}</h2>
              <p className="mt-2 text-xs font-semibold text-slate-600 sm:text-sm">{certificate.cohort_title}</p>
            </div>
            <div className="flex w-full items-end justify-between gap-2">
              <div className="min-w-0 text-left">
                <p className="text-[8px] font-bold uppercase tracking-[0.16em] text-slate-400 sm:text-[10px]">Completed</p>
                <p className="mt-1 text-[10px] font-bold text-navy sm:text-sm">{completionDate}</p>
              </div>
              <div className="relative grid h-14 w-14 shrink-0 place-items-center rounded-full border-4 border-amber-300 bg-amber-100 text-amber-700 shadow-sm sm:h-24 sm:w-24">
                <div className="absolute inset-1.5 rounded-full border border-amber-400" />
                <Award size={24} className="sm:h-10 sm:w-10" />
              </div>
              <div className="min-w-0 text-right">
                <p className="text-[8px] font-bold uppercase tracking-[0.16em] text-slate-400 sm:text-[10px]">Credential ID</p>
                <p className="mt-1 break-all text-[9px] font-extrabold tracking-wider text-navy sm:text-sm">{certificate.certificate_code}</p>
              </div>
            </div>
          </div>
        </article>
      </section>
      {toast && (
        <div role="status" className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-xl bg-navy px-4 py-3 text-xs font-bold text-white shadow-xl print:hidden">
          {toast.includes("copied") ? <CheckCircle2 size={16} className="text-emerald-300" /> : <X size={16} />}
          {toast}
        </div>
      )}
    </main>
  );
}
