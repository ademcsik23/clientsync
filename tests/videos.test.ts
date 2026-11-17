// Story 7 (fast, simple upload) and Story 3 (review status) rules from docs/backlog.md
import { describe, it, expect } from "vitest";
import { checkVideoFile, MAX_VIDEO_BYTES, statusLabel, videoStoragePath } from "@/lib/videos";

describe("Story 7: what the client is allowed to send", () => {
  it("accepts a normal phone video", () => {
    expect(checkVideoFile({ size: 8_000_000, type: "video/mp4" })).toBeNull();
  });

  it("negative: nothing chosen yet gets a clear message instead of a broken upload", () => {
    expect(checkVideoFile(null)).toMatch(/choose a video/i);
  });

  it("negative: rejects a file that isn't a video", () => {
    expect(checkVideoFile({ size: 2000, type: "image/jpeg" })).toMatch(/isn't a video/i);
  });

  it("negative: rejects an empty file", () => {
    expect(checkVideoFile({ size: 0, type: "video/mp4" })).toMatch(/empty/i);
  });

  it("edge: exactly 50 MB is allowed, one byte over is not", () => {
    expect(checkVideoFile({ size: MAX_VIDEO_BYTES, type: "video/quicktime" })).toBeNull();
    expect(checkVideoFile({ size: MAX_VIDEO_BYTES + 1, type: "video/quicktime" })).toMatch(/50 MB/);
  });
});

describe("Story 6: files go in the client's own private folder", () => {
  it("puts the file under the client's id, which is what the storage policy checks", () => {
    const path = videoStoragePath("client-123", "squat.mp4", 1000);
    expect(path).toBe("client-123/1000-squat.mp4");
  });

  it("strips characters that could break out of the folder", () => {
    const path = videoStoragePath("client-123", "../other client/clip.mov", 1000);
    expect(path.split("/")).toHaveLength(2);
    expect(path.startsWith("client-123/")).toBe(true);
  });
});

describe("Story 3: review status the client sees", () => {
  it("an unreviewed video reads 'Not yet reviewed' rather than showing nothing", () => {
    expect(statusLabel("pending")).toBe("Not yet reviewed");
  });

  it("a reviewed video reads 'Feedback ready'", () => {
    expect(statusLabel("reviewed")).toBe("Feedback ready");
  });
});
