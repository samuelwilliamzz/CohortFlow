-- Public landing-page snapshot for CohortFlow.
-- SECURITY DEFINER reads are scoped to aggregate and public display fields only.

create or replace function public.get_landing_snapshot()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with active_cohorts as (
    select c.*
    from public.cohorts c
    where c.is_active = true
  ),
  cohort_scope as (
    select c.id
    from active_cohorts c
    union
    select c.id
    from public.cohorts c
    where not exists (select 1 from active_cohorts)
    order by id
    limit 1
  ),
  scope_tracks as (
    select t.*
    from public.tracks t
    join cohort_scope cs on cs.id = t.cohort_id
  ),
  scope_enrollments as (
    select e.*
    from public.enrollments e
    join cohort_scope cs on cs.id = e.cohort_id
  ),
  submission_stats as (
    select
      count(*) filter (where s.status = 'approved')::int as approved_deliverables,
      count(*)::int as total_deliverables
    from public.submissions s
  )
  select jsonb_build_object(
    'active_cohort_ids', (
      select coalesce(jsonb_agg(id::text), '[]'::jsonb)
      from active_cohorts
    ),
    'participant_count', (
      select count(*)::int
      from scope_enrollments
    ),
    'track_count', (
      select count(*)::int
      from scope_tracks
    ),
    'credential_count', (
      select count(*)::int
      from scope_enrollments
      where certificate_code is not null
    ),
    'completion_rate', (
      case
        when (select total_deliverables from submission_stats) = 0 then 0
        else round(
          (
            (select approved_deliverables from submission_stats)::numeric
            /
            (select total_deliverables from submission_stats)::numeric
          ) * 100
        )::int
      end
    ),
    'tracks', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', t.id::text,
        'cohort_id', t.cohort_id::text,
        'name', t.name,
        'badge_color', t.badge_color,
        'facilitator_name', coalesce(p.full_name, 'CohortFlow facilitator'),
        'session_count', (
          select count(*)::int
          from public.sessions s
          where s.track_id = t.id
        ),
        'participant_count', (
          select count(*)::int
          from public.enrollments e
          where e.track_id = t.id
        )
      ) order by t.name), '[]'::jsonb)
      from scope_tracks t
      left join public.profiles p on p.id = t.facilitator_id
    )
  );
$$;

revoke all on function public.get_landing_snapshot() from public;
grant execute on function public.get_landing_snapshot() to anon, authenticated;
