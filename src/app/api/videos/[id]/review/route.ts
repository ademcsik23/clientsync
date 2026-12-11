import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

type Params = { params: Promise<{ id: string }> };

// POST /api/videos/:id/review - trainer marks a video reviewed, so the
// client's list switches from "Not yet reviewed" to "Feedback ready" (Story 3)
export async function POST(_req: NextRequest, { params }: Params) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Log in first" }, { status: 401 });
  }

  // Don't let a video be "reviewed" with no feedback on it
  const { count } = await supabase
    .from("notes")
    .select("id", { count: "exact", head: true })
    .eq("video_id", id);
  if (!count) {
    return NextResponse.json(
      { error: "Leave at least one note before marking this reviewed." },
      { status: 400 }
    );
  }

  // RLS only allows the assigned trainer to update the video
  const { data } = await supabase
    .from("videos")
    .update({ status: "reviewed", reviewed_at: new Date().toISOString(), seen_at: null })
    .eq("id", id)
    .select();

  if (!data || data.length === 0) {
    return NextResponse.json({ error: "Only this client's trainer can review this video." }, { status: 403 });
  }
  return NextResponse.json(data[0]);
}
