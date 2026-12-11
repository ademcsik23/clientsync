// Story 9 (organize videos by exercise) and the exercise lookup (Lab 6 outside service)
import { describe, it, expect, afterEach, vi } from "vitest";
import { NextRequest } from "next/server";
import {
  UNCATEGORIZED,
  exerciseOptions,
  filterByExercise,
  normalizeExercise,
  parseExerciseResults,
} from "@/lib/exercises";
import { GET } from "@/app/api/exercises/route";

const videos = [
  { id: "a", exercise: "Barbell Squat" },
  { id: "b", exercise: "barbell squat" },
  { id: "c", exercise: "Romanian Deadlift" },
  { id: "d", exercise: null },
];

describe("Story 9: videos organized by exercise", () => {
  it("AC1: the filter offers each exercise once, A-Z", () => {
    expect(exerciseOptions(videos)).toEqual(["Barbell Squat", "Romanian Deadlift", UNCATEGORIZED]);
  });

  it("AC1: filtering shows only that exercise, whatever the capitalization", () => {
    expect(filterByExercise(videos, "BARBELL SQUAT").map((v) => v.id)).toEqual(["a", "b"]);
  });

  it("AC2: a video with no exercise appears under 'Uncategorized' instead of disappearing", () => {
    expect(filterByExercise(videos, UNCATEGORIZED).map((v) => v.id)).toEqual(["d"]);
  });

  it("no filter chosen shows everything", () => {
    expect(filterByExercise(videos, undefined)).toHaveLength(4);
  });

  it("negative: a blank or spaces-only exercise counts as uncategorized", () => {
    expect(normalizeExercise("   ")).toBeNull();
    expect(normalizeExercise("  Front   Squat ")).toBe("Front Squat");
  });
});

describe("reading the API Ninjas response", () => {
  it("keeps unique names, up to the limit", () => {
    const data = [{ name: "Squat" }, { name: "squat" }, { name: "Front Squat" }, { name: "Box Squat" }];
    expect(parseExerciseResults(data, 2)).toEqual(["Squat", "Front Squat"]);
  });

  it("negative: an error or odd response gives no suggestions instead of crashing", () => {
    expect(parseExerciseResults({ error: "Invalid API Key." })).toEqual([]);
    expect(parseExerciseResults(null)).toEqual([]);
    expect(parseExerciseResults([{ nope: 1 }, { name: 42 }])).toEqual([]);
  });
});

describe("GET /api/exercises (server-side call to API Ninjas)", () => {
  const realKey = process.env.API_NINJAS_KEY;
  afterEach(() => {
    vi.unstubAllGlobals();
    process.env.API_NINJAS_KEY = realKey;
  });

  function call(query: string) {
    return GET(new NextRequest(`http://localhost/api/exercises${query}`));
  }

  it("returns just the exercise names, and sends the key in a header (never to the browser)", async () => {
    process.env.API_NINJAS_KEY = "test-key";
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify([{ name: "Barbell Squat", muscle: "quadriceps" }]), { status: 200 })
    );
    vi.stubGlobal("fetch", fetchMock);

    const res = await call("?name=squat");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(["Barbell Squat"]);
    expect(fetchMock.mock.calls[0][1].headers["X-Api-Key"]).toBe("test-key");
  });

  it("negative: missing key -> clear 500, no call made", async () => {
    delete process.env.API_NINJAS_KEY;
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect((await call("?name=squat")).status).toBe(500);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("negative: API Ninjas unreachable or erroring -> 502, so the form falls back to typing", async () => {
    process.env.API_NINJAS_KEY = "test-key";
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network down")));
    expect((await call("?name=squat")).status).toBe(502);

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("{}", { status: 429 })));
    expect((await call("?name=squat")).status).toBe(502);
  });

  it("negative: rejects a name that isn't plain words", async () => {
    process.env.API_NINJAS_KEY = "test-key";
    vi.stubGlobal("fetch", vi.fn());
    expect((await call("?name=" + encodeURIComponent("squat&muscle=x"))).status).toBe(400);
  });
});
