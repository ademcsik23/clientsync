import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import ReviewPanel from "./ReviewPanel";

type Params = { params: Promise<{ id: string }> };

// One check-in video and its feedback. The trainer reviews it here;
// the client comes here to read the feedback.
export default async function VideoPage({ params }: Params) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();

  // RLS returns nothing if this isn't your video or your client's video (Story 6 AC2)
  const { data: video } = await supabase
    .from("videos")
    .select("id, title, exercise, status, storage_path, created_at, client:profiles!videos_client_id_fkey(full_name)")
    .eq("id", id)
    .maybeSingle();

  if (!video) {
    return (
      <main>
        <Link href="/" className="back-link">← Back</Link>
        <p className="error">This video doesn&apos;t exist, or you don&apos;t have access to it.</p>
      </main>
    );
  }

  // The bucket is private, so the player gets a link that expires after an hour
  const { data: signed } = await supabase.storage
    .from("videos")
    .createSignedUrl(video.storage_path, 60 * 60);

  const { data: notes } = await supabase
    .from("notes")
    .select("id, timestamp_seconds, general, text")
    .eq("video_id", id)
    .order("timestamp_seconds", { ascending: true, nullsFirst: true });

  const client = video.client as unknown as { full_name: string } | null;

  return (
    <main>
      <Link href="/" className="back-link">← Back</Link>
      <h1>{video.exercise ?? video.title ?? "Untitled video"}</h1>
      <p className="subtitle">
        {video.exercise && video.title && video.title !== video.exercise ? `${video.title} · ` : ""}
        {client ? `${client.full_name} · ` : ""}
        {new Date(video.created_at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
      </p>

      <ReviewPanel
        videoId={video.id}
        videoUrl={signed?.signedUrl ?? null}
        status={video.status}
        isTrainer={profile?.role === "trainer"}
        notes={notes ?? []}
      />
    </main>
  );
}
