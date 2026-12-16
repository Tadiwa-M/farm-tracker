-- Farm tracker schema for Supabase (Postgres 15+).
-- Run once in the Supabase SQL editor. Safe to read top to bottom:
--   1. roles        who can do what (owner vs worker)
--   2. reference    products, broiler batches, workers
--   3. entries      sales, costs, deaths, pay
--   4. reports      views the owner dashboard reads
--   5. access       row level security policies
-- All money is USD. Sales are cash only (no credit), so there is no balance owed.

-- ---------------------------------------------------------------- 1. roles

create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text not null,
  role         text not null check (role in ('owner', 'worker'))
);

-- Role checks live in a schema the API doesn't expose, so nobody can call
-- them directly; the access rules below still can.
create schema if not exists private;

-- True when the signed-in user is an owner. SECURITY DEFINER so policies on
-- profiles itself can call it without recursing.
create function private.is_owner() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'owner');
$$;

create function private.is_member() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid());
$$;

revoke all on function private.is_owner(), private.is_member() from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.is_owner(), private.is_member() to authenticated;

-- ------------------------------------------------------------ 2. reference

create table public.products (
  id            bigint generated always as identity primary key,
  name          text not null unique,
  unit          text not null,                 -- 'dozen', 'crate', 'bird'
  default_price numeric(10,2) check (default_price >= 0),
  is_livestock  boolean not null default false,  -- true: sold out of batches
  active        boolean not null default true
);

-- One round of broilers, from chicks placed to last bird sold.
create table public.batches (
  id            bigint generated always as identity primary key,
  product_id    bigint not null references public.products (id),
  name          text not null unique,          -- e.g. 'Batch 2027-01'
  placed_on     date not null,
  chicks_placed integer not null check (chicks_placed > 0),
  closed_on     date,
  check (closed_on is null or closed_on >= placed_on)
);

create table public.workers (
  id          bigint generated always as identity primary key,
  name        text not null,
  monthly_pay numeric(10,2) not null check (monthly_pay >= 0),
  started_on  date not null default current_date,
  active      boolean not null default true
);

-- --------------------------------------------------------------- 3. entries

create table public.sales (
  id         bigint generated always as identity primary key,
  sold_on    date not null default current_date,
  product_id bigint not null references public.products (id),
  batch_id   bigint references public.batches (id),
  quantity   numeric(10,2) not null check (quantity > 0),
  unit_price numeric(10,2) not null check (unit_price >= 0),
  buyer      text,
  note       text,
  created_by uuid not null default auth.uid() references auth.users (id),
  created_at timestamptz not null default now()
);

create table public.costs (
  id         bigint generated always as identity primary key,
  spent_on   date not null default current_date,
  category   text not null check (category in (
               'feed', 'chicks', 'vaccines', 'seed', 'fertiliser',
               'chemicals', 'transport', 'fuel', 'equipment', 'other')),
  amount     numeric(10,2) not null check (amount > 0),
  -- Where the cost belongs. Both null = shared farm cost (fuel, repairs).
  -- batch_id set = that broiler batch (and its product).
  product_id bigint references public.products (id),
  batch_id   bigint references public.batches (id),
  note       text,
  created_by uuid not null default auth.uid() references auth.users (id),
  created_at timestamptz not null default now()
);

create table public.deaths (
  id          bigint generated always as identity primary key,
  batch_id    bigint not null references public.batches (id),
  recorded_on date not null default current_date,
  count       integer not null check (count > 0),
  note        text,
  created_by  uuid not null default auth.uid() references auth.users (id),
  created_at  timestamptz not null default now()
);

-- Cash paid to a worker. 'advance' and 'salary' both count toward the month.
create table public.pay_entries (
  id         bigint generated always as identity primary key,
  worker_id  bigint not null references public.workers (id),
  pay_month  date not null check (pay_month = date_trunc('month', pay_month)::date),
  kind       text not null check (kind in ('salary', 'advance')),
  amount     numeric(10,2) not null check (amount > 0),
  paid_on    date not null default current_date,
  note       text,
  created_by uuid not null default auth.uid() references auth.users (id)
);

-- A broiler sale must name its batch; a crop sale must not.
create function public.check_sale_batch() returns trigger
language plpgsql set search_path = public as $$
declare livestock boolean;
begin
  select is_livestock into livestock from products where id = new.product_id;
  if livestock and new.batch_id is null then
    raise exception 'Choose the batch these birds came from';
  end if;
  if not livestock and new.batch_id is not null then
    raise exception 'Only livestock sales belong to a batch';
  end if;
  return new;
end $$;

create trigger sales_batch_check before insert or update on public.sales
  for each row execute function public.check_sale_batch();

create index on public.sales (sold_on);
create index on public.costs (spent_on);
create index on public.deaths (batch_id);
create index on public.pay_entries (pay_month);

-- --------------------------------------------------------------- 4. reports
-- security_invoker makes the views obey the caller's access rules, and each
-- view also checks is_owner(), so a worker reading them gets no rows (they
-- could otherwise total up their own entries).

-- Revenue and direct costs per product per month. Gross profit only: shared
-- costs and wages are not split across products, they show in v_month_summary.
create view public.v_product_month with (security_invoker = true) as
with rev as (
  select date_trunc('month', sold_on)::date as month, product_id,
         sum(quantity * unit_price)::numeric(12,2) as revenue, sum(quantity) as units_sold
  from public.sales group by 1, 2
), cst as (
  select date_trunc('month', c.spent_on)::date as month,
         coalesce(c.product_id, b.product_id) as product_id,
         sum(c.amount) as direct_costs
  from public.costs c left join public.batches b on b.id = c.batch_id
  where c.product_id is not null or c.batch_id is not null
  group by 1, 2
)
select coalesce(r.month, c.month) as month,
       p.id as product_id, p.name as product, p.unit,
       coalesce(r.units_sold, 0)   as units_sold,
       coalesce(r.revenue, 0)      as revenue,
       coalesce(c.direct_costs, 0) as direct_costs,
       coalesce(r.revenue, 0) - coalesce(c.direct_costs, 0) as gross_profit
from rev r
full join cst c on c.month = r.month and c.product_id = r.product_id
join public.products p on p.id = coalesce(r.product_id, c.product_id)
where private.is_owner();

-- Whole-farm result per month: gross profit minus shared costs and wages.
create view public.v_month_summary with (security_invoker = true) as
with months as (
  select date_trunc('month', sold_on)::date as month from public.sales
  union select date_trunc('month', spent_on)::date from public.costs
  union select pay_month from public.pay_entries
), totals as (
  select m.month,
    coalesce((select sum(revenue)      from public.v_product_month v where v.month = m.month), 0) as revenue,
    coalesce((select sum(direct_costs) from public.v_product_month v where v.month = m.month), 0) as direct_costs,
    coalesce((select sum(amount) from public.costs c
              where date_trunc('month', c.spent_on) = m.month
                and c.product_id is null and c.batch_id is null), 0) as shared_costs,
    coalesce((select sum(amount) from public.pay_entries e where e.pay_month = m.month), 0) as wages
  from months m
)
select month, revenue, direct_costs, shared_costs, wages,
       revenue - direct_costs - shared_costs - wages as net_profit
from totals
where private.is_owner();

-- One row per broiler batch: birds left, mortality, money in and out.
create view public.v_batch_summary with (security_invoker = true) as
select b.id, b.name, b.placed_on, b.closed_on, b.chicks_placed,
  coalesce(d.dead, 0) as dead,
  coalesce(s.sold, 0) as sold,
  b.chicks_placed - coalesce(d.dead, 0) - coalesce(s.sold, 0) as alive,
  round(100.0 * coalesce(d.dead, 0) / b.chicks_placed, 1) as mortality_pct,
  coalesce(s.revenue, 0)::numeric(12,2) as revenue,
  coalesce(c.costs, 0)   as costs,
  (coalesce(s.revenue, 0) - coalesce(c.costs, 0))::numeric(12,2) as profit,
  case when coalesce(s.sold, 0) > 0
       then round(coalesce(c.costs, 0) / s.sold, 2) end as cost_per_bird_sold
from public.batches b
left join (select batch_id, sum(count) as dead from public.deaths group by 1) d on d.batch_id = b.id
left join (select batch_id, sum(quantity) as sold, sum(quantity * unit_price) as revenue
           from public.sales where batch_id is not null group by 1) s on s.batch_id = b.id
left join (select batch_id, sum(amount) as costs from public.costs
           where batch_id is not null group by 1) c on c.batch_id = b.id
where private.is_owner();

-- What each active worker is still owed for the current month.
create view public.v_pay_due with (security_invoker = true) as
select w.id as worker_id, w.name, w.monthly_pay,
  coalesce(sum(e.amount), 0) as paid_this_month,
  greatest(w.monthly_pay - coalesce(sum(e.amount), 0), 0) as due
from public.workers w
left join public.pay_entries e
  on e.worker_id = w.id and e.pay_month = date_trunc('month', current_date)::date
where w.active and private.is_owner()
group by w.id, w.name, w.monthly_pay;

-- ---------------------------------------------------------------- 5. access
-- Owners: everything. Workers: read the lists the forms need, add entries,
-- see only their own entries. Workers never see pay or reports.

alter table public.profiles    enable row level security;
alter table public.products    enable row level security;
alter table public.batches     enable row level security;
alter table public.workers     enable row level security;
alter table public.sales       enable row level security;
alter table public.costs       enable row level security;
alter table public.deaths      enable row level security;
alter table public.pay_entries enable row level security;

create policy "read own profile" on public.profiles
  for select using (id = auth.uid() or private.is_owner());
create policy "owner manages profiles" on public.profiles
  for all using (private.is_owner()) with check (private.is_owner());

-- Lists that drive the forms.
create policy "members read products" on public.products for select using (private.is_member());
create policy "owner manages products" on public.products
  for all using (private.is_owner()) with check (private.is_owner());
create policy "members read batches" on public.batches for select using (private.is_member());
create policy "owner manages batches" on public.batches
  for all using (private.is_owner()) with check (private.is_owner());

-- Owner-only tables.
create policy "owner manages workers" on public.workers
  for all using (private.is_owner()) with check (private.is_owner());
create policy "owner manages pay" on public.pay_entries
  for all using (private.is_owner()) with check (private.is_owner());

-- Entries: anyone signed in adds as themselves; workers see their own;
-- only owners change or delete.
do $$
declare t text;
begin
  foreach t in array array['sales', 'costs', 'deaths'] loop
    execute format($f$
      create policy "members add %1$s" on public.%1$I for insert
        with check (private.is_member() and created_by = auth.uid());
      create policy "read %1$s" on public.%1$I for select
        using (private.is_owner() or created_by = auth.uid());
      create policy "owner edits %1$s" on public.%1$I for update
        using (private.is_owner()) with check (private.is_owner());
      create policy "owner deletes %1$s" on public.%1$I for delete
        using (private.is_owner());
    $f$, t);
  end loop;
end $$;

-- ------------------------------------------------------------- starting data

insert into public.products (name, unit, is_livestock) values
  ('Green mealies', 'dozen', false),
  ('Tomatoes',      'crate', false),
  ('Broilers',      'bird',  true);
