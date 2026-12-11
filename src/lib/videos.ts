// Small rules for check-in videos, kept out of the components so they can be tested.

// Supabase's free plan caps a single uploaded file at 50 MB
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024;

/** Returns an error message if the file can't be sent, or null if it's fine. */
export function checkVideoFile(file: { size: number; type: string } | null): string | null {
  if (!file) return "Choose a video first.";
  if (!file.type.startsWith("video/")) return "That file isn't a video.";
  if (file.size === 0) return "That video file is empty.";
  if (file.size > MAX_VIDEO_BYTES) return "That video is over 50 MB. Try a shorter clip.";
  return null;
}

/** Where the file goes in the private bucket: the client's own folder (matches the storage policy). */
export function videoStoragePath(clientId: string, fileName: string, now: number = Date.now()): string {
  const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
  return `${clientId}/${now}-${safeName}`;
}

/** What the client and trainer see for a video's review status (Story 3). */
export function statusLabel(status: string): string {
  return status === "reviewed" ? "Feedback ready" : "Not yet reviewed";
}

/** Unreviewed videos first (they need the trainer), then newest first. */
export function sortForReview<T extends { status: string; created_at: string }>(videos: T[]): T[] {
  return [...videos].sort((a, b) => {
    if (a.status !== b.status) return a.status === "pending" ? -1 : 1;
    return b.created_at.localeCompare(a.created_at);
  });
}

export type ClientGroup<T> = { clientId: string; clientName: string; pendingCount: number; videos: T[] };

/**
 * Story 2: each client's videos together, in review order. Clients with the most
 * waiting videos come first, so the trainer's queue starts with who needs them.
 */
export function groupByClient<T extends { status: string; created_at: string; clientId: string; clientName: string }>(
  videos: T[]
): ClientGroup<T>[] {
  const groups = new Map<string, T[]>();
  for (const v of videos) {
    const list = groups.get(v.clientId) ?? [];
    list.push(v);
    groups.set(v.clientId, list);
  }

  return [...groups.values()]
    .map((list) => ({
      clientId: list[0].clientId,
      clientName: list[0].clientName,
      pendingCount: list.filter((v) => v.status === "pending").length,
      videos: sortForReview(list),
    }))
    .sort((a, b) => b.pendingCount - a.pendingCount || a.clientName.localeCompare(b.clientName));
}
