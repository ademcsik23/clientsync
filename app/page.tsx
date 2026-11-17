import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { statusLabel } from "@/lib/videos";
import UploadForm from "./UploadForm";

type VideoRow = {
  id: string;
  title: string | null;
  status: string;
  created_at: string;
  client: { full_name: string } | null;
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

// Home page. Clients see an upload form and their own videos;
// trainers see their clients' videos. RLS decides which rows come back.
export default async function Home() {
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
    .select("id, title, status, created_at, client:profiles!videos_client_id_fkey(full_name)")
    .order("created_at", { ascending: false });
  const videos = (data ?? []) as unknown as VideoRow[];

  const isTrainer = profile.role === "trainer";

  return (
    <main>
      <h1>{isTrainer ? "Client check-ins" : "My check-in videos"}</h1>

      {!isTrainer &&
        (profile.trainer_id ? (
          <UploadForm clientId={user.id} trainerId={profile.trainer_id} />
        ) : (
          <p className="error">You don&apos;t have a trainer assigned yet.</p>
        ))}

      <h2>{isTrainer ? `Videos (${videos.length})` : `Sent (${videos.length})`}</h2>
      {videos.length === 0 ? (
        <p className="empty">
          {isTrainer ? "No client videos yet." : "You haven't sent any videos yet."}
        </p>
      ) : (
        <ul className="video-list">
          {videos.map((v) => (
            <li key={v.id} className="video-row">
              <div>
                <Link href={`/videos/${v.id}`} className="video-title">
                  {v.title ?? "Untitled video"}
                </Link>
                <div className="video-meta">
                  {isTrainer && v.client ? `${v.client.full_name} · ` : ""}
                  {formatDate(v.created_at)}
                </div>
              </div>
              <span className={`status status-${v.status}`}>{statusLabel(v.status)}</span>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
