import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import {
  avatarHue,
  groupByClient,
  initials,
  relativeTime,
  sortForReview,
  statusLabel,
  trainerStatusLabel,
} from "@/lib/videos";
import { exerciseOptions, filterByExercise } from "@/lib/exercises";
import UploadForm from "./UploadForm";
import StatusIcon from "./StatusIcon";

type VideoItem = {
  id: string;
  title: string | null;
  exercise: string | null;
  status: string;
  seenAt: string | null;
  created_at: string;
  clientId: string;
  clientName: string;
  noteCount: number;
};

function Avatar({ name }: { name: string }) {
  return (
    <span className="avatar" style={{ ["--hue" as string]: avatarHue(name) }} aria-hidden="true">
      {initials(name)}
    </span>
  );
}

function VideoRow({ v, isTrainer }: { v: VideoItem; isTrainer: boolean }) {
  const heading = v.exercise ?? v.title ?? "Untitled video";
  const extra = v.exercise && v.title && v.title !== v.exercise ? v.title : null;
  const label = isTrainer ? trainerStatusLabel(v.status, v.seenAt) : statusLabel(v.status);
  const tone = v.status !== "reviewed" ? "pending" : isTrainer && v.seenAt ? "seen" : "reviewed";

  return (
    <li>
      <Link href={`/videos/${v.id}`} className={`video-row tone-${tone}`}>
        <div className="video-main">
          <div className="video-title">{heading}</div>
          <div className="video-meta">
            {extra && <span>{extra}</span>}
            <span>{relativeTime(v.created_at)}</span>
            <span>{v.noteCount === 0 ? "No notes yet" : `${v.noteCount} ${v.noteCount === 1 ? "note" : "notes"}`}</span>
          </div>
        </div>
        <span className={`status status-${tone}`}>
          <StatusIcon tone={tone} />
          {label}
        </span>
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
      "id, title, exercise, status, seen_at, created_at, client_id, client:profiles!videos_client_id_fkey(full_name), notes(count)"
    )
    .order("created_at", { ascending: false });

  const allVideos: VideoItem[] = (data ?? []).map((row: any) => ({
    id: row.id,
    title: row.title,
    exercise: row.exercise,
    status: row.status,
    seenAt: row.seen_at,
    created_at: row.created_at,
    clientId: row.client_id,
    clientName: row.client?.full_name ?? "Client",
    noteCount: row.notes?.[0]?.count ?? 0,
  }));

  const options = exerciseOptions(allVideos);
  const videos = filterByExercise(allVideos, chosen);
  const isTrainer = profile.role === "trainer";
  const waiting = allVideos.filter((v) => v.status === "pending").length;
  const ready = allVideos.filter((v) => v.status === "reviewed").length;
  const firstName = profile.full_name.split(" ")[0];

  const headline = isTrainer
    ? waiting === 0
      ? "You're all caught up"
      : `${waiting} ${waiting === 1 ? "set" : "sets"} waiting for you`
    : `Hey ${firstName}, ready for a form check?`;
  const subline = isTrainer
    ? waiting === 0
      ? "New check-ins from your clients will show up here."
      : "Oldest questions first: clients with videos waiting are at the top."
    : ready > 0
      ? `${ready} ${ready === 1 ? "video has" : "videos have"} feedback from your trainer.`
      : "Record a set, send it here, and your trainer will mark the exact moments to fix.";

  return (
    <main>
      <section className="hero">
        <h1>{headline}</h1>
        <p className="subtitle">{subline}</p>
      </section>

      {!isTrainer &&
        (profile.trainer_id ? (
          <UploadForm clientId={user.id} trainerId={profile.trainer_id} />
        ) : (
          <p className="error">You don&apos;t have a trainer assigned yet. Ask your trainer to add you.</p>
        ))}

      {options.length > 1 && (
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
        <div className="empty-state">
          {chosen ? (
            <>
              <p>No videos for {chosen} yet.</p>
              <Link href="/">Show all videos</Link>
            </>
          ) : isTrainer ? (
            <p>No check-ins yet. When a client sends a video, it lands here with a &ldquo;Not yet reviewed&rdquo; tag.</p>
          ) : (
            <p>Nothing sent yet. Pick a video above and send your first set.</p>
          )}
        </div>
      ) : isTrainer ? (
        groupByClient(videos).map((group) => (
          <section key={group.clientId} className="client-group">
            <h2 className="group-title">
              <Avatar name={group.clientName} />
              <span className="group-name">{group.clientName}</span>
              <span className="group-count">
                {group.pendingCount > 0 ? `${group.pendingCount} waiting` : "All reviewed"}
              </span>
            </h2>
            <ul className="video-list">
              {group.videos.map((v) => (
                <VideoRow key={v.id} v={v} isTrainer />
              ))}
            </ul>
          </section>
        ))
      ) : (
        <section className="client-group">
          <h2 className="group-title">
            <span className="group-name">Your history</span>
          </h2>
          <ul className="video-list">
            {sortForReview(videos).map((v) => (
              <VideoRow key={v.id} v={v} isTrainer={false} />
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
