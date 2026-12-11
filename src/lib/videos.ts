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

/** What the trainer sees for a video: waiting, sent, or seen by the client (Story 10). */
export function trainerStatusLabel(status: string, seenAt: string | null): string {
  if (status !== "reviewed") return "Not yet reviewed";
  return seenAt ? "Seen by client" : "Feedback sent";
}

/** "just now", "5 min ago", "3 hours ago", "yesterday", "4 days ago", then the date. */
export function relativeTime(iso: string, now: Date = new Date()): string {
  const seconds = Math.max(0, Math.floor((now.getTime() - new Date(iso).getTime()) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "yesterday";
  if (days < 7) return `${days} days ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

/** "Client One" -> "CO", "madonna" -> "M". */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  return parts
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");
}

/** A steady color for each client, so the same person always gets the same avatar. */
export function avatarHue(name: string): number {
  let total = 0;
  for (const ch of name) total = (total * 31 + ch.charCodeAt(0)) % 360;
  return total;
}

/**
 * Story 8: other videos of the same exercise to compare against, oldest first.
 * Untagged videos can't be compared (there's nothing to match on).
 */
export function compareCandidates<T extends { id: string; exercise: string | null; created_at: string }>(
  current: { id: string; exercise: string | null },
  all: T[]
): T[] {
  const name = current.exercise?.trim().toLowerCase();
  if (!name) return [];
  return all
    .filter((v) => v.id !== current.id && v.exercise?.trim().toLowerCase() === name)
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
}
