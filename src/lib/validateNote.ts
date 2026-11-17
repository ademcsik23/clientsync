import { NextRequest, NextResponse } from "next/server";

// Request checks for creating and editing notes. They're plain functions
// so the Story 1 tests can check the rules without needing a database.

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

/** A real number that isn't negative. */
export function isValidTimestamp(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

/** A string with something besides whitespace. */
export function isNonEmptyText(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

/** Story 1 AC3: the trainer has to have played the video at least up to the moment they're commenting on. */
export function hasWatchedTo(watchedUntilSeconds: unknown, timestampSeconds: number): boolean {
  return typeof watchedUntilSeconds === "number" && watchedUntilSeconds >= timestampSeconds;
}

// Column names match the notes table in supabase/schema.sql
export type NoteFields = {
  timestamp_seconds: number | null;
  general: boolean;
  text: string;
};

/** Rules for a new note (Story 1 AC1-AC3). */
export function validateNewNote(body: any): { error: string } | { note: NoteFields } {
  if (!isNonEmptyText(body?.text)) {
    return { error: "text is required" };
  }

  // AC2: anchored to a moment OR explicitly marked general
  if (body.general === true) {
    return { note: { timestamp_seconds: null, general: true, text: body.text.trim() } };
  }
  if (!isValidTimestamp(body.timestampSeconds)) {
    return { error: "Add a timestamp for this note, or mark it as general." };
  }

  // AC3: no "drive-by" timestamps on parts of the video nobody watched
  if (!hasWatchedTo(body.watchedUntilSeconds, body.timestampSeconds)) {
    return { error: "Play the video up to this moment before leaving a note on it." };
  }

  return { note: { timestamp_seconds: body.timestampSeconds, general: false, text: body.text.trim() } };
}

/** Rules for editing a note. Each field is optional, but if it's sent it follows the same rules. */
export function validateNoteEdit(body: any): { error: string } | { patch: Partial<NoteFields> } {
  const patch: Partial<NoteFields> = {};

  if (body?.text !== undefined) {
    if (!isNonEmptyText(body.text)) return { error: "text must be a non-empty string" };
    patch.text = body.text.trim();
  }

  if (body?.timestampSeconds !== undefined) {
    if (!isValidTimestamp(body.timestampSeconds)) {
      return { error: "timestampSeconds must be a non-negative number" };
    }
    // same AC3 rule as create, so editing can't be used to sneak past it
    if (!hasWatchedTo(body.watchedUntilSeconds, body.timestampSeconds)) {
      return { error: "Play the video up to this moment before leaving a note on it." };
    }
    // giving a general note a timestamp turns it into a normal timestamped note
    patch.timestamp_seconds = body.timestampSeconds;
    patch.general = false;
  }

  return { patch };
}
