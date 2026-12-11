# 0001: Supabase + Next.js instead of Firebase + Flutter

**Decided:** leaning in October, committed Nov 16, 2026 (commit `9534969`) · **Written up:** Dec 11, 2026

## Context
The two finalists for the stack were Supabase + Next.js and Firebase + Flutter. Clients are phone-first
(recording at the gym); trainers review on a laptop. The course grades from a clean clone on another computer.

## Decision
Supabase (Auth, Postgres, Storage) with one responsive Next.js web app.

## Why
- **SQL I already know** from my database coursework, vs. learning Firestore's document model.
- **Access rules in SQL** (row level security) that I can test by logging in as different users.
- **Less lock-in.** It's standard Postgres.
- **One codebase** serves both phone and laptop. Flutter would mean native builds plus a web build for trainers.
- **Easier to grade:** `npm install` + a free Supabase project, no Flutter SDK or emulator.

## Trade-offs accepted
Clients get a mobile web page, not a native app. They record in the phone's camera app and pick the file.
No offline support.
