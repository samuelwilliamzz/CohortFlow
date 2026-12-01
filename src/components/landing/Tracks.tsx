"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, UsersRound } from "lucide-react";
import type { TrackCategory } from "@/data/types";

export interface LandingTrack {
  id: string;
  cohortId: string;
  name: string;
  category: TrackCategory;
  facilitatorName: string;
  sessionCount: number;
  participantCount: number;
  badgeColor: "indigo" | "emerald" | "amber" | "sky";
  description: string;
}

const categories: Array<"All Tracks" | TrackCategory> = ["All Tracks", "Cloud", "Design", "Data", "AI", "Marketing", "Engineering"];
const badgeColors: Record<TrackCategory, string> = {
  Cloud: "bg-sky-50 text-sky-700",
  Design: "bg-indigo-50 text-indigo-700",
  Data: "bg-emerald-50 text-emerald-700",
  AI: "bg-amber-50 text-amber-700",
  Marketing: "bg-fuchsia-50 text-fuchsia-700",
  Engineering: "bg-cyan-50 text-cyan-700",
};

export function Tracks({
  tracks,
  isAuthenticated = false,
}: {
  tracks: LandingTrack[];
  isAuthenticated?: boolean;
}) {
  const [selected, setSelected] = useState<(typeof categories)[number]>("All Tracks");
  const visibleTracks = useMemo(
    () => selected === "All Tracks" ? tracks : tracks.filter((track) => track.category === selected),
    [selected, tracks],
  );

  return (
    <section id="tracks" className="bg-white px-5 py-20 sm:px-8 lg:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-indigo">Active cohort tracks</span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">{tracks.length ? `${tracks.length} paths. One shared purpose.` : "Find your next learning path."}</h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-slate-500 sm:text-base">Every track has its own rhythm, with your entire cohort connected in one place.</p>
          </div>
          <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm font-bold text-indigo hover:text-indigo-hover">Explore all tracks <ArrowUpRight size={16} /></Link>
        </div>
        <div className="mt-8 flex gap-2 overflow-x-auto pb-2">
          {categories.filter((category) => category === "All Tracks" || tracks.some((track) => track.category === category)).map((category) => (
            <button key={category} onClick={() => setSelected(category)} className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-bold transition ${selected === category ? "bg-navy text-white" : "border border-border bg-white text-slate-500 hover:border-slate-300 hover:text-navy"}`}>
              {category}
            </button>
          ))}
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {visibleTracks.length === 0 ? (
            <div className="col-span-full rounded-2xl border border-border bg-canvas px-6 py-12 text-center">
              <p className="text-sm font-bold text-navy">No active tracks yet</p>
              <p className="mt-2 text-xs text-slate-500">Tracks created in an active cohort will appear here automatically.</p>
            </div>
          ) : visibleTracks.map((track) => (
            <article key={track.id} className="flex flex-col rounded-2xl border border-border bg-white p-5 shadow-soft transition hover:-translate-y-1 hover:shadow-lg">
              <span className={`w-fit rounded-full px-3 py-1 text-[11px] font-bold ${badgeColors[track.category] ?? "bg-slate-100 text-slate-700"}`}>{track.category} track</span>
              <h3 className="mt-4 min-h-[56px] text-lg font-bold leading-7 text-navy">{track.name}</h3>
              <p className="mt-2 min-h-[42px] text-sm leading-5 text-slate-500">{track.description}</p>
              <div className="mt-5 flex items-center gap-2 border-t border-slate-100 pt-4">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-slate-100 text-[10px] font-bold text-slate-600">{track.facilitatorName.split(" ").map((part) => part[0]).join("")}</span>
                <div><p className="text-xs font-bold text-slate-700">{track.facilitatorName}</p><p className="text-[11px] text-slate-400">Lead facilitator</p></div>
              </div>
              <div className="mt-5 flex items-center justify-between text-xs text-slate-500">
                <span>{track.sessionCount} sessions</span>
                <span className="inline-flex items-center gap-1"><UsersRound size={14} /> {track.participantCount}</span>
              </div>
              <Link href={isAuthenticated ? `/dashboard?cohort=${encodeURIComponent(track.cohortId)}&joinTrack=${encodeURIComponent(track.id)}` : "/login"} className="mt-5 flex items-center justify-center gap-2 rounded-xl border border-border py-2.5 text-xs font-bold text-navy transition hover:border-indigo hover:text-indigo">Join Track <ArrowUpRight size={14} /></Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
