-- Elevora Phase 08 RLS authorization tests.
-- Run via scripts/run-rls-test.sh against a disposable local PostgreSQL DB.
-- These tests emulate Supabase's auth.uid() with request.jwt.claims.

\set ON_ERROR_STOP on

insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data)
values
  ('11111111-1111-1111-1111-111111111111', 'a@example.com', now(), '{"full_name":"Customer A"}'::jsonb),
  ('22222222-2222-2222-2222-222222222222', 'b@example.com', now(), '{"full_name":"Customer B"}'::jsonb),
  ('33333333-3333-3333-3333-333333333333', 'admin@example.com', now(), '{"full_name":"Admin User"}'::jsonb);

update public.profiles set role = 'admin'
where id = '33333333-3333-3333-3333-333333333333';

insert into public.projects (id, slug, name, category, status, locality, summary, image_src, image_alt)
values ('project-rls', 'rls-project', 'RLS Test Project', 'luxury-apartment', 'ready-to-move', 'Gachibowli', 'Test', '/test.jpg', 'Test');

insert into public.properties (id, slug, title, category, status, price_inr, area_sqft, locality, summary, description, image_src, image_alt, construction_status, possession_label, project_id)
values
  ('property-a', 'property-a', 'Property A', 'luxury-apartment', 'available', 10000000, 1000, 'Gachibowli', 'A', 'A', '/a.jpg', 'A', 'ready-to-move', 'Ready', 'project-rls'),
  ('property-b', 'property-b', 'Property B', 'luxury-apartment', 'available', 12000000, 1100, 'Kokapet', 'B', 'B', '/b.jpg', 'B', 'ready-to-move', 'Ready', 'project-rls');

insert into public.floor_plans (id, name, configuration, description, width_ft, depth_ft, levels, bedrooms, bathrooms, carpet_area_sqft, built_up_area_sqft, rooms)
values ('layout-rls', 'RLS Layout', '2 BHK', 'Test', 30, 30, 1, 2, 2, 900, 1000, '[]'::jsonb);

-- Seed one row per private table as Customer A.
begin;
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111"}';
insert into public.wishlists (user_id, property_id) values ('11111111-1111-1111-1111-111111111111', 'property-a');
insert into public.comparisons (user_id, property_id, position) values ('11111111-1111-1111-1111-111111111111', 'property-a', 0);
insert into public.enquiries (user_id, reference, name, email, summary) values ('11111111-1111-1111-1111-111111111111', 'RLS-A-1', 'Customer A', 'a@example.com', 'A private enquiry');
insert into public.bookings (
  user_id, property_id, property_title, preferred_date, reference,
  customer_name, email, phone, time_slot, visitors, visit_type
) values (
  '11111111-1111-1111-1111-111111111111', 'property-a', 'Property A',
  current_date + 7, 'RLS-A-BOOKING', 'Customer A', 'a@example.com',
  '+91 90000 00000', '11:00', 2, 'physical'
);
insert into public.interior_customizations (user_id, property_key, layout_id, wall_color, flooring, furniture_style, lighting) values ('11111111-1111-1111-1111-111111111111', 'property-a', 'layout-rls', 'ivory', 'italian-marble', 'modern', 'morning');
insert into public.emi_calculations (user_id, property_id, property_price, down_payment, loan_amount, annual_rate, tenure_years, monthly_emi, total_interest, total_payment) values ('11111111-1111-1111-1111-111111111111', 'property-a', 10000000, 2000000, 8000000, 8.5, 20, 69000, 8500000, 16500000);
insert into public.recently_viewed (user_id, property_id) values ('11111111-1111-1111-1111-111111111111', 'property-a');
insert into public.notifications (user_id, title, body) values ('11111111-1111-1111-1111-111111111111', 'Private', 'A private notification');
commit;

-- Customer A can read their own rows and profile.
begin;
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111"}';
do $$
declare n integer;
begin
  select count(*) into n from public.wishlists; if n <> 1 then raise exception 'A wishlist count %', n; end if;
  select count(*) into n from public.enquiries; if n <> 1 then raise exception 'A enquiry count %', n; end if;
  select count(*) into n from public.profiles where id = '11111111-1111-1111-1111-111111111111'; if n <> 1 then raise exception 'A profile read failed'; end if;
  select count(*) into n from public.profiles; if n <> 1 then raise exception 'A can see other profiles'; end if;
end $$;
commit;

-- Customer B must not read, update or delete Customer A's private rows.
begin;
set local role authenticated;
set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222"}';
do $$
declare n integer;
begin
  select count(*) into n from public.wishlists; if n <> 0 then raise exception 'B read A wishlist'; end if;
  select count(*) into n from public.comparisons; if n <> 0 then raise exception 'B read A comparison'; end if;
  select count(*) into n from public.enquiries; if n <> 0 then raise exception 'B read A enquiry'; end if;
  select count(*) into n from public.bookings; if n <> 0 then raise exception 'B read A booking'; end if;
  select count(*) into n from public.interior_customizations; if n <> 0 then raise exception 'B read A interior'; end if;
  select count(*) into n from public.emi_calculations; if n <> 0 then raise exception 'B read A emi'; end if;
  select count(*) into n from public.recently_viewed; if n <> 0 then raise exception 'B read A recent'; end if;
  select count(*) into n from public.notifications; if n <> 0 then raise exception 'B read A notification'; end if;
  select count(*) into n from public.profiles where id = '11111111-1111-1111-1111-111111111111'; if n <> 0 then raise exception 'B read A profile'; end if;

  update public.wishlists set property_id = 'property-b' where user_id = '11111111-1111-1111-1111-111111111111';
  get diagnostics n = row_count; if n <> 0 then raise exception 'B updated A wishlist'; end if;

  delete from public.enquiries where user_id = '11111111-1111-1111-1111-111111111111';
  get diagnostics n = row_count; if n <> 0 then raise exception 'B deleted A enquiry'; end if;

  begin
    update public.profiles set role = 'admin' where id = '22222222-2222-2222-2222-222222222222';
    raise exception 'B escalated role';
  exception when insufficient_privilege then
    -- expected: the profiles UPDATE policy forbids role changes
  end;

  begin
    insert into public.wishlists (user_id, property_id) values ('11111111-1111-1111-1111-111111111111', 'property-b');
    raise exception 'B inserted into A wishlist';
  exception when insufficient_privilege then
    -- expected
  end;
end $$;
commit;

-- Admin can read all private rows.
begin;
set local role authenticated;
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333"}';
do $$
declare n integer;
begin
  select count(*) into n from public.wishlists; if n <> 1 then raise exception 'admin wishlist count %', n; end if;
  select count(*) into n from public.enquiries; if n <> 1 then raise exception 'admin enquiry count %', n; end if;
  select count(*) into n from public.profiles; if n <> 3 then raise exception 'admin profile count %', n; end if;
end $$;
commit;

-- Anonymous users can read the public catalogue but not private data.
begin;
set local role anon;
do $$
declare n integer;
begin
  select count(*) into n from public.properties; if n <> 2 then raise exception 'anon catalogue count %', n; end if;
  select count(*) into n from public.wishlists; if n <> 0 then raise exception 'anon read wishlist'; end if;
  select count(*) into n from public.profiles; if n <> 0 then raise exception 'anon read profiles'; end if;
end $$;
commit;

-- A's data is still intact.
begin;
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111"}';
do $$
declare n integer;
begin
  select count(*) into n from public.wishlists; if n <> 1 then raise exception 'A wishlist changed'; end if;
  select count(*) into n from public.enquiries; if n <> 1 then raise exception 'A enquiry changed'; end if;
end $$;
commit;

select 'RLS authorization assertions passed' as result;
