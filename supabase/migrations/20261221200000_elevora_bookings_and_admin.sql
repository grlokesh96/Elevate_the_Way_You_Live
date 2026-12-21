-- Elevora Phase 09: site-visit booking capacity, integrity and admin support.
-- Run after 20261221190000_elevora_auth_and_inventory.sql.

alter table public.bookings
  add column if not exists reference text,
  add column if not exists customer_name text,
  add column if not exists email text,
  add column if not exists phone text,
  add column if not exists time_slot text,
  add column if not exists visitors integer not null default 1,
  add column if not exists visit_type text not null default 'physical',
  add column if not exists message text not null default '',
  add column if not exists cancelled_at timestamptz,
  add column if not exists rescheduled_from_date date,
  add column if not exists rescheduled_from_slot text,
  add column if not exists updated_at timestamptz not null default now();

update public.bookings
set reference = coalesce(reference, 'ELV-B-LEGACY-' || left(id::text, 8)),
    customer_name = coalesce(customer_name, 'Demo Customer'),
    email = coalesce(email, 'demo.customer@elevora.example'),
    phone = coalesce(phone, '+91 90000 00000'),
    time_slot = coalesce(time_slot, '11:00'),
    visitors = coalesce(visitors, 1),
    visit_type = coalesce(visit_type, 'physical')
where reference is null
   or customer_name is null
   or email is null
   or phone is null
   or time_slot is null;

alter table public.bookings
  alter column reference set not null,
  alter column customer_name set not null,
  alter column email set not null,
  alter column phone set not null,
  alter column time_slot set not null;

do $$ begin
  alter table public.bookings
    add constraint bookings_reference_unique unique (reference);
exception when duplicate_object then null; end $$;

do $$ begin
  alter table public.bookings
    add constraint bookings_visitors_check check (visitors between 1 and 4);
exception when duplicate_object then null; end $$;

do $$ begin
  alter table public.bookings
    add constraint bookings_visit_type_check check (visit_type in ('physical', 'virtual'));
exception when duplicate_object then null; end $$;

do $$ begin
  alter table public.bookings
    add constraint bookings_time_slot_check check (
      time_slot in ('10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00')
    );
exception when duplicate_object then null; end $$;

do $$ begin
  alter table public.bookings
    add constraint bookings_email_check check (position('@' in email) > 1);
exception when duplicate_object then null; end $$;

-- Prevent a customer from holding two active bookings for the same property,
-- date and slot.
create unique index if not exists bookings_active_slot_unique
  on public.bookings (user_id, property_id, preferred_date, time_slot)
  where status <> 'cancelled';

-- Enforce slot capacity at write time. The advisory lock prevents two
-- simultaneous inserts from both seeing the last free place.
create or replace function public.enforce_booking_capacity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  active_count integer;
  lock_key bigint;
begin
  if new.status = 'cancelled' then
    return new;
  end if;

  lock_key := hashtextextended(
    new.property_id || '|' || new.preferred_date::text || '|' || new.time_slot,
    0
  );
  perform pg_advisory_xact_lock(lock_key);

  select count(*) into active_count
  from public.bookings
  where property_id = new.property_id
    and preferred_date = new.preferred_date
    and time_slot = new.time_slot
    and status <> 'cancelled'
    and id <> new.id;

  if active_count >= 3 then
    raise exception 'This time slot is full. Choose another slot.'
      using errcode = '23514';
  end if;

  return new;
end;
$$;

drop trigger if exists bookings_enforce_capacity on public.bookings;
create trigger bookings_enforce_capacity
  before insert or update of property_id, preferred_date, time_slot, status
  on public.bookings
  for each row execute function public.enforce_booking_capacity();

-- Maintain updated_at on Phase 09 booking changes.
drop trigger if exists bookings_set_updated_at on public.bookings;
create trigger bookings_set_updated_at
  before update on public.bookings
  for each row execute function public.set_updated_at();

-- Helpful indexes for admin filters.
create index if not exists bookings_date_slot_idx
  on public.bookings (preferred_date, time_slot, status);
create index if not exists bookings_property_status_idx
  on public.bookings (property_id, status);
create index if not exists bookings_reference_idx
  on public.bookings (reference);

-- Customers can read and manage their own bookings; admins can manage all.
drop policy if exists "Booking owner" on public.bookings;
create policy "Booking owner" on public.bookings for all
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

-- Ensure customers cannot change their role or another user's profile.
-- (Repeated here for idempotent Phase 09 application.)
drop policy if exists "Profiles update own" on public.profiles;
create policy "Profiles update own" on public.profiles for update
  using (id = auth.uid() or public.is_admin())
  with check (
    (id = auth.uid() and role = public.current_user_role())
    or public.is_admin()
  );

-- Public slot counts without exposing other customers' booking rows.
create or replace function public.get_slot_availability(
  p_property_id text,
  p_date date
)
returns table (time_slot text, booked bigint)
language sql
stable
security definer
set search_path = public
as $$
  select b.time_slot, count(*)
  from public.bookings b
  where b.property_id = p_property_id
    and b.preferred_date = p_date
    and b.status <> 'cancelled'
  group by b.time_slot;
$$;

revoke all on function public.get_slot_availability(text, date) from public;
grant execute on function public.get_slot_availability(text, date) to anon, authenticated;
