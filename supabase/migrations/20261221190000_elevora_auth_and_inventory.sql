-- Elevora Phase 08: auth, profiles, inventory and customer data.
-- Run with Supabase CLI (`supabase db push`) or psql against a Supabase
-- PostgreSQL database. Local demo mode does not require this migration.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Enums and helper functions
-- ---------------------------------------------------------------------------

do $$ begin
  create type public.user_role as enum ('customer', 'admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.property_category as enum (
    'luxury-apartment', 'premium-villa', 'gated-community',
    'residential-plot', 'commercial-property', 'penthouse'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.listing_status as enum ('available', 'under-offer', 'sold');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.project_status as enum (
    'planned', 'under-construction', 'ready-to-move'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.unit_status as enum (
    'available', 'reserved', 'sold', 'unavailable'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.enquiry_status as enum (
    'local', 'new', 'in-progress', 'closed'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.booking_status as enum (
    'requested', 'confirmed', 'cancelled', 'completed'
  );
exception when duplicate_object then null; end $$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Core catalogue tables
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique check (position('@' in email) > 1),
  full_name text not null check (char_length(full_name) between 2 and 80),
  phone text,
  avatar_url text,
  role public.user_role not null default 'customer',
  email_verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- security definer so RLS policies can check the caller's role without
-- recursing through the profiles policy.
create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.current_user_role() = 'admin', false);
$$;

create table if not exists public.projects (
  id text primary key,
  slug text not null unique,
  name text not null,
  category public.property_category not null,
  status public.project_status not null,
  locality text not null,
  city text not null default 'Hyderabad',
  state text not null default 'Telangana',
  country text not null default 'India',
  postal_code text,
  latitude double precision,
  longitude double precision,
  summary text not null,
  image_src text not null,
  image_alt text not null,
  is_demo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.properties (
  id text primary key,
  slug text not null unique,
  title text not null,
  category public.property_category not null,
  status public.listing_status not null,
  price_inr bigint not null check (price_inr >= 0),
  area_sqft integer not null check (area_sqft > 0),
  bedrooms integer check (bedrooms is null or bedrooms >= 0),
  bathrooms integer check (bathrooms is null or bathrooms >= 0),
  locality text not null,
  city text not null default 'Hyderabad',
  state text not null default 'Telangana',
  country text not null default 'India',
  postal_code text,
  latitude double precision,
  longitude double precision,
  summary text not null,
  description text not null,
  image_src text not null,
  image_alt text not null,
  gallery jsonb not null default '[]'::jsonb,
  features jsonb not null default '[]'::jsonb,
  construction_status public.project_status not null,
  possession_date date,
  possession_label text not null,
  project_id text references public.projects(id) on delete set null,
  unit_id text,
  featured boolean not null default false,
  is_demo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.property_images (
  id text primary key,
  property_id text not null references public.properties(id) on delete cascade,
  src text not null,
  alt text not null,
  position integer not null default 0 check (position >= 0),
  is_primary boolean not null default false,
  is_demo boolean not null default true,
  created_at timestamptz not null default now(),
  unique (property_id, position)
);

create table if not exists public.towers (
  id text primary key,
  project_id text not null references public.projects(id) on delete cascade,
  name text not null,
  total_floors integer not null check (total_floors between 1 and 100),
  position_x double precision not null default 0,
  position_y double precision not null default 0,
  is_demo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.floors (
  id text primary key,
  tower_id text not null references public.towers(id) on delete cascade,
  level integer not null check (level >= 0),
  label text not null,
  is_demo boolean not null default true,
  created_at timestamptz not null default now(),
  unique (tower_id, level)
);

create table if not exists public.apartments (
  id text primary key,
  project_id text not null references public.projects(id) on delete cascade,
  tower_id text references public.towers(id) on delete set null,
  floor_id text references public.floors(id) on delete set null,
  property_id text references public.properties(id) on delete set null,
  unit_number text not null,
  tower_code text not null check (tower_code in ('A', 'B', 'C')),
  floor_number integer not null check (floor_number >= 0),
  sequence integer not null check (sequence between 1 and 4),
  configuration text not null,
  bedrooms integer not null check (bedrooms >= 0),
  bathrooms integer not null check (bathrooms >= 0),
  carpet_area_sqft integer not null check (carpet_area_sqft > 0),
  built_up_area_sqft integer not null check (built_up_area_sqft >= carpet_area_sqft),
  facing text not null,
  price_inr bigint not null check (price_inr >= 0),
  status public.unit_status not null default 'available',
  is_demo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tower_id, floor_number, sequence)
);

create table if not exists public.floor_plans (
  id text primary key,
  name text not null,
  configuration text not null,
  description text not null,
  width_ft numeric(8,2) not null check (width_ft > 0),
  depth_ft numeric(8,2) not null check (depth_ft > 0),
  levels integer not null check (levels in (1, 2)),
  bedrooms integer not null check (bedrooms >= 0),
  bathrooms integer not null check (bathrooms >= 0),
  carpet_area_sqft numeric(10,2) not null check (carpet_area_sqft > 0),
  built_up_area_sqft numeric(10,2) not null,
  rooms jsonb not null,
  doors jsonb not null default '[]'::jsonb,
  windows jsonb not null default '[]'::jsonb,
  is_demo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.amenities (
  id text primary key,
  name text not null unique
);

create table if not exists public.property_amenities (
  property_id text not null references public.properties(id) on delete cascade,
  amenity_id text not null references public.amenities(id) on delete cascade,
  primary key (property_id, amenity_id)
);

create table if not exists public.virtual_tours (
  id text primary key,
  property_id text references public.properties(id) on delete cascade,
  layout_id text not null references public.floor_plans(id) on delete cascade,
  name text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.room_hotspots (
  id text primary key,
  virtual_tour_id text not null references public.virtual_tours(id) on delete cascade,
  from_room_id text not null,
  to_room_id text not null,
  label text not null,
  position_x double precision not null,
  position_y double precision not null,
  position_z double precision not null,
  level integer not null default 0 check (level in (0, 1)),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Customer-owned tables
-- ---------------------------------------------------------------------------

create table if not exists public.wishlists (
  user_id uuid not null references public.profiles(id) on delete cascade,
  property_id text not null references public.properties(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, property_id)
);

create table if not exists public.comparisons (
  user_id uuid not null references public.profiles(id) on delete cascade,
  property_id text not null references public.properties(id) on delete cascade,
  position integer not null default 0 check (position between 0 and 3),
  created_at timestamptz not null default now(),
  primary key (user_id, property_id)
);

create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  reference text not null unique,
  name text not null,
  email text not null check (position('@' in email) > 1),
  summary text not null,
  status public.enquiry_status not null default 'new',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  property_id text not null references public.properties(id) on delete restrict,
  property_title text not null,
  preferred_date date not null,
  status public.booking_status not null default 'requested',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.interior_customizations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  property_key text not null,
  layout_id text not null references public.floor_plans(id) on delete cascade,
  wall_color text not null,
  flooring text not null,
  furniture_style text not null,
  lighting text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, property_key, layout_id)
);

create table if not exists public.emi_calculations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  property_id text references public.properties(id) on delete set null,
  property_price numeric(14,2) not null check (property_price >= 0),
  down_payment numeric(14,2) not null check (down_payment >= 0),
  loan_amount numeric(14,2) not null check (loan_amount >= 0),
  annual_rate numeric(6,3) not null check (annual_rate >= 0),
  tenure_years integer not null check (tenure_years between 1 and 40),
  monthly_emi numeric(14,2) not null,
  total_interest numeric(14,2) not null,
  total_payment numeric(14,2) not null,
  created_at timestamptz not null default now()
);

create table if not exists public.recently_viewed (
  user_id uuid not null references public.profiles(id) on delete cascade,
  property_id text not null references public.properties(id) on delete cascade,
  context text not null default 'view',
  viewed_at timestamptz not null default now(),
  primary key (user_id, property_id)
);

create table if not exists public.testimonials (
  id text primary key,
  quote text not null,
  name text not null,
  context text not null,
  is_published boolean not null default true,
  is_demo boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------

create index if not exists projects_slug_idx on public.projects (slug);
create index if not exists properties_slug_idx on public.properties (slug);
create index if not exists property_images_property_idx on public.property_images (property_id);
create index if not exists properties_project_idx on public.properties (project_id);
create index if not exists properties_filter_idx on public.properties (locality, category, construction_status);
create index if not exists properties_price_idx on public.properties (price_inr);
create index if not exists properties_featured_idx on public.properties (featured);
create index if not exists towers_project_idx on public.towers (project_id);
create index if not exists floors_tower_idx on public.floors (tower_id);
create index if not exists apartments_project_idx on public.apartments (project_id);
create index if not exists apartments_tower_floor_idx on public.apartments (tower_id, floor_number, sequence);
create index if not exists apartments_status_idx on public.apartments (status);
create index if not exists property_amenities_amenity_idx on public.property_amenities (amenity_id);
create index if not exists virtual_tours_property_idx on public.virtual_tours (property_id);
create index if not exists room_hotspots_tour_idx on public.room_hotspots (virtual_tour_id);
create index if not exists wishlists_user_idx on public.wishlists (user_id);
create index if not exists comparisons_user_idx on public.comparisons (user_id);
create index if not exists enquiries_user_idx on public.enquiries (user_id, created_at desc);
create index if not exists bookings_user_idx on public.bookings (user_id, created_at desc);
create index if not exists interior_user_idx on public.interior_customizations (user_id);
create index if not exists emi_user_idx on public.emi_calculations (user_id, created_at desc);
create index if not exists recent_user_idx on public.recently_viewed (user_id, viewed_at desc);
create index if not exists notifications_user_idx on public.notifications (user_id, read_at);

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists projects_set_updated_at on public.projects;
create trigger projects_set_updated_at before update on public.projects
  for each row execute function public.set_updated_at();

drop trigger if exists properties_set_updated_at on public.properties;
create trigger properties_set_updated_at before update on public.properties
  for each row execute function public.set_updated_at();

drop trigger if exists towers_set_updated_at on public.towers;
create trigger towers_set_updated_at before update on public.towers
  for each row execute function public.set_updated_at();

drop trigger if exists apartments_set_updated_at on public.apartments;
create trigger apartments_set_updated_at before update on public.apartments
  for each row execute function public.set_updated_at();

drop trigger if exists floor_plans_set_updated_at on public.floor_plans;
create trigger floor_plans_set_updated_at before update on public.floor_plans
  for each row execute function public.set_updated_at();

drop trigger if exists enquiries_set_updated_at on public.enquiries;
create trigger enquiries_set_updated_at before update on public.enquiries
  for each row execute function public.set_updated_at();

drop trigger if exists bookings_set_updated_at on public.bookings;
create trigger bookings_set_updated_at before update on public.bookings
  for each row execute function public.set_updated_at();

drop trigger if exists interior_set_updated_at on public.interior_customizations;
create trigger interior_set_updated_at before update on public.interior_customizations
  for each row execute function public.set_updated_at();

-- Create a profile row when a Supabase Auth user is created.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, phone, email_verified)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data->>'phone',
    new.email_confirmed_at is not null
  )
  on conflict (id) do update
    set email = excluded.email,
        email_verified = excluded.email_verified,
        updated_at = now();
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.properties enable row level security;
alter table public.property_images enable row level security;
alter table public.projects enable row level security;
alter table public.towers enable row level security;
alter table public.floors enable row level security;
alter table public.apartments enable row level security;
alter table public.floor_plans enable row level security;
alter table public.amenities enable row level security;
alter table public.property_amenities enable row level security;
alter table public.virtual_tours enable row level security;
alter table public.room_hotspots enable row level security;
alter table public.wishlists enable row level security;
alter table public.comparisons enable row level security;
alter table public.enquiries enable row level security;
alter table public.bookings enable row level security;
alter table public.interior_customizations enable row level security;
alter table public.emi_calculations enable row level security;
alter table public.recently_viewed enable row level security;
alter table public.testimonials enable row level security;
alter table public.notifications enable row level security;

-- Public catalogue reads. Admin writes.
drop policy if exists "Public catalogue read" on public.properties;
create policy "Public catalogue read" on public.properties for select using (true);
drop policy if exists "Admin catalogue write" on public.properties;
create policy "Admin catalogue write" on public.properties for all
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public property images read" on public.property_images;
create policy "Public property images read" on public.property_images for select using (true);
drop policy if exists "Admin property images write" on public.property_images;
create policy "Admin property images write" on public.property_images for all
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public projects read" on public.projects;
create policy "Public projects read" on public.projects for select using (true);
drop policy if exists "Admin projects write" on public.projects;
create policy "Admin projects write" on public.projects for all
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public towers read" on public.towers;
create policy "Public towers read" on public.towers for select using (true);
drop policy if exists "Admin towers write" on public.towers;
create policy "Admin towers write" on public.towers for all
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public floors read" on public.floors;
create policy "Public floors read" on public.floors for select using (true);
drop policy if exists "Admin floors write" on public.floors;
create policy "Admin floors write" on public.floors for all
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public apartments read" on public.apartments;
create policy "Public apartments read" on public.apartments for select using (true);
drop policy if exists "Admin apartments write" on public.apartments;
create policy "Admin apartments write" on public.apartments for all
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public floor plans read" on public.floor_plans;
create policy "Public floor plans read" on public.floor_plans for select using (true);
drop policy if exists "Admin floor plans write" on public.floor_plans;
create policy "Admin floor plans write" on public.floor_plans for all
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public amenities read" on public.amenities;
create policy "Public amenities read" on public.amenities for select using (true);
drop policy if exists "Admin amenities write" on public.amenities;
create policy "Admin amenities write" on public.amenities for all
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public property amenities read" on public.property_amenities;
create policy "Public property amenities read" on public.property_amenities for select using (true);
drop policy if exists "Admin property amenities write" on public.property_amenities;
create policy "Admin property amenities write" on public.property_amenities for all
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public virtual tours read" on public.virtual_tours;
create policy "Public virtual tours read" on public.virtual_tours for select using (true);
drop policy if exists "Admin virtual tours write" on public.virtual_tours;
create policy "Admin virtual tours write" on public.virtual_tours for all
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public room hotspots read" on public.room_hotspots;
create policy "Public room hotspots read" on public.room_hotspots for select using (true);
drop policy if exists "Admin room hotspots write" on public.room_hotspots;
create policy "Admin room hotspots write" on public.room_hotspots for all
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Published testimonials read" on public.testimonials;
create policy "Published testimonials read" on public.testimonials for select
  using (is_published = true or public.is_admin());
drop policy if exists "Admin testimonials write" on public.testimonials;
create policy "Admin testimonials write" on public.testimonials for all
  using (public.is_admin()) with check (public.is_admin());

-- Profiles: users see and edit only their own row; admins can read all.
drop policy if exists "Profiles select own or admin" on public.profiles;
create policy "Profiles select own or admin" on public.profiles for select
  using (id = auth.uid() or public.is_admin());
drop policy if exists "Profiles insert own" on public.profiles;
create policy "Profiles insert own" on public.profiles for insert
  with check (id = auth.uid() and role = 'customer');
drop policy if exists "Profiles update own" on public.profiles;
create policy "Profiles update own" on public.profiles for update
  using (id = auth.uid() or public.is_admin())
  with check (
    (id = auth.uid() and role = public.current_user_role())
    or public.is_admin()
  );
drop policy if exists "Profiles delete admin" on public.profiles;
create policy "Profiles delete admin" on public.profiles for delete
  using (public.is_admin());

-- Owner CRUD macro, repeated for each customer-owned table.
drop policy if exists "Wishlist owner" on public.wishlists;
create policy "Wishlist owner" on public.wishlists for all
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid());

drop policy if exists "Comparison owner" on public.comparisons;
create policy "Comparison owner" on public.comparisons for all
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid());

drop policy if exists "Enquiry owner" on public.enquiries;
create policy "Enquiry owner" on public.enquiries for all
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid());

drop policy if exists "Booking owner" on public.bookings;
create policy "Booking owner" on public.bookings for all
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid());

drop policy if exists "Interior owner" on public.interior_customizations;
create policy "Interior owner" on public.interior_customizations for all
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid());

drop policy if exists "EMI owner" on public.emi_calculations;
create policy "EMI owner" on public.emi_calculations for all
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid());

drop policy if exists "Recent owner" on public.recently_viewed;
create policy "Recent owner" on public.recently_viewed for all
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid());

drop policy if exists "Notification owner" on public.notifications;
create policy "Notification owner" on public.notifications for all
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Helpful grants. Supabase anon/authenticated roles execute RLS-checked SQL.
-- ---------------------------------------------------------------------------

grant usage on schema public to anon, authenticated;
grant select on all tables in schema public to anon;
grant select on public.properties, public.projects, public.towers, public.floors,
  public.apartments, public.floor_plans, public.amenities,
  public.property_amenities, public.virtual_tours, public.room_hotspots,
  public.testimonials to anon, authenticated;
grant select, insert, update, delete on public.profiles, public.wishlists,
  public.comparisons, public.enquiries, public.bookings,
  public.interior_customizations, public.emi_calculations,
  public.recently_viewed, public.notifications to authenticated;
