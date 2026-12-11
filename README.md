# ClientSync

ClientSync helps online personal trainers give clear form feedback. A client sends a check-in video privately to their trainer, the trainer leaves notes tied to the exact moment in the clip, and the client sees when feedback is ready.

**MVP slice (Stories 6 + 7 + 1 + 3 in [docs/backlog.md](docs/backlog.md)):** client uploads a video privately → trainer watches it and marks the exact moment with feedback → trainer marks it reviewed → client sees "Feedback ready".

Built with Next.js 15 (TypeScript) and Supabase (login, Postgres database, private file storage). Tests use Vitest.

---

## How to run it

**What it is:** a web app for online personal trainers and their clients: a client privately sends a workout video, the trainer leaves feedback pinned to the exact moment in the clip, and the client sees when feedback is ready.

### You need

- **Node.js 20 or newer** (check with `node -v`), from https://nodejs.org
- **Git** (check with `git --version`)
- **A free Supabase account**: https://supabase.com
- **A free API Ninjas key**: https://api-ninjas.com (sign up, then copy the key from your account page)
- **A short video file** (under 50 MB) to upload while trying it. Any phone clip works.

### Get the code and install

```
git clone https://github.com/ademcsik23/clientsync.git
cd clientsync
npm install
```

### Set up the database (Supabase, one time)

1. At https://supabase.com, click **New project**. Any name, free plan, any region. Wait for it to finish.
2. Go to **SQL Editor → New query**. Paste in all of [`supabase/schema.sql`](supabase/schema.sql) and click **Run**. You should see "Success. No rows returned." This creates the tables, the private `videos` storage bucket, and the access rules.
3. Go to **Authentication → Users → Add user → Create new user** and create these three users. Tick **Auto Confirm User** each time, and use the same password for all three:
   - `trainer@clientsync.test`
   - `client1@clientsync.test`
   - `client2@clientsync.test`
4. Back in **SQL Editor → New query**, paste in [`supabase/seed.sql`](supabase/seed.sql) and click **Run**. This makes the first account a trainer and assigns both clients to them. Check: **Table Editor → profiles** shows 3 rows.

### Secrets

```
cp .env.example .env
```

(Windows PowerShell: `copy .env.example .env`)

Then open `.env` and fill in each value:

| Variable | Where it comes from |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase: click **Connect** at the top of your project (looks like `https://xxxx.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Same **Connect** panel (starts with `sb_publishable_`). Use the publishable/anon key, **never** the secret/service_role key |
| `API_NINJAS_KEY` | Your API Ninjas account page |
| `TEST_USER_PASSWORD` | The password you gave the three demo users above. Only used by the access-rule tests |

### Start it

```
npm run dev
```

Then open http://localhost:3000. You'll be sent to the login page.

### Try it

- **Test accounts:** `trainer@clientsync.test`, `client1@clientsync.test`, `client2@clientsync.test`, with the password you chose above.
- **Sample data:** the app starts empty. Log in as `client1@clientsync.test` and upload any short video. That gives the trainer something to review (walkthrough below).

### Run the tests

```
npm test
```

All tests should pass. `tests/access.test.ts` logs in as the three demo accounts to prove the access rules against your Supabase database, so it needs `TEST_USER_PASSWORD` in `.env`. If that's blank, those tests are skipped and the rest still run. What each test covers is in [docs/test-plan.md](docs/test-plan.md).

---

## Trying it out (the full MVP loop)

1. **Log in as `client1@clientsync.test`.** Choose a video, give it a title (e.g. "Squat top set"), and click **Send to my trainer**. It appears in your list as **Not yet reviewed**.
2. **Log out and log in as `trainer@clientsync.test`.** Client One's video is in the list. Open it.
3. Play the video, pause where there's something to fix, click **Use current video time**, type a note, and click **Add note**. (You can't leave a note on a moment you haven't played to yet, and a note needs either a timestamp or the **General note** box ticked.)
4. Click **Mark reviewed**.
5. **Log in as `client1@clientsync.test` again.** The video now says **Feedback ready**. Open it and click a note's timestamp to jump straight to that moment.
6. **Log in as `client2@clientsync.test`.** Their list is empty, and pasting the link to Client One's video shows "you don't have access". Videos are only visible to the client who sent them and their trainer.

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
docs/                   concept brief, backlog, PRD, architecture, test plan, decisions/
CLAUDE.md               standing instructions for the AI agent used to build this
```

## Troubleshooting

- **Login fails with a blank error, or nothing loads after the project sat unused**: Supabase pauses free projects after about a week. Open your project in the Supabase dashboard and click **Restore**.

- **Stuck on the login page / "Wrong email or password"**: check the user exists in Supabase → Authentication → Users and was created with **Auto Confirm User** ticked.
- **"This account has no profile yet"**: run `supabase/seed.sql` after creating the three users.
- **Nothing loads / Supabase errors in the terminal**: check both Supabase values in `.env`, then stop the app (Ctrl + C) and run `npm run dev` again. `.env` is only read at startup.
- **Upload says "over 50 MB"**: Supabase's free plan limits files to 50 MB. Use a shorter clip.
