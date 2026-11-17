import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { badRequest, readJsonBody, validateNewNote } from "@/lib/validateNote";

type Params = { params: Promise<{ id: string }> };

// POST /api/videos/:id/notes - trainer leaves a note on a client's video
export async function POST(req: NextRequest, { params }: Params) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Log in first" }, { status: 401 });
  }

  const parsed = await readJsonBody(req);
  if (parsed.error) return parsed.error;

  const result = validateNewNote(parsed.body);
  if ("error" in result) return badRequest(result.error);

  // RLS only lets this insert through if the logged-in user is this video's trainer
  const { data, error } = await supabase
    .from("notes")
    .insert({ video_id: id, ...result.note })
    .select()
    .single();

  if (error) {
    return NextResponse.json(
      { error: "Only this client's trainer can leave notes on this video." },
      { status: 403 }
    );
  }
  return NextResponse.json(data, { status: 201 });
}
