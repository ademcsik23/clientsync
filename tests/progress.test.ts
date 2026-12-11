// Story 8 (compare old vs new), Story 10 (trainer knows the client saw the feedback),
// and the small display helpers on the home page.
import { describe, it, expect } from "vitest";
import { avatarHue, compareCandidates, initials, relativeTime, trainerStatusLabel } from "@/lib/videos";

describe("Story 8: compare an older video with a newer one", () => {
  const all = [
    { id: "new", exercise: "Barbell Squat", created_at: "2026-12-01T10:00:00Z" },
    { id: "old", exercise: "barbell squat", created_at: "2026-11-01T10:00:00Z" },
    { id: "mid", exercise: "Barbell Squat", created_at: "2026-11-15T10:00:00Z" },
    { id: "rdl", exercise: "Romanian Deadlift", created_at: "2026-11-20T10:00:00Z" },
    { id: "none", exercise: null, created_at: "2026-11-21T10:00:00Z" },
  ];

  it("AC1: offers the other videos of the same exercise, oldest first", () => {
    expect(compareCandidates(all[0], all).map((v) => v.id)).toEqual(["old", "mid"]);
  });

  it("AC2: with only one video of that exercise there's nothing to compare (the page explains why)", () => {
    expect(compareCandidates(all[3], all)).toEqual([]);
  });

  it("negative: an untagged video can't be matched to anything", () => {
    expect(compareCandidates(all[4], all)).toEqual([]);
  });
});

describe("Story 10: the trainer can tell whether the client saw the feedback", () => {
  it("AC1: reviewed and opened by the client -> 'Seen by client'", () => {
    expect(trainerStatusLabel("reviewed", "2026-12-11T18:00:00Z")).toBe("Seen by client");
  });

  it("AC2: reviewed but not opened yet -> 'Feedback sent'", () => {
    expect(trainerStatusLabel("reviewed", null)).toBe("Feedback sent");
  });

  it("not reviewed yet stays 'Not yet reviewed', even if a seen time is somehow set", () => {
    expect(trainerStatusLabel("pending", "2026-12-11T18:00:00Z")).toBe("Not yet reviewed");
  });
});

describe("friendly times and avatars", () => {
  const now = new Date("2026-12-11T20:00:00Z");

  it("shows recent times in words", () => {
    expect(relativeTime("2026-12-11T19:59:30Z", now)).toBe("just now");
    expect(relativeTime("2026-12-11T19:55:00Z", now)).toBe("5 min ago");
    expect(relativeTime("2026-12-11T17:00:00Z", now)).toBe("3 hours ago");
    expect(relativeTime("2026-12-10T19:00:00Z", now)).toBe("yesterday");
    expect(relativeTime("2026-12-07T20:00:00Z", now)).toBe("4 days ago");
  });

  it("edge: a time slightly in the future (clock skew) still reads 'just now'", () => {
    expect(relativeTime("2026-12-11T20:00:05Z", now)).toBe("just now");
  });

  it("initials come from the first two words, and the same name always gets the same color", () => {
    expect(initials("Client One")).toBe("CO");
    expect(initials("  madonna ")).toBe("M");
    expect(initials("")).toBe("?");
    expect(avatarHue("Client One")).toBe(avatarHue("Client One"));
  });
});
