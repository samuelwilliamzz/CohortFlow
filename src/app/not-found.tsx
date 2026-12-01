import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-navy px-5 text-white">
      <section className="max-w-lg text-center">
        <span className="grid h-14 w-14 mx-auto place-items-center rounded-2xl bg-indigo text-xl font-extrabold">C</span>
        <p className="mt-6 text-xs font-bold uppercase tracking-[0.18em] text-indigo-300">404 · Page not found</p>
        <h1 className="mt-3 text-4xl font-extrabold tracking-tight">This page is off the map.</h1>
        <p className="mt-4 text-sm leading-6 text-slate-300">Return to CohortFlow to continue using the portal or verify a credential.</p>
        <Link href="/" className="mt-7 inline-flex items-center gap-2 rounded-xl bg-indigo px-5 py-3 text-sm font-bold text-white hover:bg-indigo-hover"><ArrowLeft size={16} /> Back to CohortFlow</Link>
      </section>
    </main>
  );
}
