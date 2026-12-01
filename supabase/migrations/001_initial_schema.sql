-- CohortFlow initial schema. Safe to re-run in a Supabase SQL Editor.
create extension if not exists pgcrypto;

do $$ begin
  create type public.user_role as enum ('organizer', 'facilitator', 'participant');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.submission_status as enum ('submitted', 'needs_revision', 'approved');
exception when duplicate_object then null;
end $$;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  email text unique,
  role public.user_role not null default 'participant',
  created_at timestamptz not null default now()
);

create table if not exists public.cohorts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  start_date date not null,
  end_date date not null,
  is_active boolean not null default true,
  constraint cohorts_date_order check (end_date >= start_date)
);

create table if not exists public.tracks (
  id uuid primary key default gen_random_uuid(),
  cohort_id uuid not null references public.cohorts (id) on delete cascade,
  name text not null,
  badge_color text not null default 'indigo',
  facilitator_id uuid references public.profiles (id) on delete set null,
  unique (cohort_id, name)
);

create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  track_id uuid not null references public.tracks (id) on delete cascade,
  title text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  checkin_code text not null,
  is_live boolean not null default false,
  constraint sessions_date_order check (ends_at > starts_at)
);

create table if not exists public.enrollments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  cohort_id uuid not null references public.cohorts (id) on delete cascade,
  track_id uuid not null references public.tracks (id) on delete cascade,
  exam_taken boolean not null default false,
  certificate_code text unique,
  enrolled_at timestamptz not null default now(),
  unique (user_id, cohort_id)
);

create table if not exists public.attendance (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions (id) on delete cascade,
  enrollment_id uuid not null references public.enrollments (id) on delete cascade,
  checked_in_at timestamptz not null default now(),
  unique (session_id, enrollment_id)
);

create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  enrollment_id uuid not null references public.enrollments (id) on delete cascade,
  module_name text not null,
  artifact_url text not null,
  status public.submission_status not null default 'submitted',
  feedback text,
  submitted_at timestamptz not null default now(),
  constraint submissions_enrollment_module_unique unique (enrollment_id, module_name)
);

create index if not exists tracks_cohort_id_idx on public.tracks (cohort_id);
create index if not exists sessions_track_starts_idx on public.sessions (track_id, starts_at);
create index if not exists enrollments_cohort_id_idx on public.enrollments (cohort_id);
create index if not exists enrollments_user_id_idx on public.enrollments (user_id);
create index if not exists attendance_enrollment_id_idx on public.attendance (enrollment_id);
create index if not exists submissions_enrollment_id_idx on public.submissions (enrollment_id);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, email, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    new.email,
    'participant'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

create or replace function public.has_staff_role()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role in ('organizer', 'facilitator')
  );
$$;

revoke all on function public.has_staff_role() from public;
grant execute on function public.has_staff_role() to authenticated;

create or replace function public.record_session_checkin(p_session_id uuid, p_code text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_enrollment_id uuid;
  v_track_id uuid;
  v_cohort_id uuid;
  v_starts_at timestamptz;
  v_ends_at timestamptz;
  v_is_live boolean;
  v_checkin_code text;
  v_inserted integer;
begin
  if v_user_id is null then
    raise exception 'Sign in to check in.';
  end if;

  if not exists (
    select 1 from public.profiles
    where id = v_user_id and role = 'participant'
  ) then
    raise exception 'Only participants can check in.';
  end if;

  select s.track_id, t.cohort_id, s.starts_at, s.ends_at, s.is_live, s.checkin_code
    into v_track_id, v_cohort_id, v_starts_at, v_ends_at, v_is_live, v_checkin_code
  from public.sessions s
  join public.tracks t on t.id = s.track_id
  where s.id = p_session_id;

  if not found or not v_is_live or now() < v_starts_at or now() > v_ends_at then
    raise exception 'This session is not currently accepting check-ins.';
  end if;

  if upper(btrim(coalesce(p_code, ''))) <> upper(btrim(v_checkin_code)) then
    raise exception 'That code does not match the active session.';
  end if;

  select e.id into v_enrollment_id
  from public.enrollments e
  where e.user_id = v_user_id
    and e.track_id = v_track_id
    and e.cohort_id = v_cohort_id
  limit 1;

  if v_enrollment_id is null then
    raise exception 'You are not enrolled in this cohort.';
  end if;

  insert into public.attendance (session_id, enrollment_id)
  values (p_session_id, v_enrollment_id)
  on conflict (session_id, enrollment_id) do nothing;
  get diagnostics v_inserted = row_count;
  return v_inserted = 1;
end;
$$;

create or replace function public.get_session_checkin_code(p_session_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code text;
begin
  if not public.has_staff_role() then
    raise exception 'Only facilitators and organizers can view session codes.';
  end if;

  select checkin_code into v_code
  from public.sessions
  where id = p_session_id;
  if not found then
    raise exception 'Session not found.';
  end if;
  return v_code;
end;
$$;

create or replace function public.issue_certificate(p_enrollment_id uuid, p_certificate_code text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_track_id uuid;
  v_exam_taken boolean;
  v_existing_code text;
  v_session_count integer;
  v_attendance_count integer;
  v_submission_count integer;
  v_approved_count integer;
begin
  if not public.has_staff_role() then
    raise exception 'Only facilitators and organizers can issue credentials.';
  end if;

  select track_id, exam_taken, certificate_code
    into v_track_id, v_exam_taken, v_existing_code
  from public.enrollments
  where id = p_enrollment_id
  for update;

  if not found then
    raise exception 'Enrollment not found.';
  end if;
  if v_existing_code is not null then
    return v_existing_code;
  end if;
  if not v_exam_taken then
    raise exception 'The participant must take the exam before a credential can be issued.';
  end if;

  select count(*) into v_session_count
  from public.sessions
  where track_id = v_track_id and starts_at <= now();
  select count(*) into v_attendance_count
  from public.attendance
  where enrollment_id = p_enrollment_id;

  if v_session_count = 0 or v_attendance_count < ceil(v_session_count * 0.8) then
    raise exception 'At least 80 percent session attendance is required.';
  end if;

  select count(*), count(*) filter (where status = 'approved')
    into v_submission_count, v_approved_count
  from public.submissions
  where enrollment_id = p_enrollment_id;
  if v_submission_count = 0 or v_submission_count <> v_approved_count then
    raise exception 'All submitted deliverables must be approved before issuing a credential.';
  end if;

  if p_certificate_code is null or p_certificate_code !~ '^CF-[0-9]{4}-[0-9]{4}$' then
    raise exception 'Invalid credential verification code.';
  end if;

  update public.enrollments
  set certificate_code = p_certificate_code
  where id = p_enrollment_id;
  return p_certificate_code;
end;
$$;

revoke all on function public.record_session_checkin(uuid, text) from public;
revoke all on function public.get_session_checkin_code(uuid) from public;
revoke all on function public.issue_certificate(uuid, text) from public;
grant execute on function public.record_session_checkin(uuid, text) to authenticated;
grant execute on function public.get_session_checkin_code(uuid) to authenticated;
grant execute on function public.issue_certificate(uuid, text) to authenticated;

alter table public.profiles enable row level security;
alter table public.cohorts enable row level security;
alter table public.tracks enable row level security;
alter table public.sessions enable row level security;
alter table public.enrollments enable row level security;
alter table public.attendance enable row level security;
alter table public.submissions enable row level security;

drop policy if exists "Profiles readable by self and staff" on public.profiles;
create policy "Profiles readable by self and staff"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.has_staff_role()));

drop policy if exists "Authenticated users read cohorts" on public.cohorts;
create policy "Authenticated users read cohorts"
  on public.cohorts for select to authenticated using (true);

drop policy if exists "Authenticated users read tracks" on public.tracks;
create policy "Authenticated users read tracks"
  on public.tracks for select to authenticated using (true);

drop policy if exists "Authenticated users read sessions" on public.sessions;
create policy "Authenticated users read sessions"
  on public.sessions for select to authenticated using (true);

drop policy if exists "Staff update session live state" on public.sessions;
create policy "Staff update session live state"
  on public.sessions for update to authenticated
  using ((select public.has_staff_role()))
  with check ((select public.has_staff_role()));

drop policy if exists "Enrollments readable by owner and staff" on public.enrollments;
create policy "Enrollments readable by owner and staff"
  on public.enrollments for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_staff_role()));

drop policy if exists "Staff update exam status" on public.enrollments;
create policy "Staff update exam status"
  on public.enrollments for update to authenticated
  using ((select public.has_staff_role()))
  with check ((select public.has_staff_role()));

drop policy if exists "Attendance readable by owner and staff" on public.attendance;
create policy "Attendance readable by owner and staff"
  on public.attendance for select to authenticated
  using (
    (select public.has_staff_role())
    or exists (
      select 1 from public.enrollments e
      where e.id = enrollment_id and e.user_id = (select auth.uid())
    )
  );

drop policy if exists "Participants check in to live sessions" on public.attendance;
create policy "Participants check in to live sessions"
  on public.attendance for insert to authenticated
  with check (
    exists (
      select 1
      from public.enrollments e
      join public.profiles p on p.id = e.user_id
      join public.sessions s on s.id = session_id
      where e.id = enrollment_id
        and e.user_id = (select auth.uid())
        and p.role = 'participant'
        and s.is_live
        and now() between s.starts_at and s.ends_at
    )
  );

drop policy if exists "Submissions readable by owner and staff" on public.submissions;
create policy "Submissions readable by owner and staff"
  on public.submissions for select to authenticated
  using (
    (select public.has_staff_role())
    or exists (
      select 1 from public.enrollments e
      where e.id = enrollment_id and e.user_id = (select auth.uid())
    )
  );

drop policy if exists "Participants submit own deliverables" on public.submissions;
create policy "Participants submit own deliverables"
  on public.submissions for insert to authenticated
  with check (
    status = 'submitted'
    and exists (
      select 1 from public.enrollments e
      join public.profiles p on p.id = e.user_id
      where e.id = enrollment_id and e.user_id = (select auth.uid())
        and p.role = 'participant'
    )
  );

drop policy if exists "Participants update pending deliverables" on public.submissions;
create policy "Participants update pending deliverables"
  on public.submissions for update to authenticated
  using (
    status in ('submitted', 'needs_revision')
    and exists (
      select 1 from public.enrollments e
      join public.profiles p on p.id = e.user_id
      where e.id = enrollment_id and e.user_id = (select auth.uid())
        and p.role = 'participant'
    )
  )
  with check (
    status = 'submitted'
    and exists (
      select 1 from public.enrollments e
      join public.profiles p on p.id = e.user_id
      where e.id = enrollment_id and e.user_id = (select auth.uid())
        and p.role = 'participant'
    )
  );

drop policy if exists "Staff review deliverables" on public.submissions;
create policy "Staff review deliverables"
  on public.submissions for update to authenticated
  using ((select public.has_staff_role()))
  with check ((select public.has_staff_role()));

-- Limit authenticated UPDATE grants to the columns the app mutates.
revoke all on public.profiles, public.cohorts, public.tracks, public.sessions,
  public.enrollments, public.attendance, public.submissions
  from public, anon, authenticated;
grant usage on schema public to authenticated;
grant select on public.profiles, public.cohorts, public.tracks, public.enrollments, public.attendance, public.submissions to authenticated;
grant select (id, track_id, title, starts_at, ends_at, is_live) on public.sessions to authenticated;
grant insert on public.submissions to authenticated;
grant update (is_live) on public.sessions to authenticated;
grant update (exam_taken) on public.enrollments to authenticated;
grant update (module_name, artifact_url, submitted_at, status, feedback) on public.submissions to authenticated;

-- Seed cohort, tracks and sessions. The fixed IDs make this block idempotent.
insert into public.cohorts (id, title, description, start_date, end_date, is_active)
values (
  'c0000000-0000-4000-8000-000000000001',
  'Cohort 06 — Tech & Digital Skills Bootcamp',
  'A multi-track, instructor-led career skills program.',
  current_date - 14,
  current_date + 76,
  true
)
on conflict (id) do nothing;

insert into public.tracks (id, cohort_id, name, badge_color, facilitator_id)
values
  ('c0000000-0000-4000-8000-000000000011', 'c0000000-0000-4000-8000-000000000001', 'Cloud Infrastructure & Azure', 'sky', null),
  ('c0000000-0000-4000-8000-000000000012', 'c0000000-0000-4000-8000-000000000001', 'UI/UX & Product Design', 'indigo', null),
  ('c0000000-0000-4000-8000-000000000013', 'c0000000-0000-4000-8000-000000000001', 'Data Analytics & BI', 'emerald', null),
  ('c0000000-0000-4000-8000-000000000014', 'c0000000-0000-4000-8000-000000000001', 'Applied AI & Automation', 'amber', null)
on conflict (id) do nothing;

insert into public.sessions (id, track_id, title, starts_at, ends_at, checkin_code, is_live)
values
  ('c0000000-0000-4000-8000-000000000021', 'c0000000-0000-4000-8000-000000000011', 'Azure Fundamentals: Cloud Concepts', now() - interval '30 minutes', now() + interval '90 minutes', 'AZ-409', true),
  ('c0000000-0000-4000-8000-000000000022', 'c0000000-0000-4000-8000-000000000012', 'Design Systems in Practice', now() + interval '2 hours', now() + interval '3 hours', 'UX-218', false),
  ('c0000000-0000-4000-8000-000000000023', 'c0000000-0000-4000-8000-000000000013', 'Building Your First BI Dashboard', now() + interval '4 hours', now() + interval '5 hours', 'BI-583', false),
  ('c0000000-0000-4000-8000-000000000024', 'c0000000-0000-4000-8000-000000000014', 'AI-Powered Workflow Design', now() - interval '3 hours', now() - interval '2 hours', 'AI-126', false)
on conflict (id) do nothing;

-- Create sample enrollments/submissions for up to three existing profiles.
-- Profiles are created by the auth trigger when users sign up.
insert into public.enrollments (user_id, cohort_id, track_id, exam_taken)
select
  p.id,
  'c0000000-0000-4000-8000-000000000001',
  (array[
    'c0000000-0000-4000-8000-000000000011'::uuid,
    'c0000000-0000-4000-8000-000000000012'::uuid,
    'c0000000-0000-4000-8000-000000000013'::uuid
  ])[row_number() over (order by p.created_at, p.id)::integer],
  false
from (
  select id, created_at from public.profiles order by created_at, id limit 3
) p
where not exists (
  select 1 from public.enrollments e
  where e.user_id = p.id and e.cohort_id = 'c0000000-0000-4000-8000-000000000001'
)
on conflict (user_id, cohort_id) do nothing;

insert into public.submissions (enrollment_id, module_name, artifact_url, status, feedback)
select e.id, 'Getting Started', 'https://example.com/cohortflow/sample-deliverable', 'approved', 'Great work — approved.'
from public.enrollments e
where e.cohort_id = 'c0000000-0000-4000-8000-000000000001'
  and not exists (
    select 1 from public.submissions s
    where s.enrollment_id = e.id and s.module_name = 'Getting Started'
  )
limit 3
on conflict (enrollment_id, module_name) do nothing;
