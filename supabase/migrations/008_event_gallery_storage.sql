-- CohortFlow event gallery and Storage support.

create table if not exists public.event_highlights (
  id uuid primary key default gen_random_uuid(),
  cohort_id uuid not null references public.cohorts(id) on delete cascade,
  title text not null,
  description text not null default '',
  image_url text not null,
  event_date date,
  created_at timestamptz not null default now()
);

create index if not exists event_highlights_cohort_id_idx
  on public.event_highlights(cohort_id);

alter table public.event_highlights enable row level security;

drop policy if exists "Public read event highlights" on public.event_highlights;
create policy "Public read event highlights"
  on public.event_highlights for select
  to anon, authenticated
  using (true);

drop policy if exists "Organizers manage event highlights" on public.event_highlights;
create policy "Organizers manage event highlights"
  on public.event_highlights for all
  to authenticated
  using (public.has_role('organizer'))
  with check (public.has_role('organizer'));

grant select on public.event_highlights to anon, authenticated;
grant insert (cohort_id, title, description, image_url, event_date)
  on public.event_highlights to authenticated;
grant update (cohort_id, title, description, image_url, event_date)
  on public.event_highlights to authenticated;
grant delete on public.event_highlights to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'event-gallery',
  'event-gallery',
  true,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update
set public = true,
    file_size_limit = 10485760,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

drop policy if exists "Public read event gallery storage" on storage.objects;
create policy "Public read event gallery storage"
  on storage.objects for select
  to public
  using (bucket_id = 'event-gallery');

drop policy if exists "Organizers upload event gallery storage" on storage.objects;
create policy "Organizers upload event gallery storage"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'event-gallery'
    and public.has_role('organizer')
  );

drop policy if exists "Organizers update event gallery storage" on storage.objects;
create policy "Organizers update event gallery storage"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'event-gallery'
    and public.has_role('organizer')
  )
  with check (
    bucket_id = 'event-gallery'
    and public.has_role('organizer')
  );

drop policy if exists "Organizers delete event gallery storage" on storage.objects;
create policy "Organizers delete event gallery storage"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'event-gallery'
    and public.has_role('organizer')
  );
