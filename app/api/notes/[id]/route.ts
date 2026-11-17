import { NextRequest, NextResponse } from "next/server";
import { deleteNote, updateNote } from "@/lib/notes";
import { badRequest, isNonEmptyText, isValidTimestamp, readJsonBody } from "@/lib/validateNote";

type Params = { params: Promise<{ id: string }> };

// PUT /api/notes/:id - edit a note's text and/or timestamp
export async function PUT(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const parsed = await readJsonBody(req);
  if (parsed.error) return parsed.error;
  const { timestampSeconds, text } = parsed.body;

  // On edit, each field is optional, but if it's sent it has to follow the same rules as create
  if (timestampSeconds !== undefined && !isValidTimestamp(timestampSeconds)) {
    return badRequest("timestampSeconds must be a non-negative number");
  }
  if (text !== undefined && !isNonEmptyText(text)) {
    return badRequest("text must be a non-empty string");
  }

  const updated = await updateNote(id, {
    timestampSeconds,
    text: text !== undefined ? text.trim() : undefined,
  });

  if (!updated) {
    return NextResponse.json({ error: "note not found" }, { status: 404 });
  }
  return NextResponse.json(updated);
}

// DELETE /api/notes/:id - remove a note
export async function DELETE(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  const ok = await deleteNote(id);
  if (!ok) {
    return NextResponse.json({ error: "note not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
