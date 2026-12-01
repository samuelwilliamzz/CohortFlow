-- Multi-photo support for CohortFlow event highlights.

create table if not exists public.event_gallery_photos (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.event_highlights(id) on delete cascade,
  image_url text not null,
  caption text not null default '',
  sort_order integer not null default 0,
  storage_path text,
  created_at timestamptz not null default now(),
  unique (event_id, sort_order)
);

create index if not exists event_gallery_photos_event_idx
  on public.event_gallery_photos(event_id, sort_order);

alter table public.event_gallery_photos enable row level security;

drop policy if exists "Public read event gallery photos" on public.event_gallery_photos;
create policy "Public read event gallery photos"
  on public.event_gallery_photos for select
  to anon, authenticated
  using (true);

drop policy if exists "Staff manage event gallery photos" on public.event_gallery_photos;
create policy "Staff manage event gallery photos"
  on public.event_gallery_photos for all
  to authenticated
  using (
    public.has_role('organizer')
    or public.has_role('facilitator')
  )
  with check (
    public.has_role('organizer')
    or public.has_role('facilitator')
  );

grant select on public.event_gallery_photos to anon, authenticated;
grant insert (event_id, image_url, caption, sort_order, storage_path)
  on public.event_gallery_photos to authenticated;
grant update (image_url, caption, sort_order, storage_path)
  on public.event_gallery_photos to authenticated;
grant delete on public.event_gallery_photos to authenticated;
