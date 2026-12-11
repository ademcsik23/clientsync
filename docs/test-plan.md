# ClientSync — Test Plan (CP-M4)

**MVP slice:** Stories 6 + 7 + 1 + 3 from [backlog.md](backlog.md): client privately uploads a video → trainer marks the exact moment and leaves feedback → client sees feedback is ready.

**How to run:** `npm test` (see the [README](../README.md)). The access-rule tests in `tests/access.test.ts` need a Supabase project and `TEST_USER_PASSWORD` in `.env`. Without them those tests are skipped and the rest still run.

**How the tests were written:** from the acceptance criteria in the backlog, not from the code. Several Story 1 tests were committed failing before the feature existed (commit `d1b7503`, "AC2b, AC3 fail: not built yet") and only went green once the feature was built.

---

## Acceptance criteria → tests

### Story 1: Trainer marks the exact moment in the video

| Acceptance criterion | Covered by |
|---|---|
| **AC1** A comment attaches to a specific timestamp in the video | `story1.test.ts` › AC1. `time.test.ts` › reads m:ss and plain seconds, shows seconds as m:ss |
| **AC2** No timestamp → app prompts to anchor it or mark it general | `story1.test.ts` › AC2a (no timestamp is rejected with a message about the timestamp) and AC2b (marked general is accepted with no timestamp) |
| **AC3** Can't save a comment at a point the trainer hasn't played to | `story1.test.ts` › AC3 (watched to 0:10, comment at 0:30 rejected), AC3 (no record of playing at all rejected), AC3 (editing can't move a note past the watched point) |

### Story 6: Private, trainer-only sharing

| Acceptance criterion | Covered by |
|---|---|
| **AC1** An uploaded video is visible only to the assigned trainer, never public | `access.test.ts` › the client who sent it can see it, the assigned trainer can see it. `videos.test.ts` › puts the file under the client's id. The storage bucket is created private in `supabase/schema.sql` (no public links). |
| **AC2** Anyone other than the assigned trainer is denied | `access.test.ts` › another client can't see it even by id, can't put files in this client's folder, can't send a video pretending to be someone else, can't mark it reviewed. `videos.test.ts` › strips characters that could break out of the folder |

### Story 7: Fast, simple upload

| Acceptance criterion | Covered by |
|---|---|
| **AC1** Upload takes only a few taps, no extra setup | **Not automated.** See "Not covered" below. Checked by hand: choose file → (optional title) → Send. |
| **AC2** If upload fails, the client gets a clear retry option instead of losing the video | `videos.test.ts` › nothing chosen, not a video, empty file, over 50 MB (each gives a clear message instead of a broken upload). The **Retry** button itself is checked by hand (see below). |

### Story 3: Client knows when the video has been reviewed

| Acceptance criterion | Covered by |
|---|---|
| **AC1** When the trainer finishes reviewing, the client is notified feedback is ready | `access.test.ts` › the trainer can mark it reviewed and the client then sees that. `videos.test.ts` › a reviewed video reads "Feedback ready" |
| **AC2** After 24+ hours with no review, status clearly reads "not yet reviewed" | `videos.test.ts` › an unreviewed video reads "Not yet reviewed" rather than showing nothing. (The label shows from the moment it's sent, so it's also true at 24+ hours.) |

### Added Dec 11 (outside the original slice)

| Acceptance criterion | Covered by |
|---|---|
| **Story 2 AC1** A client's past videos and feedback appear together, in order | `history.test.ts` › each client's videos appear together, waiting first then newest to oldest |
| **Story 2 AC2** Newest unreviewed video shows as pending, not missing | `history.test.ts` › the newest unreviewed video shows as waiting |
| **Story 9 AC1** Videos can be filtered by exercise | `exercises.test.ts` › filter offers each exercise once, filtering ignores capitalization |
| **Story 9 AC2** Untagged videos show under "Uncategorized" | `exercises.test.ts` › a video with no exercise appears under "Uncategorized" |
| **Story 8 AC1** Two videos of the same exercise can be compared, with dates | `progress.test.ts` › offers the other videos of the same exercise, oldest first |
| **Story 8 AC2** Only one video of that exercise → explained, not broken | `progress.test.ts` › nothing to compare with only one video; untagged can't be matched. The page shows the explanation (checked by hand) |
| **Story 10 AC1/AC2** Trainer sees "Seen by client" vs "Feedback sent" | `progress.test.ts` › trainer status labels. `access.test.ts` › only the client who sent it can stamp it seen (a stranger's attempt changes nothing) |
| Exercise suggestions from API Ninjas (Lab 6 outside service) | `exercises.test.ts` › the route returns only names and keeps the key on the server; missing key → 500; API down or erroring → 502 (form falls back to typing); bad input → 400. `fetch` is stubbed so the tests don't depend on API Ninjas being up |

---

## Negative cases

- A note with no timestamp and not marked general (Story 1 AC2a)
- A note at a moment the trainer hasn't watched to, or with no playback recorded (Story 1 AC3)
- A blank note
- Typed timestamps that aren't times: empty, letters, negative, `1:75`
- Uploading nothing, a non-video file, an empty file, or a file one byte over 50 MB
- Another client trying to see, upload into, impersonate, or mark reviewed someone else's video
- A client trying to write feedback on their own video
- Exercise lookup with no API key, API Ninjas down or erroring, or a name that isn't plain words
- An exercise name that's blank or only spaces (counts as Uncategorized)

## The flow I'd be most embarrassed to ship broken

**One client seeing another client's workout video.** The whole point of Story 6 is that people send videos because it's private. So this is tested against the real database with three real accounts (`access.test.ts`). It doesn't trust the app code, because the rule lives in Supabase's row level security.

---

## Not covered, and why

| What | Why not | How it's checked instead |
|---|---|---|
| The React pages themselves (buttons, forms, layout) | Testing UI needs a browser test tool (e.g. Playwright). Setting that up isn't worth it this close to the deadline, and the rules the UI depends on are already tested as plain functions. | The README walkthrough covers the full loop by hand. |
| Story 7 AC1 ("only a few taps") | It's a judgment about how easy something feels, not a yes/no result a test can check. | Counted by hand: 3 actions from the home page. |
| Story 7 AC2 Retry button | The button only shows when Supabase Storage fails, which needs a browser and a broken connection. | By hand: pick a video, turn Wi-Fi off, click Send → error + Retry appear and the file stays selected; turn Wi-Fi on, click Retry → sends. |
| Tracking how far the video was actually played (the browser side of Story 1 AC3) | Needs a real video playing in a browser. | By hand: a note at 0:02 is blocked before pressing play and accepted after playing past it; dragging the scrubber ahead doesn't count. |
| **Known limitation:** the server trusts the "watched until" number the browser sends | Someone editing requests by hand could fake it. Stopping that would mean tracking playback on the server, which is too much for the MVP. The rule is there to stop careless "drive-by" notes, not a determined attacker. | Noted for the decision defense. |
| Push or email notifications (Story 3) | Scope cut: the in-app "Feedback ready" badge meets the AC. Email/push is a Could. | n/a |
| Stories 2, 4, 5, 8, 9 | Outside the MVP slice. Not built, so not tested. | n/a |

---

## Proving the suite catches breakage

| Date | What I broke | Result | Reverted |
|---|---|---|---|
| Nov 16 | In `hasWatchedTo`, flipped `>=` to `<=` | 2 tests went red (Story 1 AC1 and AC3) | Yes, back to green |
| Nov 16 | In checkVideoFile, changed > to >= on the 50 MB check | 1 test went red (exactly 50 MB is allowed) | Yes, back to green |