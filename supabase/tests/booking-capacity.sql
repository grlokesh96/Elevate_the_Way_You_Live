-- Phase 09 booking capacity and authorization tests.
\set ON_ERROR_STOP on

insert into public.bookings (
  id, user_id, property_id, property_title, preferred_date, reference,
  customer_name, email, phone, time_slot, visitors, visit_type, status
) values
  ('aaaaaaaa-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'property-a', 'Property A', current_date + 10, 'ELV-B-001', 'Customer A', 'a@example.com', '+91 90000 00000', '10:00', 2, 'physical', 'requested'),
  ('aaaaaaaa-0000-0000-0000-000000000002', '22222222-2222-2222-2222-222222222222', 'property-a', 'Property A', current_date + 10, 'ELV-B-002', 'Customer B', 'b@example.com', '+91 90000 00000', '10:00', 1, 'virtual', 'requested'),
  ('aaaaaaaa-0000-0000-0000-000000000003', '33333333-3333-3333-3333-333333333333', 'property-a', 'Property A', current_date + 10, 'ELV-B-003', 'Admin User', 'admin@example.com', '+91 90000 00000', '10:00', 2, 'physical', 'confirmed');

-- A fourth active booking in the same slot must be rejected.
do $$
begin
  begin
    insert into public.bookings (
      id, user_id, property_id, property_title, preferred_date, reference,
      customer_name, email, phone, time_slot, visitors, visit_type, status
    ) values (
      'aaaaaaaa-0000-0000-0000-000000000004',
      '11111111-1111-1111-1111-111111111111',
      'property-a', 'Property A', current_date + 10, 'ELV-B-004',
      'Customer A', 'a@example.com', '+91 90000 00000', '10:00', 1,
      'physical', 'requested'
    );
    raise exception 'capacity check did not reject the fourth booking';
  exception when check_violation then
    -- expected
  end;
end $$;

-- Cancelling frees capacity for another booking.
update public.bookings set status = 'cancelled', cancelled_at = now()
where id = 'aaaaaaaa-0000-0000-0000-000000000001';

insert into public.bookings (
  id, user_id, property_id, property_title, preferred_date, reference,
  customer_name, email, phone, time_slot, visitors, visit_type, status
) values (
  'aaaaaaaa-0000-0000-0000-000000000005',
  '11111111-1111-1111-1111-111111111111',
  'property-a', 'Property A', current_date + 10, 'ELV-B-005',
  'Customer A', 'a@example.com', '+91 90000 00000', '10:00', 1,
  'physical', 'requested'
);

-- Free another place so the duplicate is rejected by the unique constraint
-- rather than the capacity trigger.
update public.bookings set status = 'cancelled', cancelled_at = now()
where id = 'aaaaaaaa-0000-0000-0000-000000000003';

-- Duplicate active booking for the same customer/property/date/slot is rejected.
do $$
begin
  begin
    insert into public.bookings (
      id, user_id, property_id, property_title, preferred_date, reference,
      customer_name, email, phone, time_slot, visitors, visit_type, status
    ) values (
      'aaaaaaaa-0000-0000-0000-000000000006',
      '22222222-2222-2222-2222-222222222222',
      'property-a', 'Property A', current_date + 10, 'ELV-B-006',
      'Customer B', 'b@example.com', '+91 90000 00000', '10:00', 1,
      'physical', 'requested'
    );
    raise exception 'duplicate active booking was not rejected';
  exception when unique_violation then
    -- expected
  end;
end $$;

-- Customer B cannot update Customer A's booking.
begin;
set local role authenticated;
set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222"}';
do $$
declare n integer;
begin
  update public.bookings set status = 'confirmed'
  where id = 'aaaaaaaa-0000-0000-0000-000000000005';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'B updated A booking'; end if;
end $$;
commit;

-- Admin can update any booking.
begin;
set local role authenticated;
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333"}';
do $$
declare n integer;
begin
  update public.bookings set status = 'confirmed'
  where id = 'aaaaaaaa-0000-0000-0000-000000000005';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'Admin could not update booking'; end if;
end $$;
commit;

select 'Booking capacity and authorization assertions passed' as result;
