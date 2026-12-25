#!/usr/bin/env bash
# Tests the migration on a throwaway database. Usage: supabase/tests/run.sh
# Needs a PostgreSQL 15+ server you can create databases on (standard PG* variables apply).
set -euo pipefail
cd "$(dirname "$0")/.."
db="pulsecoach_test_$$"
createdb "$db"
trap 'dropdb --if-exists "$db"' EXIT
psql -q -v ON_ERROR_STOP=1 -d "$db" -f tests/shim.sql -f migrations/0001_init.sql -f migrations/0002_onboarding_and_progress.sql -f migrations/0003_morning_start.sql
psql -q -v ON_ERROR_STOP=1 -o /dev/null -d "$db" -f tests/rls.sql
psql -q -v ON_ERROR_STOP=1 -o /dev/null -d "$db" -f tests/progress.sql
psql -q -v ON_ERROR_STOP=1 -o /dev/null -d "$db" -f tests/morning.sql
# Last, because it caps how many accounts can exist
psql -q -v ON_ERROR_STOP=1 -o /dev/null -d "$db" -f migrations/0004_one_step_signup.sql -f tests/signup.sql
