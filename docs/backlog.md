# ClientSync — Product Backlog

Started in Lab 3 (Sep 17). Kept up to date through the build; see **Changes during the build** at the bottom
for what changed and why. ✅ = acceptance criterion built and tested (see [test-plan.md](test-plan.md)).

Interviews conducted 9/9/2026 with three classmates who have the underlying
problem (recording/sending workout videos for feedback), per Lab 3 guidance
on adjacent-problem evidence. Questions asked are listed at the end.

---

## Story 1
**As a** trainer, **I want to** mark the exact point in a client's video where an issue occurs, **so that** my feedback is unambiguous instead of a vague general comment.

**Acceptance criteria**
- [x] Given a client has uploaded a video, when the trainer adds feedback, then the comment attaches to a specific timestamp in that video.
- [x] Given a trainer tries to leave a comment with no timestamp selected, when they submit, then the app prompts them to anchor it to a moment or explicitly mark it as general.
- [x] Given a trainer selects a timestamp to comment on, when they submit, then the app requires them to have played the video to at least that point before the comment can be saved (prevents a "drive-by" timestamp on a video never actually watched).

**Evidence.** Interview 3, 9/9/2026 — "it would be easier if he could actually point to what I was doing wrong."

---

## Story 2
**As a** trainer, **I want** each client's videos and my feedback stored together, separate from ordinary chat, **so that** neither of us has to scroll back through unrelated messages to find past guidance.

**Acceptance criteria**
- [x] Given a client has received feedback before, when the trainer opens that client's history, then every past video and its feedback appear together, in order. *(Built Dec 11 as the trainer's review queue, grouped by client, waiting videos first, with note counts.)*
- [x] Given a client's newest video hasn't been reviewed yet, when the trainer or client opens the history, then it shows as "pending review" rather than appearing missing or broken.

**Evidence.** Interview 1, 9/9/2026 (adjacent-problem evidence, client side) — "I've definitely had to scroll way back in my texts just to find what someone told me about my form."

---

## Story 3
**As a** client, **I want to** know when my trainer has actually reviewed my video, **so that** I'm not left wondering if it got lost or ignored.

**Acceptance criteria**
- [x] Given a trainer opens and reviews a submitted video, when they click **Mark reviewed**, then the client's video list shows **Feedback ready**. *(Rewritten Nov 16: was "gets a notification". An in-app status meets the need without an email/push service. See [decision 0004](decisions/0004-review-status-instead-of-push.md).)*
- [x] Given the trainer hasn't left any notes yet, when they try to mark the video reviewed, then the app asks them to leave at least one note first. *(Added Nov 16: building it showed a video could be "reviewed" with no feedback at all.)*
- [x] Given 24+ hours pass with no review, when the client checks the video's status, then it clearly reads "not yet reviewed" rather than showing nothing.

**Evidence.** Interview 3, 9/9/2026 — trainer "sometimes responded immediately but other times responded hours later"; a review notification was named directly as something that would help.

---

## Story 4
**As a** trainer, **I want to** reuse short pieces of feedback I give often (e.g. "watch your knees") instead of retyping them each time, **so that** I can review videos faster without losing clarity.

**Acceptance criteria**
- [ ] Given a trainer has left the same short note on a previous video, when reviewing a new video, then they can insert that note again in one action instead of retyping it.
- [ ] Given a trainer inserts a reused note without anchoring it to a timestamp, when they try to submit, then the app prompts them to attach it to a moment.

**Evidence.** Inferred from CP-M1 concept brief's stated job-to-be-done (not directly confirmed by any of the three interviews conducted — flagged for follow-up with an actual trainer).

---

## Story 5
**As a** client, **I want** feedback that's short and in plain language, **so that** I know exactly what to fix before my next workout.

**Acceptance criteria**
- [ ] Given a trainer submits a comment, when it's shown to the client, then it appears as a short, plain-language note tied to a specific point in the video.
- [ ] Given a trainer leaves only a generic comment like "looks good" with no specific note, when the client views it, then it still displays clearly rather than being dropped or hidden.

**Evidence.** Interview 2, 9/9/2026 — "Sometimes I record myself, but I don't really know what I'm supposed to be looking for"; explicitly wanted feedback "simple and easy to understand."

---

## Story 6
**As a** client, **I want to** send my workout video privately to my trainer rather than posting it anywhere public, **so that** I feel comfortable getting feedback without judgment.

**Acceptance criteria**
- [x] Given a client uploads a video, when it's sent, then it's visible only to their assigned trainer, never a public feed.
- [x] Given anyone other than the assigned trainer tries to open that video, when they attempt access, then it's denied.

**Evidence.** Interview 2, 9/9/2026 — "would be more comfortable sending a video privately to someone knowledgeable instead of posting it online."

---

## Story 7
**As a** client, **I want** uploading a video to be fast and simple, **so that** I'll actually use this instead of falling back to text or Snapchat.

**Acceptance criteria**
- [x] Given a client has just recorded a video, when they open the app to send it, then upload takes only a few taps with no extra setup.
- [x] Given the upload fails (e.g., weak connection), when this happens, then the client sees a clear retry option rather than losing the video.
- [x] Given a client picks a file that isn't a video, is empty, or is over 50 MB, when they try to send it, then they get a clear message before anything uploads. *(Added Nov 16: Supabase's free plan caps uploads at 50 MB.)*

**Evidence.** Interview 1, 9/9/2026 — "probably would not use the app if uploading videos took too long."

---

## Story 8
**As a** client, **I want to** compare an older video of an exercise with a newer one, **so that** I can see whether my form has actually improved.

**Acceptance criteria**
- [x] Given a client has two or more videos logged for the same exercise, when they select "compare," then both display together with their dates. *(Built Dec 11: side-by-side players, older on the left, with one button to play both.)*
- [x] Given a client has only one video for that exercise, when they try to compare, then the app explains a second video is needed rather than showing a broken/empty view.

**Evidence.** Interview 1, 9/9/2026 — "thought it would be useful to compare an older video with a newer video to see if his form improved."

---

## Story 9
**As a** client, **I want** my videos organized by exercise type, **so that** I can find my history and track progress per movement.

**Acceptance criteria**
- [x] Given a client has uploaded videos across multiple exercises, when they open their history, then videos can be filtered by exercise name. *(Built Dec 11. The exercise is picked at upload, with suggestions from API Ninjas as you type, so names stay consistent. Free typing still works if the API is down.)*
- [x] Given a client uploads a video without tagging an exercise, when they view history, then it appears under "uncategorized" rather than disappearing.

**Evidence.** Interview 3, 9/9/2026 — "having all training videos organized by exercise would make it easier to track progress."

---

## Story 10 (added Dec 11)
**As a** trainer, **I want to** know when my client has actually opened my feedback, **so that** I'm not left wondering if it landed. (The mirror of Story 3.)

**Acceptance criteria**
- [x] Given I've marked a video reviewed, when the client opens it, then my queue shows **Seen by client** with when.
- [x] Given the client hasn't opened it yet, when I look at my queue, then it shows **Feedback sent**, not "seen".

**Evidence.** CP-M1 concept brief and pitch: the product should "confirm the client saw it." Inferred from the brief, not from an interview, the same caveat as Story 4. Added because it was cheap once Story 3 existed, and it closes the loop the pitch promised.

---

## MoSCoW

| MUST | SHOULD | COULD | WON'T |
|---|---|---|---|
| 1. Point to exact moment in video | 5. Simple, plain-language feedback | 8. Compare old vs. new video | Reusable feedback snippets (Story 4) — evidence is inferred from the concept brief, not confirmed by any interview; revisit once a real trainer confirms retyping is actually the bottleneck |
| 2. Videos + feedback stored together, out of chat | | 9. Organize videos by exercise | Public/community video feed — directly conflicts with Interview 2's stated preference for private sharing |
| 3. Notification when reviewed | | | |
| 6. Private, trainer-only sharing | | | |
| 7. Fast, low-friction upload | | | |

## Status at final submission (Dec 11)

| Story | Band | Status |
|---|---|---|
| 1. Point to exact moment | Must | ✅ Built (MVP slice) |
| 2. Videos + feedback together | Must | ✅ Built Dec 11 (trainer queue by client) |
| 3. Reviewed notification | Must | ✅ Built (MVP slice) as in-app status; email/push cut |
| 6. Private sharing | Must | ✅ Built (MVP slice), enforced by RLS |
| 7. Fast upload | Must | ✅ Built (MVP slice) |
| 5. Plain-language feedback | Should | ❌ Not built: partly met by short notes pinned to a moment; "plain language" is hard to enforce |
| 9. Organize by exercise | Could | ✅ Built Dec 11 (exercise picker + filter) |
| 8. Compare old vs new | Could | ✅ Built Dec 11 (side-by-side compare page) |
| 10. Trainer sees client opened feedback | Could | ✅ Built Dec 11 ("Seen by client" receipt) |
| 4. Reusable snippets | Won't | ❌ Still Won't: no interview confirmed retyping is the bottleneck |

## MVP Slice

Stories **6 + 7 + 1 + 3**: client privately uploads a video with minimal friction → trainer marks the exact moment and leaves feedback → client is notified it's ready. Demonstrable end to end with no "and then imagine it saves."

## Break-test result (Story 1)

Literal-but-wrong case: a trainer clicks timestamp `0:00` on an unwatched video, types "fix your back," and submits. Both original criteria pass (a timestamp exists; it wasn't submitted blank) but the feedback is exactly the vague, unreviewed comment the product is meant to eliminate. Fixed by adding the third AC above (playback must reach the selected timestamp before the comment can save).

## Interview questions asked

1. How do you usually communicate with a trainer or coach when you need help with an exercise?
2. Have you ever sent a workout video to someone to check your form? Where did you send it?
3. Was it easy to find the video or feedback again later?
4. Have you ever waited a long time for feedback or not gotten a response?
5. Would you use an app where you could upload workout videos and get feedback in one place?
6. What would make an app like this actually useful for you?

## Changes during the build

Written up Dec 11. Each entry is dated to when the change was actually made.

| When | Change | Why |
|---|---|---|
| Sep 17 (Lab 3) | Added Story 1 AC3 (must have played to the moment) | Break-test: a `0:00` note on an unwatched video passed both original ACs but was exactly the vague feedback the product exists to remove |
| Nov 16 | Story 3 AC1 rewritten from "gets a notification" to an in-app **Feedback ready** status | Email/push needs another service and failure cases; the interview need was knowing the video was looked at ([0004](decisions/0004-review-status-instead-of-push.md)) |
| Nov 16 | Added Story 3 AC: at least one note before marking reviewed | Building the button showed a video could be "reviewed" with no feedback |
| Nov 16 | Added Story 7 AC: file type / empty / 50 MB check | Supabase free plan caps uploads at 50 MB; the client should hear that before waiting on an upload |
| Dec 11 | Story 2 built (pulled in after the MVP slice was done) | It was a Must left outside the slice for time; the slice finished early enough to add it |
| Dec 11 | Story 9 built, with exercise picked at upload from API Ninjas suggestions | Uses the Lab 6 outside service for a real feature, and consistent names make the filter work ("RDL" vs "Romanian Deadlift") |
| Dec 11 | Story 8 built (compare page) after all | The exercise tag from Story 9 made matching videos of the same lift easy |
| Dec 11 | Story 10 added and built ("Seen by client") | The pitch promised "confirm the client saw it" and no story covered it. Clients can't update videos under RLS, so a small `security definer` function stamps only `seen_at` on their own reviewed video |
| Dec 11 | Story 5 left unbuilt | Partly met by short notes pinned to a moment; "plain language" is hard to define as a check |
