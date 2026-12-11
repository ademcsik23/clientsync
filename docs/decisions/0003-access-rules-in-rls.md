# 0003: Enforce Story 6 access in the database (row level security), not only in app code

**Decided:** Nov 16, 2026 (commits `9534969`, `3eda9f7`) · **Written up:** Dec 11, 2026

## Context
Story 6: a video must be visible only to the client who sent it and their assigned trainer.
This could be checked in each API route, or in the database.

## Decision
Turn on RLS for every table and write the policies in `supabase/schema.sql`. The app talks to Supabase
**as the logged-in user** with the publishable key, never the service_role key. The storage bucket is private,
with files in a folder named after the client's id.

## Why
If the rule only lived in app code, one forgotten check in one route would leak videos. With RLS, Postgres
won't return the row no matter which page or route asks.

## How it's proven
`tests/access.test.ts` logs in as all three demo accounts against the real database and checks who can
see, upload, write notes, and mark reviewed. I chose this over mocking Supabase, because a mock would only
test my assumptions about the rules, not the rules themselves.
