create table if not exists public.wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  project_id uuid references public.video_projects(id) on delete set null,
  amount numeric(12,2) not null,
  currency text not null default 'USD',
  transaction_type text not null
    check (transaction_type in ('earning', 'withdrawal')),
  description text,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected', 'paid')),
  created_at timestamptz not null default now()
);

alter table public.wallet_transactions enable row level security;

create policy "Users can view own wallet transactions"
on public.wallet_transactions
for select
to authenticated
using (auth.uid() = user_id);

grant select on public.wallet_transactions to authenticated;
