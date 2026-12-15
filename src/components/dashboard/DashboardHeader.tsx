"use client";

import { Bell, ChevronDown, Menu, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import type { DashboardAlert, DashboardCohort } from "@/data/dashboardTypes";
import { useRole } from "./RoleContext";
import { SignOutButton } from "./SignOutButton";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export function DashboardHeader({
  cohorts,
  activeCohortId,
  cohortTitle,
  alerts,
}: {
  cohorts: DashboardCohort[];
  activeCohortId: string | null;
  cohortTitle: string;
  alerts: DashboardAlert[];
}) {
  const { role } = useRole();
  const router = useRouter();
  const [profileName, setProfileName] = useState("");
  const [profileInitials, setProfileInitials] = useState("");
  const [userId, setUserId] = useState("");
  const [readAlertIds, setReadAlertIds] = useState<string[]>([]);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const alertsContainerRef = useRef<HTMLDivElement>(null);
  const alertsButtonRef = useRef<HTMLButtonElement>(null);
  const alertsDialogId = "dashboard-alerts";
  const storageKey = useMemo(
    () => `cohortflow:dashboard-alerts:${activeCohortId ?? "no-cohort"}:${userId || "anonymous"}`,
    [activeCohortId, userId],
  );
  const unreadAlerts = useMemo(
    () => alerts.filter((alert) => !readAlertIds.includes(alert.id)),
    [alerts, readAlertIds],
  );

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const supabase = createClient();
    void supabase.auth.getUser().then(({ data }) => {
      const user = data.user;
      if (!user) return;
      setUserId(user.id);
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
    if (typeof window === "undefined") return;
    try {
      const storedIds = JSON.parse(window.localStorage.getItem(storageKey) ?? "[]");
      setReadAlertIds(Array.isArray(storedIds) ? storedIds.filter((id): id is string => typeof id === "string") : []);
    } catch (error) {
      console.error("Could not load dashboard alert state.", error);
      setReadAlertIds([]);
    }
  }, [storageKey]);

  useEffect(() => {
    if (!alertsOpen) return;

    function handlePointerDown(event: PointerEvent) {
      if (!alertsContainerRef.current?.contains(event.target as Node)) {
        setAlertsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setAlertsOpen(false);
        alertsButtonRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [alertsOpen]);

  function persistReadAlertIds(nextIds: string[]) {
    setReadAlertIds(nextIds);
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(nextIds));
    } catch (error) {
      console.error("Could not save dashboard alert state.", error);
    }
  }

  function markAlertRead(alert: DashboardAlert) {
    persistReadAlertIds([...new Set([...readAlertIds, alert.id])]);
    setAlertsOpen(false);
    const target = document.getElementById(alert.targetSection);
    target?.scrollIntoView({ behavior: "smooth", block: "start" });
    target?.focus({ preventScroll: true });
  }

  function markAllRead() {
    persistReadAlertIds([...new Set([...readAlertIds, ...alerts.map((alert) => alert.id)])]);
  }

  function selectCohort(cohortId: string) {
    const query = cohortId ? `?cohort=${encodeURIComponent(cohortId)}` : "";
    router.push(`/dashboard${query}`);
  }

  return (
    <header className="sticky top-0 z-10 flex min-h-[72px] min-w-0 items-center gap-2 border-b border-border bg-white/95 px-3 sm:px-8 lg:gap-4">
      <button type="button" aria-label="Open navigation" onClick={() => window.dispatchEvent(new Event("cohortflow:open-mobile-navigation"))} className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-slate-50 hover:text-navy lg:hidden">
        <Menu size={20} />
      </button>
      <label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-border bg-white px-2.5 py-2.5 sm:min-w-[290px] sm:max-w-[360px] sm:px-3">
        <span className="hidden h-8 w-8 shrink-0 place-items-center rounded-lg bg-indigo/10 text-indigo sm:grid"><Search size={16} /></span>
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
      <div className="flex shrink-0 items-center gap-1 sm:gap-5">
        <div ref={alertsContainerRef} className="relative">
          <button
            ref={alertsButtonRef}
            type="button"
            aria-label="Notifications"
            aria-haspopup="true"
            aria-expanded={alertsOpen}
            aria-controls={alertsDialogId}
            onClick={() => setAlertsOpen((open) => !open)}
            className="relative rounded-lg p-2 text-slate-500 transition hover:bg-slate-50 hover:text-navy"
          >
            <Bell size={18} />
            {unreadAlerts.length > 0 && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-indigo ring-2 ring-white" />}
          </button>
          {alertsOpen && (
            <div
              id={alertsDialogId}
              role="dialog"
              aria-label="Recent alerts"
              className="fixed inset-x-3 top-16 z-50 flex max-h-[75dvh] flex-col overflow-hidden rounded-xl border border-border bg-white shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:w-96 sm:max-w-sm"
            >
              <div className="flex shrink-0 items-center justify-between border-b border-slate-100 px-4 py-3">
                <div>
                  <p className="text-sm font-bold text-navy">Alerts</p>
                  <p className="mt-0.5 text-[10px] text-slate-400">{unreadAlerts.length} unread</p>
                </div>
                {unreadAlerts.length > 0 && (
                  <button type="button" onClick={markAllRead} className="rounded-lg px-2 py-1.5 text-[11px] font-bold text-indigo hover:bg-indigo/10">
                    Mark all as read
                  </button>
                )}
              </div>
              {unreadAlerts.length === 0 ? (
                <div className="px-4 py-8 text-center">
                  <p className="text-xs font-bold text-navy">No alerts remain</p>
                  <p className="mt-1 text-[11px] text-slate-400">You&apos;re all caught up.</p>
                </div>
              ) : (
                <div className="min-h-0 flex-1 overflow-y-auto p-1.5">
                  {unreadAlerts.map((alert) => (
                    <button
                      key={alert.id}
                      type="button"
                      onClick={() => markAlertRead(alert)}
                      className="flex w-full items-start gap-3 rounded-lg px-3 py-3 text-left hover:bg-slate-50 focus-visible:bg-slate-50 focus-visible:outline-none"
                    >
                      <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-indigo" />
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-bold text-navy">{alert.title}</span>
                        <span className="mt-1 block break-words text-[11px] text-slate-500">{alert.context}</span>
                        <span className="mt-1 block text-[10px] font-semibold text-slate-400">{alert.status}</span>
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
        <div className="hidden h-8 w-px bg-slate-200 sm:block" />
        <span className="hidden rounded-full bg-indigo/10 px-3 py-1.5 text-xs font-bold text-indigo sm:inline-flex">{role} view</span>
        <Link href="/dashboard/profile" className="hidden items-center gap-2.5 rounded-lg px-2 py-1.5 transition hover:bg-slate-50 lg:flex">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-indigo/10 text-xs font-extrabold text-indigo">{profileInitials || "?"}</span>
          <div className="hidden sm:block"><p className="text-xs font-bold text-navy">{profileName || "CohortFlow user"}</p><p className="text-[10px] text-slate-400">{role}</p></div>
          <ChevronDown size={14} className="hidden text-slate-400 sm:block" />
        </Link>
        <SignOutButton variant="menu" />
      </div>
    </header>
  );
}
