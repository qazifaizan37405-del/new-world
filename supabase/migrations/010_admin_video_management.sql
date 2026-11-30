-- Admin-only video management functions.

create or replace function public.admin_update_video(
  p_video_id uuid,
  p_title text,
  p_description text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_current_user_admin() then
    raise exception 'Admin permission required';
  end if;

  if p_video_id is null
     or p_title is null
     or char_length(btrim(p_title)) < 1
     or char_length(btrim(p_title)) > 120 then
    raise exception 'Video title must be between 1 and 120 characters';
  end if;

  update public.videos
  set title = btrim(p_title),
      description = p_description
  where id = p_video_id;

  if not found then
    raise exception 'Video not found';
  end if;
end;
$$;

create or replace function public.admin_delete_video(
  p_video_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_current_user_admin() then
    raise exception 'Admin permission required';
  end if;

  delete from public.videos
  where id = p_video_id;

  if not found then
    raise exception 'Video not found';
  end if;
end;
$$;

revoke all on function public.admin_update_video(uuid, text, text) from public;
revoke all on function public.admin_delete_video(uuid) from public;

grant execute on function public.admin_update_video(uuid, text, text) to authenticated;
grant execute on function public.admin_delete_video(uuid) to authenticated;

-- Admins may delete video and thumbnail storage objects only.
drop policy if exists "Admins delete video assets" on storage.objects;

create policy "Admins delete video assets"
on storage.objects
for delete
to authenticated
using (
  bucket_id in ('videos', 'thumbnails')
  and public.is_current_user_admin()
);
