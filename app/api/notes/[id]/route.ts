import { NextRequest, NextResponse } from "next/server";
import { deleteNote, updateNote } from "@/lib/notes";

type Params = { params: Promise<{ id: string }> };

// PUT /api/notes/:id - edit a note's text and/or timestamp
export async function PUT(req: NextRequest, { params }: Params) {
  const { id } = await params;
  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON" }, { status: 400 });
  }
  const { timestampSeconds, text } = body ?? {};

  if (timestampSeconds !== undefined && (typeof timestampSeconds !== "number" || timestampSeconds < 0)) {
    return NextResponse.json(
      { error: "timestampSeconds must be a non-negative number" },
      { status: 400 }
    );
  }
  if (text !== undefined && (typeof text !== "string" || text.trim().length === 0)) {
    return NextResponse.json({ error: "text must be a non-empty string" }, { status: 400 });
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
