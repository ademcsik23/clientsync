# 0005: The "watched to this point" rule uses a value the browser reports

**Decided:** Nov 16, 2026 (commit `88b8105`) · **Written up:** Dec 11, 2026

## Context
Story 1 AC3 (added after the Lab 3 break-test): a trainer can't leave a note at a moment they haven't played to.
The server can't see the video playing, so it has to be told how far the trainer watched.

## Decision
The review page tracks the furthest point actually played and sends it as `watchedUntilSeconds`. The server
rejects the note if the timestamp is past it (`hasWatchedTo` in `src/lib/validateNote.ts`). Scrubbing ahead
doesn't count: only small forward steps between `timeupdate` events move the watched point.

## Correction during the build
The first version used `video.seeking` to ignore scrubbing. That didn't work, because the next update
after a seek reports the new position anyway. It was replaced with the step-size check before committing.

## Trade-off accepted
Someone editing requests by hand could fake the number. The rule exists to stop careless "drive-by" notes,
not a determined attacker. Tracking playback on the server was too much for the MVP.
