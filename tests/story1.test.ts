// Story 1: trainer marks the exact point in a client's video where an issue occurs.
// One test per acceptance criterion in docs/backlog.md, written from the criteria, not the code.
import { describe, it, expect } from "vitest";
import { validateNewNote, validateNoteEdit } from "@/lib/validateNote";

describe("Story 1 acceptance criteria", () => {
  it("AC1: a comment attaches to a specific timestamp in the video", () => {
    const result = validateNewNote({ timestampSeconds: 42, watchedUntilSeconds: 50, text: "knees caving on rep 3" });
    expect(result).toEqual({
      note: { timestamp_seconds: 42, general: false, text: "knees caving on rep 3" },
    });
  });

  it("AC2a: a comment with no timestamp is not silently saved", () => {
    const result = validateNewNote({ text: "fix your back" });
    expect(result).toHaveProperty("error");
    expect((result as { error: string }).error).toMatch(/timestamp/i);
  });

  it("AC2b: a comment explicitly marked as general is accepted without a timestamp", () => {
    const result = validateNewNote({ general: true, text: "great session overall" });
    expect(result).toEqual({
      note: { timestamp_seconds: null, general: true, text: "great session overall" },
    });
  });

  it("AC3: a comment can't be saved at a point the trainer hasn't played to yet", () => {
    // Trainer only watched to 0:10 but tries to comment at 0:30
    const result = validateNewNote({ timestampSeconds: 30, watchedUntilSeconds: 10, text: "fix your back" });
    expect(result).toHaveProperty("error");
  });

  it("AC3: a comment is rejected when there's no record of the video being played at all", () => {
    const result = validateNewNote({ timestampSeconds: 5, text: "fix your back" });
    expect(result).toHaveProperty("error");
  });

  it("AC3: editing can't move a note past the point the trainer watched to", () => {
    const result = validateNoteEdit({ timestampSeconds: 30, watchedUntilSeconds: 10 });
    expect(result).toHaveProperty("error");
  });

  it("negative: a blank comment is rejected even if it has a timestamp", () => {
    const result = validateNewNote({ timestampSeconds: 5, watchedUntilSeconds: 10, text: "   " });
    expect(result).toHaveProperty("error");
  });
});
