-- 007: Secure admin roles and wallet functions

-- 1. Add role to profiles
alter table public.profiles
add column if not exists role text not null default 'user';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'profiles_role_check'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
    add constraint profiles_role_check
    check (role in ('user', 'admin'));
  end if;
end;
$$;

-- 2. Protect profile roles
create or replace function public.prevent_profile_role_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if auth.uid() is not null then
    if tg_op = 'INSERT' and new.role <> 'user' then
      raise exception 'You cannot assign an admin role';
    end if;

    if tg_op = 'UPDATE' and new.role is distinct from old.role then
      raise exception 'You cannot change your role';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists protect_profile_role on public.profiles;

create trigger protect_profile_role
before insert or update on public.profiles
for each row
execute function public.prevent_profile_role_change();

-- 3. Admin check helper
create or replace function public.is_current_user_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
  );
$$;

revoke all on function public.is_current_user_admin() from public;
grant execute on function public.is_current_user_admin() to authenticated;

-- 4. Request wallet withdrawal
create or replace function public.request_wallet_withdrawal(p_amount numeric)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_balance numeric(12,2);
  v_id uuid;
begin
  if v_user_id is null then
    raise exception 'Please log in first';
  end if;

  if p_amount is null
     or p_amount <= 0
     or p_amount <> round(p_amount, 2) then
    raise exception 'Invalid withdrawal amount';
  end if;

  perform pg_advisory_xact_lock(
    hashtextextended(v_user_id::text, 0)
  );

  select
    coalesce(sum(
      case
        when transaction_type = 'earning'
         and status in ('approved', 'paid')
        then amount
        else 0
      end
    ), 0)
    -
    coalesce(sum(
      case
        when transaction_type = 'withdrawal'
         and status in ('pending', 'approved', 'paid')
        then amount
        else 0
      end
    ), 0)
  into v_balance
  from public.wallet_transactions
  where user_id = v_user_id;

  if p_amount > v_balance then
    raise exception 'Insufficient wallet balance';
  end if;

  insert into public.wallet_transactions (
    user_id,
    amount,
    currency,
    transaction_type,
    description,
    status
  )
  values (
    v_user_id,
    p_amount,
    'USD',
    'withdrawal',
    'Wallet withdrawal request',
    'pending'
  )
  returning id into v_id;

  return v_id;
end;
$$;

-- 5. Admin: list withdrawal requests
create or replace function public.admin_get_withdrawals()
returns table (
  id uuid,
  user_id uuid,
  display_name text,
  email text,
  amount numeric,
  currency text,
  description text,
  status text,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_current_user_admin() then
    raise exception 'Admin permission required';
  end if;

  return query
  select
    wt.id,
    wt.user_id,
    p.display_name,
    au.email::text,
    wt.amount,
    wt.currency,
    wt.description,
    wt.status,
    wt.created_at
  from public.wallet_transactions wt
  left join public.profiles p on p.id = wt.user_id
  left join auth.users au on au.id = wt.user_id
  where wt.transaction_type = 'withdrawal'
  order by wt.created_at desc;
end;
$$;

-- 6. Admin: list users
create or replace function public.admin_get_users()
returns table (
  id uuid,
  display_name text,
  email text,
  role text,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_current_user_admin() then
    raise exception 'Admin permission required';
  end if;

  return query
  select
    p.id,
    p.display_name,
    au.email::text,
    p.role,
    p.created_at
  from public.profiles p
  left join auth.users au on au.id = p.id
  order by p.created_at desc;
end;
$$;

-- 7. Admin: update withdrawal status
create or replace function public.admin_update_withdrawal(
  p_transaction_id uuid,
  p_status text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old_status text;
begin
  if not public.is_current_user_admin() then
    raise exception 'Admin permission required';
  end if;

  if p_status is null
     or p_status not in ('approved', 'rejected', 'paid') then
    raise exception 'Invalid withdrawal status';
  end if;

  select status
  into v_old_status
  from public.wallet_transactions
  where id = p_transaction_id
    and transaction_type = 'withdrawal'
  for update;

  if not found then
    raise exception 'Withdrawal request not found';
  end if;

  if v_old_status = 'pending'
     and p_status in ('approved', 'rejected') then

    update public.wallet_transactions
    set status = p_status
    where id = p_transaction_id;

  elsif v_old_status = 'approved'
        and p_status = 'paid' then

    update public.wallet_transactions
    set status = 'paid'
    where id = p_transaction_id;

  else
    raise exception 'Invalid withdrawal status transition';
  end if;
end;
$$;

-- 8. Restrict RPC execution
revoke all on function public.request_wallet_withdrawal(numeric) from public;
revoke all on function public.admin_get_withdrawals() from public;
revoke all on function public.admin_get_users() from public;
revoke all on function public.admin_update_withdrawal(uuid, text) from public;

grant execute on function public.request_wallet_withdrawal(numeric) to authenticated;
grant execute on function public.admin_get_withdrawals() to authenticated;
grant execute on function public.admin_get_users() to authenticated;
grant execute on function public.admin_update_withdrawal(uuid, text) to authenticated;
