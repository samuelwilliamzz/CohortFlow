import Link from "next/link";
import {
  ArrowDownRight,
  ArrowUpRight,
  BadgeCheck,
  UsersRound,
} from "lucide-react";

export function Hero({
  metrics,
}: {
  metrics: Array<{ label: string; value: string; icon: typeof UsersRound; position: string }>;
}) {
  return (
    <section className="overflow-hidden bg-navy text-white">
      <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 pb-24 pt-16 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-8 lg:pb-28 lg:pt-20">
        <div className="relative z-[1]">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3.5 py-2 text-[10px] font-bold tracking-[0.16em] text-indigo-200 sm:text-xs">
            <span className="h-2 w-2 rounded-full bg-indigo-400" />
            COHORT &amp; BOOTCAMP OPERATIONS
          </div>
          <h1 className="max-w-2xl text-4xl font-extrabold leading-[1.12] tracking-[-0.045em] sm:text-5xl lg:text-[60px]">
            Run Multi-Track Cohorts. <span className="text-indigo-300">Track Real Progress.</span>
          </h1>
          <p className="mt-6 max-w-xl text-base leading-7 text-slate-300 sm:text-lg sm:leading-8">
            Manage live schedules, active session check-ins, deliverables, and verifiable credentials in one beautifully organized workspace.
            </p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Link href="/dashboard" className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo px-5 py-3.5 text-sm font-bold shadow-lg shadow-indigo/20 transition hover:bg-indigo-hover">
              Launch Operations Portal <ArrowUpRight size={17} />
            </Link>
            <Link href="/verify" className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10">
              Verify Credentials <BadgeCheck size={17} />
            </Link>
            <Link href="#tracks" className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10">
              View Active Tracks <ArrowDownRight size={17} />
            </Link>
          </div>
          <div className="mt-9 flex items-center gap-3 text-sm text-slate-300">
            <div className="flex -space-x-2">
              {["A", "M", "P", "D"].map((item, index) => (
                <span key={item} className={`grid h-8 w-8 place-items-center rounded-full border-2 border-navy text-[10px] font-bold text-white ${["bg-indigo-500", "bg-sky-600", "bg-emerald-600", "bg-amber-600"][index]}`}>
                  {item}
                </span>
              ))}
            </div>
            Connected to live CohortFlow operations
          </div>
        </div>

        <div className="relative mx-auto h-[420px] w-full max-w-[550px] sm:h-[490px]">
          <div className="absolute inset-10 rounded-full bg-indigo/20 blur-3xl" />
          <div className="absolute inset-x-7 top-10 bottom-10 rounded-[32px] border border-white/10 bg-navy-elevated/80 p-5 shadow-2xl sm:inset-x-14 sm:p-7">
            <div className="flex items-center justify-between border-b border-white/10 pb-5">
              <div>
                <p className="text-xs font-medium text-slate-400">Cohort overview</p>
                <p className="mt-1 text-lg font-bold">Your impact, in real time</p>
              </div>
              <span className="flex items-center gap-1.5 rounded-full bg-emerald-400/10 px-2.5 py-1.5 text-[10px] font-bold text-emerald-300">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" /> LIVE
              </span>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3">
              {[
                ["Live tracks", metrics[1]?.value ?? "0", "bg-indigo-400"],
                ["Participants", metrics[0]?.value ?? "0", "bg-emerald-400"],
                ["Credentials", metrics[3]?.value ?? "0", "bg-amber-400"],
                ["Cohort status", "Active", "bg-sky-400"],
              ].map(([label, value, color]) => (
                <div key={label} className="rounded-2xl border border-white/[0.07] bg-white/[0.04] p-4">
                  <p className="text-xs text-slate-400">{label}</p>
                  <p className="mt-2 text-2xl font-bold">{value}</p>
                  <div className="mt-3 h-1.5 rounded-full bg-white/10">
                    <div className={`h-1.5 rounded-full ${color}`} style={{ width: label === "Cohort status" ? "100%" : "72%" }} />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 rounded-2xl border border-white/[0.07] bg-white/[0.04] p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-400">Operations</p>
                  <p className="mt-1 text-sm font-semibold">Sessions and check-ins</p>
                </div>
                <span className="rounded-lg bg-indigo/20 px-2.5 py-1.5 text-xs font-bold text-indigo-200">Live</span>
              </div>
              <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
                <span>Supabase connected workspace</span>
                <span className="text-emerald-300">● Ready</span>
              </div>
            </div>
          </div>
          {metrics.map(({ label, value, icon: Icon, position }) => (
            <div key={label} className={`absolute ${position} z-[1] flex items-center gap-3 rounded-2xl border border-white/10 bg-white p-3.5 text-navy shadow-xl sm:p-4`}>
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-indigo/10 text-indigo"><Icon size={18} /></span>
              <span>
                <span className="block text-sm font-extrabold">{value}</span>
                <span className="block whitespace-nowrap text-[10px] font-medium text-slate-500 sm:text-xs">{label}</span>
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
