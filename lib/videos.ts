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
