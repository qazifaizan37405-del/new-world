alter table public.videos
add column if not exists is_short boolean not null default false;
