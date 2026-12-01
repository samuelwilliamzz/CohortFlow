-- Participant enrollment, deliverable, and certificate workflow policies.

create or replace function public.can_manage_track(p_track_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    public.has_role('organizer')
    or (
      public.has_role('facilitator')
      and exists (
        select 1
        from public.tracks t
        where t.id = p_track_id
          and t.facilitator_id = auth.uid()
      )
    );
$$;

revoke all on function public.can_manage_track(uuid) from public;
grant execute on function public.can_manage_track(uuid) to authenticated;

drop policy if exists "Participants read own enrollments" on public.enrollments;
create policy "Participants read own enrollments"
  on public.enrollments for select to authenticated
  using (
    user_id = auth.uid()
    or public.has_staff_role()
  );

drop policy if exists "Organizers and assigned facilitators enroll participants" on public.enrollments;
create policy "Organizers and assigned facilitators enroll participants"
  on public.enrollments for insert to authenticated
  with check (
    public.can_manage_track(track_id)
  );

drop policy if exists "Organizers and assigned facilitators update enrollment readiness" on public.enrollments;
create policy "Organizers and assigned facilitators update enrollment readiness"
  on public.enrollments for update to authenticated
  using (
    public.can_manage_track(track_id)
  )
  with check (
    public.can_manage_track(track_id)
  );

drop policy if exists "Organizers and assigned facilitators delete enrollments" on public.enrollments;
create policy "Organizers and assigned facilitators delete enrollments"
  on public.enrollments for delete to authenticated
  using (
    public.can_manage_track(track_id)
  );

grant insert (user_id, cohort_id, track_id, exam_taken, certificate_code)
  on public.enrollments to authenticated;
grant update (exam_taken, certificate_code)
  on public.enrollments to authenticated;

drop policy if exists "Participants read own attendance" on public.attendance;
create policy "Participants read own attendance"
  on public.attendance for select to authenticated
  using (
    public.has_staff_role()
    or exists (
      select 1
      from public.enrollments e
      where e.id = enrollment_id
        and e.user_id = auth.uid()
    )
  );

drop policy if exists "Participants check in to live sessions" on public.attendance;
create policy "Participants check in to live sessions"
  on public.attendance for insert to authenticated
  with check (
    exists (
      select 1
      from public.enrollments e
      join public.sessions s on s.id = session_id
      where e.id = enrollment_id
        and e.user_id = auth.uid()
        and s.is_live = true
        and now() between s.starts_at and s.ends_at
    )
  );

drop policy if exists "Staff view all attendance" on public.attendance;
create policy "Staff view all attendance"
  on public.attendance for select to authenticated
  using (public.has_staff_role());

drop policy if exists "Participants view own submissions" on public.submissions;
create policy "Participants view own submissions"
  on public.submissions for select to authenticated
  using (
    public.has_staff_role()
    or exists (
      select 1
      from public.enrollments e
      where e.id = enrollment_id
        and e.user_id = auth.uid()
    )
  );

drop policy if exists "Participants insert own submissions" on public.submissions;
create policy "Participants insert own submissions"
  on public.submissions for insert to authenticated
  with check (
    exists (
      select 1
      from public.enrollments e
      where e.id = enrollment_id
        and e.user_id = auth.uid()
    )
    and status = 'submitted'
  );

drop policy if exists "Participants update own submissions" on public.submissions;
create policy "Participants update own submissions"
  on public.submissions for update to authenticated
  using (
    status = 'submitted'
    and exists (
      select 1
      from public.enrollments e
      where e.id = enrollment_id
        and e.user_id = auth.uid()
    )
  )
  with check (
    status = 'submitted'
    and exists (
      select 1
      from public.enrollments e
      where e.id = enrollment_id
        and e.user_id = auth.uid()
    )
  );

drop policy if exists "Staff review submissions" on public.submissions;
create policy "Staff review submissions"
  on public.submissions for update to authenticated
  using (
    (
      public.has_role('organizer')
    )
    or (
      public.has_role('facilitator')
      and exists (
        select 1
        from public.enrollments e
        join public.tracks t on t.id = e.track_id
        join public.submissions s on s.enrollment_id = e.id
        where s.id = submissions.id
          and t.facilitator_id = auth.uid()
      )
    )
  )
  with check (
    (
      public.has_role('organizer')
    )
    or (
      public.has_role('facilitator')
      and exists (
        select 1
        from public.enrollments e
        join public.tracks t on t.id = e.track_id
        join public.submissions s on s.enrollment_id = e.id
        where s.id = submissions.id
          and t.facilitator_id = auth.uid()
      )
    )
  );

grant insert (enrollment_id, module_name, artifact_url, status, feedback, submitted_at)
  on public.submissions to authenticated;
grant update (module_name, artifact_url, status, feedback, submitted_at)
  on public.submissions to authenticated;

grant select (id, track_id, title, starts_at, ends_at, is_live)
  on public.sessions to authenticated;

create or replace function public.issue_certificate(p_enrollment_id uuid, p_certificate_code text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_track_id uuid;
  v_cohort_id uuid;
  v_exam_taken boolean;
  v_existing_code text;
  v_total_sessions integer;
  v_attended_sessions integer;
  v_attendance_percentage integer;
  v_submission_count integer;
  v_approved_count integer;
begin
  if not public.has_staff_role() then
    raise exception 'Only facilitators and organizers can issue credentials.';
  end if;

  select track_id, cohort_id, exam_taken, certificate_code
    into v_track_id, v_cohort_id, v_exam_taken, v_existing_code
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

  select count(*) into v_total_sessions
  from public.sessions s
  join public.tracks t on t.id = s.track_id
  where s.track_id = v_track_id
    and t.cohort_id = v_cohort_id
    and s.starts_at <= now();

  select count(*) into v_attended_sessions
  from public.attendance a
  join public.sessions s on s.id = a.session_id
  join public.tracks t on t.id = s.track_id
  where a.enrollment_id = p_enrollment_id
    and s.track_id = v_track_id
    and t.cohort_id = v_cohort_id;

  v_attendance_percentage := case
    when v_total_sessions = 0 then 0
    else round((v_attended_sessions::numeric / v_total_sessions::numeric) * 100)
  end;

  if v_attendance_percentage < 80 then
    raise exception 'Current attendance: % (% attended out of % sessions). At least 80 percent attendance is required.',
      v_attendance_percentage, v_attended_sessions, v_total_sessions;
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

revoke all on function public.issue_certificate(uuid, text) from public;
grant execute on function public.issue_certificate(uuid, text) to authenticated;
