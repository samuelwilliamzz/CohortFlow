import Link from "next/link";
import { BadgeCheck, CircleX, Search } from "lucide-react";
import { Navbar } from "@/components/landing/Navbar";
import { Footer } from "@/components/landing/Footer";
import { VerificationResultActions } from "@/components/verification/VerificationResultActions";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

interface VerificationRow {
  participant_name: string;
  cohort_title: string;
  track_name: string;
  certificate_code: string;
  issued_date: string;
  attendance_rate: number;
}

export default async function VerificationResultPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const normalizedCode = decodeURIComponent(code).trim().toUpperCase();
  let verification: VerificationRow | null = null;

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("verify_certificate", { p_code: normalizedCode });
    if (!error && data?.length) verification = data[0] as VerificationRow;
  }

  return (
    <main className="min-h-screen bg-canvas">
      <Navbar />
      <section className="px-5 py-16 sm:px-8">
        <div className="mx-auto max-w-2xl">
          {verification ? (
            <article className="overflow-hidden rounded-3xl border border-emerald-200 bg-white shadow-soft">
              <div className="bg-emerald-50 px-6 py-8 text-center">
                <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-500 text-white shadow-lg shadow-emerald-500/20"><BadgeCheck size={30} /></span>
                <h1 className="mt-4 text-3xl font-extrabold text-navy">Verified Credential</h1>
                <span className="mt-3 inline-flex rounded-full bg-emerald-100 px-3 py-1.5 text-xs font-bold text-emerald-700">Verified &amp; Active</span>
              </div>
              <dl className="grid gap-0 p-6 sm:grid-cols-2">
                <Detail label="Participant Name" value={verification.participant_name} />
                <Detail label="Cohort" value={verification.cohort_title} />
                <Detail label="Track" value={verification.track_name} />
                <Detail label="Credential ID" value={verification.certificate_code} mono />
                <Detail label="Issue Date" value={new Date(verification.issued_date).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })} />
                <Detail label="Attendance" value={`${verification.attendance_rate ?? 0}%`} />
                <Detail label="Verification Status" value="Verified & Active" />
              </dl>
              <div className="px-6 pb-6">
                <VerificationResultActions code={verification.certificate_code} />
              </div>
            </article>
          ) : (
            <article className="rounded-3xl border border-border bg-white p-8 text-center shadow-soft sm:p-12">
              <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-slate-100 text-slate-500"><CircleX size={28} /></span>
              <h1 className="mt-5 text-3xl font-extrabold text-navy">Credential Not Found</h1>
              <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-500">We couldn’t find an active credential for <strong className="text-slate-700">{normalizedCode}</strong>. Check the ID and try again.</p>
              <Link href="/verify" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo px-5 py-3 text-sm font-bold text-white hover:bg-indigo-hover"><Search size={16} /> Search Again</Link>
            </article>
          )}
        </div>
      </section>
      <Footer />
    </main>
  );
}

function Detail({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="border-b border-slate-100 px-2 py-4 last:border-b-0 sm:odd:border-r">
      <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">{label}</dt>
      <dd className={`mt-1.5 text-sm font-bold text-navy ${mono ? "tracking-wider" : ""}`}>{value}</dd>
    </div>
  );
}
