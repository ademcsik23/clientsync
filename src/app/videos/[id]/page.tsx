import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { compareCandidates, relativeTime } from "@/lib/videos";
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
  const isTrainer = profile?.role === "trainer";

  // RLS returns nothing if this isn't your video or your client's video (Story 6 AC2)
  const { data: video } = await supabase
    .from("videos")
    .select(
      "id, title, exercise, status, seen_at, storage_path, created_at, client_id, client:profiles!videos_client_id_fkey(full_name)"
    )
    .eq("id", id)
    .maybeSingle();

  if (!video) {
    return (
      <main>
        <Link href="/" className="back-link">
          ← Back
        </Link>
        <div className="empty-state">
          <p>This video doesn&apos;t exist, or you don&apos;t have access to it.</p>
        </div>
      </main>
    );
  }

  // Story 10: the client opening reviewed feedback stamps "seen" for the trainer
  if (!isTrainer && video.status === "reviewed" && !video.seen_at) {
    await supabase.rpc("mark_video_seen", { vid: video.id });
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

  // Story 8: this client's other videos of the same exercise
  const { data: sameClient } = await supabase
    .from("videos")
    .select("id, exercise, created_at")
    .eq("client_id", video.client_id);
  const others = compareCandidates(video, sameClient ?? []);

  const client = video.client as unknown as { full_name: string } | null;
  const heading = video.exercise ?? video.title ?? "Untitled video";
  const extra = video.exercise && video.title && video.title !== video.exercise ? video.title : null;

  return (
    <main className="review-main">
      <Link href="/" className="back-link">
        ← Back
      </Link>
      <h1>{heading}</h1>
      <p className="subtitle review-meta">
        {extra && <span>{extra}</span>}
        {client && <span>{client.full_name}</span>}
        <span>Sent {relativeTime(video.created_at)}</span>
        {isTrainer && video.status === "reviewed" && (
          <span>{video.seen_at ? `Seen by client ${relativeTime(video.seen_at)}` : "Not opened by client yet"}</span>
        )}
      </p>

      <ReviewPanel
        videoId={video.id}
        videoUrl={signed?.signedUrl ?? null}
        status={video.status}
        isTrainer={isTrainer}
        notes={notes ?? []}
      />

      <section className="compare-box">
        <h2 className="group-title">
          <span className="group-name">Compare progress</span>
        </h2>
        {!video.exercise ? (
          <p className="muted">Tag a video with an exercise to compare it with others of the same lift.</p>
        ) : others.length === 0 ? (
          <p className="muted">
            This is the only {video.exercise} video so far. Send another one later to compare form side by side.
          </p>
        ) : (
          <div className="compare-links">
            {others.map((o) => (
              <Link key={o.id} href={`/compare?a=${o.id}&b=${video.id}`} className="chip">
                vs. {new Date(o.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
              </Link>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
