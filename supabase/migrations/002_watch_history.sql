create table if not exists public.watch_history (
  user_id uuid not null references public.profiles(id) on delete cascade,
  video_id uuid not null references public.videos(id) on delete cascade,
  watched_at timestamptz not null default now(),
  primary key (user_id, video_id)
);

create index if not exists watch_history_user_watched_idx
on public.watch_history(user_id, watched_at desc);

alter table public.watch_history enable row level security;

create policy "Users read own watch history"
on public.watch_history for select to authenticated
using (auth.uid() = user_id);

create policy "Users add own watch history"
on public.watch_history for insert to authenticated
with check (auth.uid() = user_id);

create policy "Users update own watch history"
on public.watch_history for update to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users delete own watch history"
on public.watch_history for delete to authenticated
using (auth.uid() = user_id);

grant select, insert, update, delete
on public.watch_history to authenticated;
