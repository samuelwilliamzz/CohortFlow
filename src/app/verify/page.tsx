"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ArrowLeft, BadgeCheck, Search } from "lucide-react";
import { Navbar } from "@/components/landing/Navbar";
import { Footer } from "@/components/landing/Footer";

export default function VerifyPage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalized = code.trim().toUpperCase();
    if (!normalized) {
      setError("Enter a certificate or verification code.");
      return;
    }
    setError("");
    router.push(`/verify/${encodeURIComponent(normalized)}`);
  }

  return (
    <main className="min-h-screen bg-canvas">
      <Navbar />
      <section className="bg-navy px-5 py-8 text-white sm:px-8 lg:py-12">
        <div className="mx-auto max-w-5xl">
          <Link href="/" className="flex w-fit items-center gap-2.5" aria-label="CohortFlow home">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-indigo text-sm font-extrabold">C</span>
            <span className="text-lg font-bold tracking-tight">Cohort<span className="text-indigo-300">Flow</span></span>
          </Link>
          <div className="py-16 text-center sm:py-20">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3.5 py-2 text-xs font-bold uppercase tracking-[0.14em] text-indigo-200"><BadgeCheck size={15} /> Credential verification</span>
            <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">Verify a CohortFlow credential.</h1>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-slate-300 sm:text-base">Enter a credential ID to confirm completion and view the public credential record.</p>
          </div>
        </div>
      </section>
      <section className="px-5 pb-16 sm:px-8">
        <form onSubmit={handleSubmit} className="mx-auto -mt-8 max-w-2xl rounded-2xl border border-border bg-white p-5 shadow-soft sm:p-7">
          <label htmlFor="credential-code" className="block text-xs font-bold text-slate-700">Credential ID</label>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <span className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl border border-border px-3.5 text-slate-400 focus-within:border-indigo focus-within:ring-4 focus-within:ring-indigo/10">
              <Search size={17} />
              <input id="credential-code" required value={code} onChange={(event) => setCode(event.target.value.trim().toUpperCase())} placeholder="CF-2026-4092" className="w-full py-3 text-sm font-bold uppercase text-navy outline-none placeholder:font-medium placeholder:text-slate-400" />
            </span>
            <button type="submit" className="rounded-xl bg-indigo px-5 py-3 text-sm font-bold text-white transition hover:bg-indigo-hover">Verify Credential</button>
          </div>
          {error && <p role="alert" className="mt-3 rounded-lg bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700">{error}</p>}
          <p className="mt-3 text-xs text-slate-400">Example format: CF-2026-4092</p>
        </form>
        <Link href="/" className="mx-auto mt-8 flex w-fit items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-navy"><ArrowLeft size={14} /> Back to CohortFlow</Link>
      </section>
      <Footer />
    </main>
  );
}
