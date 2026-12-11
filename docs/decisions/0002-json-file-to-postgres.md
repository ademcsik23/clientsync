# 0002: Move notes from a JSON file to Supabase Postgres

**Decided:** Nov 16, 2026 (commits `9534969`, `7752ef1`) · **Written up:** Dec 11, 2026

## Context
For Lab 5 and Workshop 4, notes were saved to `data/notes.json` against one hard-coded sample video.
That got Story 1 working fast, but it couldn't support multiple users, real uploads, or access rules.

## Decision
Store profiles, videos, and notes in Postgres, and remove the JSON storage (`lib/notes.ts`, the old
notes route, and the demo page were deleted in `7752ef1`).

## Why
The MVP slice needs login (Story 6) and real uploads (Story 7). A shared JSON file has no idea who's asking,
so it can't keep Client Two away from Client One's notes.

## What changed because of it
The Story 1 rules were pulled out into plain functions (`validateNewNote`, `validateNoteEdit`), so the tests
check the rules directly instead of reading and writing a temp JSON file. The tests stayed tied to the same ACs.
