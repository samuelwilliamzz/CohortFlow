-- CohortFlow public verification and organizer write policies.

create or replace function public.has_role(p_role text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role::text = p_role
  );
$$;

revoke all on function public.has_role(text) from public;
grant execute on function public.has_role(text) to authenticated;

-- The initial migration revokes table-wide privileges. Grant the exact insert
-- columns used by the organizer creation actions in addition to the RLS policies.
grant insert (title, description, start_date, end_date, is_active)
  on public.cohorts to authenticated;
grant insert (cohort_id, name, badge_color, facilitator_id)
  on public.tracks to authenticated;
grant insert (track_id, title, starts_at, ends_at, checkin_code, is_live)
  on public.sessions to authenticated;

-- Organizers can manage cohort structure.
drop policy if exists "Organizers insert cohorts" on public.cohorts;
create policy "Organizers insert cohorts"
  on public.cohorts for insert to authenticated
  with check ((select public.has_role('organizer')));

drop policy if exists "Organizers update cohorts" on public.cohorts;
create policy "Organizers update cohorts"
  on public.cohorts for update to authenticated
  using ((select public.has_role('organizer')))
  with check ((select public.has_role('organizer')));

drop policy if exists "Organizers delete cohorts" on public.cohorts;
create policy "Organizers delete cohorts"
  on public.cohorts for delete to authenticated
  using ((select public.has_role('organizer')));

drop policy if exists "Organizers insert tracks" on public.tracks;
create policy "Organizers insert tracks"
  on public.tracks for insert to authenticated
  with check ((select public.has_role('organizer')));

drop policy if exists "Organizers update tracks" on public.tracks;
create policy "Organizers update tracks"
  on public.tracks for update to authenticated
  using ((select public.has_role('organizer')))
  with check ((select public.has_role('organizer')));

drop policy if exists "Organizers delete tracks" on public.tracks;
create policy "Organizers delete tracks"
  on public.tracks for delete to authenticated
  using ((select public.has_role('organizer')));

drop policy if exists "Organizers insert sessions" on public.sessions;
create policy "Organizers insert sessions"
  on public.sessions for insert to authenticated
  with check ((select public.has_role('organizer')));

drop policy if exists "Organizers update sessions" on public.sessions;
create policy "Organizers update sessions"
  on public.sessions for update to authenticated
  using ((select public.has_role('organizer')))
  with check ((select public.has_role('organizer')));

drop policy if exists "Organizers delete sessions" on public.sessions;
create policy "Organizers delete sessions"
  on public.sessions for delete to authenticated
  using ((select public.has_role('organizer')));

-- Facilitators may control live state only for tracks assigned to them.
drop policy if exists "Facilitators update assigned session live state" on public.sessions;
create policy "Facilitators update assigned session live state"
  on public.sessions for update to authenticated
  using (
    (select public.has_role('facilitator'))
    and exists (
      select 1
      from public.tracks t
      where t.id = track_id
        and t.facilitator_id = auth.uid()
    )
  )
  with check (
    (select public.has_role('facilitator'))
    and exists (
      select 1
      from public.tracks t
      where t.id = track_id
        and t.facilitator_id = auth.uid()
    )
  );

-- Public credential verification returns only deliberately selected fields.
drop function if exists public.verify_certificate(text);
create or replace function public.verify_certificate(p_code text)
returns table (
  participant_name text,
  cohort_title text,
  track_name text,
  certificate_code text,
  issued_date timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    coalesce(p.full_name, p.email, 'CohortFlow Participant'),
    c.title,
    t.name,
    e.certificate_code,
    e.enrolled_at
  from public.enrollments e
  join public.profiles p on p.id = e.user_id
  join public.cohorts c on c.id = e.cohort_id
  join public.tracks t on t.id = e.track_id
  where e.certificate_code = upper(btrim(p_code))
    and e.certificate_code is not null
  limit 1;
$$;

revoke all on function public.verify_certificate(text) from public;
grant execute on function public.verify_certificate(text) to anon, authenticated;

-- Kept as a public companion RPC for the public certificate viewer.
drop function if exists public.get_public_certificate(text);
create or replace function public.get_public_certificate(p_code text)
returns table (
  participant_name text,
  cohort_title text,
  track_name text,
  certificate_code text,
  completion_date timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    coalesce(p.full_name, p.email, 'CohortFlow Participant'),
    c.title,
    t.name,
    e.certificate_code,
    e.enrolled_at
  from public.enrollments e
  join public.profiles p on p.id = e.user_id
  join public.cohorts c on c.id = e.cohort_id
  join public.tracks t on t.id = e.track_id
  where e.certificate_code = upper(btrim(p_code))
    and e.certificate_code is not null
  limit 1;
$$;

revoke all on function public.get_public_certificate(text) from public;
grant execute on function public.get_public_certificate(text) to anon, authenticated;
