#!/usr/bin/env bash
set -euo pipefail

DB_NAME="${ELEVORA_TEST_DB:-elevora_rls_test}"
DB_HOST="${PGHOST:-127.0.0.1}"
DB_USER="${PGUSER:-postgres}"
export PGPASSWORD="${PGPASSWORD:-postgres}"

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

dropdb -h "$DB_HOST" -U "$DB_USER" --if-exists "$DB_NAME"
createdb -h "$DB_HOST" -U "$DB_USER" "$DB_NAME"

psql -h "$DB_HOST" -U "$DB_USER" -d "$DB_NAME" -v ON_ERROR_STOP=1 \
  -f "$ROOT_DIR/supabase/tests/setup-auth-shim.sql" >/tmp/elevora-rls-setup.log
psql -h "$DB_HOST" -U "$DB_USER" -d "$DB_NAME" -v ON_ERROR_STOP=1 \
  -f "$ROOT_DIR/supabase/migrations/20261221190000_elevora_auth_and_inventory.sql" \
  >/tmp/elevora-rls-migration.log
psql -h "$DB_HOST" -U "$DB_USER" -d "$DB_NAME" -v ON_ERROR_STOP=1 \
  -f "$ROOT_DIR/supabase/migrations/20261221200000_elevora_bookings_and_admin.sql" \
  >>/tmp/elevora-rls-migration.log
psql -h "$DB_HOST" -U "$DB_USER" -d "$DB_NAME" -v ON_ERROR_STOP=1 \
  -f "$ROOT_DIR/supabase/tests/rls-authorization.sql" \
  >/tmp/elevora-rls-tests.log
psql -h "$DB_HOST" -U "$DB_USER" -d "$DB_NAME" -v ON_ERROR_STOP=1 \
  -f "$ROOT_DIR/supabase/tests/booking-capacity.sql" \
  >>/tmp/elevora-rls-tests.log

cat /tmp/elevora-rls-tests.log
echo "RLS authorization checks passed."
