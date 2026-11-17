// Story 1: trainer marks the exact point in a client's video where an issue occurs.
// One test per acceptance criterion in docs/backlog.md, written from the criteria, not the code.
import { describe, it, expect, beforeEach, vi } from "vitest";
import { NextRequest } from "next/server";
import { mkdtempSync, mkdirSync } from "fs";
import { tmpdir } from "os";
import path from "path";

// Point lib/notes.ts at a fresh temp folder so tests never touch the real data/notes.json
let routes: typeof import("@/app/api/notes/route");
beforeEach(async () => {
  const tmp = mkdtempSync(path.join(tmpdir(), "clientsync-"));
  mkdirSync(path.join(tmp, "data"));
  vi.spyOn(process, "cwd").mockReturnValue(tmp);
  vi.resetModules();
  routes = await import("@/app/api/notes/route");
});

function post(body: unknown) {
  return routes.POST(
    new NextRequest("http://localhost/api/notes", {
      method: "POST",
      body: JSON.stringify(body),
    })
  );
}

describe("Story 1 acceptance criteria", () => {
  it("AC1: a comment attaches to a specific timestamp in the video", async () => {
    const res = await post({ timestampSeconds: 42, watchedUntilSeconds: 50, text: "knees caving on rep 3" });
    expect(res.status).toBe(201);

    const list = await (await routes.GET()).json();
    expect(list).toHaveLength(1);
    expect(list[0].timestampSeconds).toBe(42);
    expect(list[0].text).toBe("knees caving on rep 3");
  });

  it("AC2a: a comment with no timestamp is not silently saved", async () => {
    const res = await post({ text: "fix your back" });
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toMatch(/timestamp/i);
  });

  it("AC2b: a comment explicitly marked as general is accepted without a timestamp", async () => {
    const res = await post({ general: true, text: "great session overall" });
    expect(res.status).toBe(201);
  });

  it("AC3: a comment can't be saved at a point the trainer hasn't played to yet", async () => {
    // Trainer only watched to 0:10 but tries to comment at 0:30
    const res = await post({ timestampSeconds: 30, watchedUntilSeconds: 10, text: "fix your back" });
    expect(res.status).toBe(400);
  });

  it("AC3: a comment is rejected when there's no record of the video being played at all", async () => {
    const res = await post({ timestampSeconds: 5, text: "fix your back" });
    expect(res.status).toBe(400);
  });
});
