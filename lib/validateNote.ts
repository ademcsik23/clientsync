import { NextRequest, NextResponse } from "next/server";

// Shared request checks for the notes routes (POST /api/notes and PUT /api/notes/:id)
// so the same rules aren't written out twice.

export function badRequest(error: string) {
  return NextResponse.json({ error }, { status: 400 });
}

/** Parse the JSON body, or hand back a ready-made 400 response if it isn't valid JSON. */
export async function readJsonBody(
  req: NextRequest
): Promise<{ body: any; error?: undefined } | { body?: undefined; error: NextResponse }> {
  try {
    return { body: (await req.json()) ?? {} };
  } catch {
    return { error: badRequest("Request body must be valid JSON") };
  }
}

/** Same rule both routes used: a number that isn't negative. */
export function isValidTimestamp(value: unknown): value is number {
  return typeof value === "number" && !(value < 0);
}

/** Same rule both routes used: a string with something besides whitespace. */
export function isNonEmptyText(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

/** Story 1 AC3: the trainer has to have played the video at least up to the moment they're commenting on. */
export function hasWatchedTo(watchedUntilSeconds: unknown, timestampSeconds: number): boolean {
  return typeof watchedUntilSeconds === "number" && watchedUntilSeconds >= timestampSeconds;
}
