import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { groupByClient, sortForReview, statusLabel } from "@/lib/videos";
import { exerciseOptions, filterByExercise } from "@/lib/exercises";
import UploadForm from "./UploadForm";

type VideoItem = {
  id: string;
  title: string | null;
  exercise: string | null;
  status: string;
  created_at: string;
  clientId: string;
  clientName: string;
  noteCount: number;
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

function VideoRow({ v }: { v: VideoItem }) {
  const heading = v.exercise ?? v.title ?? "Untitled video";
  const extra = v.exercise && v.title && v.title !== v.exercise ? v.title : null;
  return (
    <li>
      <Link href={`/videos/${v.id}`} className="video-row">
        <div>
          <div className="video-title">{heading}</div>
          <div className="video-meta">
            {extra ? `${extra} · ` : ""}
            {formatDate(v.created_at)} · {v.noteCount} {v.noteCount === 1 ? "note" : "notes"}
          </div>
        </div>
        <span className={`status status-${v.status}`}>{statusLabel(v.status)}</span>
      </Link>
    </li>
  );
}

type Props = { searchParams: Promise<{ exercise?: string }> };

// Home page. Clients: upload form + their history. Trainers: a review queue grouped
// by client (Story 2). Both can filter by exercise (Story 9). RLS decides which rows come back.
export default async function Home({ searchParams }: Props) {
  const { exercise: chosen } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null; // middleware already sends logged-out users to /login

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name, trainer_id")
    .eq("id", user.id)
    .single();

  if (!profile) {
    return (
      <main>
        <p className="error">This account has no profile yet. Run supabase/seed.sql.</p>
      </main>
    );
  }

  const { data } = await supabase
    .from("videos")
    .select(
      "id, title, exercise, status, created_at, client_id, client:profiles!videos_client_id_fkey(full_name), notes(count)"
    )
    .order("created_at", { ascending: false });

  const allVideos: VideoItem[] = (data ?? []).map((row: any) => ({
    id: row.id,
    title: row.title,
    exercise: row.exercise,
    status: row.status,
    created_at: row.created_at,
    clientId: row.client_id,
    clientName: row.client?.full_name ?? "Client",
    noteCount: row.notes?.[0]?.count ?? 0,
  }));

  const options = exerciseOptions(allVideos);
  const videos = filterByExercise(allVideos, chosen);
  const isTrainer = profile.role === "trainer";
  const waiting = allVideos.filter((v) => v.status === "pending").length;

  return (
    <main>
      <div className="page-head">
        <div>
          <h1>{isTrainer ? "Review queue" : "My check-ins"}</h1>
          <p className="subtitle">
            {isTrainer
              ? waiting === 0
                ? "You're all caught up."
                : `${waiting} ${waiting === 1 ? "video is" : "videos are"} waiting for your feedback.`
              : "Send your trainer a set to check, and see their feedback here."}
          </p>
        </div>
      </div>

      {!isTrainer &&
        (profile.trainer_id ? (
          <UploadForm clientId={user.id} trainerId={profile.trainer_id} />
        ) : (
          <p className="error">You don&apos;t have a trainer assigned yet.</p>
        ))}

      {options.length > 0 && (
        <nav className="chips" aria-label="Filter by exercise">
          <Link href="/" className={`chip ${!chosen ? "chip-on" : ""}`}>
            All
          </Link>
          {options.map((name) => (
            <Link
              key={name}
              href={`/?exercise=${encodeURIComponent(name)}`}
              className={`chip ${chosen?.toLowerCase() === name.toLowerCase() ? "chip-on" : ""}`}
            >
              {name}
            </Link>
          ))}
        </nav>
      )}

      {videos.length === 0 ? (
        <p className="empty">
          {chosen
            ? "No videos for that exercise."
            : isTrainer
              ? "No client videos yet."
              : "You haven't sent any videos yet."}
        </p>
      ) : isTrainer ? (
        groupByClient(videos).map((group) => (
          <section key={group.clientId} className="client-group">
            <h2 className="group-title">
              {group.clientName}
              <span className="group-count">
                {group.pendingCount > 0 ? `${group.pendingCount} waiting` : "All reviewed"}
              </span>
            </h2>
            <ul className="video-list">
              {group.videos.map((v) => (
                <VideoRow key={v.id} v={v} />
              ))}
            </ul>
          </section>
        ))
      ) : (
        <section>
          <h2 className="group-title">History</h2>
          <ul className="video-list">
            {sortForReview(videos).map((v) => (
              <VideoRow key={v.id} v={v} />
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
