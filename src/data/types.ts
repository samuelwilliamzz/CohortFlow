export type TrackCategory = "Cloud" | "Design" | "Data" | "AI" | "Marketing" | "Engineering" | (string & {});
export type SessionStatus = "live" | "upcoming" | "completed";
export type UserRole = "Organizer" | "Facilitator" | "Participant";

export interface CohortSession {
  id: string;
  time: string;
  title: string;
  track: TrackCategory;
  facilitator: string;
  status: SessionStatus;
  sessionCode: string | null;
  isLive?: boolean;
  streamUrl?: string | null;
  room: string;
}

export interface ParticipantReadiness {
  id: string;
  name: string;
  initials: string;
  email: string;
  track: TrackCategory;
  trackName?: string;
  trackId?: string;
  attendance: number;
  deliverablesApproved: number;
  deliverablesTotal: number;
  examTaken: boolean;
  certificateCode?: string | null;
}
