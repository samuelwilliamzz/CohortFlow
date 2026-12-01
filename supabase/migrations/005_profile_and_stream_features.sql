-- CohortFlow profile and live-stream support.

alter table public.sessions
  add column if not exists stream_url text;

alter table public.profiles
  add column if not exists phone text,
  add column if not exists organization text,
  add column if not exists bio text,
  add column if not exists linkedin_url text,
  add column if not exists portfolio_url text;

drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile"
  on public.profiles for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

grant select on public.profiles to authenticated;
grant update (full_name, phone, organization, bio, linkedin_url, portfolio_url)
  on public.profiles to authenticated;

drop policy if exists "Staff update assigned track session streams" on public.sessions;
create policy "Staff update assigned track session streams"
  on public.sessions for update to authenticated
  using (
    public.has_role('organizer')
    or (
      public.has_role('facilitator')
      and exists (
        select 1
        from public.tracks t
        where t.id = track_id
          and t.facilitator_id = auth.uid()
      )
    )
  )
  with check (
    public.has_role('organizer')
    or (
      public.has_role('facilitator')
      and exists (
        select 1
        from public.tracks t
        where t.id = track_id
          and t.facilitator_id = auth.uid()
      )
    )
  );

grant select on public.cohorts, public.tracks, public.sessions,
  public.enrollments, public.attendance, public.submissions to authenticated;
grant update (stream_url) on public.sessions to authenticated;
