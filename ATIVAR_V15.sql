begin;
create table if not exists public.nd_plan(
 id uuid primary key default gen_random_uuid(),
 household_id uuid not null references public.households(id) on delete cascade,
 user_id uuid not null default auth.uid() references auth.users(id),
 kind text not null check(kind in ('goal','deposit','card','bill','limit','private','avatar','settle')),
 shared boolean not null default false,
 info jsonb not null check(jsonb_typeof(info)='object' and octet_length(info::text)<150000),
 created_at timestamptz not null default now(),
 check(not shared or kind in ('goal','deposit','avatar','settle'))
);
create index if not exists nd_plan_house on public.nd_plan(household_id);
create unique index if not exists nd_budget_unique on public.nd_plan(household_id,user_id,(info->>'cat')) where kind='limit';
alter table public.nd_plan enable row level security;
revoke all on public.nd_plan from public,anon,authenticated;
grant select,insert,delete on public.nd_plan to authenticated;
grant update(info) on public.nd_plan to authenticated;
drop policy if exists plan_view on public.nd_plan;
create policy plan_view on public.nd_plan for select to authenticated using (
 (shared or user_id=auth.uid()) and exists(select 1 from public.household_members h where h.household_id=nd_plan.household_id and h.user_id=auth.uid()));
drop policy if exists plan_owner on public.nd_plan;
create policy plan_owner on public.nd_plan for all to authenticated using (
 user_id=auth.uid() and exists(select 1 from public.household_members h where h.household_id=nd_plan.household_id and h.user_id=auth.uid()))
 with check(user_id=auth.uid() and exists(select 1 from public.household_members h where h.household_id=nd_plan.household_id and h.user_id=auth.uid()));
alter table public.expenses add column if not exists nd_ref text, add column if not exists nd_split jsonb;
create unique index if not exists nd_payment_once on public.expenses(household_id,author_id,nd_ref) where nd_ref is not null;
notify pgrst,'reload schema';
commit;
