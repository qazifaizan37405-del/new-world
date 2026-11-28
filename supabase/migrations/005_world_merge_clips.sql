create table if not exists public.video_project_clips (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.video_projects(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  video_url text not null,
  title text not null,
  created_at timestamptz not null default now()
);

alter table public.video_project_clips enable row level security;

create policy "Project clips are public"
on public.video_project_clips for select
using (true);

create policy "Project members upload clips"
on public.video_project_clips for insert
to authenticated
with check (
  auth.uid() = user_id
  and exists (
    select 1
    from public.video_project_members m
    where m.project_id = video_project_clips.project_id
      and m.user_id = auth.uid()
  )
);

grant select on public.video_project_clips to anon, authenticated;
grant insert on public.video_project_clips to authenticated;
