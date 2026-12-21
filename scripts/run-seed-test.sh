#!/usr/bin/env bash
set -euo pipefail

DB_NAME="${ELEVORA_SEED_DB:-elevora_seed_test}"
DB_HOST="${PGHOST:-127.0.0.1}"
DB_USER="${PGUSER:-postgres}"
export PGPASSWORD="${PGPASSWORD:-postgres}"

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

dropdb -h "$DB_HOST" -U "$DB_USER" --if-exists "$DB_NAME"
createdb -h "$DB_HOST" -U "$DB_USER" "$DB_NAME"

psql -h "$DB_HOST" -U "$DB_USER" -d "$DB_NAME" -v ON_ERROR_STOP=1 \
  -f "$ROOT_DIR/supabase/tests/setup-auth-shim.sql" >/tmp/elevora-seed-setup.log
psql -h "$DB_HOST" -U "$DB_USER" -d "$DB_NAME" -v ON_ERROR_STOP=1 \
  -f "$ROOT_DIR/supabase/migrations/20261221190000_elevora_auth_and_inventory.sql" \
  >/tmp/elevora-seed-migration.log
psql -h "$DB_HOST" -U "$DB_USER" -d "$DB_NAME" -v ON_ERROR_STOP=1 \
  -f "$ROOT_DIR/supabase/migrations/20261221200000_elevora_bookings_and_admin.sql" \
  >>/tmp/elevora-seed-migration.log
psql -h "$DB_HOST" -U "$DB_USER" -d "$DB_NAME" -v ON_ERROR_STOP=1 \
  -f "$ROOT_DIR/supabase/seed.sql" >/tmp/elevora-seed.log

psql -h "$DB_HOST" -U "$DB_USER" -d "$DB_NAME" -Atc "
select 'properties=' || count(*) from public.properties;
select 'property_images=' || count(*) from public.property_images;
select 'projects=' || count(*) from public.projects;
select 'apartments=' || count(*) from public.apartments;
select 'floor_plans=' || count(*) from public.floor_plans;
select 'virtual_tours=' || count(*) from public.virtual_tours;
select 'room_hotspots=' || count(*) from public.room_hotspots;
select 'bookings=' || count(*) from public.bookings;
"
echo "Seed validation passed."
