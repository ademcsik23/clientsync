# CLAUDE.md — ClientSync

Standing instructions for the AI agent working in this repo. Keep this file current:
when I have to repeat a rule or the agent makes the same mistake twice, it goes here.

## What this project is

ClientSync: a client sends a workout check-in video privately to their trainer, the trainer
leaves feedback tied to the exact moment in the clip, and the client sees when it's reviewed.
MVP slice = Stories 6 + 7 + 1 + 3 in `docs/backlog.md`. Don't build outside the slice unless I ask.

## Stack and commands

- Next.js 15 (App Router, TypeScript), all app code under `src/`. Supabase for auth, Postgres, and storage.
- I'm on **Windows / PowerShell**. Give me PowerShell commands, not bash.
- `npm run dev`: start at http://localhost:3000
- `npm test`: Vitest. `tests/access.test.ts` needs `TEST_USER_PASSWORD` in `.env`, otherwise it skips.
- Database changes go in `supabase/schema.sql` **and** I have to paste the new part into the Supabase SQL Editor myself. Always tell me which SQL to run.

## How I want code written

- It should read like solid student work: plain, readable, short comments that say *why*. No clever abstractions.
- Business rules (note validation, upload checks, timestamps) go in plain functions in `src/lib/` so they can be unit tested without a database. Routes and components call them.
- Don't duplicate a rule in two routes. Put it in `src/lib/validateNote.ts` or `src/lib/videos.ts`.

## Tests

- Write tests **from the acceptance criteria in `docs/backlog.md`, not from the code.** Name each test after its story and AC (e.g. "AC3: ...").
- Write the test first and let me see it fail before building the feature.
- Don't change an existing test just to make it pass. If an AC really requires the test to change, say so and explain why in the commit message.
- Include negative cases (empty, invalid, someone without access).
- After a feature, prove the test can fail: break the code on purpose, run, revert. Log it in `docs/test-plan.md`.

## Security rules (never break these)

- Access control lives in Supabase **row level security**, not just in app code. Every new table gets RLS turned on and policies in `schema.sql`.
- Use the **publishable/anon key only**. Never the service_role / secret key, not even in tests.
- Never commit `.env`. When the app reads a new env variable, add its name (no value) to `.env.example` and the README.
- The videos bucket is private. Files live at `<client id>/<file>` and are shown with short-lived signed URLs.

## Git

- **Don't commit for me.** Give me the commands; I commit in small steps with a message that says what and why (story/AC numbers).
- Never squash, rebase, or force-push. The history is graded.
- Keep `docs/backlog.md` current. A story change gets its own commit with the reason.

## Mistakes the agent made that I don't want repeated

- Used `video.seeking` to detect scrubbing past the watched point. It doesn't work, because the next `timeupdate` after a seek reports the new spot. Compare the jump size between `timeupdate` events instead (see `ReviewPanel.tsx`).
- `videos` has two foreign keys to `profiles` (client and trainer). Selects must name the one they want: `profiles!videos_client_id_fkey(full_name)`.
- After deleting or moving routes, `tsc` may complain about modules in `.next/types`. Delete the `.next` folder (it's a build cache), don't "fix" the code.

## Known environment quirks

- Git prints "LF will be replaced by CRLF" on Windows. Harmless, ignore it.
- Don't run `npm audit fix --force`. It can pull breaking upgrades. The audit warnings are normal.
- Supabase's free project **pauses after about a week** of no use. A login error with a blank `<none>` message means it's paused: restore it in the dashboard. It's not a code bug.
