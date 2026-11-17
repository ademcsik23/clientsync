# ClientSync

ClientSync helps online personal trainers give clear form feedback. A client sends a check-in video privately to their trainer, the trainer leaves notes tied to the exact moment in the clip, and the client sees when feedback is ready.

**MVP slice (Stories 6 + 7 + 1 + 3 in [docs/backlog.md](docs/backlog.md)):** client uploads a video privately → trainer watches it and marks the exact moment with feedback → trainer marks it reviewed → client sees "Feedback ready".

Built with Next.js 15 (TypeScript) and Supabase (login, Postgres database, private file storage). Tests use Vitest.

---

## What you need first

- **Node.js 20 or newer**: check with `node -v`. Download from https://nodejs.org
- **Git**: check with `git --version`
- **A free Supabase account**: https://supabase.com
- **A short video file** (under 50 MB) to upload while testing. Any phone clip works.

## Setup

### 1. Get the code and install packages

```
git clone https://github.com/ademcsik23/clientsync.git
cd clientsync
npm install
```

### 2. Create the Supabase project

1. At https://supabase.com, click **New project**. Any name, free plan, any region. Wait for it to finish setting up.
2. Go to **SQL Editor → New query**. Paste in all of [`supabase/schema.sql`](supabase/schema.sql) and click **Run**. You should see "Success. No rows returned." This creates the tables, the private `videos` storage bucket, and the access rules.
3. Go to **Authentication → Users → Add user → Create new user** and create these three users. Tick **Auto Confirm User** each time, and use any password you like (the same one for all three is easiest):
   - `trainer@clientsync.test`
   - `client1@clientsync.test`
   - `client2@clientsync.test`
4. Back in **SQL Editor → New query**, paste in [`supabase/seed.sql`](supabase/seed.sql) and click **Run**. This makes the first account a trainer and assigns both clients to them. Check it worked: **Table Editor → profiles** should show 3 rows.

### 3. Add your keys

Copy the example file:

```
cp .env.example .env
```

(On Windows PowerShell: `copy .env.example .env`)

Open `.env` and fill in the values. In Supabase, click **Connect** at the top of your project to find them:

| Name | Where it comes from | Required? |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Connect (looks like `https://xxxx.supabase.co`) | Yes |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase → Connect (starts with `sb_publishable_`). Use the publishable/anon key, **never** the secret/service_role key | Yes |
| `API_NINJAS_KEY` | Free key from https://api-ninjas.com (used by the exercise lookup) | Yes |
| `TEST_USER_PASSWORD` | The password you gave the three demo accounts in step 2 | Only for the access-rule tests |

### 4. Start the app

```
npm run dev
```

Open http://localhost:3000. You'll be sent to the login page.

## Trying it out (the full MVP loop)

1. **Log in as `client1@clientsync.test`.** Choose a video, give it a title (e.g. "Squat top set"), and click **Send to my trainer**. It appears in your list as **Not yet reviewed**.
2. **Log out and log in as `trainer@clientsync.test`.** Client One's video is in the list. Open it.
3. Play the video, pause where there's something to fix, click **Use current video time**, type a note, and click **Add note**. (You can't leave a note on a moment you haven't played to yet, and a note needs either a timestamp or the **General note** box ticked.)
4. Click **Mark reviewed**.
5. **Log in as `client1@clientsync.test` again.** The video now says **Feedback ready**. Open it and click a note's timestamp to jump straight to that moment.
6. **Log in as `client2@clientsync.test`.** Their list is empty, and pasting the link to Client One's video shows "you don't have access". Videos are only visible to the client who sent them and their trainer.

## Running the tests

```
npm test
```

All tests should pass. `tests/access.test.ts` logs in as the three demo accounts to prove the access rules against your Supabase database, so it needs `TEST_USER_PASSWORD` in `.env` set to the password you gave them. If that's blank, those tests are skipped and the rest still run.

What each test covers, and what isn't covered and why, is in [docs/test-plan.md](docs/test-plan.md).

## Project layout

```
src/
  app/                  pages and API routes (Next.js App Router)
    page.tsx            home: upload form (clients) or client video list (trainers)
    login/              login page
    videos/[id]/        review page: video player + feedback notes
    api/                server routes for notes, marking reviewed, exercise lookup
  lib/                  shared rules (note validation, upload checks, timestamps) and Supabase clients
  middleware.ts         sends logged-out users to /login
supabase/
  schema.sql            tables, access rules (row level security), storage bucket
  seed.sql              gives the three demo accounts their roles
tests/                  Vitest tests, written from the acceptance criteria
docs/                   concept brief, backlog, test plan
```

## Troubleshooting

- **Stuck on the login page / "Wrong email or password"**: check the user exists in Supabase → Authentication → Users and was created with **Auto Confirm User** ticked.
- **"This account has no profile yet"**: run `supabase/seed.sql` after creating the three users.
- **Nothing loads / Supabase errors in the terminal**: check both Supabase values in `.env`, then stop the app (Ctrl + C) and run `npm run dev` again. `.env` is only read at startup.
- **Upload says "over 50 MB"**: Supabase's free plan limits files to 50 MB. Use a shorter clip.
