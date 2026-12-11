import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import ComparePlayers from "./ComparePlayers";

type Props = { searchParams: Promise<{ a?: string; b?: string }> };

// Story 8: two videos of the same exercise side by side, older on the left
export default async function ComparePage({ searchParams }: Props) {
  const { a, b } = await searchParams;
  const supabase = await createClient();

  const { data } = await supabase
    .from("videos")
    .select("id, exercise, title, storage_path, created_at")
    .in("id", [a ?? "", b ?? ""].filter(Boolean));

  // RLS hides videos you can't see, so fewer than 2 rows means a bad link or no access
  if (!data || data.length < 2) {
    return (
      <main>
        <Link href="/" className="back-link">
          ← Back
        </Link>
        <div className="empty-state">
          <p>Comparing needs two videos you have access to. Open a video and pick one to compare it with.</p>
        </div>
      </main>
    );
  }

  const [older, newer] = [...data].sort((x, y) => x.created_at.localeCompare(y.created_at));
  const urls = await Promise.all(
    [older, newer].map(async (v) => {
      const { data: s } = await supabase.storage.from("videos").createSignedUrl(v.storage_path, 60 * 60);
      return s?.signedUrl ?? null;
    })
  );

  const label = (iso: string) =>
    new Date(iso).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });

  return (
    <main className="compare-main">
      <Link href={`/videos/${newer.id}`} className="back-link">
        ← Back to the newer video
      </Link>
      <h1>{newer.exercise ?? "Compare"}: then and now</h1>
      <p className="subtitle">Play both together to see how your form has changed.</p>
      <ComparePlayers
        left={{ url: urls[0], label: label(older.created_at) }}
        right={{ url: urls[1], label: label(newer.created_at) }}
      />
    </main>
  );
}
