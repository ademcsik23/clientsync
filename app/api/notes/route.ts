import { NextRequest, NextResponse } from "next/server";
import { createNote, getNotes } from "@/lib/notes";
import { badRequest, isNonEmptyText, isValidTimestamp, readJsonBody } from "@/lib/validateNote";

// GET /api/notes - all notes for the demo video, sorted by timestamp
export async function GET() {
  const notes = await getNotes();
  return NextResponse.json(notes);
}

// POST /api/notes - create a note at a given timestamp
export async function POST(req: NextRequest) {
  const parsed = await readJsonBody(req);
  if (parsed.error) return parsed.error;
  const { timestampSeconds, text } = parsed.body;

  if (!isValidTimestamp(timestampSeconds)) {
    return badRequest("timestampSeconds must be a non-negative number");
  }
  if (!isNonEmptyText(text)) {
    return badRequest("text is required");
  }

  const note = await createNote({ timestampSeconds, text: text.trim() });
  return NextResponse.json(note, { status: 201 });
}
