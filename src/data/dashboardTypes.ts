import type { CohortSession, ParticipantReadiness, UserRole } from "./types";
import type { BookCollectionItem } from "@/components/landing/BooksShowcase";

export interface DashboardData {
  role: UserRole;
  cohortTitle: string;
  activeCohortId: string | null;
  cohorts: DashboardCohort[];
  tracks: DashboardTrack[];
  totalEnrolled: number;
  sessions: CohortSession[];
  checkedInSessionIds: string[];
  participants: ParticipantReadiness[];
  submissions: DashboardSubmission[];
  eventHighlights: EventHighlight[];
  books: BookCollectionItem[];
}

export interface DashboardAlert {
  id: string;
  title: string;
  context: string;
  status: string;
  targetSection: "sessions" | "readiness" | "submissions";
}

export interface EventHighlight {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  eventDate: string | null;
  photos: EventPhoto[];
}

export interface EventPhoto {
  id: string;
  imageUrl: string;
  caption: string;
  sortOrder: number;
  storagePath: string | null;
}

export interface DashboardCohort {
  id: string;
  title: string;
  description: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
}

export interface DashboardTrack {
  id: string;
  cohortId: string;
  name: string;
  badgeColor: "indigo" | "emerald" | "amber" | "sky";
  facilitatorId: string | null;
  facilitatorName?: string | null;
}

export interface DashboardSubmission {
  id: string;
  enrollmentId: string;
  participantName: string;
  moduleName: string;
  artifactUrl: string;
  status: "submitted" | "needs_revision" | "approved";
  feedback: string | null;
}
