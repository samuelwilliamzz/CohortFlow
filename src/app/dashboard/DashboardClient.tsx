"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import {
  ArrowUpRight,
  Award,
  BookOpenCheck,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleHelp,
  Clock3,
  Copy,
  Download,
  Eye,
  MoreHorizontal,
  Pencil,
  Plus,
  Radio,
  Square,
  UsersRound,
  X,
  Layers3,
} from "lucide-react";
import type { CohortSession, ParticipantReadiness, TrackCategory } from "@/data/types";
import type { DashboardAlert, DashboardData, DashboardSubmission } from "@/data/dashboardTypes";
import { useRole } from "@/components/dashboard/RoleContext";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { PresentCodeModal } from "@/components/dashboard/PresentCodeModal";
import { BooksManager } from "@/components/dashboard/BooksManager";
import {
  checkInToSession,
  getSessionCheckInCode,
  issueCertificate,
  reviewDeliverable,
  submitDeliverable,
  toggleExamTaken,
  createCohort,
  createTrack,
  createSession,
  toggleSessionLive,
  getStaffProfiles,
  getParticipantProfiles,
  enrollParticipant,
  joinTrack,
  updateSessionStreamUrl,
  getLearnerInspector,
  createEventHighlight,
  addEventPhotos,
  removeEventPhoto,
} from "./actions";
import { optimizeEventImage } from "@/lib/optimizeImage";
import { createClient as createBrowserSupabaseClient } from "@/lib/supabase/client";

const trackColors: Record<TrackCategory, string> = {
  Cloud: "bg-sky-50 text-sky-700",
  Design: "bg-indigo-50 text-indigo-700",
  Data: "bg-emerald-50 text-emerald-700",
  AI: "bg-amber-50 text-amber-700",
  Marketing: "bg-fuchsia-50 text-fuchsia-700",
  Engineering: "bg-cyan-50 text-cyan-700",
};

const statusStyles = {
  live: "bg-rose-50 text-rose-700",
  upcoming: "bg-sky-50 text-sky-700",
  completed: "bg-slate-100 text-slate-500",
};

interface ToastMessage {
  text: string;
  kind: "success" | "error";
}

interface LearnerInspector {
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
}

export function DashboardClient({
  data,
  initialJoinTrackId,
}: {
  data: DashboardData;
  initialJoinTrackId?: string;
}) {
  const { role } = useRole();
  const router = useRouter();
  const [participantRows, setParticipantRows] = useState(data.participants);
  const [sessionRows, setSessionRows] = useState(data.sessions);
  const [submissionRows, setSubmissionRows] = useState(data.submissions);
  const [checkedInSessions, setCheckedInSessions] = useState(data.checkedInSessionIds);
  const [revealedCodes, setRevealedCodes] = useState<Record<string, string>>({});
  const [selectedTrack, setSelectedTrack] = useState("All tracks");
  const [checkInSession, setCheckInSession] = useState<CohortSession | null>(null);
  const [enteredCode, setEnteredCode] = useState("");
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [moduleName, setModuleName] = useState("");
  const [artifactUrl, setArtifactUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [cohortModalOpen, setCohortModalOpen] = useState(false);
  const [trackModalOpen, setTrackModalOpen] = useState(false);
  const [sessionModalOpen, setSessionModalOpen] = useState(false);
  const [cohortForm, setCohortForm] = useState({ title: "", description: "", startDate: "", endDate: "", isActive: true });
  const [trackForm, setTrackForm] = useState({ cohortId: data.cohorts[0]?.id ?? "", name: "", badgeColor: "indigo" as "indigo" | "emerald" | "amber" | "sky", facilitatorId: "" });
  const [trackCategory, setTrackCategory] = useState("Engineering");
  const [customTrackCategory, setCustomTrackCategory] = useState("");
  const [sessionForm, setSessionForm] = useState({ trackId: data.tracks[0]?.id ?? "", title: "", startsAt: "", endsAt: "", checkinCode: "", streamUrl: "" });
  const [editingStreamSession, setEditingStreamSession] = useState<CohortSession | null>(null);
  const [editingStreamUrl, setEditingStreamUrl] = useState("");
  const [inspectingLearner, setInspectingLearner] = useState<LearnerInspector | null>(null);
  const [inspectorLoading, setInspectorLoading] = useState(false);
  const [presentingSession, setPresentingSession] = useState<CohortSession | null>(null);
  const [galleryModalOpen, setGalleryModalOpen] = useState(false);
  const [galleryTitle, setGalleryTitle] = useState("");
  const [galleryDescription, setGalleryDescription] = useState("");
  const [galleryDate, setGalleryDate] = useState("");
  const [galleryUrl, setGalleryUrl] = useState("");
  const [galleryPreview, setGalleryPreview] = useState("");
  const [galleryCompression, setGalleryCompression] = useState("");
  const [galleryUploading, setGalleryUploading] = useState(false);
  const [galleryPhotos, setGalleryPhotos] = useState<Array<{ imageUrl: string; storagePath: string; previewUrl: string }>>([]);
  const [gallerySavings, setGallerySavings] = useState<Array<{ name: string; original: number; optimized: number }>>([]);
  const [staffProfiles, setStaffProfiles] = useState<Array<{ id: string; fullName: string; role: "facilitator" | "organizer" }>>([]);
  const [participantProfiles, setParticipantProfiles] = useState<Array<{ id: string; fullName: string; email: string }>>([]);
  const [enrollModalOpen, setEnrollModalOpen] = useState(false);
  const [enrollmentTrackId, setEnrollmentTrackId] = useState("");
  const [enrollmentIdentity, setEnrollmentIdentity] = useState("");
  const [reviewFeedback, setReviewFeedback] = useState<Record<string, string>>({});

  useEffect(() => setParticipantRows(data.participants), [data.participants]);
  useEffect(() => setSubmissionRows(data.submissions), [data.submissions]);
  useEffect(() => setSessionRows(data.sessions), [data.sessions]);
  useEffect(() => setCheckedInSessions(data.checkedInSessionIds), [data.checkedInSessionIds]);
  useEffect(() => {
    if (typeof window === "undefined" || role !== "Participant") return;
    const params = new URLSearchParams(window.location.search);
    const code = params.get("checkin")?.trim().toUpperCase();
    const sessionId = params.get("session");
    if (!code || !sessionId) return;
    const session = data.sessions.find((item) => item.id === sessionId);
    if (!session) return;
    setCheckInSession(session);
    setEnteredCode(session.sessionCode ?? code);
  }, [role, data.sessions]);
  useEffect(() => {
    if (role !== "Organizer") return;
    void getStaffProfiles().then((result) => {
      if (result.success) setStaffProfiles(result.profiles);
    });
  }, [role]);
  useEffect(() => {
    if (role !== "Organizer" && role !== "Facilitator") return;
    void getParticipantProfiles().then((result) => {
      if (result.success) setParticipantProfiles(result.profiles);
    });
  }, [role]);

  useEffect(() => {
    if (
      role !== "Participant"
      || !initialJoinTrackId
      || !data.activeCohortId
    ) return;
    void joinTrack(data.activeCohortId, initialJoinTrackId).then((result) => {
      showToast(result.message, result.success ? "success" : "error");
      if (result.success) router.replace(`/dashboard?cohort=${encodeURIComponent(data.activeCohortId!)}`);
    });
  }, [role, initialJoinTrackId, data.activeCohortId, router]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const readyCount = useMemo(
    () => participantRows.filter(isReady).length,
    [participantRows],
  );
  const visibleParticipants = useMemo(
    () => selectedTrack === "All tracks"
      ? participantRows
      : participantRows.filter((participant) => (participant.trackName ?? participant.track) === selectedTrack),
    [participantRows, selectedTrack],
  );
  const averageAttendance = participantRows.length
    ? Math.round(participantRows.reduce((total, participant) => total + participant.attendance, 0) / participantRows.length)
    : 0;
  const approvedDeliverables = participantRows.reduce((total, participant) => total + participant.deliverablesApproved, 0);
  const dashboardAlerts = useMemo<DashboardAlert[]>(() => {
    const sessionAlerts = sessionRows
      .filter((session) => session.status === "live" || session.status === "completed")
      .map((session) => ({
        id: `session:${session.id}:${session.status}`,
        title: session.status === "live" ? "Session is live" : "Session completed",
        context: `${session.title} · ${session.track}`,
        status: session.status === "live" ? "Live now" : session.time || "Completed",
        targetSection: "sessions" as const,
      }));
    const submissionAlerts = submissionRows
      .filter((submission) => submission.status === "approved")
      .map((submission) => ({
        id: `submission:${submission.id}:approved`,
        title: "Deliverable approved",
        context: `${submission.moduleName} · ${submission.participantName}`,
        status: "Approved",
        targetSection: "submissions" as const,
      }));
    const readinessAlerts = participantRows
      .filter((participant) => isReady(participant))
      .map((participant) => ({
        id: `participant:${participant.id}:ready`,
        title: "Exam readiness reached",
        context: `${participant.name} · ${participant.trackName ?? participant.track}`,
        status: "Exam ready",
        targetSection: "readiness" as const,
      }));

    return [...sessionAlerts, ...submissionAlerts, ...readinessAlerts].slice(0, 8);
  }, [participantRows, sessionRows, submissionRows]);

  function showToast(text: string, kind: ToastMessage["kind"] = "success") {
    setToast({ text, kind });
  }

  async function copySessionCode(session: CohortSession) {
    try {
      let code = session.sessionCode;
      const result = await getSessionCheckInCode(session.id);
      if (!result.success) {
        showToast(result.message, "error");
        return;
      }
      code = result.message;
      if (!code) {
        showToast("No check-in code is available for this session.", "error");
        return;
      }
      setRevealedCodes((current) => ({ ...current, [session.id]: code }));
      await navigator.clipboard.writeText(code);
      showToast(`Session code ${code} copied`);
    } catch {
      showToast("Could not copy the code. Please copy it manually.", "error");
    }
  }

  async function copySessionInvite(session: CohortSession, revealedCode?: string) {
    const sessionCode = session.sessionCode ?? revealedCode;
    if (!sessionCode) {
      showToast("Reveal a session code before copying the invite.", "error");
      return;
    }
    const checkInUrl = typeof window === "undefined"
      ? ""
      : `${window.location.origin}/dashboard?checkin=${encodeURIComponent(sessionCode)}&session=${encodeURIComponent(session.id)}`;
    const lines = [
      `Join ${session.title}`,
      `Track: ${session.track}`,
      session.streamUrl ? `Live stream: ${session.streamUrl}` : null,
      `Check-in code: ${sessionCode}`,
      `Open check-in: ${checkInUrl}`,
    ].filter(Boolean);
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      showToast("Copied invite!");
    } catch {
      showToast("Could not copy the invite. Please try again.", "error");
    }
  }

  function formatBytes(bytes: number) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  async function handleGalleryFiles(files: FileList | null) {
    if (!files?.length) return;
    setGalleryUploading(true);
    setGalleryCompression("");
    setGalleryUrl("");
    setGalleryPreview("");
    setGalleryPhotos([]);
    setGallerySavings([]);
    try {
      const supabase = createBrowserSupabaseClient();
      const uploaded: Array<{ imageUrl: string; storagePath: string; previewUrl: string }> = [];
      const savings: Array<{ name: string; original: number; optimized: number }> = [];

      for (const file of Array.from(files)) {
        const optimized = await optimizeEventImage(file, {
          maxWidth: 1400,
          maxHeight: 1400,
          quality: 0.82,
        });
        const { error: uploadError } = await supabase.storage
          .from("event-gallery")
          .upload(optimized.fileName, optimized.blob, {
            contentType: optimized.blob.type,
            cacheControl: "3600",
            upsert: false,
          });
        if (uploadError) throw uploadError;
        const { data } = supabase.storage.from("event-gallery").getPublicUrl(optimized.fileName);
        uploaded.push({
          imageUrl: data.publicUrl,
          storagePath: optimized.fileName,
          previewUrl: URL.createObjectURL(optimized.blob),
        });
        savings.push({
          name: file.name,
          original: optimized.originalSize,
          optimized: optimized.optimizedSize,
        });
      }

      setGalleryPhotos(uploaded);
      setGallerySavings(savings);
      setGalleryPreview(uploaded[0]?.previewUrl ?? "");
      setGalleryUrl(uploaded[0]?.imageUrl ?? "");
      const originalTotal = savings.reduce((total, item) => total + item.original, 0);
      const optimizedTotal = savings.reduce((total, item) => total + item.optimized, 0);
      setGalleryCompression(`${savings.length} photos · ${formatBytes(originalTotal)} → ${formatBytes(optimizedTotal)} total`);
      showToast(`${savings.length} image${savings.length === 1 ? "" : "s"} optimized and uploaded.`);
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Image upload failed.", "error");
    } finally {
      setGalleryUploading(false);
    }
  }

  async function handleCreateEventHighlight(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!data.activeCohortId) {
      showToast("No active cohort is available.", "error");
      return;
    }
    if (!galleryUrl) {
      showToast("Upload an image or paste an image URL.", "error");
      return;
    }
    const result = await createEventHighlight({
      cohortId: data.activeCohortId,
      title: galleryTitle,
      description: galleryDescription,
      imageUrl: galleryUrl,
      eventDate: galleryDate,
      photos: galleryPhotos.map((photo) => ({
        imageUrl: photo.imageUrl,
        storagePath: photo.storagePath,
      })),
    });
    showToast(result.message, result.success ? "success" : "error");
    if (result.success) {
      setGalleryModalOpen(false);
      setGalleryTitle("");
      setGalleryDescription("");
      setGalleryDate("");
      setGalleryUrl("");
      setGalleryPreview("");
      setGalleryCompression("");
      router.refresh();
    }
  }

  async function submitCheckIn() {
    if (!checkInSession) return;
    const result = await checkInToSession(checkInSession.id, enteredCode);
    showToast(result.message, result.success ? "success" : "error");
    if (result.success) {
      setCheckedInSessions((current) => current.includes(checkInSession.id) ? current : [...current, checkInSession.id]);
      setCheckInSession(null);
      setEnteredCode("");
      router.refresh();
    }
  }

  async function toggleExam(row: ParticipantReadiness) {
    const nextValue = !row.examTaken;
    const result = await toggleExamTaken(row.id, nextValue);
    showToast(result.message, result.success ? "success" : "error");
    if (!result.success) return;
    router.refresh();
    setParticipantRows((current) =>
      current.map((participant) =>
        participant.id === row.id ? { ...participant, examTaken: nextValue } : participant,
      ),
    );
  }

  async function handleReview(submission: DashboardSubmission, status: "approved" | "needs_revision") {
    const result = await reviewDeliverable(submission.id, status, reviewFeedback[submission.id]?.trim() || undefined);
    showToast(result.message, result.success ? "success" : "error");
    if (!result.success) return;
    setSubmissionRows((current) => current.map((item) =>
      item.id === submission.id ? { ...item, status } : item,
    ));
    router.refresh();
  }

  async function handleIssueCertificate(participant: ParticipantReadiness) {
    const result = await issueCertificate(participant.id);
    showToast(result.message, result.success ? "success" : "error");
    if (!result.success) return;
    router.refresh();
  }

  async function handleSubmitDeliverable(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const enrollment = participantRows[0];
    if (!enrollment) {
      showToast("No enrollment is available for this account.", "error");
      return;
    }
    setSubmitting(true);
    const result = await submitDeliverable(enrollment.id, moduleName, artifactUrl);
    setSubmitting(false);
    showToast(result.message, result.success ? "success" : "error");
    if (result.success) {
      setSubmitModalOpen(false);
      setModuleName("");
      setArtifactUrl("");
      router.refresh();
    }
  }

  async function handleCreateCohort(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = await createCohort({
      title: cohortForm.title,
      description: cohortForm.description,
      startDate: cohortForm.startDate,
      endDate: cohortForm.endDate,
      isActive: cohortForm.isActive,
    });
    showToast(result.message, result.success ? "success" : "error");
    if (result.success) {
      setCohortModalOpen(false);
      setCohortForm({ title: "", description: "", startDate: "", endDate: "", isActive: true });
      router.push(result.cohortId ? `/dashboard?cohort=${encodeURIComponent(result.cohortId)}` : "/dashboard");
    }
  }

  async function handleCreateTrack(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = await createTrack({
      cohortId: trackForm.cohortId,
      name: trackCategory === "Custom"
        ? `${customTrackCategory.trim()} — ${trackForm.name}`
        : trackCategory === "Cloud" || trackCategory === "Design" || trackCategory === "Data" || trackCategory === "AI" || trackCategory === "Marketing" || trackCategory === "Engineering"
          ? `${trackCategory}: ${trackForm.name}`
          : trackForm.name,
      badgeColor: trackForm.badgeColor,
      facilitatorId: trackForm.facilitatorId || null,
    });
    showToast(result.message, result.success ? "success" : "error");
    if (result.success) {
      setTrackModalOpen(false);
      setTrackForm({ cohortId: data.cohorts[0]?.id ?? "", name: "", badgeColor: "indigo", facilitatorId: "" });
      router.refresh();
    }
  }

  async function handleCreateSession(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = await createSession({
      trackId: sessionForm.trackId,
      title: sessionForm.title,
      startsAt: new Date(sessionForm.startsAt).toISOString(),
      endsAt: new Date(sessionForm.endsAt).toISOString(),
      checkinCode: sessionForm.checkinCode,
      streamUrl: sessionForm.streamUrl,
    });
    showToast(result.message, result.success ? "success" : "error");
    if (result.success) {
      setSessionModalOpen(false);
      setSessionForm({ trackId: data.tracks[0]?.id ?? "", title: "", startsAt: "", endsAt: "", checkinCode: "", streamUrl: "" });
      router.refresh();
    }
  }

  async function handleToggleSessionLive(session: CohortSession) {
    if (session.isLive && !window.confirm("End this live session?")) return;
    const result = await toggleSessionLive(session.id, !session.isLive);
    showToast(result.message, result.success ? "success" : "error");
    if (result.success) router.refresh();
  }

  async function handleEnrollLearner(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!data.activeCohortId || !enrollmentTrackId || !enrollmentIdentity.trim()) {
      showToast("Select a track and enter a registered learner.", "error");
      return;
    }
    const result = await enrollParticipant(data.activeCohortId, enrollmentTrackId, enrollmentIdentity.trim());
    showToast(result.message, result.success ? "success" : "error");
    if (result.success) {
      setEnrollModalOpen(false);
      setEnrollmentTrackId("");
      setEnrollmentIdentity("");
      router.refresh();
    }
  }

  async function handleJoinTrack(trackId: string) {
    if (!data.activeCohortId) {
      showToast("No active cohort is available.", "error");
      return;
    }
    const result = await joinTrack(data.activeCohortId, trackId);
    showToast(result.message, result.success ? "success" : "error");
    if (result.success) router.refresh();
  }

  async function handleUpdateStream() {
    if (!editingStreamSession) return;
    const result = await updateSessionStreamUrl(editingStreamSession.id, editingStreamUrl);
    showToast(result.message, result.success ? "success" : "error");
    if (result.success) {
      setEditingStreamSession(null);
      setEditingStreamUrl("");
      router.refresh();
    }
  }

  async function openLearnerInspector(enrollmentId: string) {
    setInspectorLoading(true);
    setInspectingLearner(null);
    const result = await getLearnerInspector(enrollmentId);
    setInspectorLoading(false);
    if (!result.success) {
      showToast(result.message, "error");
      return;
    }
    setInspectingLearner(result.learner);
  }

  function exportReadinessCsv() {
    const headers = [
      "Participant Name",
      "Track",
      "Attendance %",
      "Approved Deliverables",
      "Total Deliverables",
      "Exam Taken",
      "Credential Status",
    ];
    const escapeCsv = (value: string | number | boolean) =>
      `"${String(value).replaceAll('"', '""')}"`;
    const rows = visibleParticipants.map((participant) => {
      const ready = isReady(participant);
      const credentialStatus = participant.certificateCode
        ? `Issued (${participant.certificateCode})`
        : ready
          ? "Issue Certificate"
          : "In Progress";
      return [
        participant.name,
        participant.track,
        `${participant.attendance}%`,
        participant.deliverablesApproved,
        participant.deliverablesTotal,
        participant.examTaken ? "Yes" : "No",
        credentialStatus,
      ].map(escapeCsv).join(",");
    });
    const csv = [headers.map(escapeCsv).join(","), ...rows].join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `cohort-readiness-${data.activeCohortId ?? "preview"}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast("Readiness CSV exported.");
  }

  return (
    <>
    <DashboardHeader
      cohorts={data.cohorts}
      activeCohortId={data.activeCohortId}
      cohortTitle={data.cohortTitle}
      alerts={dashboardAlerts}
    />
    <main className="mx-auto min-w-0 max-w-[1500px] px-4 py-7 sm:px-8 sm:py-9">
      <div className="flex min-w-0 flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
            <span>Workspace</span><span>/</span><span className="text-slate-600">Overview</span>
          </div>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-navy sm:text-3xl">Cohort overview <span aria-hidden="true">✦</span></h1>
          <p className="mt-1 text-sm text-slate-500">{data.cohortTitle} · Here’s what’s happening today.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="inline-flex items-center gap-2 rounded-xl border border-border bg-white px-3.5 py-2.5 text-xs font-bold text-slate-600 shadow-sm hover:border-slate-300"><CalendarDays size={15} /> Nov 19, 2026 <ChevronDown size={14} /></button>
          {role === "Organizer" && <button onClick={() => setCohortModalOpen(true)} className="inline-flex items-center gap-2 rounded-xl border border-indigo/20 bg-indigo/10 px-4 py-2.5 text-xs font-bold text-indigo shadow-sm transition hover:bg-indigo/15"><Plus size={16} /> New Cohort</button>}
          {role === "Organizer" && <button onClick={() => setGalleryModalOpen(true)} className="inline-flex items-center gap-2 rounded-xl border border-border bg-white px-4 py-2.5 text-xs font-bold text-slate-600 shadow-sm transition hover:border-indigo/30 hover:text-indigo"><Plus size={16} /> Event Gallery</button>}
          {role === "Participant" && <button onClick={() => setSubmitModalOpen(true)} className="inline-flex items-center gap-2 rounded-xl bg-indigo px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-hover"><Plus size={16} /> Submit deliverable</button>}
        </div>
      </div>

      <section aria-label="Cohort metrics" className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Total Enrolled" value={data.totalEnrolled.toLocaleString()} change="This cohort" hint="active enrollments" icon={UsersRound} color="bg-indigo/10 text-indigo" />
        <KpiCard label="Active Session Attendance" value={`${averageAttendance}%`} change="Live data" hint="average attendance" icon={Radio} color="bg-emerald-50 text-emerald-600" />
        <KpiCard label="Deliverables Approved" value={approvedDeliverables.toLocaleString()} change="Live data" hint="approved submissions" icon={BookOpenCheck} color="bg-amber-50 text-amber-600" />
        <KpiCard label="Exam Eligible" value={`${readyCount}`} change="On track" hint="readiness criteria met" icon={Award} color="bg-sky-50 text-sky-600" />
      </section>

      {role === "Participant" && data.tracks.length > 0 && (
        <section className="mt-8 min-w-0 rounded-2xl border border-indigo/15 bg-white p-5 shadow-soft sm:p-6">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-indigo">Choose your learning path</span>
              <h2 className="mt-1 text-lg font-extrabold text-navy">Join a Track in This Cohort</h2>
              <p className="mt-1 text-xs text-slate-500">Pick a track to update or complete your cohort enrollment.</p>
            </div>
            {participantRows[0]?.track && (
              <span className="w-fit rounded-full bg-emerald-50 px-3 py-1.5 text-[10px] font-bold text-emerald-700">Current track: {participantRows[0].track}</span>
            )}
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {data.tracks.map((track) => (
              <article key={track.id} className={`flex flex-col rounded-xl border p-4 ${participantRows[0]?.trackId === track.id ? "border-indigo bg-indigo/5" : "border-border"}`}>
                <span className={`w-fit rounded-full px-2.5 py-1 text-[10px] font-bold ${trackBadgeClasses(track.badgeColor)}`}>
                  {getTrackCategoryLabel(track.name)}
                </span>
                <h3 className="mt-3 min-h-12 text-sm font-bold text-navy">{track.name}</h3>
                <p className="mt-1 text-xs text-slate-500">{track.facilitatorName ?? "CohortFlow facilitator"}</p>
                <button
                  onClick={() => void handleJoinTrack(track.id)}
                  disabled={participantRows[0]?.trackId === track.id}
                  className={`mt-4 inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-xs font-bold transition ${participantRows[0]?.trackId === track.id ? "cursor-default bg-indigo/10 text-indigo" : "bg-indigo text-white hover:bg-indigo-hover"}`}
                >
                  {participantRows[0]?.trackId === track.id
                    ? "Enrolled ✓"
                    : participantRows[0]?.trackId
                      ? "Switch Track ↗"
                      : "Join Track ↗"}
                </button>
              </article>
            ))}
          </div>
        </section>
      )}

      <section id="sessions" tabIndex={-1} className="mt-8 min-w-0 rounded-2xl border border-border bg-white shadow-soft">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:px-6">
          <div>
            <div className="flex items-center gap-2"><h2 className="text-base font-extrabold text-navy">Live &amp; Upcoming Sessions</h2><span className="h-2 w-2 animate-pulse rounded-full bg-rose-500" /></div>
            <p className="mt-1 text-xs text-slate-400">Today across all learning tracks</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {role === "Organizer" && <button onClick={() => setTrackModalOpen(true)} className="inline-flex w-fit items-center gap-2 rounded-lg border border-indigo/20 bg-indigo/10 px-3 py-2 text-xs font-bold text-indigo hover:bg-indigo/15"><Layers3 size={14} /> Add Track</button>}
            {role === "Organizer" && <button onClick={() => setSessionModalOpen(true)} className="inline-flex w-fit items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"><Plus size={14} /> New Session</button>}
          </div>
        </div>
        <div className="divide-y divide-slate-100">
          {sessionRows.length === 0 ? (
            <div className="px-6 py-10 text-center">
              <p className="text-sm font-bold text-navy">No sessions scheduled</p>
              <p className="mt-1 text-xs text-slate-400">Create a session when a track is ready to launch.</p>
            </div>
          ) : sessionRows.map((session) => (
            <SessionRow
              key={session.id}
              session={session}
              role={role}
              revealedCode={revealedCodes[session.id]}
              isCheckedIn={checkedInSessions.includes(session.id)}
              onCheckIn={() => { setCheckInSession(session); setEnteredCode(""); }}
              onCopy={() => void copySessionCode(session)}
              onToggleLive={() => void handleToggleSessionLive(session)}
              onEditStream={() => {
                setEditingStreamSession(session);
                setEditingStreamUrl(session.streamUrl ?? "");
              }}
              onPresent={() => setPresentingSession(session)}
              onCopyInvite={() => void copySessionInvite(session, revealedCodes[session.id])}
            />
          ))}
        </div>
      </section>

      <section id="readiness" tabIndex={-1} className="mt-8 min-w-0 overflow-hidden rounded-2xl border border-border bg-white shadow-soft">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:px-6">
          <div>
            <div className="flex items-center gap-2"><h2 className="text-base font-extrabold text-navy">Participant Readiness</h2><span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500">{participantRows.length} learners</span></div>
            <p className="mt-1 text-xs text-slate-400">Track progress and credential eligibility at a glance.</p>
          </div>
          <div className="flex gap-2">
            <label className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs text-slate-500"><span className="sr-only">Filter by track</span><select value={selectedTrack} onChange={(event) => setSelectedTrack(event.target.value)} className="bg-transparent outline-none"><option>All tracks</option>{[...new Set(data.tracks.map((track) => track.name))].map((trackName) => <option key={trackName} value={trackName}>{trackName}</option>)}</select><ChevronDown size={13} /></label>
            {(role === "Organizer" || role === "Facilitator") && (
              <button onClick={() => setEnrollModalOpen(true)} className="inline-flex items-center gap-2 rounded-lg bg-indigo px-3 py-2 text-xs font-bold text-white hover:bg-indigo-hover"><Plus size={14} /><span className="hidden sm:inline">Enroll Learner</span></button>
            )}
            <button onClick={exportReadinessCsv} className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"><Download size={14} /><span className="hidden sm:inline">Export</span></button>
          </div>
        </div>
        <ReadinessTable
          rows={visibleParticipants}
          canManage={role !== "Participant"}
          onToggleExam={toggleExam}
          onIssueCertificate={handleIssueCertificate}
          onInspectLearner={openLearnerInspector}
        />
        <div className="flex items-center justify-between border-t border-slate-100 px-5 py-4 text-xs text-slate-500 sm:px-6">
          <span>Showing <strong className="text-slate-700">{visibleParticipants.length ? `1–${visibleParticipants.length}` : "0"}</strong> of <strong className="text-slate-700">{selectedTrack === "All tracks" ? data.totalEnrolled.toLocaleString() : visibleParticipants.length}</strong> participants</span>
          <div className="flex gap-1"><button disabled className="rounded-lg border border-border px-3 py-1.5 font-semibold disabled:opacity-40">Previous</button><button className="rounded-lg border border-border px-3 py-1.5 font-semibold hover:bg-slate-50">Next</button></div>
        </div>
      </section>

      {submissionRows.length === 0 ? (
        <section id="submissions" tabIndex={-1} className="mt-8 rounded-2xl border border-border bg-white px-6 py-10 text-center shadow-soft">
          <p className="text-sm font-bold text-navy">No deliverable submissions</p>
          <p className="mt-1 text-xs text-slate-400">Submitted work will appear here for review.</p>
        </section>
      ) : (
        <section id="submissions" tabIndex={-1} className="mt-8 rounded-2xl border border-border bg-white shadow-soft">
          <div className="border-b border-slate-100 px-5 py-5 sm:px-6">
            <h2 className="text-base font-extrabold text-navy">Deliverable Submissions</h2>
            <p className="mt-1 text-xs text-slate-400">Review submitted work and share feedback.</p>
          </div>
          <div className="divide-y divide-slate-100">
            {submissionRows.map((submission) => (
              <article key={submission.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:px-6">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-navy">{submission.moduleName}</p>
                  {(role === "Organizer" || role === "Facilitator") ? (
                    <button type="button" onClick={() => void openLearnerInspector(submission.enrollmentId)} className="mt-1 block text-xs font-bold text-indigo hover:underline">{submission.participantName}</button>
                  ) : (
                    <p className="mt-1 text-xs text-slate-500">{submission.participantName}</p>
                  )}
                  <a href={submission.artifactUrl} target="_blank" rel="noreferrer" className="mt-1 inline-block max-w-full truncate text-xs font-semibold text-indigo hover:underline">Open submission</a>
                  {submission.feedback && <p className="mt-1 text-xs text-slate-400">Feedback: {submission.feedback}</p>}
                </div>
                <span className={`w-fit rounded-full px-2.5 py-1 text-[10px] font-bold ${submission.status === "approved" ? "bg-emerald-50 text-emerald-700" : submission.status === "needs_revision" ? "bg-amber-50 text-amber-700" : "bg-sky-50 text-sky-700"}`}>{submission.status.replace("_", " ")}</span>
                {role !== "Participant" && submission.status !== "approved" && (
                  <div className="flex gap-2">
                    <div className="w-full sm:w-56">
                      <input
                        value={reviewFeedback[submission.id] ?? ""}
                        onChange={(event) => setReviewFeedback((current) => ({ ...current, [submission.id]: event.target.value }))}
                        placeholder="Optional feedback"
                        className="mb-2 w-full rounded-lg border border-border px-2.5 py-2 text-xs text-navy outline-none focus:border-indigo"
                      />
                      <div className="flex gap-2">
                        <button onClick={() => void handleReview(submission, "approved")} className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100">Approve</button>
                        <button onClick={() => void handleReview(submission, "needs_revision")} className="rounded-lg bg-amber-50 px-3 py-2 text-xs font-bold text-amber-700 hover:bg-amber-100">Needs Revision</button>
                      </div>
                    </div>
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      <section className="mt-8 min-w-0 rounded-2xl border border-border bg-white p-5 shadow-soft sm:p-6">
        <div>
          <h2 className="text-base font-extrabold text-navy">Event Highlights &amp; Photo Gallery</h2>
          <p className="mt-1 text-xs text-slate-400">Photos and moments from the active cohort.</p>
        </div>
        {data.eventHighlights.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-border px-5 py-10 text-center">
            <p className="text-sm font-bold text-navy">No event highlights yet</p>
            <p className="mt-1 text-xs text-slate-400">Organizers can add images to this cohort gallery.</p>
          </div>
        ) : (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.eventHighlights.map((highlight) => (
              <article key={highlight.id} className="overflow-hidden rounded-2xl border border-border">
                <div className="relative h-48 w-full">
                  <Image src={highlight.photos[0]?.imageUrl || highlight.imageUrl} alt={highlight.title} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" className="object-cover" />
                </div>
                <div className="p-4">
                  <h3 className="text-sm font-bold text-navy">{highlight.title}</h3>
                  {highlight.description && <p className="mt-1 text-xs leading-5 text-slate-500">{highlight.description}</p>}
                  {highlight.eventDate && <p className="mt-2 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">{new Date(`${highlight.eventDate}T00:00:00`).toLocaleDateString()}</p>}
                  <p className="mt-3 text-[10px] font-bold text-slate-400">{highlight.photos.length} photo{highlight.photos.length === 1 ? "" : "s"}</p>
                  {(role === "Organizer" || role === "Facilitator") && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button type="button" onClick={() => document.getElementById(`add-photos-${highlight.id}`)?.click()} className="rounded-lg border border-indigo/20 bg-indigo/10 px-3 py-2 text-[10px] font-bold text-indigo">Add Photos</button>
                      <input id={`add-photos-${highlight.id}`} type="file" accept="image/*" multiple className="hidden" onChange={async (event) => {
                        const files = event.target.files;
                        if (!files?.length) return;
                        const uploaded: Array<{ imageUrl: string; storagePath: string }> = [];
                        const supabase = createBrowserSupabaseClient();
                        for (const file of Array.from(files)) {
                          const optimized = await optimizeEventImage(file, { maxWidth: 1400, maxHeight: 1400, quality: 0.82 });
                          const { error } = await supabase.storage.from("event-gallery").upload(optimized.fileName, optimized.blob, { contentType: optimized.blob.type, upsert: false });
                          if (error) {
                            showToast(error.message, "error");
                            return;
                          }
                          const { data } = supabase.storage.from("event-gallery").getPublicUrl(optimized.fileName);
                          uploaded.push({ imageUrl: data.publicUrl, storagePath: optimized.fileName });
                        }
                        const result = await addEventPhotos({
                          eventId: highlight.id,
                          photos: uploaded,
                        });
                        showToast(result.message, result.success ? "success" : "error");
                        if (result.success) router.refresh();
                      }} />
                      {highlight.photos.filter((photo) => !photo.id.startsWith("legacy-")).map((photo) => (
                        <button key={photo.id} type="button" onClick={async () => {
                          const result = await removeEventPhoto(photo.id, photo.storagePath);
                          showToast(result.message, result.success ? "success" : "error");
                          if (result.success) router.refresh();
                        }} className="rounded-lg border border-rose-100 bg-rose-50 px-2 py-2 text-[10px] font-bold text-rose-700">Remove photo</button>
                      ))}
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {(role === "Organizer" || role === "Facilitator") && (
        <div className="mt-8">
          <BooksManager initialBooks={data.books ?? []} />
        </div>
      )}

      {checkInSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-navy/60 p-3 backdrop-blur-sm sm:p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setCheckInSession(null); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="checkin-title" className="box-border min-w-0 max-h-[88dvh] w-full max-w-[calc(100vw-1.5rem)] overflow-x-hidden overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl sm:max-w-lg sm:p-7">
            <div className="flex items-start justify-between">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-indigo/10 text-indigo"><Radio size={20} /></span>
              <button onClick={() => setCheckInSession(null)} aria-label="Close check-in dialog" className="shrink-0 rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-navy"><X size={18} /></button>
            </div>
            <h2 id="checkin-title" className="mt-5 text-xl font-extrabold text-navy">Active Class Check-In</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">{checkInSession.title}. Enter the 6-character code shared by your facilitator to confirm attendance.</p>
            <label htmlFor="session-code" className="mt-6 block text-xs font-bold text-slate-700">Session code</label>
            <input id="session-code" autoFocus maxLength={6} value={enteredCode} onChange={(event) => setEnteredCode(event.target.value.toUpperCase())} onKeyDown={(event) => { if (event.key === "Enter") submitCheckIn(); }} placeholder="e.g. AZ-409" className="mt-2 w-full rounded-xl border border-border px-4 py-3 text-center text-lg font-extrabold tracking-[0.25em] text-navy outline-none transition placeholder:text-sm placeholder:font-medium placeholder:tracking-normal focus:border-indigo focus:ring-4 focus:ring-indigo/10" />
            <button onClick={submitCheckIn} disabled={enteredCode.length !== 6} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo px-4 py-3 text-sm font-bold text-white transition hover:bg-indigo-hover disabled:cursor-not-allowed disabled:opacity-40"><Check size={17} /> Confirm attendance</button>
            <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-slate-400"><CircleHelp size={13} /> Ask your facilitator if you need the session code.</p>
          </section>
        </div>
      )}
      {submitModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-navy/60 p-3 backdrop-blur-sm sm:p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSubmitModalOpen(false); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="submission-title" className="box-border min-w-0 max-h-[88dvh] w-full max-w-[calc(100vw-1.5rem)] overflow-x-hidden overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl sm:max-w-lg sm:p-7">
            <div className="flex items-start justify-between">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-indigo/10 text-indigo"><BookOpenCheck size={20} /></span>
              <button onClick={() => setSubmitModalOpen(false)} aria-label="Close submission dialog" className="shrink-0 rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-navy"><X size={18} /></button>
            </div>
            <h2 id="submission-title" className="mt-5 text-xl font-extrabold text-navy">Submit a deliverable</h2>
            <form onSubmit={handleSubmitDeliverable} className="mt-5 space-y-4">
              <label className="block text-xs font-bold text-slate-700">Module name<input required maxLength={120} value={moduleName} onChange={(event) => setModuleName(event.target.value)} className="mt-2 w-full rounded-xl border border-border px-3.5 py-3 text-sm font-medium outline-none focus:border-indigo focus:ring-4 focus:ring-indigo/10" placeholder="e.g. Module 2 project" /></label>
              <label className="block text-xs font-bold text-slate-700">Artifact URL<input required type="url" value={artifactUrl} onChange={(event) => setArtifactUrl(event.target.value)} className="mt-2 w-full rounded-xl border border-border px-3.5 py-3 text-sm font-medium outline-none focus:border-indigo focus:ring-4 focus:ring-indigo/10" placeholder="https://…" /></label>
              <button disabled={submitting} className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo px-4 py-3 text-sm font-bold text-white transition hover:bg-indigo-hover disabled:opacity-50">{submitting ? "Submitting…" : "Submit deliverable"} <ArrowUpRight size={16} /></button>
            </form>
          </section>
        </div>
      )}
      {enrollModalOpen && (
        <Modal title="Enroll a learner" icon={<UsersRound size={20} />} onClose={() => setEnrollModalOpen(false)}>
          <form onSubmit={handleEnrollLearner} className="mt-5 space-y-4">
            <Field label="Active cohort">
              <input value={data.cohortTitle} disabled />
            </Field>
            <Field label="Track">
              <select required value={enrollmentTrackId} onChange={(event) => setEnrollmentTrackId(event.target.value)}>
                <option value="">Select a track</option>
                {data.tracks.map((track) => (
                  <option key={track.id} value={track.id}>{track.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Registered participant">
              <select value={participantProfiles.some((profile) => profile.email === enrollmentIdentity) ? enrollmentIdentity : "__manual__"} onChange={(event) => setEnrollmentIdentity(event.target.value === "__manual__" ? "" : event.target.value)}>
                <option value="__manual__">Enter email or user ID manually</option>
                {participantProfiles.map((profile) => (
                  <option key={profile.id} value={profile.email || profile.id}>{profile.fullName}{profile.email ? ` · ${profile.email}` : ""}</option>
                ))}
              </select>
            </Field>
            <Field label="Email or user ID">
              <input required value={enrollmentIdentity} onChange={(event) => setEnrollmentIdentity(event.target.value)} placeholder="learner@example.com or UUID" />
            </Field>
            <SubmitButton label="Enroll learner" />
          </form>
        </Modal>
      )}
      {galleryModalOpen && (
        <Modal title="Add event highlight" icon={<BookOpenCheck size={20} />} onClose={() => setGalleryModalOpen(false)}>
          <form onSubmit={handleCreateEventHighlight} className="mt-5 space-y-4">
            <Field label="Highlight title"><input required maxLength={160} value={galleryTitle} onChange={(event) => setGalleryTitle(event.target.value)} placeholder="Cohort showcase event" /></Field>
            <Field label="Description"><textarea rows={3} maxLength={2000} value={galleryDescription} onChange={(event) => setGalleryDescription(event.target.value)} placeholder="What happened at this event?" /></Field>
            <Field label="Event date"><input type="date" value={galleryDate} onChange={(event) => setGalleryDate(event.target.value)} /></Field>
            <Field label="Upload image">
              <input type="file" accept="image/*" multiple disabled={galleryUploading} onChange={(event) => void handleGalleryFiles(event.target.files)} />
            </Field>
            {galleryPreview && (
              <div className="overflow-hidden rounded-2xl border border-border">
                <div className="relative h-48 w-full">
                  <Image src={galleryPreview} alt="Event highlight preview" fill sizes="(max-width: 640px) 100vw, 640px" unoptimized className="object-cover" />
                </div>
              </div>
            )}
            {galleryCompression && <p className="rounded-xl bg-emerald-50 px-3.5 py-3 text-xs font-bold text-emerald-700">{galleryCompression}</p>}
            {gallerySavings.length > 0 && (
              <div className="grid gap-2">
                {gallerySavings.map((item) => (
                  <div key={item.name} className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                    <span className="truncate font-bold">{item.name}</span>
                    <span className="shrink-0">{formatBytes(item.original)} → {formatBytes(item.optimized)}</span>
                  </div>
                ))}
              </div>
            )}
            <div className="rounded-xl border border-border p-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">Or paste an external image URL</p>
              <input type="url" value={galleryUrl} onChange={(event) => setGalleryUrl(event.target.value)} placeholder="https://…" className="mt-2 w-full rounded-lg border border-border px-3 py-2 text-sm outline-none focus:border-indigo" />
            </div>
            <SubmitButton label={galleryUploading ? "Optimizing & uploading…" : "Add highlight"} />
          </form>
        </Modal>
      )}
      {cohortModalOpen && (
        <Modal title="Create new cohort" icon={<Layers3 size={20} />} onClose={() => setCohortModalOpen(false)}>
          <form onSubmit={handleCreateCohort} className="mt-5 space-y-4">
            <Field label="Cohort title"><input required value={cohortForm.title} onChange={(event) => setCohortForm({ ...cohortForm, title: event.target.value })} placeholder="Cohort 07 — Advanced Technology" /></Field>
            <Field label="Description"><textarea value={cohortForm.description} onChange={(event) => setCohortForm({ ...cohortForm, description: event.target.value })} placeholder="What participants will accomplish…" rows={3} /></Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Start date"><input required type="date" value={cohortForm.startDate} onChange={(event) => setCohortForm({ ...cohortForm, startDate: event.target.value })} /></Field>
              <Field label="End date"><input required type="date" value={cohortForm.endDate} onChange={(event) => setCohortForm({ ...cohortForm, endDate: event.target.value })} /></Field>
            </div>
            <label className="flex items-center justify-between rounded-xl border border-border px-3.5 py-3 text-xs font-bold text-slate-700"><span>Active cohort</span><input type="checkbox" checked={cohortForm.isActive} onChange={(event) => setCohortForm({ ...cohortForm, isActive: event.target.checked })} className="h-4 w-4 accent-indigo" /></label>
            <SubmitButton label="Create cohort" />
          </form>
        </Modal>
      )}
      {trackModalOpen && (
        <Modal title="Add learning track" icon={<Layers3 size={20} />} onClose={() => setTrackModalOpen(false)}>
          <form onSubmit={handleCreateTrack} className="mt-5 space-y-4">
            <Field label="Cohort"><select required value={trackForm.cohortId} onChange={(event) => setTrackForm({ ...trackForm, cohortId: event.target.value })}><option value="">Select cohort</option>{data.cohorts.map((cohort) => <option key={cohort.id} value={cohort.id}>{cohort.title}</option>)}</select></Field>
            <Field label="Track category"><select value={trackCategory} onChange={(event) => setTrackCategory(event.target.value)}><option>Cloud</option><option>Design</option><option>Data</option><option>AI</option><option>Marketing</option><option>Engineering</option><option>Custom</option></select></Field>
            {trackCategory === "Custom" && <Field label="Custom category label"><input required value={customTrackCategory} onChange={(event) => setCustomTrackCategory(event.target.value)} placeholder="e.g. Cybersecurity" /></Field>}
            <Field label="Track name"><input required value={trackForm.name} onChange={(event) => setTrackForm({ ...trackForm, name: event.target.value })} placeholder="Cloud & DevOps Engineering" /></Field>
            <Field label="Badge color"><select value={trackForm.badgeColor} onChange={(event) => setTrackForm({ ...trackForm, badgeColor: event.target.value as typeof trackForm.badgeColor })}><option value="indigo">Indigo</option><option value="emerald">Emerald</option><option value="amber">Amber</option><option value="sky">Sky</option></select></Field>
            <Field label="Facilitator (optional)"><select value={trackForm.facilitatorId} onChange={(event) => setTrackForm({ ...trackForm, facilitatorId: event.target.value })}><option value="">Unassigned</option>{staffProfiles.map((profile) => <option key={profile.id} value={profile.id}>{profile.fullName} · {profile.role}</option>)}</select></Field>
            <SubmitButton label="Add track" />
          </form>
        </Modal>
      )}
      {sessionModalOpen && (
        <Modal title="Create a session" icon={<CalendarDays size={20} />} onClose={() => setSessionModalOpen(false)}>
          <form onSubmit={handleCreateSession} className="mt-5 space-y-4">
            <Field label="Track"><select required value={sessionForm.trackId} onChange={(event) => setSessionForm({ ...sessionForm, trackId: event.target.value })}><option value="">Select track</option>{data.tracks.map((track) => <option key={track.id} value={track.id}>{track.name}</option>)}</select></Field>
            <Field label="Session title"><input required value={sessionForm.title} onChange={(event) => setSessionForm({ ...sessionForm, title: event.target.value })} placeholder="Azure Fundamentals Workshop" /></Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Starts at"><input required type="datetime-local" value={sessionForm.startsAt} onChange={(event) => setSessionForm({ ...sessionForm, startsAt: event.target.value })} /></Field>
              <Field label="Ends at"><input required type="datetime-local" value={sessionForm.endsAt} onChange={(event) => setSessionForm({ ...sessionForm, endsAt: event.target.value })} /></Field>
            </div>
            <Field label="Check-in code">
              <div className="flex flex-wrap gap-2">
                <input required maxLength={6} value={sessionForm.checkinCode} onChange={(event) => setSessionForm({ ...sessionForm, checkinCode: event.target.value.toUpperCase() })} placeholder="CF-842" className="min-w-0 flex-1 basis-40" />
                <button type="button" onClick={() => setSessionForm({ ...sessionForm, checkinCode: `CF-${Math.floor(100 + Math.random() * 900)}` })} className="shrink-0 rounded-lg border border-border px-3 text-xs font-bold text-indigo">Generate code</button>
              </div>
            </Field>
            <Field label="Live Stream URL (Optional)">
              <input type="url" value={sessionForm.streamUrl} onChange={(event) => setSessionForm({ ...sessionForm, streamUrl: event.target.value })} placeholder="https://meet.google.com/…" />
            </Field>
            <SubmitButton label="Create session" />
          </form>
        </Modal>
      )}
      {(inspectorLoading || inspectingLearner) && (
        <div className="fixed inset-0 z-40 bg-navy/40" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) { setInspectingLearner(null); setInspectorLoading(false); } }}>
          <aside role="dialog" aria-modal="true" className="absolute inset-y-0 right-0 w-full max-w-md overflow-y-auto bg-white p-6 shadow-2xl sm:p-8">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-indigo">Learner profile</p>
                <h2 className="mt-1 text-xl font-extrabold text-navy">{inspectingLearner?.fullName ?? "Loading learner…"}</h2>
              </div>
              <button type="button" onClick={() => { setInspectingLearner(null); setInspectorLoading(false); }} aria-label="Close learner inspector" className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-navy"><X size={18} /></button>
            </div>
            {inspectorLoading ? (
              <p className="mt-8 text-sm text-slate-500">Loading learner details…</p>
            ) : inspectingLearner && (
              <div className="mt-6 space-y-5">
                <section className="rounded-2xl border border-border p-4">
                  <p className="text-sm font-bold text-navy">{inspectingLearner.trackName}</p>
                  <p className="mt-1 text-xs text-slate-500">{inspectingLearner.email}</p>
                  {inspectingLearner.organization && <p className="mt-2 text-xs text-slate-500">Organization: {inspectingLearner.organization}</p>}
                  {inspectingLearner.phone && <p className="mt-1 text-xs text-slate-500">Phone: {inspectingLearner.phone}</p>}
                  {inspectingLearner.bio && <p className="mt-3 text-sm leading-6 text-slate-600">{inspectingLearner.bio}</p>}
                  <div className="mt-3 flex flex-wrap gap-3">
                    {inspectingLearner.linkedinUrl && <a href={inspectingLearner.linkedinUrl} target="_blank" rel="noopener noreferrer" className="text-xs font-bold text-indigo hover:underline">LinkedIn ↗</a>}
                    {inspectingLearner.portfolioUrl && <a href={inspectingLearner.portfolioUrl} target="_blank" rel="noopener noreferrer" className="text-xs font-bold text-indigo hover:underline">Portfolio ↗</a>}
                  </div>
                </section>
                <section className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-slate-50 p-4"><p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">Attendance</p><p className="mt-2 text-xl font-extrabold text-navy">{inspectingLearner.attendancePercentage}%</p><p className="mt-1 text-xs text-slate-500">{inspectingLearner.attendedSessions}/{inspectingLearner.totalSessions} sessions</p></div>
                  <div className="rounded-2xl bg-slate-50 p-4"><p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">Exam Taken</p><p className="mt-2 text-xl font-extrabold text-navy">{inspectingLearner.examTaken ? "Yes" : "No"}</p></div>
                </section>
                {inspectingLearner.certificateCode && (
                  <Link href={`/verify/${encodeURIComponent(inspectingLearner.certificateCode)}`} className="flex items-center justify-between rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm font-bold text-emerald-800">
                    <span>Certificate: {inspectingLearner.certificateCode}</span><ArrowUpRight size={15} />
                  </Link>
                )}
                <section>
                  <h3 className="text-sm font-extrabold text-navy">Submitted deliverables</h3>
                  <div className="mt-3 space-y-2">
                    {inspectingLearner.submissions.length ? inspectingLearner.submissions.map((submission) => (
                      <article key={submission.id} className="rounded-xl border border-border p-3">
                        <div className="flex items-start justify-between gap-3"><p className="text-xs font-bold text-navy">{submission.moduleName}</p><span className="rounded-full bg-slate-100 px-2 py-1 text-[9px] font-bold text-slate-600">{submission.status}</span></div>
                        {submission.feedback && <p className="mt-2 text-xs text-slate-500">Feedback: {submission.feedback}</p>}
                        <a href={submission.artifactUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-indigo hover:underline">Open artifact <ArrowUpRight size={12} /></a>
                      </article>
                    )) : <p className="text-xs text-slate-400">No deliverables submitted.</p>}
                  </div>
                </section>
              </div>
            )}
          </aside>
        </div>
      )}
      {editingStreamSession && (
        <Modal title="Edit live stream link" icon={<Radio size={20} />} onClose={() => setEditingStreamSession(null)}>
          <div className="mt-5 space-y-4">
            <Field label="Live Stream URL (Optional)">
              <input type="url" value={editingStreamUrl} onChange={(event) => setEditingStreamUrl(event.target.value)} placeholder="https://zoom.us/…" />
            </Field>
            <button type="button" onClick={() => void handleUpdateStream()} className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo px-4 py-3 text-sm font-bold text-white hover:bg-indigo-hover">
              Save stream link <ArrowUpRight size={16} />
            </button>
          </div>
        </Modal>
      )}
      {presentingSession && (
        <PresentCodeModal
          session={presentingSession}
          trackName={presentingSession.track}
          onClose={() => setPresentingSession(null)}
        />
      )}
      {toast && (
        <div role="status" className={`fixed bottom-5 right-5 z-40 flex max-w-sm items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-xl ${toast.kind === "success" ? "bg-navy" : "bg-rose-600"}`}>
          {toast.kind === "success" ? <CheckCircle2 size={18} className="text-emerald-300" /> : <CircleHelp size={18} />}
          {toast.text}
          <button aria-label="Dismiss notification" onClick={() => setToast(null)} className="ml-1 text-white/70 hover:text-white"><X size={15} /></button>
        </div>
      )}
    </main>
    </>
  );
}

function isReady(participant: ParticipantReadiness) {
  return participant.attendance >= 80 &&
    participant.deliverablesTotal > 0 &&
    participant.deliverablesApproved === participant.deliverablesTotal &&
    participant.examTaken;
}

function getTrackCategoryLabel(trackName: string) {
  const prefix = trackName.split(":")[0]?.trim();
  if (prefix && /^(Cloud|Design|Data|AI|Marketing|Engineering|Cybersecurity)/i.test(prefix)) {
    return prefix;
  }
  if (trackName.includes(" — ")) return trackName.split(" — ")[0].trim();
  return "Track";
}

function trackBadgeClasses(color: "indigo" | "emerald" | "amber" | "sky") {
  if (color === "emerald") return "bg-emerald-50 text-emerald-700";
  if (color === "amber") return "bg-amber-50 text-amber-700";
  if (color === "sky") return "bg-sky-50 text-sky-700";
  return "bg-indigo-50 text-indigo-700";
}

function KpiCard({
  label,
  value,
  change,
  hint,
  icon: Icon,
  color,
}: {
  label: string;
  value: string;
  change: string;
  hint: string;
  icon: typeof UsersRound;
  color: string;
}) {
  return (
    <article className="min-w-0 rounded-2xl border border-border bg-white p-5 shadow-soft">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-slate-500">{label}</span>
        <span className={`grid h-9 w-9 place-items-center rounded-xl ${color}`}><Icon size={17} /></span>
      </div>
      <div className="mt-4 flex items-end justify-between gap-2">
        <span className="text-3xl font-extrabold tracking-tight text-navy">{value}</span>
        <span className="mb-1 inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600">{change.startsWith("+") ? <ArrowUpRight size={12} /> : null}{change}</span>
      </div>
      <p className="mt-1 text-[11px] text-slate-400">{hint}</p>
    </article>
  );
}

function SessionRow({
  session,
  role,
  revealedCode,
  isCheckedIn,
  onCheckIn,
  onCopy,
  onToggleLive,
  onEditStream,
  onPresent,
  onCopyInvite,
}: {
  session: CohortSession;
  role: "Organizer" | "Facilitator" | "Participant";
  revealedCode?: string;
  isCheckedIn: boolean;
  onCheckIn: () => void;
  onCopy: () => void;
  onToggleLive: () => void;
  onEditStream: () => void;
  onPresent: () => void;
  onCopyInvite: () => void;
}) {
  const isLive = session.status === "live";
  const isFinished = session.status === "completed";
  const [menuOpen, setMenuOpen] = useState(false);
  const menuContainerRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const menuId = `session-actions-${session.id}`;
  const canManage = role === "Organizer" || role === "Facilitator";

  useEffect(() => {
    if (!menuOpen) return;

    function handlePointerDown(event: PointerEvent) {
      if (!menuContainerRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  function runMenuAction(action: () => void) {
    setMenuOpen(false);
    action();
  }

  return (
    <article className="flex flex-col gap-3 px-5 py-4 sm:px-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-2">
            <h3 className="truncate text-sm font-bold text-navy">{session.title}</h3>
            <span className={`shrink-0 rounded-full px-2 py-1 text-[9px] font-extrabold tracking-wide ${statusStyles[session.status]}`}>{session.status === "live" ? "LIVE NOW" : session.status.toUpperCase()}</span>
          </div>
          <div className="mt-1.5 flex min-w-0 items-center gap-x-2 whitespace-nowrap text-[11px] text-slate-400">
            <span>{session.time}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{session.track}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{session.facilitator}</span>
          </div>
        </div>
        {canManage && (
          <div ref={menuContainerRef} className="relative shrink-0">
            <button
              ref={menuButtonRef}
              type="button"
              aria-label={`Actions for ${session.title}`}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-controls={menuId}
              onClick={() => setMenuOpen((open) => !open)}
              className="grid h-11 w-11 place-items-center rounded-lg border border-transparent text-slate-500 hover:border-border hover:bg-slate-50 hover:text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo/30"
            >
              <MoreHorizontal size={18} />
            </button>
            {menuOpen && (
              <div id={menuId} role="menu" aria-label={`Actions for ${session.title}`} className="absolute right-0 z-20 mt-1 w-56 rounded-xl border border-border bg-white p-1.5 shadow-xl">
                <button type="button" role="menuitem" onClick={() => runMenuAction(onCopy)} className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-xs font-bold text-slate-700 hover:bg-slate-50 focus-visible:bg-slate-50 focus-visible:outline-none">
                  <Eye size={15} className="text-slate-400" />
                  <span className="flex-1">Reveal code</span>
                  {revealedCode && <span className="font-mono text-[10px] font-bold text-indigo">{revealedCode}</span>}
                </button>
                <button type="button" role="menuitem" onClick={() => runMenuAction(onCopyInvite)} className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-xs font-bold text-slate-700 hover:bg-slate-50 focus-visible:bg-slate-50 focus-visible:outline-none">
                  <Copy size={15} className="text-slate-400" />
                  Copy invite
                </button>
                <button type="button" role="menuitem" onClick={() => runMenuAction(onPresent)} className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-xs font-bold text-slate-700 hover:bg-slate-50 focus-visible:bg-slate-50 focus-visible:outline-none">
                  <Radio size={15} className="text-slate-400" />
                  Present code
                </button>
                <button type="button" role="menuitem" onClick={() => runMenuAction(onEditStream)} className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-xs font-bold text-slate-700 hover:bg-slate-50 focus-visible:bg-slate-50 focus-visible:outline-none">
                  <Pencil size={15} className="text-slate-400" />
                  Edit stream link
                </button>
                {session.isLive && (
                  <button type="button" role="menuitem" onClick={() => runMenuAction(onToggleLive)} className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-xs font-bold text-rose-700 hover:bg-rose-50 focus-visible:bg-rose-50 focus-visible:outline-none">
                    <Square size={15} />
                    End live
                  </button>
                )}
                {!session.isLive && (
                  <button type="button" role="menuitem" onClick={() => runMenuAction(onToggleLive)} className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-xs font-bold text-emerald-700 hover:bg-emerald-50 focus-visible:bg-emerald-50 focus-visible:outline-none">
                    <Radio size={15} />
                    Go live
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {role === "Participant" && isLive && (
          <>
            {isCheckedIn ? (
              <span className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-50 px-3.5 py-2.5 text-xs font-bold text-emerald-700"><CheckCircle2 size={14} /> Checked in</span>
            ) : (
              <button type="button" onClick={onCheckIn} className="inline-flex items-center justify-center gap-2 rounded-lg border border-indigo/20 bg-indigo/10 px-3.5 py-2.5 text-xs font-bold text-indigo transition hover:bg-indigo/15"><Check size={14} /> Active class check-in</button>
            )}
            {session.streamUrl && (
              <a href={session.streamUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo px-3.5 py-2.5 text-xs font-bold text-white hover:bg-indigo-hover">
                Join live stream <ArrowUpRight size={14} />
              </a>
            )}
          </>
        )}
        {canManage && isLive && session.streamUrl && (
          <a href={session.streamUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo px-3.5 py-2.5 text-xs font-bold text-white hover:bg-indigo-hover">
            Join live stream <ArrowUpRight size={14} />
          </a>
        )}
        {!isLive && (
          <div className="flex items-center gap-2 text-xs text-slate-400">
            {isFinished ? <CheckCircle2 size={15} className="text-slate-300" /> : <Clock3 size={15} />}
            <span>{isFinished ? "Session ended" : "Starts soon"}</span>
          </div>
        )}
      </div>
    </article>
  );
}

function ReadinessTable({
  rows,
  canManage,
  onToggleExam,
  onIssueCertificate,
  onInspectLearner,
}: {
  rows: ParticipantReadiness[];
  canManage: boolean;
  onToggleExam: (participant: ParticipantReadiness) => void;
  onIssueCertificate: (participant: ParticipantReadiness) => void;
  onInspectLearner: (enrollmentId: string) => void;
}) {
  if (rows.length === 0) {
    return (
      <div className="px-6 py-12 text-center">
        <p className="text-sm font-bold text-navy">No participants in this view</p>
        <p className="mt-1 text-xs text-slate-400">Enroll a learner or choose another track filter.</p>
      </div>
    );
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[880px] border-collapse text-left">
        <thead className="bg-slate-50/80">
          <tr className="text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400">
            <th className="px-6 py-3.5">Participant Name</th>
            <th className="px-4 py-3.5">Track</th>
            <th className="px-4 py-3.5">Attendance</th>
            <th className="px-4 py-3.5">Deliverables</th>
            <th className="px-4 py-3.5">Exam Taken</th>
            <th className="px-4 py-3.5">Credential Status</th>
            <th className="px-4 py-3.5"><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((participant) => {
            const ready = isReady(participant);
            return (
              <tr key={participant.id} className="transition hover:bg-slate-50/60">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <span className="grid h-9 w-9 place-items-center rounded-full bg-indigo/10 text-[10px] font-extrabold text-indigo">{participant.initials}</span>
                    <div>
                      {canManage ? (
                        <button type="button" onClick={() => onInspectLearner(participant.id)} className="whitespace-nowrap text-xs font-bold text-navy hover:text-indigo hover:underline">{participant.name}</button>
                      ) : (
                        <p className="whitespace-nowrap text-xs font-bold text-navy">{participant.name}</p>
                      )}
                      <p className="mt-0.5 text-[10px] text-slate-400">{participant.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-4"><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${trackColors[participant.track]}`}>{participant.track}</span></td>
                <td className="px-4 py-4"><div className="flex items-center gap-2"><span className={`w-10 text-xs font-bold ${participant.attendance >= 80 ? "text-emerald-700" : "text-amber-700"}`}>{participant.attendance}%</span><span className="h-1.5 w-14 overflow-hidden rounded-full bg-slate-100"><span className={`block h-full rounded-full ${participant.attendance >= 80 ? "bg-emerald-500" : "bg-amber-400"}`} style={{ width: `${participant.attendance}%` }} /></span></div></td>
                <td className="px-4 py-4 text-xs font-semibold text-slate-600">{participant.deliverablesApproved} / {participant.deliverablesTotal} <span className="text-[10px] font-normal text-slate-400">approved</span></td>
                <td className="px-4 py-4"><button disabled={!canManage} onClick={() => onToggleExam(participant)} aria-label={`Set exam taken status for ${participant.name}`} aria-pressed={participant.examTaken} className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold transition disabled:cursor-default ${participant.examTaken ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100" : "bg-amber-50 text-amber-700 hover:bg-amber-100"}`}>{participant.examTaken ? "Yes" : "No"}</button></td>
                <td className="px-4 py-4"><span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-bold ${participant.certificateCode ? "bg-indigo-50 text-indigo-700" : ready ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}><span className={`h-1.5 w-1.5 rounded-full ${participant.certificateCode ? "bg-indigo-500" : ready ? "bg-emerald-500" : "bg-slate-400"}`} />{participant.certificateCode ? `Issued · ${participant.certificateCode}` : ready ? "Ready to Issue" : "In Progress"}</span></td>
                <td className="px-4 py-4">
                  {participant.certificateCode ? (
                    <div className="flex gap-1">
                      <Link href={`/certificates/${encodeURIComponent(participant.certificateCode)}`} className="whitespace-nowrap rounded-lg border border-indigo/20 bg-indigo/10 px-2.5 py-1.5 text-[10px] font-bold text-indigo hover:bg-indigo/15">{canManage ? "Preview" : "View Certificate"}</Link>
                    </div>
                  ) : canManage && ready ? (
                    <button onClick={() => onIssueCertificate(participant)} className="whitespace-nowrap rounded-lg bg-indigo px-2.5 py-1.5 text-[10px] font-bold text-white hover:bg-indigo-hover">Issue credential</button>
                  ) : (
                    <button aria-label={`More actions for ${participant.name}`} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-navy"><MoreHorizontal size={17} /></button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function Modal({
  title,
  icon,
  onClose,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-navy/60 p-3 backdrop-blur-sm sm:p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section role="dialog" aria-modal="true" className="box-border min-w-0 max-h-[88dvh] w-full max-w-[calc(100vw-1.5rem)] overflow-x-hidden overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl sm:max-w-lg sm:p-7">
        <div className="flex items-start justify-between">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-indigo/10 text-indigo">{icon}</span>
          <button type="button" onClick={onClose} aria-label={`Close ${title}`} className="shrink-0 rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-navy"><X size={18} /></button>
        </div>
        <h2 className="mt-5 text-xl font-extrabold text-navy">{title}</h2>
        {children}
      </section>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-xs font-bold text-slate-700">
      {label}
      <span className="[&>input]:mt-2 [&>input]:w-full [&>input]:rounded-xl [&>input]:border [&>input]:border-border [&>input]:px-3.5 [&>input]:py-3 [&>input]:text-sm [&>input]:font-medium [&>input]:outline-none [&>input]:focus:border-indigo [&>input]:focus:ring-4 [&>input]:focus:ring-indigo/10 [&>select]:mt-2 [&>select]:w-full [&>select]:rounded-xl [&>select]:border [&>select]:border-border [&>select]:px-3.5 [&>select]:py-3 [&>select]:text-sm [&>select]:font-medium [&>select]:outline-none [&>select]:focus:border-indigo [&>select]:focus:ring-4 [&>select]:focus:ring-indigo/10 [&>textarea]:mt-2 [&>textarea]:w-full [&>textarea]:rounded-xl [&>textarea]:border [&>textarea]:border-border [&>textarea]:px-3.5 [&>textarea]:py-3 [&>textarea]:text-sm [&>textarea]:font-medium [&>textarea]:outline-none [&>textarea]:focus:border-indigo [&>textarea]:focus:ring-4 [&>textarea]:focus:ring-indigo/10 [&_.flex>input]:mt-0 [&_.flex>input]:rounded-xl [&_.flex>input]:border [&_.flex>input]:border-border [&_.flex>input]:px-3.5 [&_.flex>input]:py-3 [&_.flex>input]:text-sm [&_.flex>input]:font-medium [&_.flex>input]:outline-none">
        {children}
      </span>
    </label>
  );
}

function SubmitButton({ label }: { label: string }) {
  return (
    <button type="submit" className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo px-4 py-3 text-sm font-bold text-white transition hover:bg-indigo-hover">
      {label} <ArrowUpRight size={16} />
    </button>
  );
}
