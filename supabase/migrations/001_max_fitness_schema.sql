-- MAX FITNESS — Production Supabase Schema, RBAC & Row Level Security
-- Safe, idempotent migration (never drops existing tables or user data).

create extension if not exists "pgcrypto";

-- 1. Enums
do $$ begin
  create type public.app_role as enum ('super_admin', 'gym_owner', 'gym_member');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.plan_code as enum ('owner_monthly', 'member_15d');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.membership_status as enum ('pending_payment', 'active', 'expiring', 'expired', 'cancelled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.payment_status as enum ('created', 'verified', 'failed', 'refunded');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.notification_type as enum (
    'membership_purchased',
    'membership_activated',
    'expiry_reminder_5d',
    'expiry_reminder_1d',
    'membership_expired',
    'membership_renewed',
    'payment_failed'
  );
exception when duplicate_object then null; end $$;

-- 2. Profiles (extends auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  full_name text not null default '',
  phone text,
  role public.app_role not null default 'gym_member',
  avatar_url text,
  active_gym_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Gyms
create table if not exists public.gyms (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 120),
  tagline text not null default '',
  description text not null default '',
  address text not null default '',
  city text not null default '',
  area text not null default '',
  phone text not null default '',
  image_url text,
  amenities jsonb not null default '[]'::jsonb,
  slots jsonb not null default '[]'::jsonb,
  min_monthly_price integer not null default 199 check (min_monthly_price >= 0),
  check_in_code text not null unique default ('MF-' || upper(substr(encode(gen_random_bytes(4), 'hex'), 1, 6))),
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Memberships (strictly activated only by verified server-side payment)
create table if not exists public.memberships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  gym_id uuid references public.gyms (id) on delete set null,
  owner_id uuid references public.profiles (id) on delete set null,
  plan_code public.plan_code not null,
  amount_paise integer not null check (amount_paise > 0),
  currency text not null default 'INR',
  status public.membership_status not null default 'pending_payment',
  started_at timestamptz,
  expires_at timestamptz,
  last_payment_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_memberships_user on public.memberships (user_id);
create index if not exists idx_memberships_gym on public.memberships (gym_id);
create index if not exists idx_memberships_status_expires on public.memberships (status, expires_at);

-- 5. Payments (unique order & payment IDs prevent double-processing)
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete restrict,
  gym_id uuid references public.gyms (id) on delete set null,
  membership_id uuid references public.memberships (id) on delete set null,
  plan_code public.plan_code not null,
  amount_paise integer not null check (amount_paise > 0),
  currency text not null default 'INR',
  razorpay_order_id text not null unique,
  razorpay_payment_id text unique,
  razorpay_signature_verified boolean not null default false,
  status public.payment_status not null default 'created',
  receipt text not null unique,
  failure_reason text,
  metadata jsonb not null default '{}'::jsonb,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_payments_user on public.payments (user_id, created_at desc);
create index if not exists idx_payments_gym on public.payments (gym_id, created_at desc);

-- 6. Webhook Events (idempotency guard against duplicate Razorpay webhooks)
create table if not exists public.webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null default 'razorpay',
  event_id text not null unique,
  event_type text not null,
  payload jsonb not null default '{}'::jsonb,
  processed_at timestamptz not null default now()
);

-- 7. Notifications (dedupe_key prevents duplicate alerts across cron retries)
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  gym_id uuid references public.gyms (id) on delete set null,
  membership_id uuid references public.memberships (id) on delete set null,
  type public.notification_type not null,
  title text not null,
  body text not null,
  channels text[] not null default array['in_app', 'email'],
  dedupe_key text not null unique,
  read_at timestamptz,
  email_sent_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user_unread on public.notifications (user_id, read_at, created_at desc);

-- 8. Audit Logs (immutable append-only trail; written by service role only)
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  actor_role public.app_role,
  action text not null,
  resource_type text not null,
  resource_id text,
  ip_address text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_created on public.audit_logs (created_at desc);
create index if not exists idx_audit_logs_actor on public.audit_logs (actor_id, created_at desc);

-- 9. Helper functions
create or replace function public.current_user_role()
returns public.app_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated before update on public.profiles for each row execute function public.touch_updated_at();

drop trigger if exists trg_gyms_updated on public.gyms;
create trigger trg_gyms_updated before update on public.gyms for each row execute function public.touch_updated_at();

drop trigger if exists trg_memberships_updated on public.memberships;
create trigger trg_memberships_updated before update on public.memberships for each row execute function public.touch_updated_at();

drop trigger if exists trg_payments_updated on public.payments;
create trigger trg_payments_updated before update on public.payments for each row execute function public.touch_updated_at();

-- Safe new-user trigger (never allows self-elevation to super_admin)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role text;
  safe_role public.app_role;
begin
  requested_role := coalesce(new.raw_user_meta_data ->> 'requested_role', 'gym_member');
  if requested_role = 'gym_owner' then
    safe_role := 'gym_owner';
  else
    safe_role := 'gym_member';
  end if;

  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(coalesce(new.email, ''), '@', 1)),
    safe_role
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Automatic subscription expiry transition (service_role only)
create or replace function public.expire_overdue_memberships()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  affected integer;
begin
  update public.memberships
  set status = 'expired'
  where status in ('active', 'expiring')
    and expires_at is not null
    and expires_at <= now();
  get diagnostics affected = row_count;

  update public.memberships
  set status = 'expiring'
  where status = 'active'
    and expires_at is not null
    and expires_at > now()
    and expires_at <= now() + interval '5 days';

  return affected;
end;
$$;

revoke execute on function public.expire_overdue_memberships() from public, anon, authenticated;
grant execute on function public.expire_overdue_memberships() to service_role;

-- 10. Enable Row Level Security (RLS) on every table
alter table public.profiles enable row level security;
alter table public.gyms enable row level security;
alter table public.memberships enable row level security;
alter table public.payments enable row level security;
alter table public.webhook_events enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_logs enable row level security;

-- PROFILES policies
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin" on public.profiles
  for select using (
    auth.uid() = id
    or public.current_user_role() = 'super_admin'
  );

drop policy if exists "profiles_update_own_no_role_change" on public.profiles;
create policy "profiles_update_own_no_role_change" on public.profiles
  for update using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select p.role from public.profiles p where p.id = auth.uid())
  );

drop policy if exists "profiles_admin_all" on public.profiles;
create policy "profiles_admin_all" on public.profiles
  for all using (public.current_user_role() = 'super_admin');

-- GYMS policies
drop policy if exists "gyms_select_published_or_owner_or_admin" on public.gyms;
create policy "gyms_select_published_or_owner_or_admin" on public.gyms
  for select using (
    published = true
    or owner_id = auth.uid()
    or public.current_user_role() = 'super_admin'
  );

drop policy if exists "gyms_owner_insert" on public.gyms;
create policy "gyms_owner_insert" on public.gyms
  for insert with check (
    owner_id = auth.uid()
    and public.current_user_role() in ('gym_owner', 'super_admin')
  );

drop policy if exists "gyms_owner_update_own" on public.gyms;
create policy "gyms_owner_update_own" on public.gyms
  for update using (
    owner_id = auth.uid()
    or public.current_user_role() = 'super_admin'
  )
  with check (
    owner_id = auth.uid()
    or public.current_user_role() = 'super_admin'
  );

drop policy if exists "gyms_owner_delete_own" on public.gyms;
create policy "gyms_owner_delete_own" on public.gyms
  for delete using (
    owner_id = auth.uid()
    or public.current_user_role() = 'super_admin'
  );

-- MEMBERSHIPS policies (clients can read scoped records; writes restricted to server service role / admin)
drop policy if exists "memberships_select_scoped" on public.memberships;
create policy "memberships_select_scoped" on public.memberships
  for select using (
    user_id = auth.uid()
    or owner_id = auth.uid()
    or public.current_user_role() = 'super_admin'
  );

drop policy if exists "memberships_admin_all" on public.memberships;
create policy "memberships_admin_all" on public.memberships
  for all using (public.current_user_role() = 'super_admin');

-- PAYMENTS policies (never allow clients to mark payments verified!)
drop policy if exists "payments_select_scoped" on public.payments;
create policy "payments_select_scoped" on public.payments
  for select using (
    user_id = auth.uid()
    or (
      gym_id is not null
      and exists (select 1 from public.gyms g where g.id = payments.gym_id and g.owner_id = auth.uid())
    )
    or public.current_user_role() = 'super_admin'
  );

drop policy if exists "payments_admin_select" on public.payments;
create policy "payments_admin_select" on public.payments
  for all using (public.current_user_role() = 'super_admin');

-- WEBHOOK EVENTS: locked down strictly to service role / super_admin
drop policy if exists "webhook_events_admin_read" on public.webhook_events;
create policy "webhook_events_admin_read" on public.webhook_events
  for select using (public.current_user_role() = 'super_admin');

-- NOTIFICATIONS policies
drop policy if exists "notifications_select_own_or_admin" on public.notifications;
create policy "notifications_select_own_or_admin" on public.notifications
  for select using (
    user_id = auth.uid()
    or public.current_user_role() = 'super_admin'
  );

drop policy if exists "notifications_mark_own_read" on public.notifications;
create policy "notifications_mark_own_read" on public.notifications
  for update using (user_id = auth.uid())
  with check (user_id = auth.uid());

create or replace function public.enforce_notification_update_scope()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_setting('role', true) is distinct from 'service_role' then
    if new.id is distinct from old.id
      or new.user_id is distinct from old.user_id
      or new.gym_id is distinct from old.gym_id
      or new.membership_id is distinct from old.membership_id
      or new.type is distinct from old.type
      or new.title is distinct from old.title
      or new.body is distinct from old.body
      or new.channels is distinct from old.channels
      or new.dedupe_key is distinct from old.dedupe_key
      or new.email_sent_at is distinct from old.email_sent_at
      or new.created_at is distinct from old.created_at
    then
      raise exception 'Only read_at may be updated on notifications';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_notifications_update_scope on public.notifications;
create trigger trg_notifications_update_scope
  before update on public.notifications
  for each row execute function public.enforce_notification_update_scope();

-- AUDIT LOGS: append-only from service role, read-only for super_admin
drop policy if exists "audit_logs_admin_select" on public.audit_logs;
create policy "audit_logs_admin_select" on public.audit_logs
  for select using (public.current_user_role() = 'super_admin');
