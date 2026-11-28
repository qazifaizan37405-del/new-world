-- NEW WORLD schema. Safe to apply to an existing project: it creates/updates
-- app tables and policies; it does NOT delete auth users or existing app data.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_url text,
  bio text,
  created_at timestamptz not null default now()
);

create table if not exists public.videos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  description text,
  video_url text not null,
  thumbnail_url text,
  views bigint not null default 0 check (views >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.likes (
  user_id uuid not null references public.profiles(id) on delete cascade,
  video_id uuid not null references public.videos(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, video_id)
);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  video_id uuid not null references public.videos(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  content text not null check (char_length(content) between 1 and 3000),
  created_at timestamptz not null default now()
);

create table if not exists public.subscriptions (
  subscriber_id uuid not null references public.profiles(id) on delete cascade,
  channel_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (subscriber_id, channel_id),
  check (subscriber_id <> channel_id)
);

create index if not exists videos_created_at_idx on public.videos(created_at desc);
create index if not exists videos_user_id_idx on public.videos(user_id);
create index if not exists comments_video_created_idx on public.comments(video_id, created_at desc);
create index if not exists likes_video_id_idx on public.likes(video_id);
create index if not exists subscriptions_channel_idx on public.subscriptions(channel_id);

-- Create a profile automatically for new auth users.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data ->> 'display_name',
      new.raw_user_meta_data ->> 'full_name',
      split_part(new.email, '@', 1)
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

-- Backfill profiles for existing Auth users. This does not alter Auth users.
insert into public.profiles (id, display_name)
select id,
       coalesce(raw_user_meta_data ->> 'display_name',
                raw_user_meta_data ->> 'full_name',
                split_part(email, '@', 1))
from auth.users
on conflict (id) do nothing;

alter table public.profiles enable row level security;
alter table public.videos enable row level security;
alter table public.likes enable row level security;
alter table public.comments enable row level security;
alter table public.subscriptions enable row level security;

-- Profiles: public read; owner insert/update only.
drop policy if exists "Profiles are public" on public.profiles;
create policy "Profiles are public" on public.profiles for select using (true);
drop policy if exists "Users insert own profile" on public.profiles;
create policy "Users insert own profile" on public.profiles for insert to authenticated with check (auth.uid() = id);
drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

-- Videos: public read; only owner can create/update/delete.
drop policy if exists "Videos are public" on public.videos;
create policy "Videos are public" on public.videos for select using (true);
drop policy if exists "Owners insert videos" on public.videos;
create policy "Owners insert videos" on public.videos for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Owners update videos" on public.videos;
create policy "Owners update videos" on public.videos for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Owners delete videos" on public.videos;
create policy "Owners delete videos" on public.videos for delete to authenticated using (auth.uid() = user_id);

-- Likes: visible publicly; user can only add/remove their own likes.
drop policy if exists "Likes are public" on public.likes;
create policy "Likes are public" on public.likes for select using (true);
drop policy if exists "Users insert own likes" on public.likes;
create policy "Users insert own likes" on public.likes for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Users delete own likes" on public.likes;
create policy "Users delete own likes" on public.likes for delete to authenticated using (auth.uid() = user_id);

-- Comments: public read; owner can create/edit/delete own comments.
drop policy if exists "Comments are public" on public.comments;
create policy "Comments are public" on public.comments for select using (true);
drop policy if exists "Users insert own comments" on public.comments;
create policy "Users insert own comments" on public.comments for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Users update own comments" on public.comments;
create policy "Users update own comments" on public.comments for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Users delete own comments" on public.comments;
create policy "Users delete own comments" on public.comments for delete to authenticated using (auth.uid() = user_id);

-- Subscriptions: public read; subscriber owns subscribe/unsubscribe rows.
drop policy if exists "Subscriptions are public" on public.subscriptions;
create policy "Subscriptions are public" on public.subscriptions for select using (true);
drop policy if exists "Users create own subscriptions" on public.subscriptions;
create policy "Users create own subscriptions" on public.subscriptions for insert to authenticated with check (auth.uid() = subscriber_id);
drop policy if exists "Users delete own subscriptions" on public.subscriptions;
create policy "Users delete own subscriptions" on public.subscriptions for delete to authenticated using (auth.uid() = subscriber_id);

-- Storage buckets. Public read is intentional; uploads are restricted to the
-- authenticated user's first folder: <auth.uid()>/<filename>.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('videos', 'videos', true, 1073741824, array['video/mp4','video/webm','video/quicktime']),
  ('thumbnails', 'thumbnails', true, 10485760, array['image/jpeg','image/png','image/webp']),
  ('avatars', 'avatars', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = excluded.public;

drop policy if exists "Public can read video assets" on storage.objects;
create policy "Public can read video assets" on storage.objects
for select using (bucket_id in ('videos','thumbnails','avatars'));

drop policy if exists "Users upload own storage folder" on storage.objects;
create policy "Users upload own storage folder" on storage.objects
for insert to authenticated
with check (
  bucket_id in ('videos','thumbnails','avatars')
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Users update own storage folder" on storage.objects;
create policy "Users update own storage folder" on storage.objects
for update to authenticated
using (
  bucket_id in ('videos','thumbnails','avatars')
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id in ('videos','thumbnails','avatars')
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Users delete own storage folder" on storage.objects;
create policy "Users delete own storage folder" on storage.objects
for delete to authenticated
using (
  bucket_id in ('videos','thumbnails','avatars')
  and (storage.foldername(name))[1] = auth.uid()::text
);

grant usage on schema public to anon, authenticated;
grant select on public.profiles, public.videos, public.likes, public.comments, public.subscriptions to anon, authenticated;
grant insert, update on public.profiles to authenticated;
grant insert, update, delete on public.videos to authenticated;
grant insert, delete on public.likes to authenticated;
grant insert, update, delete on public.comments to authenticated;
grant insert, delete on public.subscriptions to authenticated;
