import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { badRequest, readJsonBody, validateNoteEdit } from "@/lib/validateNote";

type Params = { params: Promise<{ id: string }> };

// PUT /api/notes/:id - edit a note's text and/or timestamp
export async function PUT(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const supabase = await createClient();

  const parsed = await readJsonBody(req);
  if (parsed.error) return parsed.error;

  const result = validateNoteEdit(parsed.body);
  if ("error" in result) return badRequest(result.error);

  // If RLS hides the note (not your client's video) no row comes back, same as not found
  const { data } = await supabase
    .from("notes")
    .update({ ...result.patch, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select();

  if (!data || data.length === 0) {
    return NextResponse.json({ error: "note not found" }, { status: 404 });
  }
  return NextResponse.json(data[0]);
}

// DELETE /api/notes/:id - remove a note
export async function DELETE(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  const supabase = await createClient();

  const { data } = await supabase.from("notes").delete().eq("id", id).select();
  if (!data || data.length === 0) {
    return NextResponse.json({ error: "note not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
