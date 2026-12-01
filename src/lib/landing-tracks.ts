import "server-only";

import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { LandingTrack } from "@/components/landing/Tracks";
import type { BookCollectionItem } from "@/components/landing/BooksShowcase";
import { Award, BookOpenCheck, CalendarDays, Check, UsersRound, BadgeCheck } from "lucide-react";

export async function getLandingSummary() {
  if (!isSupabaseConfigured()) {
    return {
      heroMetrics: [
        { label: "Active participants", value: "0", icon: UsersRound, position: "left-0 top-5" },
        { label: "Live tracks", value: "0", icon: CalendarDays, position: "right-0 top-24" },
        { label: "Completion rate", value: "0%", icon: Check, position: "left-3 bottom-24" },
        { label: "Credentials issued", value: "0", icon: BadgeCheck, position: "right-2 bottom-5" },
      ],
      stats: [
        { value: "0", label: "Active participants", icon: UsersRound },
        { value: "0", label: "Learning tracks", icon: BookOpenCheck },
        { value: "0%", label: "Completion rate", icon: Check },
        { value: "0", label: "Credentials issued", icon: Award },
      ],
    };
  }

  const supabase = await createClient();
  const [{ data: cohorts }, { data: tracks }, { data: enrollments }, { data: submissions }] = await Promise.all([
    supabase.from("cohorts").select("id, is_active").order("is_active", { ascending: false }).order("start_date", { ascending: false }),
    supabase.from("tracks").select("id, cohort_id"),
    supabase.from("enrollments").select("id, cohort_id, track_id, certificate_code"),
    supabase.from("submissions").select("status"),
  ]);
  const activeCohortIds = (cohorts ?? []).filter((cohort) => cohort.is_active).map((cohort) => cohort.id);
  const scopeCohortIds = activeCohortIds.length
    ? activeCohortIds
    : (cohorts ?? []).length ? [(cohorts ?? [])[0].id] : [];
  const scopeTracks = (tracks ?? []).filter((track) => scopeCohortIds.includes(track.cohort_id));
  const scopeTrackIds = new Set(scopeTracks.map((track) => track.id));
  const scopeEnrollments = (enrollments ?? []).filter((enrollment) =>
    scopeCohortIds.includes(enrollment.cohort_id) || scopeTrackIds.has(enrollment.track_id),
  );
  const activeParticipants = scopeEnrollments.length;
  const activeTracks = scopeTracks.length;
  const credentials = scopeEnrollments.filter((enrollment) => Boolean(enrollment.certificate_code)).length;
  const allSubmissions = submissions ?? [];
  const completionRate = allSubmissions.length
    ? Math.round((allSubmissions.filter((submission) => submission.status === "approved").length / allSubmissions.length) * 100)
    : 0;

  return {
    heroMetrics: [
      { label: "Active participants", value: activeParticipants.toLocaleString(), icon: UsersRound, position: "left-0 top-5" },
      { label: "Live tracks", value: activeTracks.toLocaleString(), icon: CalendarDays, position: "right-0 top-24" },
      { label: "Completion rate", value: `${completionRate}%`, icon: Check, position: "left-3 bottom-24" },
      { label: "Credentials issued", value: credentials.toLocaleString(), icon: BadgeCheck, position: "right-2 bottom-5" },
    ],
    stats: [
      { value: activeParticipants.toLocaleString(), label: "Active participants", icon: UsersRound },
      { value: activeTracks.toLocaleString(), label: "Learning tracks", icon: BookOpenCheck },
      { value: `${completionRate}%`, label: "Completion rate", icon: Check },
      { value: credentials.toLocaleString(), label: "Credentials issued", icon: Award },
    ],
  };
}

function inferCategory(name: string, badgeColor: string) {
  const normalized = `${name} ${badgeColor}`.toLowerCase();
  if (normalized.includes("marketing")) return "Marketing";
  if (normalized.includes("engineering")) return "Engineering";
  if (normalized.includes("design") || normalized.includes("ux")) return "Design";
  if (normalized.includes("data") || normalized.includes("analytics") || normalized.includes("bi")) return "Data";
  if (normalized.includes("ai") || normalized.includes("automation")) return "AI";
  if (normalized.includes("cloud") || normalized.includes("azure")) return "Cloud";
  return name.trim() || "Engineering";
}

export async function getLandingTracks(): Promise<{ tracks: LandingTrack[]; isAuthenticated: boolean }> {
  if (!isSupabaseConfigured()) {
    return {
      isAuthenticated: false,
      tracks: [],
    };
  }

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  const [{ data: cohorts }, { data: trackRows }, { data: enrollmentRows }, { data: sessionRows }, { data: facilitatorRows }] = await Promise.all([
    supabase.from("cohorts").select("id, is_active").order("is_active", { ascending: false }).order("start_date", { ascending: false }),
    supabase.from("tracks").select("id, cohort_id, name, badge_color, facilitator_id").order("name"),
    supabase.from("enrollments").select("track_id, cohort_id"),
    supabase.from("sessions").select("id, track_id"),
    supabase.from("profiles").select("id, full_name"),
  ]);
  const activeCohortIds = (cohorts ?? []).filter((cohort) => cohort.is_active).map((cohort) => cohort.id);
  const scopeCohortIds = activeCohortIds.length
    ? activeCohortIds
    : (cohorts ?? []).length ? [(cohorts ?? [])[0].id] : [];
  const scopeTracks = (trackRows ?? []).filter((track) => scopeCohortIds.includes(track.cohort_id));
  const facilitatorNames = new Map((facilitatorRows ?? []).map((profile) => [profile.id, profile.full_name]));
  const tracks: LandingTrack[] = scopeTracks.map((track) => ({
    id: track.id,
    cohortId: track.cohort_id,
    name: track.name,
    category: inferCategory(track.name, track.badge_color),
    facilitatorName: track.facilitator_id ? facilitatorNames.get(track.facilitator_id) || "Assigned facilitator" : "CohortFlow facilitator",
    sessionCount: (sessionRows ?? []).filter((session) => session.track_id === track.id).length,
    participantCount: (enrollmentRows ?? []).filter((enrollment) => enrollment.track_id === track.id).length,
    badgeColor: (["indigo", "emerald", "amber", "sky"].includes(track.badge_color)
      ? track.badge_color
      : "indigo") as "indigo" | "emerald" | "amber" | "sky",
    description: "Explore the track schedule, milestones, and cohort community.",
  }));

  return { tracks, isAuthenticated: Boolean(auth.user) };
}

export async function getLandingEvents() {
  if (!isSupabaseConfigured()) return [];
  const supabase = await createClient();
  const [{ data: cohortRows }, { data: highlightRows }] = await Promise.all([
    supabase
      .from("cohorts")
      .select("id")
      .eq("is_active", true)
      .order("start_date", { ascending: false }),
    supabase
      .from("event_highlights")
      .select("id, cohort_id, title, description, image_url, event_date")
      .order("event_date", { ascending: false })
      .order("created_at", { ascending: false }),
  ]);
  const activeCohortIds = (cohortRows ?? []).map((cohort) => cohort.id);
  const scopedHighlights = (highlightRows ?? []).filter((highlight) =>
    activeCohortIds.length ? activeCohortIds.includes(highlight.cohort_id) : true,
  );
  if (!scopedHighlights.length) return [];

  const highlightIds = scopedHighlights.map((highlight) => highlight.id);
  const { data: photoRows } = await supabase
    .from("event_gallery_photos")
    .select("id, event_id, image_url, caption, sort_order")
    .in("event_id", highlightIds)
    .order("sort_order", { ascending: true });

  return scopedHighlights.map((highlight) => {
    const photos = (photoRows ?? []).filter((photo) => photo.event_id === highlight.id);
    const normalizedPhotos = photos.length
      ? photos.map((photo) => ({
          id: photo.id,
          imageUrl: photo.image_url,
          caption: photo.caption,
          sortOrder: photo.sort_order,
        }))
      : [{
          id: `legacy-${highlight.id}`,
          imageUrl: highlight.image_url,
          caption: highlight.description,
          sortOrder: 0,
        }];
    return {
      id: highlight.id,
      title: highlight.title,
      description: highlight.description,
      eventDate: highlight.event_date,
      coverImageUrl: normalizedPhotos[0].imageUrl,
      photos: normalizedPhotos,
    };
  });
}

export async function getLandingBooks(): Promise<BookCollectionItem[]> {
  if (!isSupabaseConfigured()) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("books_collection")
    .select("id, title, author, description, category, book_url, cover_image_url, storage_path, created_at")
    .order("created_at", { ascending: false });
  if (error) {
    throw new Error(`Could not load books collection: ${error.message}`);
  }
  return data ?? [];
}
