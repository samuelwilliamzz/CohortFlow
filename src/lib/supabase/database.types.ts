export type UserRole = "organizer" | "facilitator" | "participant";
export type SubmissionStatus = "submitted" | "needs_revision" | "approved";

type Table<Row, Insert, Update> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

type ProfileRow = {
  id: string;
  full_name: string;
  email: string | null;
  role: UserRole;
  created_at: string;
  phone: string | null;
  organization: string | null;
  bio: string | null;
  linkedin_url: string | null;
  portfolio_url: string | null;
};

type CohortRow = {
  id: string;
  title: string;
  description: string;
  start_date: string;
  end_date: string;
  is_active: boolean;
};

type TrackRow = {
  id: string;
  cohort_id: string;
  name: string;
  badge_color: string;
  facilitator_id: string | null;
};

type SessionRow = {
  id: string;
  track_id: string;
  title: string;
  starts_at: string;
  ends_at: string;
  checkin_code: string;
  is_live: boolean;
  stream_url: string | null;
};

type EnrollmentRow = {
  id: string;
  user_id: string;
  cohort_id: string;
  track_id: string;
  exam_taken: boolean;
  certificate_code: string | null;
  enrolled_at: string;
};

type AttendanceRow = {
  id: string;
  session_id: string;
  enrollment_id: string;
  checked_in_at: string;
};

type SubmissionRow = {
  id: string;
  enrollment_id: string;
  module_name: string;
  artifact_url: string;
  status: SubmissionStatus;
  feedback: string | null;
  submitted_at: string;
};

type EventHighlightRow = {
  id: string;
  cohort_id: string;
  title: string;
  description: string;
  image_url: string;
  event_date: string | null;
  created_at: string;
};

type EventGalleryPhotoRow = {
  id: string;
  event_id: string;
  image_url: string;
  caption: string;
  sort_order: number;
  storage_path: string | null;
  created_at: string;
};

type BooksCollectionRow = {
  id: string;
  title: string;
  author: string | null;
  description: string | null;
  category: string | null;
  book_url: string;
  cover_image_url: string;
  storage_path: string | null;
  created_at: string;
};

export interface Database {
  public: {
    Tables: {
      profiles: Table<ProfileRow, Pick<ProfileRow, "id"> & Partial<Omit<ProfileRow, "id">>, Partial<Omit<ProfileRow, "id">>>;
      cohorts: Table<CohortRow, Pick<CohortRow, "title" | "start_date" | "end_date"> & Partial<Omit<CohortRow, "title" | "start_date" | "end_date">>, Partial<Omit<CohortRow, "id">>>;
      tracks: Table<TrackRow, Pick<TrackRow, "cohort_id" | "name"> & Partial<Omit<TrackRow, "cohort_id" | "name">>, Partial<Omit<TrackRow, "id">>>;
      sessions: Table<SessionRow, Pick<SessionRow, "track_id" | "title" | "starts_at" | "ends_at" | "checkin_code"> & Partial<Pick<SessionRow, "id" | "is_live" | "stream_url">>, Partial<Omit<SessionRow, "id">>>;
      enrollments: Table<EnrollmentRow, Pick<EnrollmentRow, "user_id" | "cohort_id" | "track_id"> & Partial<Pick<EnrollmentRow, "id" | "exam_taken" | "certificate_code" | "enrolled_at">>, Partial<Omit<EnrollmentRow, "id">>>;
      attendance: Table<AttendanceRow, Pick<AttendanceRow, "session_id" | "enrollment_id"> & Partial<Pick<AttendanceRow, "id" | "checked_in_at">>, Partial<Omit<AttendanceRow, "id">>>;
      submissions: Table<SubmissionRow, Pick<SubmissionRow, "enrollment_id" | "module_name" | "artifact_url"> & Partial<Pick<SubmissionRow, "id" | "status" | "feedback" | "submitted_at">>, Partial<Omit<SubmissionRow, "id">>>;
      event_highlights: Table<EventHighlightRow, Pick<EventHighlightRow, "cohort_id" | "title" | "image_url"> & Partial<Pick<EventHighlightRow, "id" | "description" | "event_date" | "created_at">>, Partial<Omit<EventHighlightRow, "id">>>;
      event_gallery_photos: Table<EventGalleryPhotoRow, Pick<EventGalleryPhotoRow, "event_id" | "image_url"> & Partial<Pick<EventGalleryPhotoRow, "id" | "caption" | "sort_order" | "storage_path" | "created_at">>, Partial<Omit<EventGalleryPhotoRow, "id">>>;
      books_collection: Table<BooksCollectionRow, Pick<BooksCollectionRow, "title" | "book_url" | "cover_image_url"> & Partial<Omit<BooksCollectionRow, "title" | "book_url" | "cover_image_url">>, Partial<Omit<BooksCollectionRow, "id">>>;
    };
    Views: Record<string, never>;
    Functions: {
      has_staff_role: { Args: Record<string, never>; Returns: boolean };
      record_session_checkin: { Args: { p_session_id: string; p_code: string }; Returns: boolean };
      get_session_checkin_code: { Args: { p_session_id: string }; Returns: string };
      issue_certificate: { Args: { p_enrollment_id: string; p_certificate_code: string }; Returns: string };
      verify_certificate: {
        Args: { p_code: string };
        Returns: Array<{
          participant_name: string;
          cohort_title: string;
          track_name: string;
          certificate_code: string;
          issued_date: string;
          attendance_rate: number;
        }>;
      };
      get_public_certificate: {
        Args: { p_code: string };
        Returns: Array<{
          participant_name: string;
          cohort_title: string;
          track_name: string;
          certificate_code: string;
          completion_date: string;
        }>;
      };
      get_landing_snapshot: {
        Args: Record<string, never>;
        Returns: {
          active_cohort_ids: string[];
          participant_count: number;
          track_count: number;
          credential_count: number;
          completion_rate: number;
          tracks: Array<{
            id: string;
            cohort_id: string;
            name: string;
            badge_color: string;
            facilitator_name: string;
            session_count: number;
            participant_count: number;
          }>;
        };
      };
    };
    Enums: {
      user_role: UserRole;
      submission_status: SubmissionStatus;
    };
    CompositeTypes: Record<string, never>;
  };
}
