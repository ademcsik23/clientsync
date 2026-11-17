import { NextRequest, NextResponse } from "next/server";
import { createNote, getNotes } from "@/lib/notes";
import {
  badRequest,
  hasWatchedTo,
  isNonEmptyText,
  isValidTimestamp,
  readJsonBody,
} from "@/lib/validateNote";

// GET /api/notes - all notes for the demo video, sorted by timestamp
export async function GET() {
  const notes = await getNotes();
  return NextResponse.json(notes);
}

// POST /api/notes - create a note at a given timestamp, or a general note with no timestamp
export async function POST(req: NextRequest) {
  const parsed = await readJsonBody(req);
  if (parsed.error) return parsed.error;
  const { timestampSeconds, watchedUntilSeconds, general, text } = parsed.body;

  if (!isNonEmptyText(text)) {
    return badRequest("text is required");
  }

  // Story 1 AC2: a note has to be anchored to a moment OR explicitly marked general
  if (general === true) {
    const note = await createNote({ timestampSeconds: null, general: true, text: text.trim() });
    return NextResponse.json(note, { status: 201 });
  }

  if (!isValidTimestamp(timestampSeconds)) {
    return badRequest("Add a timestamp for this note, or mark it as general.");
  }

  // Story 1 AC3: no "drive-by" timestamps on parts of the video nobody watched
  if (!hasWatchedTo(watchedUntilSeconds, timestampSeconds)) {
    return badRequest("Play the video up to this moment before leaving a note on it.");
  }

  const note = await createNote({ timestampSeconds, text: text.trim() });
  return NextResponse.json(note, { status: 201 });
}
