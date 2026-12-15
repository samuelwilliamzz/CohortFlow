"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BarChart3,
  BookOpenCheck,
  CalendarDays,
  ClipboardList,
  Layers3,
  X,
  UserRound,
} from "lucide-react";
import { useRole } from "./RoleContext";
import { SignOutButton } from "./SignOutButton";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { UserRole } from "@/data/types";

const navigation = [
  { label: "Overview", href: "/dashboard", icon: BarChart3 },
  { label: "Schedule & Check-In", href: "/dashboard#sessions", icon: CalendarDays },
  { label: "Deliverables", href: "/dashboard#readiness", icon: ClipboardList },
  { label: "Exam & Readiness", href: "/dashboard#readiness", icon: BookOpenCheck },
  { label: "Profile", href: "/dashboard/profile", icon: UserRound },
];

const roles: UserRole[] = ["Organizer", "Facilitator", "Participant"];

export function Sidebar() {
  const pathname = usePathname();
  const { role, setRole } = useRole();
  const [profileName, setProfileName] = useState("");
  const [profileInitials, setProfileInitials] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);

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

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMobileOpen(false);
    }

    document.addEventListener("keydown", handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileOpen]);

  useEffect(() => {
    function openMobileNavigation() {
      setMobileOpen(true);
    }

    window.addEventListener("cohortflow:open-mobile-navigation", openMobileNavigation);
    return () => window.removeEventListener("cohortflow:open-mobile-navigation", openMobileNavigation);
  }, []);

  const panel = (mobile: boolean) => (
    <>
      <div className="flex items-center justify-between px-5 py-5 lg:px-6">
        <Link href="/" className="flex min-w-0 items-center gap-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-indigo text-sm font-extrabold">C</span>
          <span className="truncate text-lg font-bold tracking-tight">Cohort<span className="text-indigo-300">Flow</span></span>
        </Link>
        {mobile && (
          <button type="button" onClick={() => setMobileOpen(false)} className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white" aria-label="Close navigation">
            <X size={20} />
          </button>
        )}
      </div>
      <div className="hidden px-4 pb-5 lg:block">
        <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-3">
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">
            <Layers3 size={13} /> Workspace
          </div>
          <p className="mt-2 text-xs font-semibold text-slate-200">Tech &amp; Digital Skills</p>
        </div>
      </div>
      <p className="hidden px-6 pb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500 lg:block">Workspace</p>
      <nav aria-label={mobile ? "Mobile dashboard navigation" : "Dashboard navigation"} className="flex flex-col gap-1 px-3 pb-3 lg:px-3">
        {navigation.map(({ label, href, icon: Icon }) => {
          const active = label === "Overview" && pathname === "/dashboard";
          return (
            <Link key={label} href={href} onClick={() => setMobileOpen(false)} className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition ${active ? "bg-indigo text-white shadow-lg shadow-indigo/20" : "text-slate-400 hover:bg-white/[0.06] hover:text-white"}`}>
              <Icon size={17} /> {label}
            </Link>
          );
        })}
      </nav>
      <div className="hidden flex-1 lg:block" />
      <div className="border-t border-white/10 p-4 lg:p-5">
        {role === "Organizer" ? (
          <>
            <div className="mb-3 flex items-center justify-between px-1">
              <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">Preview role</span>
              <Activity size={14} className="text-indigo-300" />
            </div>
            <div className="grid grid-cols-3 gap-1 rounded-xl bg-white/[0.06] p-1">
              {roles.map((item) => (
                <button key={item} onClick={() => setRole(item)} aria-pressed={role === item} className={`rounded-lg px-1 py-2 text-[10px] font-bold transition sm:text-xs ${role === item ? "bg-indigo text-white shadow" : "text-slate-400 hover:text-white"}`}>
                  {item}
                </button>
              ))}
            </div>
          </>
        ) : (
          <div className="mb-3 rounded-lg border border-white/10 px-3 py-2 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
            Database role: {role}
          </div>
        )}
        <Link href="/dashboard/profile" onClick={() => setMobileOpen(false)} className="mt-4 flex items-center gap-3 rounded-xl px-1 py-2 transition hover:bg-white/[0.06]">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-indigo/20 text-xs font-bold text-indigo-200">{profileInitials || "?"}</span>
          <div className="min-w-0 flex-1"><p className="truncate text-xs font-bold">{profileName || "CohortFlow user"}</p><p className="truncate text-[10px] text-slate-500">{role}</p></div>
          <SignOutButton />
        </Link>
      </div>
    </>
  );

  return (
    <>
      <aside className="hidden h-screen w-[260px] shrink-0 flex-col bg-navy text-white lg:fixed lg:inset-y-0 lg:left-0 lg:flex">
        {panel(false)}
      </aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="presentation">
          <button type="button" aria-label="Close navigation" onClick={() => setMobileOpen(false)} className="absolute inset-0 bg-navy/60 backdrop-blur-sm" />
          <aside role="dialog" aria-modal="true" aria-label="Dashboard navigation" className="absolute inset-y-0 left-0 flex w-[min(18rem,calc(100vw-3rem))] flex-col overflow-y-auto bg-navy text-white shadow-2xl">
            {panel(true)}
          </aside>
        </div>
      )}
    </>
  );
}
