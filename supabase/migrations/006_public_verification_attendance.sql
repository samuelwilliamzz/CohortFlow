-- Add public credential attendance and issue date fields.

drop function if exists public.verify_certificate(text);
create or replace function public.verify_certificate(p_code text)
returns table (
  participant_name text,
  cohort_title text,
  track_name text,
  certificate_code text,
  issued_date timestamptz,
  attendance_rate numeric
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
    e.enrolled_at,
    case
      when (
        select count(*)
        from public.sessions s
        where s.track_id = e.track_id
      ) = 0 then 0::numeric
      else round((
        (
          select count(*)
          from public.attendance a
          join public.sessions s on s.id = a.session_id
          where a.enrollment_id = e.id
            and s.track_id = e.track_id
        )::numeric
        /
        (
          select count(*)
          from public.sessions s
          where s.track_id = e.track_id
        )::numeric
      ) * 100, 1)
    end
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
