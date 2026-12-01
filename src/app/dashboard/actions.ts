"use server";

import { randomInt } from "node:crypto";
import { revalidatePath } from "next/cache";
import type { User } from "@supabase/supabase-js";
import { z } from "zod";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type { UserRole } from "@/lib/supabase/database.types";

const uuidSchema = z.string().uuid();
const codeSchema = z.string().trim().regex(/^[A-Za-z0-9]{2}-[A-Za-z0-9]{3}$/, "Enter the 6-character session code.");
const deliverableSchema = z.object({
  enrollmentId: uuidSchema,
  moduleName: z.string().trim().min(1).max(120),
  artifactUrl: z.string().trim().url().refine(
    (value) => ["http:", "https:"].includes(new URL(value).protocol),
    "Use a valid HTTP or HTTPS URL.",
  ),
});
const reviewSchema = z.object({
  submissionId: uuidSchema,
  status: z.enum(["approved", "needs_revision"]),
  feedback: z.string().trim().max(2000).optional(),
});
const examSchema = z.object({ enrollmentId: uuidSchema, examTaken: z.boolean() });
const enrollmentSchema = z.object({
  cohortId: uuidSchema,
  trackId: uuidSchema,
  emailOrUserId: z.string().trim().min(3).max(320),
});
const cohortSchema = z.object({
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().max(2000).default(""),
  startDate: z.string().date(),
  endDate: z.string().date(),
  isActive: z.boolean(),
}).refine((value) => value.endDate >= value.startDate, "End date must be on or after the start date.");
const trackSchema = z.object({
  cohortId: uuidSchema,
  name: z.string().trim().min(2).max(120),
  badgeColor: z.enum(["indigo", "emerald", "amber", "sky"]),
  facilitatorId: uuidSchema.nullable().optional(),
});
const sessionSchema = z.object({
  trackId: uuidSchema,
  title: z.string().trim().min(2).max(160),
  startsAt: z.string().datetime({ offset: true }),
  endsAt: z.string().datetime({ offset: true }),
  checkinCode: z.string().trim().regex(/^[A-Z]{2}-[0-9]{3}$/, "Use a 6-character code like CF-842."),
  streamUrl: z.union([
    z.literal(""),
    z.string().trim().url().refine(
      (value) => ["http:", "https:"].includes(new URL(value).protocol),
      "Use a valid HTTP or HTTPS URL.",
    ),
  ]).optional(),
}).refine((value) => Date.parse(value.endsAt) > Date.parse(value.startsAt), "End time must be after start time.");

type ActionResult =
  | { success: true; message: string; cohortId?: string }
  | { success: false; message: string };
type IdentityResult =
  | { ok: false; error: string }
  | { ok: true; supabase: Awaited<ReturnType<typeof createClient>>; user: User; role: UserRole };

async function getIdentity(): Promise<IdentityResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Connect Supabase in .env.local to save live changes." };
  }
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return { ok: false, error: "Please sign in to continue." };
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (error || !profile) {
    return { ok: false, error: "Your account profile could not be verified." };
  }

  return { ok: true, supabase, user, role: profile.role };
}

async function requireStaff() {
  const identity = await getIdentity();
  if (!identity.ok) return identity;
  if (identity.role !== "organizer" && identity.role !== "facilitator") {
    return { ok: false, error: "Only facilitators and organizers can perform this action." } as const;
  }
  return identity;
}

async function requireOrganizer() {
  const identity = await getIdentity();
  if (!identity.ok) return identity;
  if (identity.role !== "organizer") {
    return { ok: false, error: "Only organizers can perform this action." } as const;
  }
  return identity;
}

function failure(message: string): ActionResult {
  return { success: false, message };
}

export async function joinTrack(cohortId: string, trackId: string): Promise<ActionResult> {
  const parsed = z.object({
    cohortId: uuidSchema,
    trackId: uuidSchema,
  }).safeParse({ cohortId, trackId });
  if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Invalid cohort or track.");

  const identity = await getIdentity();
  if (!identity.ok) return failure(identity.error);
  if (identity.role !== "participant") return failure("Switch to the Participant view to join a track.");

  const { data: cohort, error: cohortError } = await identity.supabase
    .from("cohorts")
    .select("id, is_active")
    .eq("id", parsed.data.cohortId)
    .maybeSingle();
  if (cohortError || !cohort) return failure("Cohort could not be found.");
  if (!cohort.is_active) return failure("This cohort is not currently active.");

  const { data: track, error: trackError } = await identity.supabase
    .from("tracks")
    .select("id")
    .eq("id", parsed.data.trackId)
    .eq("cohort_id", parsed.data.cohortId)
    .maybeSingle();
  if (trackError || !track) return failure("This track does not belong to the active cohort.");

  const { data: existing, error: existingError } = await identity.supabase
    .from("enrollments")
    .select("id, track_id")
    .eq("user_id", identity.user.id)
    .eq("cohort_id", parsed.data.cohortId)
    .limit(1)
    .maybeSingle();
  if (existingError) return failure(existingError.message);
  if (existing) {
    if (existing.track_id === parsed.data.trackId) {
      return { success: true, message: "You’re already joined to this track." };
    }
    const { error } = await identity.supabase
      .from("enrollments")
      .update({ track_id: parsed.data.trackId })
      .eq("id", existing.id)
      .select("id")
      .maybeSingle();
    if (error) return failure(error.message);
    revalidatePath("/dashboard");
    return { success: true, message: "Your track has been updated." };
  }

  const { error } = await identity.supabase.from("enrollments").insert({
    user_id: identity.user.id,
    cohort_id: parsed.data.cohortId,
    track_id: parsed.data.trackId,
    exam_taken: false,
  });
  if (error) return failure(error.message);

  revalidatePath("/dashboard");
  return { success: true, message: "You’ve joined the track." };
}

export async function enrollParticipant(
  cohortId: string,
  trackId: string,
  emailOrUserId: string,
): Promise<ActionResult> {
  const parsed = enrollmentSchema.safeParse({ cohortId, trackId, emailOrUserId });
  if (!parsed.success) {
    return failure(parsed.error.issues.map((issue) => issue.message).join("; "));
  }

  const identity = await requireStaff();
  if (!identity.ok) return failure(identity.error);

  if (identity.role === "facilitator") {
    const { data: track, error: trackError } = await identity.supabase
      .from("tracks")
      .select("cohort_id, facilitator_id")
      .eq("id", parsed.data.trackId)
      .maybeSingle();
    if (trackError || !track) return failure("Track could not be found.");
    if (track.cohort_id !== parsed.data.cohortId) return failure("Track is not in the active cohort.");
    if (track.facilitator_id !== identity.user.id) {
      return failure("Facilitators can only enroll learners into their assigned tracks.");
    }
  }

  let profile: { id: string; email: string | null } | null = null;
  let profileError: { message: string } | null = null;
  if (uuidSchema.safeParse(parsed.data.emailOrUserId).success) {
    const result = await identity.supabase
      .from("profiles")
      .select("id, email")
      .eq("id", parsed.data.emailOrUserId)
      .maybeSingle();
    profile = result.data;
    profileError = result.error;
  } else {
    const result = await identity.supabase
      .from("profiles")
      .select("id, email")
      .ilike("email", parsed.data.emailOrUserId)
      .maybeSingle();
    profile = result.data;
    profileError = result.error;
  }
  if (profileError) return failure(profileError.message);
  if (!profile) return failure("No registered profile was found for that email or user ID.");

  const { data: existing, error: existingError } = await identity.supabase
    .from("enrollments")
    .select("id")
    .eq("user_id", profile.id)
    .eq("cohort_id", parsed.data.cohortId)
    .maybeSingle();
  if (existingError) return failure(existingError.message);
  if (existing) return failure("This learner is already enrolled in the active cohort.");

  const { error } = await identity.supabase.from("enrollments").insert({
    user_id: profile.id,
    cohort_id: parsed.data.cohortId,
    track_id: parsed.data.trackId,
    exam_taken: false,
  });
  if (error) return failure(error.message);

  revalidatePath("/dashboard");
  return { success: true, message: "Learner enrolled successfully." };
}

export async function checkInToSession(sessionId: string, code: string): Promise<ActionResult> {
  const parsedId = uuidSchema.safeParse(sessionId);
  const parsedCode = codeSchema.safeParse(code);
  if (!parsedId.success || !parsedCode.success) return failure("Enter a valid session code.");

  const identity = await getIdentity();
  if (!identity.ok) return failure(identity.error);
  if (identity.role !== "participant") return failure("Only participants can check in.");

  const { data: session, error: sessionError } = await identity.supabase
    .from("sessions")
    .select("id, track_id")
    .eq("id", parsedId.data)
    .maybeSingle();
  if (sessionError || !session) return failure("This session was not found.");

  const { data: track, error: trackError } = await identity.supabase
    .from("tracks")
    .select("cohort_id")
    .eq("id", session.track_id)
    .maybeSingle();
  if (trackError || !track) return failure("Could not verify the session cohort.");

  const { data: enrollment, error: enrollmentError } = await identity.supabase
    .from("enrollments")
    .select("id")
    .eq("user_id", identity.user.id)
    .eq("cohort_id", track.cohort_id)
    .eq("track_id", session.track_id)
    .maybeSingle();
  if (enrollmentError) return failure(enrollmentError.message);
  if (!enrollment) {
    return failure("Join this track before checking in to its live sessions.");
  }

  const { data: inserted, error } = await identity.supabase.rpc("record_session_checkin", {
    p_session_id: parsedId.data,
    p_code: parsedCode.data,
  });
  if (error) {
    return failure(error.message || "Attendance could not be recorded.");
  }

  revalidatePath("/dashboard");
  return { success: true, message: inserted ? "Attendance confirmed." : "You’re already checked in." };
}

export async function submitDeliverable(
  enrollmentId: string,
  moduleName: string,
  artifactUrl: string,
): Promise<ActionResult> {
  const parsed = deliverableSchema.safeParse({ enrollmentId, moduleName, artifactUrl });
  if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Check the deliverable details.");

  const identity = await getIdentity();
  if (!identity.ok) return failure(identity.error);
  if (identity.role !== "participant") return failure("Only participants can submit deliverables.");

  const { data: enrollment, error: enrollmentError } = await identity.supabase
    .from("enrollments")
    .select("id, user_id")
    .eq("id", parsed.data.enrollmentId)
    .maybeSingle();
  if (enrollmentError || !enrollment || enrollment.user_id !== identity.user.id) {
    return failure("You can only submit deliverables for your own enrollment.");
  }

  const { error } = await identity.supabase.from("submissions").upsert(
    {
      enrollment_id: parsed.data.enrollmentId,
      module_name: parsed.data.moduleName,
      artifact_url: parsed.data.artifactUrl,
      status: "submitted",
      submitted_at: new Date().toISOString(),
    },
    { onConflict: "enrollment_id,module_name" },
  );
  if (error) return failure(error.message);

  revalidatePath("/dashboard");
  return { success: true, message: "Deliverable submitted." };
}

export async function reviewDeliverable(
  submissionId: string,
  status: "approved" | "needs_revision",
  feedback?: string,
): Promise<ActionResult> {
  const parsed = reviewSchema.safeParse({ submissionId, status, feedback });
  if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Check the review details.");

  const identity = await requireStaff();
  if (!identity.ok) return failure(identity.error);

  const { data: updated, error } = await identity.supabase
    .from("submissions")
    .update({ status: parsed.data.status, feedback: parsed.data.feedback ?? null })
    .eq("id", parsed.data.submissionId)
    .select("id")
    .maybeSingle();
  if (error || !updated) return failure(error?.message ?? "The deliverable review could not be saved.");

  revalidatePath("/dashboard");
  return { success: true, message: "Deliverable review saved." };
}

export async function toggleExamTaken(enrollmentId: string, examTaken: boolean): Promise<ActionResult> {
  const parsed = examSchema.safeParse({ enrollmentId, examTaken });
  if (!parsed.success) return failure("Invalid exam status.");

  const identity = await requireStaff();
  if (!identity.ok) return failure(identity.error);

  const { data: updated, error } = await identity.supabase
    .from("enrollments")
    .update({ exam_taken: parsed.data.examTaken })
    .eq("id", parsed.data.enrollmentId)
    .select("id")
    .maybeSingle();
  if (error || !updated) return failure(error?.message ?? "Exam status could not be updated.");

  revalidatePath("/dashboard");
  return { success: true, message: `Exam Taken set to ${parsed.data.examTaken ? "Yes" : "No"}.` };
}

export async function issueCertificate(enrollmentId: string): Promise<ActionResult> {
  const parsedId = uuidSchema.safeParse(enrollmentId);
  if (!parsedId.success) return failure("Invalid enrollment.");

  const identity = await requireStaff();
  if (!identity.ok) return failure(identity.error);

  const { data: enrollment, error: enrollmentError } = await identity.supabase
    .from("enrollments")
    .select("id, cohort_id, track_id, exam_taken, certificate_code")
    .eq("id", parsedId.data)
    .maybeSingle();
  if (enrollmentError || !enrollment) return failure("Enrollment could not be found.");
  if (enrollment.certificate_code) {
    return { success: true, message: `Credential already issued: ${enrollment.certificate_code}` };
  }
  if (!enrollment.exam_taken) return failure("The participant must take the exam before a credential can be issued.");

  const { data: track, error: trackError } = await identity.supabase
    .from("tracks")
    .select("id, cohort_id")
    .eq("id", enrollment.track_id)
    .eq("cohort_id", enrollment.cohort_id)
    .maybeSingle();
  if (trackError || !track) return failure("The participant track could not be verified.");

  const [{ data: sessionRows, error: sessionsError }, { data: attendanceRows, error: attendanceError }, { data: submissions, error: submissionsError }] =
    await Promise.all([
      identity.supabase
        .from("sessions")
        .select("id")
        .eq("track_id", enrollment.track_id)
        .lte("starts_at", new Date().toISOString()),
      identity.supabase.from("attendance").select("session_id").eq("enrollment_id", enrollment.id),
      identity.supabase.from("submissions").select("status").eq("enrollment_id", enrollment.id),
    ]);

  if (sessionsError || attendanceError || submissionsError) return failure("Readiness could not be verified.");
  const trackSessionIds = new Set((sessionRows ?? []).map((session) => session.id));
  const totalSessions = trackSessionIds.size;
  const attendedSessions = (attendanceRows ?? []).filter((record) => trackSessionIds.has(record.session_id)).length;
  const attendancePercentage = totalSessions === 0
    ? 0
    : Math.round((attendedSessions / totalSessions) * 100);
  if (attendancePercentage < 80) {
    return failure(`Current attendance is ${attendancePercentage}% (${attendedSessions}/${totalSessions} sessions). At least 80% attendance is required.`);
  }
  if (!submissions?.length || submissions.some((submission) => submission.status !== "approved")) {
    return failure("All submitted deliverables must be approved before issuing a credential.");
  }

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const certificateCode = `CF-${new Date().getFullYear()}-${randomInt(0, 10000).toString().padStart(4, "0")}`;
    const { data: issuedCode, error } = await identity.supabase.rpc("issue_certificate", {
      p_enrollment_id: enrollment.id,
      p_certificate_code: certificateCode,
    });

    if (!error && issuedCode) {
      revalidatePath("/dashboard");
      return {
        success: true,
        message: issuedCode === certificateCode
          ? `Credential issued: ${issuedCode}`
          : `Credential already issued: ${issuedCode}`,
      };
    }
    if (error?.code !== "23505") return failure(error?.message ?? "The credential could not be issued.");
  }

  return failure("A unique verification code could not be generated. Please try again.");
}

export async function getSessionCheckInCode(sessionId: string): Promise<ActionResult> {
  const parsedId = uuidSchema.safeParse(sessionId);
  if (!parsedId.success) return failure("Invalid session.");

  const identity = await requireStaff();
  if (!identity.ok) return failure(identity.error);

  const { data, error } = await identity.supabase.rpc("get_session_checkin_code", {
    p_session_id: parsedId.data,
  });
  if (error || !data) return failure("Could not retrieve the session code.");
  return { success: true, message: data };
}

export async function createCohort(input: {
  title: string;
  description: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
}): Promise<ActionResult> {
  const parsed = cohortSchema.safeParse(input);
  if (!parsed.success) {
    return failure(parsed.error.issues.map((issue) => issue.message).join("; "));
  }

  const identity = await requireOrganizer();
  if (!identity.ok) return failure(identity.error);
  const { data: cohort, error } = await identity.supabase
    .from("cohorts")
    .insert({
      title: parsed.data.title,
      description: parsed.data.description,
      start_date: parsed.data.startDate,
      end_date: parsed.data.endDate,
      is_active: parsed.data.isActive,
    })
    .select("id")
    .single();
  if (error) return failure(error.message);

  revalidatePath("/dashboard");
  return { success: true, message: "Cohort created.", cohortId: cohort.id };
}

export async function createTrack(input: {
  cohortId: string;
  name: string;
  badgeColor: "indigo" | "emerald" | "amber" | "sky";
  facilitatorId?: string | null;
}): Promise<ActionResult> {
  const parsed = trackSchema.safeParse({
    cohortId: input.cohortId,
    name: input.name,
    badgeColor: input.badgeColor,
    facilitatorId: input.facilitatorId || null,
  });
  if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Check the track details.");

  const identity = await requireOrganizer();
  if (!identity.ok) return failure(identity.error);
  if (parsed.data.facilitatorId) {
    const { data: facilitator, error } = await identity.supabase
      .from("profiles")
      .select("role")
      .eq("id", parsed.data.facilitatorId)
      .in("role", ["facilitator", "organizer"])
      .maybeSingle();
    if (error || !facilitator) return failure("Select a valid facilitator or organizer.");
  }

  const { error } = await identity.supabase.from("tracks").insert({
    cohort_id: parsed.data.cohortId,
    name: parsed.data.name,
    badge_color: parsed.data.badgeColor,
    facilitator_id: parsed.data.facilitatorId ?? null,
  });
  if (error) return failure(error.message);

  revalidatePath("/dashboard");
  return { success: true, message: "Track created." };
}

export async function createSession(input: {
  trackId: string;
  title: string;
  startsAt: string;
  endsAt: string;
  checkinCode: string;
  streamUrl?: string;
}): Promise<ActionResult> {
  const parsed = sessionSchema.safeParse(input);
  if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? "Check the session details.");

  const identity = await requireOrganizer();
  if (!identity.ok) return failure(identity.error);
  const { error } = await identity.supabase.from("sessions").insert({
    track_id: parsed.data.trackId,
    title: parsed.data.title,
    starts_at: parsed.data.startsAt,
    ends_at: parsed.data.endsAt,
    checkin_code: parsed.data.checkinCode,
    stream_url: parsed.data.streamUrl?.trim() || null,
    is_live: false,
  });
  if (error) return failure(error.message);

  revalidatePath("/dashboard");
  return { success: true, message: "Session created." };
}

export async function toggleSessionLive(sessionId: string, isLive: boolean): Promise<ActionResult> {
  const parsedId = uuidSchema.safeParse(sessionId);
  if (!parsedId.success) return failure("Invalid session.");
  if (typeof isLive !== "boolean") return failure("Invalid live state.");

  const identity = await requireStaff();
  if (!identity.ok) return failure(identity.error);

  if (identity.role === "facilitator") {
    const { data: session, error: sessionError } = await identity.supabase
      .from("sessions")
      .select("track_id")
      .eq("id", parsedId.data)
      .maybeSingle();
    if (sessionError || !session) return failure("Session could not be found.");
    const { data: track, error: trackError } = await identity.supabase
      .from("tracks")
      .select("facilitator_id")
      .eq("id", session.track_id)
      .maybeSingle();
    if (trackError || !track) return failure("Track could not be found.");
    if (track.facilitator_id !== identity.user.id) {
      return failure("You can only control live state for your assigned tracks.");
    }
  }

  const { data: updated, error } = await identity.supabase
    .from("sessions")
    .update({ is_live: isLive })
    .eq("id", parsedId.data)
    .select("id")
    .maybeSingle();
  if (error || !updated) return failure("The live state could not be updated.");

  revalidatePath("/dashboard");
  return { success: true, message: isLive ? "Session is live." : "Session ended live." };
}

export async function updateSessionStreamUrl(sessionId: string, streamUrl: string): Promise<ActionResult> {
  const parsedId = uuidSchema.safeParse(sessionId);
  const parsedUrl = z.union([
    z.literal(""),
    z.string().trim().url().refine(
      (value) => ["http:", "https:"].includes(new URL(value).protocol),
      "Use a valid HTTP or HTTPS URL.",
    ),
  ]).safeParse(streamUrl);
  if (!parsedId.success) return failure("Invalid session.");
  if (!parsedUrl.success) return failure(parsedUrl.error.issues[0]?.message ?? "Invalid live stream URL.");

  const identity = await requireStaff();
  if (!identity.ok) return failure(identity.error);

  if (identity.role === "facilitator") {
    const { data: session, error: sessionError } = await identity.supabase
      .from("sessions")
      .select("track_id")
      .eq("id", parsedId.data)
      .maybeSingle();
    if (sessionError || !session) return failure("Session could not be found.");
    const { data: track, error: trackError } = await identity.supabase
      .from("tracks")
      .select("facilitator_id")
      .eq("id", session.track_id)
      .maybeSingle();
    if (trackError || !track || track.facilitator_id !== identity.user.id) {
      return failure("You can only edit streams for your assigned tracks.");
    }
  }

  const { data: updated, error } = await identity.supabase
    .from("sessions")
    .update({ stream_url: parsedUrl.data || null })
    .eq("id", parsedId.data)
    .select("id")
    .maybeSingle();
  if (error || !updated) return failure(error?.message ?? "The live stream link could not be updated.");

  revalidatePath("/dashboard");
  return { success: true, message: parsedUrl.data ? "Live stream link updated." : "Live stream link removed." };
}

export async function updateOwnProfile(input: {
  fullName: string;
  phone: string;
  organization: string;
  bio: string;
  linkedinUrl: string;
  portfolioUrl: string;
}): Promise<ActionResult> {
  const profileSchema = z.object({
    fullName: z.string().trim().min(2).max(120),
    phone: z.string().trim().max(40).optional().default(""),
    organization: z.string().trim().max(160).optional().default(""),
    bio: z.string().trim().max(2000).optional().default(""),
    linkedinUrl: z.union([
      z.literal(""),
      z.string().trim().url().refine(
        (value) => ["http:", "https:"].includes(new URL(value).protocol),
        "LinkedIn URL must be HTTP or HTTPS.",
      ),
    ]).optional().default(""),
    portfolioUrl: z.union([
      z.literal(""),
      z.string().trim().url().refine(
        (value) => ["http:", "https:"].includes(new URL(value).protocol),
        "Portfolio URL must be HTTP or HTTPS.",
      ),
    ]).optional().default(""),
  });
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return failure(parsed.error.issues.map((issue) => issue.message).join("; "));

  const identity = await getIdentity();
  if (!identity.ok) return failure(identity.error);

  const { error } = await identity.supabase
    .from("profiles")
    .update({
      full_name: parsed.data.fullName,
      phone: parsed.data.phone || null,
      organization: parsed.data.organization || null,
      bio: parsed.data.bio || null,
      linkedin_url: parsed.data.linkedinUrl || null,
      portfolio_url: parsed.data.portfolioUrl || null,
    })
    .eq("id", identity.user.id);
  if (error) return failure(error.message);

  revalidatePath("/dashboard/profile");
  revalidatePath("/dashboard");
  return { success: true, message: "Profile updated." };
}

export async function createEventHighlight(input: {
  cohortId: string;
  title: string;
  description: string;
  imageUrl: string;
  eventDate: string;
  photos?: Array<{ imageUrl: string; caption?: string; storagePath?: string }>;
}): Promise<ActionResult> {
  const highlightSchema = z.object({
    cohortId: uuidSchema,
    title: z.string().trim().min(2).max(160),
    description: z.string().trim().max(2000).default(""),
    imageUrl: z.string().trim().url().refine(
      (value) => ["http:", "https:"].includes(new URL(value).protocol),
      "Use a valid HTTP or HTTPS image URL.",
    ),
    eventDate: z.union([z.literal(""), z.string().date()]),
    photos: z.array(z.object({
      imageUrl: z.string().url(),
      caption: z.string().trim().max(500).optional().default(""),
      storagePath: z.string().trim().max(500).optional(),
    })).optional().default([]),
  });
  const parsed = highlightSchema.safeParse(input);
  if (!parsed.success) return failure(parsed.error.issues.map((issue) => issue.message).join("; "));

  const identity = await requireOrganizer();
  if (!identity.ok) return failure(identity.error);
  const coverPhoto = parsed.data.photos[0]?.imageUrl || parsed.data.imageUrl;
  const { data: highlight, error } = await identity.supabase.from("event_highlights").insert({
    cohort_id: parsed.data.cohortId,
    title: parsed.data.title,
    description: parsed.data.description,
    image_url: coverPhoto,
    event_date: parsed.data.eventDate || null,
  }).select("id").single();
  if (error) return failure(error.message);
  if (parsed.data.photos.length) {
    const { error: photoError } = await identity.supabase.from("event_gallery_photos").insert(
      parsed.data.photos.map((photo, sortOrder) => ({
        event_id: highlight.id,
        image_url: photo.imageUrl,
        caption: photo.caption || "",
        sort_order: sortOrder,
        storage_path: photo.storagePath || null,
      })),
    );
    if (photoError) return failure(photoError.message);
  } else {
    await identity.supabase.from("event_gallery_photos").insert({
      event_id: highlight.id,
      image_url: coverPhoto,
      caption: parsed.data.description,
      sort_order: 0,
      storage_path: null,
    });
  }

  revalidatePath("/dashboard");
  revalidatePath("/");
  return { success: true, message: "Event highlight added." };
}

export async function addEventPhotos(input: {
  eventId: string;
  photos: Array<{ imageUrl: string; caption?: string; storagePath?: string }>;
}): Promise<ActionResult> {
  const parsed = z.object({
    eventId: uuidSchema,
    photos: z.array(z.object({
      imageUrl: z.string().url(),
      caption: z.string().trim().max(500).optional().default(""),
      storagePath: z.string().trim().max(500).optional(),
    })).min(1),
  }).safeParse(input);
  if (!parsed.success) return failure(parsed.error.issues.map((issue) => issue.message).join("; "));

  const identity = await requireStaff();
  if (!identity.ok) return failure(identity.error);
  const { data: existingPhotos } = await identity.supabase
    .from("event_gallery_photos")
    .select("sort_order")
    .eq("event_id", parsed.data.eventId)
    .order("sort_order", { ascending: false })
    .limit(1);
  const nextSortOrder = existingPhotos?.[0]?.sort_order !== undefined
    ? existingPhotos[0].sort_order + 1
    : 0;
  const { error } = await identity.supabase.from("event_gallery_photos").insert(
    parsed.data.photos.map((photo, index) => ({
      event_id: parsed.data.eventId,
      image_url: photo.imageUrl,
      caption: photo.caption || "",
      sort_order: nextSortOrder + index,
      storage_path: photo.storagePath || null,
    })),
  );
  if (error) return failure(error.message);

  revalidatePath("/dashboard");
  revalidatePath("/");
  return { success: true, message: "Photos added." };
}

export async function removeEventPhoto(photoId: string, storagePath?: string | null): Promise<ActionResult> {
  const parsedId = uuidSchema.safeParse(photoId);
  if (!parsedId.success) return failure("Invalid photo.");
  const identity = await requireStaff();
  if (!identity.ok) return failure(identity.error);
  const { error } = await identity.supabase
    .from("event_gallery_photos")
    .delete()
    .eq("id", parsedId.data);
  if (error) return failure(error.message);
  if (storagePath) {
    await identity.supabase.storage.from("event-gallery").remove([storagePath]);
  }

  revalidatePath("/dashboard");
  revalidatePath("/");
  return { success: true, message: "Photo removed." };
}

export async function getStaffProfiles(): Promise<
  | { success: true; profiles: Array<{ id: string; fullName: string; role: "facilitator" | "organizer" }> }
  | { success: false; message: string }
> {
  const identity = await requireOrganizer();
  if (!identity.ok) return { success: false, message: identity.error };
  const { data, error } = await identity.supabase
    .from("profiles")
    .select("id, full_name, role")
    .in("role", ["facilitator", "organizer"])
    .order("full_name");
  if (error) return { success: false, message: "Staff profiles could not be loaded." };
  return {
    success: true,
    profiles: (data ?? []).map((profile) => ({
      id: profile.id,
      fullName: profile.full_name || "Unnamed staff",
      role: profile.role as "facilitator" | "organizer",
    })),
  };
}

export async function getParticipantProfiles(): Promise<
  | { success: true; profiles: Array<{ id: string; fullName: string; email: string }> }
  | { success: false; message: string }
> {
  const identity = await requireStaff();
  if (!identity.ok) return { success: false, message: identity.error };
  const { data, error } = await identity.supabase
    .from("profiles")
    .select("id, full_name, email")
    .eq("role", "participant")
    .order("full_name");
  if (error) return { success: false, message: error.message };
  return {
    success: true,
    profiles: (data ?? []).map((profile) => ({
      id: profile.id,
      fullName: profile.full_name || "Unnamed participant",
      email: profile.email ?? "",
    })),
  };
}

export async function getLearnerInspector(enrollmentId: string): Promise<
  | {
      success: true;
      learner: {
        fullName: string;
        email: string;
        phone: string | null;
        organization: string | null;
        bio: string | null;
        linkedinUrl: string | null;
        portfolioUrl: string | null;
        trackName: string;
        attendedSessions: number;
        totalSessions: number;
        attendancePercentage: number;
        examTaken: boolean;
        certificateCode: string | null;
        submissions: Array<{
          id: string;
          moduleName: string;
          artifactUrl: string;
          status: "submitted" | "needs_revision" | "approved";
          feedback: string | null;
        }>;
      };
    }
  | { success: false; message: string }
> {
  const parsedId = uuidSchema.safeParse(enrollmentId);
  if (!parsedId.success) return { success: false, message: "Invalid enrollment." };

  const identity = await requireStaff();
  if (!identity.ok) return { success: false, message: identity.error };

  const { data: enrollment, error: enrollmentError } = await identity.supabase
    .from("enrollments")
    .select("id, user_id, track_id, exam_taken, certificate_code")
    .eq("id", parsedId.data)
    .maybeSingle();
  if (enrollmentError || !enrollment) return { success: false, message: "Enrollment could not be found." };

  if (identity.role === "facilitator") {
    const { data: track, error: trackError } = await identity.supabase
      .from("tracks")
      .select("facilitator_id")
      .eq("id", enrollment.track_id)
      .maybeSingle();
    if (trackError || !track || track.facilitator_id !== identity.user.id) {
      return { success: false, message: "You can only inspect learners in your assigned tracks." };
    }
  }

  const [{ data: profile, error: profileError }, { data: track }, { data: sessions }, { data: attendance }, { data: submissions }] =
    await Promise.all([
      identity.supabase
        .from("profiles")
        .select("full_name, email, phone, organization, bio, linkedin_url, portfolio_url")
        .eq("id", enrollment.user_id)
        .maybeSingle(),
      identity.supabase
        .from("tracks")
        .select("name")
        .eq("id", enrollment.track_id)
        .maybeSingle(),
      identity.supabase
        .from("sessions")
        .select("id")
        .eq("track_id", enrollment.track_id),
      identity.supabase
        .from("attendance")
        .select("session_id")
        .eq("enrollment_id", enrollment.id),
      identity.supabase
        .from("submissions")
        .select("id, module_name, artifact_url, status, feedback")
        .eq("enrollment_id", enrollment.id),
    ]);

  if (profileError || !profile) return { success: false, message: "Learner profile could not be loaded." };
  const sessionIds = new Set((sessions ?? []).map((session) => session.id));
  const attendedSessions = (attendance ?? []).filter((record) => sessionIds.has(record.session_id)).length;
  const totalSessions = sessionIds.size;

  return {
    success: true,
    learner: {
      fullName: profile.full_name || "CohortFlow learner",
      email: profile.email || "",
      phone: profile.phone,
      organization: profile.organization,
      bio: profile.bio,
      linkedinUrl: profile.linkedin_url,
      portfolioUrl: profile.portfolio_url,
      trackName: track?.name || "Track",
      attendedSessions,
      totalSessions,
      attendancePercentage: totalSessions ? Math.round((attendedSessions / totalSessions) * 100) : 0,
      examTaken: enrollment.exam_taken,
      certificateCode: enrollment.certificate_code,
      submissions: (submissions ?? []).map((submission) => ({
        id: submission.id,
        moduleName: submission.module_name,
        artifactUrl: submission.artifact_url,
        status: submission.status,
        feedback: submission.feedback,
      })),
    },
  };
}
