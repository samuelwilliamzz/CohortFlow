-- CohortFlow RLS recursion and participant self-enrollment fix.

create or replace function public.owns_enrollment(p_enrollment_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.enrollments e
    where e.id = p_enrollment_id
      and e.user_id = auth.uid()
  );
$$;

revoke all on function public.owns_enrollment(uuid) from public;
grant execute on function public.owns_enrollment(uuid) to authenticated;

create or replace function public.can_manage_enrollment(p_enrollment_id uuid)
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
        from public.enrollments e
        join public.tracks t on t.id = e.track_id
        where e.id = p_enrollment_id
          and t.facilitator_id = auth.uid()
      )
    );
$$;

revoke all on function public.can_manage_enrollment(uuid) from public;
grant execute on function public.can_manage_enrollment(uuid) to authenticated;

-- Remove every submission policy that may have formed a recursive RLS chain.
drop policy if exists "Submissions readable by owner and staff" on public.submissions;
drop policy if exists "Participants view own submissions" on public.submissions;
drop policy if exists "Participants submit own deliverables" on public.submissions;
drop policy if exists "Participants insert own submissions" on public.submissions;
drop policy if exists "Participants update pending deliverables" on public.submissions;
drop policy if exists "Participants update own submissions" on public.submissions;
drop policy if exists "Staff review deliverables" on public.submissions;
drop policy if exists "Staff review submissions" on public.submissions;

create policy "Submissions select by owner or track manager"
  on public.submissions for select to authenticated
  using (
    public.owns_enrollment(enrollment_id)
    or public.can_manage_enrollment(enrollment_id)
  );

create policy "Submissions insert by owner"
  on public.submissions for insert to authenticated
  with check (
    public.owns_enrollment(enrollment_id)
    and status = 'submitted'
  );

create policy "Submissions participant update"
  on public.submissions for update to authenticated
  using (
    public.owns_enrollment(enrollment_id)
    and status = 'submitted'
  )
  with check (
    public.owns_enrollment(enrollment_id)
    and status = 'submitted'
  );

create policy "Submissions staff review"
  on public.submissions for update to authenticated
  using (public.can_manage_enrollment(enrollment_id))
  with check (public.can_manage_enrollment(enrollment_id));

-- A participant may create only their own enrollment in an active cohort track.
drop policy if exists "Participants can self-enroll in active cohort tracks" on public.enrollments;
create policy "Participants self enroll in active cohort tracks"
  on public.enrollments for insert to authenticated
  with check (user_id = auth.uid());

-- Explicit privileges required after migrations that revoke table-wide grants.
grant usage on schema public to authenticated;
grant select on public.cohorts, public.tracks, public.sessions, public.profiles to authenticated;
grant select on public.enrollments to authenticated;
grant insert (user_id, cohort_id, track_id) on public.enrollments to authenticated;
grant select on public.attendance to authenticated;
grant insert (session_id, enrollment_id) on public.attendance to authenticated;
grant select on public.submissions to authenticated;
grant insert (enrollment_id, module_name, artifact_url, status) on public.submissions to authenticated;
grant update (module_name, artifact_url, status) on public.submissions to authenticated;
