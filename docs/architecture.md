# ClientSync — Technical Architecture

*Written Nov 2026, after the CP-M3 deadline. It describes the architecture as built. Requirements are in the [PRD](prd.md).*

---

## 1. Overview

ClientSync is one Next.js web app (TypeScript) backed by Supabase. Supabase provides three things: login (Auth), the database (Postgres), and private file storage for the videos. The same app serves clients on their phones and trainers on a laptop, because the layout is responsive. There's no separate mobile app.

```mermaid
flowchart LR
  subgraph Browser["Browser (phone or laptop)"]
    UI["Next.js pages<br/>login · home · review"]
  end

  subgraph Next["Next.js server"]
    MW["middleware.ts<br/>redirects logged-out users"]
    API["API routes<br/>/api/videos/:id/notes<br/>/api/videos/:id/review<br/>/api/notes/:id<br/>/api/exercises"]
    RULES["lib/ rules<br/>validateNote · videos · time"]
  end

  subgraph Supabase
    AUTH["Auth<br/>email + password"]
    DB[("Postgres<br/>profiles · videos · notes<br/>+ row level security")]
    STORE[("Storage<br/>private 'videos' bucket")]
  end

  NINJAS["API Ninjas<br/>exercise list"]

  UI -- "log in" --> AUTH
  UI -- "upload file directly" --> STORE
  UI -- "insert video row" --> DB
  UI -- "add / edit notes, mark reviewed" --> API
  MW --> AUTH
  API --> RULES
  API -- "as the logged-in user" --> DB
  API -- "server-side, key never sent to browser" --> NINJAS
```

## 2. Stack choice

The two finalists were **Supabase + Next.js** and **Firebase + Flutter**.

| | Supabase + Next.js (chosen) | Firebase + Flutter |
|---|---|---|
| Database | Postgres: real SQL, which I already know from my database coursework | Firestore: document store, a new query model to learn |
| Access rules | Row level security written in SQL, testable by logging in as different users | Security rules in their own language |
| Lock-in | Postgres is standard; the data and schema could move to any Postgres host | Firestore data and rules are Firebase-specific |
| Clients | One responsive web app covers phone and laptop | Native apps, but a second codebase or a web build for the trainer's laptop |
| Course fit | Runs from a clean clone with `npm install` + a free Supabase project | Flutter adds an SDK and emulator setup for whoever grades it |

**Decision:** Supabase + Next.js. It uses SQL I already know, keeps the data portable, and gives one app for both users. The trade-off: clients use a mobile web page rather than a native app. Recording happens in the phone's own camera app, and the upload form accepts the file from there.

## 3. Main parts

| Part | Where | What it does |
|---|---|---|
| Login page | `src/app/login/page.tsx` | Email and password sign-in through Supabase Auth |
| Middleware | `src/middleware.ts` | Keeps the session fresh and sends anyone not logged in to `/login` |
| Home page | `src/app/page.tsx` | Clients: the upload form and their videos. Trainers: their clients' videos. Both show review status. |
| Upload form | `src/app/UploadForm.tsx` | Checks the file, uploads it to Storage, then records it in `videos`. Shows Retry on failure. |
| Review page | `src/app/videos/[id]/` | Plays the private video through a signed link that expires after an hour. Trainers add, edit and delete notes and mark the video reviewed; clients read the notes and jump to each moment. |
| Note routes | `src/app/api/videos/[id]/notes`, `src/app/api/notes/[id]` | Check the Story 1 rules, then write to `notes` as the logged-in user |
| Review route | `src/app/api/videos/[id]/review` | Marks a video reviewed (needs at least one note) |
| Exercise route | `src/app/api/exercises` | Server-side call to API Ninjas so the API key stays on the server. Returns just exercise names; the upload form uses them as suggestions (added Dec 11) |
| Rules | `src/lib/validateNote.ts`, `videos.ts`, `time.ts` | Plain functions holding the acceptance-criteria rules, so they can be unit tested |
| Supabase clients | `src/lib/supabase/` | One for the browser, one for the server (reads the login cookie) |

## 4. Data model

Defined in [`supabase/schema.sql`](../supabase/schema.sql).

```
profiles                videos                      notes
--------                ------                      -----
id (= auth user)  <──┐  id                     <──  video_id
role: trainer|client │  client_id  ──> profiles     timestamp_seconds (null if general)
full_name            ├─ trainer_id ──> profiles     general
trainer_id ──────────┘  storage_path                text
                        title                       created_at, updated_at
                        status: pending|reviewed
                        created_at, reviewed_at
```

- Each client has exactly one trainer (`profiles.trainer_id`).
- A video file lives in Storage at `<client id>/<time>-<file name>`, and `videos.storage_path` points to it.
- The database itself enforces the Story 1 rule that a note is either anchored to a moment or marked general: `check (general or timestamp_seconds is not null)`.
- Deleting a video deletes its notes (`on delete cascade`).
- `videos.exercise` (added Dec 11) holds the exercise name; `null` shows as "Uncategorized" (Story 9).

## 5. Security and access (Story 6)

**The rule lives in the database, not the app.** Every table has row level security turned on, and the app talks to Supabase as the logged-in user, using the publishable key and never the service-role key. So even if a page or route had a bug, Postgres still wouldn't return another client's data.

| Who | Can see a video | Can upload | Can write notes | Can mark reviewed |
|---|---|---|---|---|
| The client who sent it | ✅ | ✅ only as themselves, only to their own trainer | ❌ | ❌ |
| Their assigned trainer | ✅ | n/a | ✅ | ✅ |
| Any other user | ❌ | ❌ | ❌ | ❌ |

- **Storage:** the `videos` bucket is private. A client can only upload into the folder named with their own id, and only that client and their trainer can read files there. Videos play through short-lived signed links.
- **Secrets:** keys live in `.env`, which is git-ignored. `.env.example` lists the names with no values. The API Ninjas key is only read on the server.
- **Proof:** `tests/access.test.ts` logs in as all three demo accounts against the real database and checks each row of the table above.

## 6. Validation in layers

The same rule is checked at more than one level, so a mistake in one layer doesn't let bad data through:

1. **Browser.** Quick feedback: file type and size, timestamp format, blank notes.
2. **API routes.** The real Story 1 rules (`validateNewNote`, `validateNoteEdit`): timestamp or general, and watched up to that point.
3. **Database.** Column checks (status values, non-negative timestamps, non-empty text, timestamp-or-general) and row level security.

## 7. Testing

Vitest, with tests written from the acceptance criteria. Details and the criteria-to-test map are in the [test plan](test-plan.md).

- **Unit tests** (`story1`, `videos`, `time`) test the rules in `src/lib` as plain functions. They're fast and need no database.
- **Access tests** (`access`) run against the real Supabase project with three real accounts, because the access rule lives in the database. They're skipped if `TEST_USER_PASSWORD` isn't set.

## 8. Running it

There's no hosted deployment. The app is graded from a clean clone: install Node, `npm install`, create a free Supabase project, run `schema.sql` and `seed.sql`, fill in `.env`, then `npm run dev`. Full steps are in the [README](../README.md).

## 9. Known limitations

- **The watched-to rule trusts the browser.** The browser reports how far the video was played. That's fine against careless notes, not against someone faking requests.
- **50 MB upload limit** on Supabase's free plan.
- **No sign-up or invites.** Accounts and trainer assignments are seeded by SQL for the demo.
- **Signed video links expire after an hour.** Refreshing the page gets a new one.
- **One trainer per client.** A client can't have two trainers.
