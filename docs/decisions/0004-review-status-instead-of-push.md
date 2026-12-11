# 0004: Story 3 "notification" is an in-app status, not email or push

**Decided:** Nov 16, 2026 (commit `7752ef1`) · **Written up:** Dec 11, 2026

## Context
Story 3 AC1 says the client "gets a notification that feedback is ready." Real notifications need an email
or push service, sign-up, API keys, and their own failure cases.

## Decision
The trainer clicks **Mark reviewed**, and the client's list shows **Feedback ready** (or **Not yet reviewed**).
The trainer has to leave at least one note first, so a video can't be "reviewed" with no feedback.

## Why
It meets what the interviewee actually asked for (knowing whether the video was looked at) without adding a
service the demo doesn't need. It keeps the MVP slice finishable.

## Trade-off accepted
The client has to open the app to see it. Email or push is a "Could" for later.
