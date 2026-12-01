"use client";

import { Bell, ChevronDown, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import type { DashboardCohort } from "@/data/dashboardTypes";
import { useRole } from "./RoleContext";
import { SignOutButton } from "./SignOutButton";
import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export function DashboardHeader({
  cohorts,
  activeCohortId,
  cohortTitle,
}: {
  cohorts: DashboardCohort[];
  activeCohortId: string | null;
  cohortTitle: string;
}) {
  const { role } = useRole();
  const router = useRouter();
  const [profileName, setProfileName] = useState("");
  const [profileInitials, setProfileInitials] = useState("");

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const supabase = createClient();
    void supabase.auth.getUser().then(({ data }) => {
      const user = data.user;
      if (!user) return;
      void supabase
        .from("profiles")
        .select("full_name")
        .eq("id", user.id)
        .maybeSingle()
        .then(({ data: profile }) => {
          const name = profile?.full_name?.trim() || user.email || "";
          setProfileName(name);
          setProfileInitials(name.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join(""));
        });
    });
  }, []);

  function selectCohort(cohortId: string) {
    const query = cohortId ? `?cohort=${encodeURIComponent(cohortId)}` : "";
    router.push(`/dashboard${query}`);
  }

  return (
    <header className="sticky top-0 z-10 flex min-h-[72px] items-center justify-between gap-4 border-b border-border bg-white/95 px-5 backdrop-blur sm:px-8">
      <label className="flex min-w-0 items-center gap-2 rounded-xl border border-border bg-white px-3 py-2.5 sm:min-w-[290px]">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-indigo/10 text-indigo"><Search size={16} /></span>
        <select
          aria-label="Active cohort"
          value={activeCohortId ?? ""}
          onChange={(event) => selectCohort(event.target.value)}
          disabled={cohorts.length === 0}
          className="w-full cursor-pointer truncate bg-transparent text-xs font-bold text-navy outline-none disabled:cursor-default sm:text-sm"
        >
          {cohorts.length === 0 ? (
            <option value="">{cohortTitle}</option>
          ) : cohorts.map((cohort) => (
            <option key={cohort.id} value={cohort.id}>
              {cohort.title}{cohort.isActive ? " · Active" : ""}
            </option>
          ))}
        </select>
        <ChevronDown size={15} className="shrink-0 text-slate-400" />
      </label>
      <div className="flex shrink-0 items-center gap-3 sm:gap-5">
        <button aria-label="Notifications" className="relative rounded-lg p-2 text-slate-500 transition hover:bg-slate-50 hover:text-navy">
          <Bell size={18} /><span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-indigo ring-2 ring-white" />
        </button>
        <div className="hidden h-8 w-px bg-slate-200 sm:block" />
        <span className="hidden rounded-full bg-indigo/10 px-3 py-1.5 text-xs font-bold text-indigo sm:inline-flex">{role} view</span>
        <Link href="/dashboard/profile" className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 transition hover:bg-slate-50">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-indigo/10 text-xs font-extrabold text-indigo">{profileInitials || "?"}</span>
          <div className="hidden sm:block"><p className="text-xs font-bold text-navy">{profileName || "CohortFlow user"}</p><p className="text-[10px] text-slate-400">{role}</p></div>
          <ChevronDown size={14} className="hidden text-slate-400 sm:block" />
        </Link>
        <SignOutButton variant="menu" />
      </div>
    </header>
  );
}
