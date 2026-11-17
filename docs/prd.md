# ClientSync — Product Requirements Document

*It reflects the product as scoped and built, and pulls together the [concept brief](01-concept-brief.md) and the [Lab 3 backlog](backlog.md).*

---

## 1. Problem

Online personal trainers coach clients remotely, and much of that coaching happens over form-check videos. Today those videos come in through text threads and Instagram or WhatsApp DMs, mixed in with everything else. Feedback is usually a vague text like "looks good, just watch your knees," with no way to point to the moment in the clip it's about. Past videos and past advice get buried in chat history, and clients often can't tell if their video was even looked at.

The trainer isn't missing expertise. They're losing time to the mechanics of communication: rewatching clips, retyping guidance, and scrolling back to find what they said last week.

## 2. Who it's for

**Primary user: the trainer.** An online personal trainer with roughly 15–30 remote clients. They review check-ins in short bursts, often on a laptop at night or on a phone between sessions.

**Secondary user: the client.** Someone working out on their own who records a set at the gym and wants clear, specific feedback on their form. They're phone-first, and they'll give up on anything slower than just texting the video.

## 3. Evidence

Three interviews on 9/9/2026 with classmates who record and send workout videos for feedback (questions are listed in the backlog). These are **client-side, adjacent-problem interviews**. No working trainer has been interviewed yet, which is the biggest gap in the evidence.

| What we heard | Source | Led to |
|---|---|---|
| "it would be easier if he could actually point to what I was doing wrong" | Interview 3 | Story 1: timestamped feedback |
| Wants to send video "privately to someone knowledgeable instead of posting it online" | Interview 2 | Story 6: private, trainer-only sharing |
| "probably would not use the app if uploading videos took too long" | Interview 1 | Story 7: fast upload with retry |
| Trainer "sometimes responded immediately but other times responded hours later"; a review notification would help | Interview 3 | Story 3: reviewed status |
| Has "had to scroll way back in my texts" to find past form advice | Interview 1 | Story 2: videos + feedback stored together |

## 4. Goals

1. A trainer can give feedback that's tied to the exact moment in a client's video, so it can't be misread.
2. Client videos stay private: only the client and their own trainer can see them.
3. Sending a video is fast enough that clients don't fall back to texting it.
4. The client always knows whether their video has been reviewed.

**Non-goals for this version:** replacing the trainer's chat app, programming or workout planning, payments, or any public or social feature.

## 5. Scope: the MVP slice

The MVP slice is the smallest version that works end to end and can be demonstrated: **Stories 6 + 7 + 1 + 3.**

> Client privately uploads a video → trainer watches it and marks the exact moment with feedback → trainer marks it reviewed → client sees "Feedback ready."

The full stories and acceptance criteria are in the [backlog](backlog.md). In summary:

| Story | Requirement | Key acceptance criteria |
|---|---|---|
| **6** Private sharing | A video is visible only to the client who sent it and their assigned trainer | Anyone else who tries to open it is denied |
| **7** Fast upload | A client sends a video in a few taps | If the upload fails, they get a clear retry option and don't lose the video |
| **1** Point to the moment | The trainer's feedback attaches to a timestamp in the video | No timestamp → anchor it or explicitly mark it general. The trainer must have played to that point before the note saves |
| **3** Reviewed status | The client is told when feedback is ready | An unreviewed video clearly reads "Not yet reviewed," not blank |

## 6. Out of scope, and why

| Cut | Why |
|---|---|
| **Push or email notifications** (Story 3) | An in-app "Feedback ready" badge meets the acceptance criterion. Email/push adds a service, cost, and failure cases that don't change what the demo proves. |
| **Story 2: full per-client history view** | Partly covered already: each video and its notes are stored together, and the home page lists them in order. A dedicated history screen is a Must I deliberately left outside the slice to keep it finishable. |
| **Story 4: reusable feedback snippets** | Evidence is inferred from the concept brief, not confirmed by any interview. Revisit once a real trainer confirms retyping is the bottleneck. |
| **Story 5: plain-language feedback** | Partly met by short notes tied to a moment. Enforcing "plain language" is hard to define and not needed for the loop. |
| **Stories 8 and 9: compare videos, organize by exercise** | "Could"s. Useful once there's a history, but not needed to prove the core loop. |
| **Public or community feed** | Directly conflicts with what Interview 2 asked for. |
| **Trainer sign-up and client invites** | The demo uses seeded accounts with a fixed trainer–client assignment. Real onboarding is needed for launch but not for proving the loop. |

## 7. How we'll know it works

**For this course:** someone else can clone the repo, follow the README, and complete the full loop above with no "imagine it saves" step. Every MVP acceptance criterion has a test or an explained exception ([test plan](test-plan.md)).

**If it were used for real** (not yet measured):
- Clients keep sending videos through ClientSync instead of going back to text or DMs.
- Trainers report spending less time per review than they did over text.
- Fewer "did you see my video?" follow-up messages.

## 8. Risks and open questions

- **Biggest unknown (from the concept brief):** will trainers and clients actually switch from Instagram and text, which they already use, to a separate app? Nothing so far tests this. The next step is to put the working loop in front of one or two real trainers.
- **No trainer interviews yet.** The evidence is all client-side. The trainer's side of the problem (time lost to rewatching and retyping) is reasoned from the concept brief, not observed.
- **The watched-to rule trusts the browser.** It stops careless "drive-by" notes, but someone tampering with requests could get around it (see the test plan).
- **File size.** The 50 MB upload limit on Supabase's free plan fits short phone clips, but long sets in high resolution could exceed it.
