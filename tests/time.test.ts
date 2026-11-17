// How the trainer's typed timestamps are read (supports Story 1 AC1)
import { describe, it, expect } from "vitest";
import { formatTimestamp, parseTimestamp } from "@/lib/time";

describe("reading a typed timestamp", () => {
  it("reads m:ss and plain seconds", () => {
    expect(parseTimestamp("1:05")).toBe(65);
    expect(parseTimestamp("42")).toBe(42);
  });

  it("negative: rejects things that aren't a time", () => {
    expect(parseTimestamp("")).toBeNull();
    expect(parseTimestamp("abc")).toBeNull();
    expect(parseTimestamp("-3")).toBeNull();
    expect(parseTimestamp("1:75")).toBeNull(); // 75 seconds isn't a valid :ss
  });

  it("shows seconds as m:ss, and a general note as 'General'", () => {
    expect(formatTimestamp(65)).toBe("1:05");
    expect(formatTimestamp(0)).toBe("0:00");
    expect(formatTimestamp(null)).toBe("General");
  });
});
