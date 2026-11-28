create table if not exists public.video_projects (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text,
  status text not null default 'open'
    check (status in ('open', 'completed', 'published')),
  created_at timestamptz not null default now()
);

create table if not exists public.video_project_members (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.video_projects(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  video_id uuid references public.videos(id) on delete set null,
  earning_percentage numeric(5,2) not null default 0
    check (earning_percentage >= 0 and earning_percentage <= 100),
  created_at timestamptz not null default now(),
  unique (project_id, user_id)
);

create table if not exists public.video_project_revenue (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.video_projects(id) on delete cascade,
  total_amount numeric(12,2) not null check (total_amount > 0),
  currency text not null default 'USD',
  created_at timestamptz not null default now()
);

alter table public.video_projects enable row level security;
alter table public.video_project_members enable row level security;
alter table public.video_project_revenue enable row level security;

create policy "Projects are public"
on public.video_projects for select using (true);

create policy "Users create own projects"
on public.video_projects for insert to authenticated
with check (auth.uid() = creator_id);

create policy "Creators update own projects"
on public.video_projects for update to authenticated
using (auth.uid() = creator_id)
with check (auth.uid() = creator_id);

create policy "Members are public"
on public.video_project_members for select using (true);

create policy "Project creators add members"
on public.video_project_members for insert to authenticated
with check (
  exists (
    select 1 from public.video_projects
    where id = project_id and creator_id = auth.uid()
  )
);

create policy "Project creators read revenue"
on public.video_project_revenue for select to authenticated
using (
  exists (
    select 1 from public.video_projects
    where id = project_id and creator_id = auth.uid()
  )
);

grant select on public.video_projects, public.video_project_members to anon, authenticated;
grant select on public.video_project_revenue to authenticated;
grant insert, update on public.video_projects to authenticated;
grant insert on public.video_project_members to authenticated;
