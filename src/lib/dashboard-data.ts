import "server-only";

import { redirect } from "next/navigation";
import type { TrackCategory, UserRole } from "@/data/types";
import type { DashboardData, DashboardSubmission } from "@/data/dashboardTypes";
import type { BookCollectionItem } from "@/components/landing/BooksShowcase";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

const roleMap: Record<import("@/lib/supabase/database.types").UserRole, UserRole> = {
  organizer: "Organizer",
  facilitator: "Facilitator",
  participant: "Participant",
};

function trackCategory(name: string): TrackCategory {
  const normalized = name.toLowerCase();
  if (normalized.includes("design") || normalized.includes("ux")) return "Design";
  if (normalized.includes("data") || normalized.includes("analytics")) return "Data";
  if (normalized.includes("ai") || normalized.includes("automation")) return "AI";
  return "Cloud";
}

function throwOnError(error: { message: string } | null) {
  if (error) {
    throw new Error(`Could not load CohortFlow data: ${error.message}`);
  }
}

function getLiveDashboardDataWithoutSupabase(): DashboardData {
  return {
    role: "Organizer",
    cohortTitle: "Supabase configuration required",
    activeCohortId: null,
    cohorts: [],
    tracks: [],
    totalEnrolled: 0,
    sessions: [],
    checkedInSessionIds: [],
    participants: [],
    submissions: [],
    eventHighlights: [],
    books: [],
  };
}

export async function getDashboardRole(): Promise<UserRole> {
  if (!isSupabaseConfigured()) return "Organizer";
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login");

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  throwOnError(error);
  if (!profile) throw new Error("Your CohortFlow profile is missing. Please contact an administrator.");
  return roleMap[profile.role];
}

export async function getDashboardData(selectedCohortId?: string): Promise<DashboardData> {
  if (!isSupabaseConfigured()) {
    return getLiveDashboardDataWithoutSupabase();
  }

  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login");
  const role = await getDashboardRole();
  const isStaff = role !== "Participant";
  let books: BookCollectionItem[] = [];
  if (isStaff) {
    const { data: bookRows, error: booksError } = await supabase
      .from("books_collection")
      .select("id, title, author, description, category, book_url, cover_image_url, storage_path, created_at")
      .order("created_at", { ascending: false });
    throwOnError(booksError);
    books = bookRows ?? [];
  }

  const { data: cohortRows, error: cohortsError } = await supabase
    .from("cohorts")
    .select("id, title, description, start_date, end_date, is_active")
    .order("is_active", { ascending: false })
    .order("start_date", { ascending: false });
  throwOnError(cohortsError);
  const allCohorts = cohortRows ?? [];
  const cohort =
    allCohorts.find((item) => item.id === selectedCohortId) ??
    allCohorts.find((item) => item.is_active) ??
    allCohorts[0] ??
    null;

  const mappedCohorts = allCohorts.map((item) => ({
    id: item.id,
    title: item.title,
    description: item.description,
    startDate: item.start_date,
    endDate: item.end_date,
    isActive: item.is_active,
  }));

  if (!cohort) {
    return {
      role,
      cohortTitle: "No active cohort",
      activeCohortId: null,
      cohorts: mappedCohorts,
      tracks: [],
      totalEnrolled: 0,
      sessions: [],
      checkedInSessionIds: [],
      participants: [],
      submissions: [],
      eventHighlights: [],
      books,
    };
  }

  const { data: tracks, error: tracksError } = await supabase
    .from("tracks")
    .select("id, name, badge_color, facilitator_id")
    .eq("cohort_id", cohort.id);
  throwOnError(tracksError);
  const trackRows = tracks ?? [];
  const trackIds = trackRows.map((track) => track.id);
  const facilitatorIds = [...new Set(trackRows.map((track) => track.facilitator_id).filter((id): id is string => Boolean(id)))];
  const { data: facilitatorRows } = facilitatorIds.length
    ? await supabase
        .from("profiles")
        .select("id, full_name")
        .in("id", facilitatorIds)
    : { data: [] };
  const facilitatorNames = new Map((facilitatorRows ?? []).map((profile) => [profile.id, profile.full_name]));

  const [{ data: sessionRows, error: sessionError }, { data: enrollmentRows, error: enrollmentError }] =
    await Promise.all([
      trackIds.length
        ? supabase.from("sessions").select("id, track_id, title, starts_at, ends_at, is_live, stream_url").in("track_id", trackIds).order("starts_at")
        : Promise.resolve({ data: [], error: null }),
      supabase.from("enrollments").select("id, user_id, track_id, exam_taken, certificate_code").eq("cohort_id", cohort.id),
    ]);
  throwOnError(sessionError);
  throwOnError(enrollmentError);

  const enrollments = enrollmentRows ?? [];
  const enrollmentIds = enrollments.map((enrollment) => enrollment.id);
  const userIds = [...new Set(enrollments.map((enrollment) => enrollment.user_id))];
  const [{ data: attendanceRows, error: attendanceError }, { data: submissionRows, error: submissionsError }, { data: profileRows, error: profilesError }] =
    await Promise.all([
      enrollmentIds.length
        ? supabase.from("attendance").select("enrollment_id, session_id").in("enrollment_id", enrollmentIds)
        : Promise.resolve({ data: [], error: null }),
      enrollmentIds.length
        ? supabase.from("submissions").select("id, enrollment_id, module_name, artifact_url, status, feedback").in("enrollment_id", enrollmentIds)
        : Promise.resolve({ data: [], error: null }),
      userIds.length
        ? supabase.from("profiles").select("id, full_name, email").in("id", userIds)
        : Promise.resolve({ data: [], error: null }),
    ]);
  throwOnError(attendanceError);
  throwOnError(submissionsError);
  throwOnError(profilesError);

  const profileById = new Map((profileRows ?? []).map((profile) => [profile.id, profile]));
  const trackById = new Map(trackRows.map((track) => [track.id, track]));
  const allSessions = sessionRows ?? [];
  const allAttendance = attendanceRows ?? [];
  const allSubmissions = submissionRows ?? [];
  const namesByEnrollment = new Map(enrollments.map((enrollment) => [
    enrollment.id,
    profileById.get(enrollment.user_id)?.full_name || profileById.get(enrollment.user_id)?.email || "Participant",
  ]));

  const mappedSessions = allSessions.map((session) => {
    const now = Date.now();
    const start = Date.parse(session.starts_at);
    const end = Date.parse(session.ends_at);
    const live = session.is_live && now >= start && now <= end;
    return {
      id: session.id,
      time: new Date(session.starts_at).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
      title: session.title,
      track: trackCategory(trackById.get(session.track_id)?.name ?? ""),
      facilitator: "Cohort facilitator",
      status: live ? "live" as const : start > now ? "upcoming" as const : "completed" as const,
      sessionCode: null,
      isLive: session.is_live,
      streamUrl: session.stream_url,
      room: "Cohort session",
    };
  });

  const mappedParticipants = enrollments.map((enrollment) => {
    const fullName = namesByEnrollment.get(enrollment.id) ?? "Participant";
    const nameParts = fullName.trim().split(/\s+/);
    const now = Date.now();
    const trackSessionIds = new Set(allSessions
      .filter((session) => session.track_id === enrollment.track_id && Date.parse(session.starts_at) <= now)
      .map((session) => session.id));
    const totalSessions = trackSessionIds.size;
    const attended = allAttendance.filter((record) =>
      record.enrollment_id === enrollment.id && trackSessionIds.has(record.session_id),
    ).length;
    const submissions = allSubmissions.filter((submission) => submission.enrollment_id === enrollment.id);
    const profile = profileById.get(enrollment.user_id);
    return {
      id: enrollment.id,
      name: fullName,
      initials: nameParts.slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("") || "P",
      email: profile?.email ?? "",
      track: trackCategory(trackById.get(enrollment.track_id)?.name ?? ""),
      trackName: trackById.get(enrollment.track_id)?.name ?? "",
      trackId: enrollment.track_id,
      attendance: totalSessions ? Math.round((attended / totalSessions) * 100) : 0,
      deliverablesApproved: submissions.filter((submission) => submission.status === "approved").length,
      deliverablesTotal: submissions.length,
      examTaken: enrollment.exam_taken,
      certificateCode: enrollment.certificate_code,
    };
  });

  const mappedSubmissions: DashboardSubmission[] = allSubmissions.map((submission) => ({
    id: submission.id,
    enrollmentId: submission.enrollment_id,
    participantName: namesByEnrollment.get(submission.enrollment_id) ?? "Participant",
    moduleName: submission.module_name,
    artifactUrl: submission.artifact_url,
    status: submission.status,
    feedback: submission.feedback,
  }));

  const { data: highlightRows, error: highlightsError } = await supabase
    .from("event_highlights")
    .select("id, title, description, image_url, event_date")
    .eq("cohort_id", cohort.id)
    .order("event_date", { ascending: false })
    .order("created_at", { ascending: false });
  throwOnError(highlightsError);

  const highlightIds = (highlightRows ?? []).map((highlight) => highlight.id);
  const { data: photoRows, error: photosError } = highlightIds.length
    ? await supabase
        .from("event_gallery_photos")
        .select("id, event_id, image_url, caption, sort_order, storage_path")
        .in("event_id", highlightIds)
        .order("sort_order", { ascending: true })
    : { data: [], error: null };
  throwOnError(photosError);

  return {
    role,
    cohortTitle: cohort.title,
    activeCohortId: cohort.id,
    cohorts: mappedCohorts,
    tracks: trackRows.map((track) => ({
      id: track.id,
      cohortId: cohort.id,
      name: track.name,
      badgeColor: (["indigo", "emerald", "amber", "sky"].includes(track.badge_color)
        ? track.badge_color
        : "indigo") as "indigo" | "emerald" | "amber" | "sky",
      facilitatorId: track.facilitator_id,
      facilitatorName: track.facilitator_id ? facilitatorNames.get(track.facilitator_id) ?? "Assigned facilitator" : "CohortFlow facilitator",
    })),
    totalEnrolled: enrollments.length,
    sessions: mappedSessions,
    checkedInSessionIds: allAttendance
      .filter((record) => enrollments.some((enrollment) => enrollment.id === record.enrollment_id && enrollment.user_id === user.id))
      .map((record) => record.session_id),
    participants: mappedParticipants,
    submissions: isStaff ? mappedSubmissions : mappedSubmissions.filter((submission) => submission.enrollmentId === enrollments[0]?.id),
    eventHighlights: (highlightRows ?? []).map((highlight) => ({
      id: highlight.id,
      title: highlight.title,
      description: highlight.description,
      imageUrl: highlight.image_url,
      eventDate: highlight.event_date,
      photos: ((photoRows ?? []).filter((photo) => photo.event_id === highlight.id).length
        ? (photoRows ?? []).filter((photo) => photo.event_id === highlight.id).map((photo) => ({
            id: photo.id,
            imageUrl: photo.image_url,
            caption: photo.caption,
            sortOrder: photo.sort_order,
            storagePath: photo.storage_path,
          }))
        : [{
            id: `legacy-${highlight.id}`,
            imageUrl: highlight.image_url,
            caption: highlight.description,
            sortOrder: 0,
            storagePath: null,
          }]),
    })),
    books,
  };
}
