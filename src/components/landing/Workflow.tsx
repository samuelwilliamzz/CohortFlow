import Link from "next/link";
import { ArrowUpRight, BadgeCheck, CalendarClock, ClipboardCheck, Radio } from "lucide-react";

const items = [
  {
    title: "Multi-Track Schedules",
    text: "Keep every learning path and live session aligned in one clear cohort calendar.",
    icon: CalendarClock,
    color: "bg-indigo-50 text-indigo-600",
  },
  {
    title: "Active-Session Check-In",
    text: "Give participants a quick, secure way to check in while a session is live.",
    icon: Radio,
    color: "bg-emerald-50 text-emerald-600",
  },
  {
    title: "Deliverable Milestones",
    text: "Review work, see progress at a glance, and keep every learner moving forward.",
    icon: ClipboardCheck,
    color: "bg-amber-50 text-amber-600",
  },
  {
    title: "Verifiable Credentials",
    text: "Know who is ready to earn a credential with a transparent readiness picture.",
    icon: BadgeCheck,
    color: "bg-sky-50 text-sky-600",
  },
];

export function Workflow() {
  return (
    <section className="bg-canvas px-5 py-20 sm:px-8 lg:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-indigo">One connected workspace</span>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">Cohort operations, in sync.</h2>
          <p className="mt-4 text-sm leading-6 text-slate-500 sm:text-base">Less chasing. More meaningful progress. Everything your team needs to run a great learning experience.</p>
        </div>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {items.map(({ title, text, icon: Icon, color }, index) => (
            <article key={title} className="rounded-2xl border border-border bg-white p-6 shadow-soft transition duration-200 hover:-translate-y-1 hover:shadow-lg">
              <span className={`grid h-12 w-12 place-items-center rounded-2xl ${color}`}><Icon size={22} /></span>
              <p className="mt-5 text-xs font-bold text-slate-400">0{index + 1}</p>
              <h3 className="mt-2 text-lg font-bold text-navy">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-500">{text}</p>
              {title === "Verifiable Credentials" && (
                <Link href="/verify" className="mt-5 inline-flex items-center gap-2 text-xs font-bold text-indigo hover:text-indigo-hover">
                  Verify Credentials <ArrowUpRight size={14} />
                </Link>
              )}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
