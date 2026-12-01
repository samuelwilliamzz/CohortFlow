import { UsersRound } from "lucide-react";

export function ImpactStats({
  stats,
}: {
  stats: Array<{ value: string; label: string; icon: typeof UsersRound }>;
}) {
  return (
    <section id="credentials" className="bg-white px-5 pb-20 sm:px-8 lg:pb-24">
      <div className="mx-auto max-w-7xl rounded-[28px] bg-navy px-6 py-12 text-white sm:px-10 lg:px-14 lg:py-14">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map(({ value, label, icon: Icon }) => (
            <div key={label} className="flex items-center gap-4">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/[0.08] text-indigo-300"><Icon size={22} /></span>
              <div><p className="text-3xl font-extrabold tracking-tight">{value}</p><p className="mt-1 text-sm text-slate-400">{label}</p></div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
