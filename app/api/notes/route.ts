import { NextRequest, NextResponse } from "next/server";
import { createNote, getNotes } from "@/lib/notes";

// GET /api/notes - all notes for the demo video, sorted by timestamp
export async function GET() {
  const notes = await getNotes();
  return NextResponse.json(notes);
}

// POST /api/notes - create a note at a given timestamp
export async function POST(req: NextRequest) {
  const body = await req.json();
  const { timestampSeconds, text } = body ?? {};

  if (typeof timestampSeconds !== "number" || timestampSeconds < 0) {
    return NextResponse.json(
      { error: "timestampSeconds must be a non-negative number" },
      { status: 400 }
    );
  }
  if (typeof text !== "string" || text.trim().length === 0) {
    return NextResponse.json({ error: "text is required" }, { status: 400 });
  }

  const note = await createNote({ timestampSeconds, text: text.trim() });
  return NextResponse.json(note, { status: 201 });
}
